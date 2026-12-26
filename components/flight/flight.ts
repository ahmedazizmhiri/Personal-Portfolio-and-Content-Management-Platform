import {
  BoxGeometry,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three";

import { Clouds } from "./clouds";
import { damp, smooth } from "./ease";
import { loadModel, type Model } from "./format";
import { shared, skyMaterial } from "./materials";
import { setMood } from "./moods";
import { makeMesh, upright } from "./parts";
import { mixPoses, pagePose, planPath, type Pose, poseAt } from "./path";
import { Photos } from "./photos";
import { type Lead, Plane } from "./plane";
import {
  type Mood,
  moodOfPages,
  pageShots,
  type Route,
  type SceneId,
} from "./route";
import { scatterClouds } from "./scatter";
import { Stage } from "./stage";
import { type Studio, World } from "./world";

/** What is on screen: the trip, which follows the scroll, or one place. */
export type Goal =
  { kind: "trip"; at: number } | { kind: "page"; scene: SceneId };

const UP = new Vector3(0, 1, 0);
const LEAD: Lead = { ahead: 8.5, right: 0, up: -1.35 };
/** Beside the text, where there is no world to circle. */
const LEAD_ALONE: Lead = { ahead: 11, right: 3.4, up: 1.1 };

/** The open sky of pages without a world of their own. */
const openSky = {
  eye: new Vector3(0, 6, 150),
  look: new Vector3(-60, 13, 20),
  fov: 46,
};

/** Over the open sky of the trip: from in front of the visitor to its place
 * beside the text, or above it on upright screens, and back. */
const leadAlone = (side: number, way: number, tall: boolean): Lead => {
  const there = 1 - smooth(0.45, 0.95, Math.abs(way));
  const { ahead, right, up } = LEAD_ALONE;
  return {
    ahead: MathUtils.lerp(LEAD.ahead, ahead, there),
    right: (tall ? 0.3 : side * right) * there,
    up: MathUtils.lerp(LEAD.up, tall ? 2.3 : up, there),
  };
};

/** How far ahead of the visitor worlds are loaded, in screens. */
const AHEAD = 4.4;
const BEHIND = 2.3;

/** The whole 3D scene behind the site. */
export class Flight {
  private readonly camera = new PerspectiveCamera(40, 1, 0.1, 5000);
  private readonly scene = new Scene();
  private readonly stage: Stage;
  private readonly studio: Studio;
  private readonly worlds: World[];
  private readonly models = new Map<string, Promise<Model>>();
  private readonly abort = new AbortController();
  private clouds!: Clouds;
  private plane!: Plane;
  private photos: Photos | null = null;

  private goal: Goal = { kind: "trip", at: 0 };
  private path: ReturnType<typeof planPath>;
  private tall = false;
  /** Point of the trip being shown. It follows the goal a little later. */
  private at = 0;
  private shown: Pose = { eye: new Vector3(), look: new Vector3(), fov: 40 };
  /** Movement from one camera position to another without scrolling. */
  private readonly glide = { from: this.shown, mood: "gold" as Mood, t: 1 };
  private readonly pointer = { x: 0, y: 0, toX: 0, toY: 0 };
  /** Visitors can turn the world they are at. */
  private readonly spin = { turn: 0, speed: 0, held: false };
  private earthSince = 0;

  private time = 0;
  private last = 0;
  private frame = 0;
  private loading = false;
  private readonly retryAt = new Map<World, number>();
  /** Share of the screen's pixels that is drawn. It drops on slow devices. */
  private detail = 1;
  private readonly pace = {
    frames: [] as number[],
    sum: 0,
    before: 0,
    tried: 1,
    settled: false,
  };

  /** Called when the device cannot keep up, even with few pixels. */
  onTooSlow: () => void = () => {};
  /** Called on every frame with the point of the trip. */
  onFrame: (at: number) => void = () => {};

  constructor(
    private readonly canvas: HTMLCanvasElement,
    context: WebGL2RenderingContext,
    base: string,
    private readonly route: Route,
  ) {
    this.worlds = route.places.map((stop) => new World(stop));
    this.path = planPath(route.stops, false, 1.6);
    this.stage = new Stage(canvas, context);
    this.studio = {
      base,
      scene: this.scene,
      camera: this.camera,
      renderer: this.stage.renderer,
      shadowSize: Math.min(screen.width, screen.height) < 600 ? 1024 : 2048,
      model: (name) => {
        let model = this.models.get(name);
        if (!model) {
          model = loadModel(`${base}${name}.bin`, this.abort.signal);
          model.catch(() => this.models.delete(name));
          this.models.set(name, model);
        }
        return model;
      },
    };
  }

  /** Loads what the first view needs. */
  async open(goal: Goal) {
    const [clouds, plane] = await Promise.all([
      Clouds.load(this.studio.base),
      this.studio.model("plane"),
    ]);
    this.clouds = clouds;
    clouds.add(scatterClouds(this.route.stops));
    const sky = new Mesh(new BoxGeometry(2, 2, 2), skyMaterial());
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    this.plane = new Plane(upright(makeMesh(plane)));
    this.scene.add(
      sky,
      clouds.mesh,
      this.plane.group,
      ...this.plane.trails.map(({ mesh }) => mesh),
    );
    this.resize();
    await this.jump(goal);
    this.stage.renderer.compile(this.scene, this.camera);
  }

  /** Whether the new place can be reached by moving the camera. */
  isNear(goal: Goal) {
    const from = this.visited(this.goal);
    const to = this.visited(goal);
    return Boolean(from && from === to && from.ready);
  }

  /** Moves the camera to another view of the same world. */
  glideTo(goal: Goal) {
    this.glide.from = this.shown;
    this.glide.mood = this.moodOf(this.goal);
    this.glide.t = 0;
    this.goal = goal;
  }

  /** The hour at a place. Pages have their own, whatever the trip shows. */
  private moodOf(goal: Goal): Mood {
    if (goal.kind === "trip") return this.closest(goal.at).stop.mood;
    return goal.scene === "sky" ? "rose" : moodOfPages[goal.scene];
  }

  /** Goes straight to a place, once its world is there. */
  async jump(goal: Goal) {
    const world = this.visited(goal);
    if (world) {
      await this.prepare(world);
      world.grown = 1;
    }
    if (this.abort.signal.aborted) return;
    this.goal = goal;
    this.at = this.atOf(goal);
    this.glide.t = 1;
    this.spin.turn = 0;
    this.spin.speed = 0;
    this.plane.clear();
  }

  /** The visitor scrolled the trip. */
  follow(at: number) {
    if (this.goal.kind === "trip") this.goal = { kind: "trip", at };
  }

  private atOf(goal: Goal) {
    if (goal.kind === "trip") return goal.at;
    if (goal.scene === "sky") return -9;
    const place = this.route.places.find(({ scene }) => scene === goal.scene);
    return (place?.at ?? 0) + pageShots[goal.scene].moment;
  }

  private visited(goal: Goal) {
    if (goal.kind === "page" && goal.scene === "sky") return null;
    return this.closest(this.atOf(goal));
  }

  private closest(at: number) {
    return this.worlds.reduce((best, world) =>
      Math.abs(world.stop.at - at) < Math.abs(best.stop.at - at) ? world : best,
    );
  }

  private async prepare(world: World) {
    if (world.ready) return;
    world.arrange(this.tall);
    await world.prepare(this.studio);
    if (world.stop.id !== "return" || this.photos) return;
    this.photos = new Photos(world.frame);
    this.photos.arrange(this.tall);
    this.scene.add(this.photos.mesh);
    // Visitors who start here find the pictures ready.
    const here = this.visited(this.goal) === world || !this.time;
    while (here && !this.photos.complete) this.takePhoto(world, this.photos);
  }

  /** Loads the next worlds while the visitor is on the way. */
  private stock() {
    if (this.loading || this.goal.kind !== "trip") return;
    const { at } = this.goal;
    const [next] = this.worlds
      .filter(({ ready, stop }) => {
        const way = stop.at - at;
        return !ready && way < AHEAD && way > -BEHIND;
      })
      .filter((world) => (this.retryAt.get(world) ?? 0) < this.time)
      .sort((a, b) => Math.abs(a.stop.at - at) - Math.abs(b.stop.at - at));
    if (!next) return;
    this.loading = true;
    this.prepare(next)
      .catch(() => this.retryAt.set(next, this.time + 6))
      .finally(() => {
        this.loading = false;
      });
  }

  /** The pictures of the Media Center are taken here, on the island itself. */
  private takePhoto(world: World, photos: Photos) {
    const { camera, clouds, scene } = this;
    const others = scene.children.filter(
      (child) =>
        child !== clouds.mesh &&
        child !== world.group &&
        child.renderOrder !== -10,
    );
    const before = others.map((child) => child.visible);
    for (const child of others) child.visible = false;
    const from = camera.position.clone();
    const { grown } = world;

    world.group.visible = true;
    world.group.scale.setScalar(1);
    world.group.updateMatrixWorld(true);
    world.setLamps(0.85);
    setMood("gold", "dusk", 0.18, clouds);
    camera.position.set(...world.stop.centre);
    camera.updateMatrixWorld(true);
    clouds.update(camera, 0);
    photos.take(this.stage.renderer, scene);

    camera.position.copy(from);
    world.grown = grown;
    world.group.visible = false;
    others.forEach((child, i) => {
      child.visible = before[i];
    });
  }

  resize = () => {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    const sharp = Math.min(
      window.devicePixelRatio || 1,
      1.75,
      Math.max(0.8, Math.sqrt(3e6 / (width * height))),
    );
    this.stage.resize(width, height, sharp * this.detail);
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.tall = aspect < 0.9;
    this.path = planPath(this.route.stops, this.tall, aspect);
    for (const world of this.worlds) world.arrange(this.tall);
    this.photos?.arrange(this.tall);
  };

  /** Position of the pointer, from -1 to 1. The camera leans towards it. */
  point(x: number, y: number) {
    this.pointer.toX = x;
    this.pointer.toY = y;
  }

  /** Turns the world by a part of the screen width. */
  drag(part: number, dt: number) {
    const { spin } = this;
    const angle =
      part * (this.visited(this.goal)?.stop.id === "world" ? 3.4 : 2.2);
    spin.held = true;
    spin.turn += angle;
    spin.speed = MathUtils.lerp(spin.speed, angle / Math.max(dt, 0.008), 0.4);
  }

  release() {
    this.spin.held = false;
  }

  private targetPose(at: number): Pose {
    const { goal, camera } = this;
    if (goal.kind === "trip") return poseAt(this.path, at);
    if (goal.scene === "sky") return openSky;
    return pagePose(this.closest(at).stop, this.tall, camera.aspect);
  }

  /** Puts the camera where it belongs on this frame. */
  private look(at: number, visited: World | null, dt: number) {
    const { camera, glide, pointer, spin } = this;
    let pose = this.targetPose(at);
    if (glide.t < 1) {
      glide.t = Math.min(1, glide.t + dt / 1.5);
      pose = mixPoses(glide.from, pose, smooth(0, 1, glide.t));
    }
    this.shown = pose;

    const isEarth = visited?.stop.id === "world";
    if (!spin.held) {
      spin.turn += spin.speed * dt;
      spin.speed = damp(spin.speed, 0, 2.6, dt);
      // Scenery turns back by itself; the Earth stays where it was turned to.
      if (!isEarth) spin.turn = damp(spin.turn, 0, 0.9, dt);
    }
    const eye = pose.eye.clone();
    const look = pose.look.clone();
    if (visited && !isEarth) {
      const near = Math.abs(at - visited.stop.at);
      const hold = this.goal.kind === "page" ? 1 : 1 - smooth(0.42, 0.72, near);
      // A page that stays at one place moves a little by itself.
      const sway =
        this.goal.kind === "page" ? Math.sin(this.time * 0.22) * 0.045 : 0;
      const angle = sway - 1.25 * Math.tanh(spin.turn / 1.25) * hold;
      const centre = new Vector3(...visited.stop.centre);
      for (const point of [eye, look]) {
        point.sub(centre).applyAxisAngle(UP, angle).add(centre);
      }
    }

    pointer.x = damp(pointer.x, pointer.toX, 2.5, dt);
    pointer.y = damp(pointer.y, pointer.toY, 2.5, dt);
    const reach = Math.min(eye.distanceTo(look), 40) * 0.045;
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.translateX(pointer.x * reach);
    camera.translateY(-pointer.y * reach * 0.6);
    camera.lookAt(look);
    camera.fov = pose.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  /** The hour changes on the way from one world to the next. */
  private light(at: number) {
    const { clouds, glide, goal, stage } = this;
    const mood = this.moodOf(goal);
    if (glide.t < 1 && glide.mood !== mood) {
      const change = smooth(0, 1, glide.t);
      stage.setExposure(setMood(glide.mood, mood, change, clouds));
      return;
    }
    if (goal.kind === "page") {
      stage.setExposure(setMood(mood, mood, 0, clouds));
      return;
    }
    const { stops } = this.route;
    const last = stops.length - 1;
    let i = 0;
    while (i < last && stops[i + 1].at <= at) i += 1;
    const from = stops[i];
    const to = stops[Math.min(i + 1, last)];
    const change = from === to ? 0 : smooth(from.at + 0.5, to.at - 0.45, at);
    stage.setExposure(setMood(from.mood, to.mood, change, clouds));
  }

  private flyPlane(at: number, visited: World | null, dt: number) {
    const { camera, time } = this;
    const world = visited ?? this.worlds[0];
    const { id, circle, scene, side } = world.stop;
    const way = at - world.stop.at;
    const [start, end] = id === "takeoff" ? [0.6, 1.05] : [0.52, 0.86];
    const arrived = id === "world" && way > 0;
    // Over the open sky there is nothing to circle.
    const alone = !visited || scene === "sky";
    const leading = alone
      ? 1
      : arrived || this.goal.kind === "page"
        ? 0
        : smooth(start, end, Math.abs(way));
    const lead = !visited
      ? LEAD_ALONE
      : alone
        ? leadAlone(side, way, this.tall)
        : LEAD;
    const size = id === "takeoff" ? 0.95 : id === "world" ? 1 : 1.15;
    this.plane.update(
      {
        circle,
        frame: world.frame,
        leading,
        lead,
        size: MathUtils.lerp(size, 0.95, leading),
      },
      camera,
      time,
      dt,
    );
  }

  /** Draws one frame. */
  draw(at: number, dt: number) {
    const { camera, clouds, goal, photos, worlds } = this;
    const album = worlds.find(({ stop }) => stop.id === "return");
    if (album && photos && !photos.complete) this.takePhoto(album, photos);
    this.time += dt;
    shared.uTime.value = this.time;
    const visited = this.visited(
      goal.kind === "trip" ? { kind: "trip", at } : goal,
    );
    this.look(at, visited, dt);
    this.light(at);

    for (const world of worlds) {
      const near = at - world.stop.at;
      const wanted =
        goal.kind === "page" ? world === visited : Math.abs(near) < 2.45;
      world.group.visible = world.ready && wanted;
      if (!world.group.visible) continue;
      world.update(near, this.time, dt);
      if (world.stop.id === "world") {
        // Tunisia faces the visitor on arrival, then the world passes by.
        if (near < -1.2) this.earthSince = this.time;
        world.turnTo(
          -0.15 - (this.time - this.earthSince) * 0.05 + this.spin.turn,
        );
      }
    }

    const home = at - (album?.stop.at ?? 0);
    photos?.update(
      smooth(-0.12, 0.5, home),
      smooth(0.66, 1.15, home),
      this.time,
      camera,
    );
    this.flyPlane(at, visited, dt);
    clouds.update(camera, this.time);
    this.stage.render(this.scene, camera, this.time);
  }

  /** Draws a single picture, for the still images of the site. */
  picture(time: number) {
    this.time = time;
    this.earthSince = time;
    // Twice, because clouds and white lines follow the camera.
    this.draw(this.at, 0.001);
    this.draw(this.at, 0.001);
  }

  start() {
    this.last = performance.now();
    cancelAnimationFrame(this.frame);
    const tick = (now: number) => {
      this.frame = requestAnimationFrame(tick);
      // The time of a frame can lie a little before the start of the loop.
      const pause = Math.max(0, now - this.last) / 1000;
      const dt = Math.min(pause, 0.1);
      this.last = now;
      this.at = damp(this.at, this.atOf(this.goal), 3.4, dt);
      this.adapt(pause);
      this.stock();
      this.draw(this.at, dt);
      this.onFrame(this.at);
    };
    this.frame = requestAnimationFrame(tick);
  }

  /** Fewer pixels on slow devices, instead of fewer frames. */
  private adapt(pause: number) {
    const { pace } = this;
    if (pace.settled) return;
    // Loading a world takes time as well. That says nothing about the device.
    if (this.loading || this.time < 1.5) {
      pace.frames.length = 0;
      pace.sum = 0;
      return;
    }
    pace.frames.push(pause);
    pace.sum += pause;
    if (pace.frames.length < 45 && pace.sum < 2.5) return;
    const sorted = pace.frames.sort((a, b) => a - b);
    const usual = sorted[Math.floor(sorted.length / 2)];
    pace.frames = [];
    pace.sum = 0;

    const { before } = pace;
    pace.before = 0;
    if (before && usual > before * 0.93) {
      // Fewer pixels did not help. Either the device is too slow for the
      // scene, or something else sets the pace, such as a battery saver.
      if (usual > 0.05) {
        this.onTooSlow();
        return;
      }
      this.detail = pace.tried;
      pace.settled = true;
      this.resize();
      return;
    }
    if (usual < 0.0215) return;
    if (this.detail < 0.5) {
      if (usual > 0.066) this.onTooSlow();
      return;
    }
    pace.before = usual;
    pace.tried = this.detail;
    this.detail *= usual > 0.045 ? 0.66 : 0.82;
    this.resize();
  }

  stop() {
    cancelAnimationFrame(this.frame);
  }

  destroy() {
    this.stop();
    this.abort.abort();
    this.stage.dispose();
  }
}
