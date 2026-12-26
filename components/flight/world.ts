import {
  type Camera,
  Group,
  LinearFilter,
  type Matrix4,
  type Mesh,
  type Scene,
  type ShaderMaterial,
  TextureLoader,
  Vector3,
  type WebGLRenderer,
} from "three";

import { smooth } from "./ease";
import type { Model } from "./format";
import { shared } from "./materials";
import {
  barberPole,
  bigWheel,
  invoiceRobot,
  type Living,
  makeMesh,
  makeSea,
  routes,
  upright,
} from "./parts";
import { frameOf } from "./path";
import type { SceneId, Stop, Triple } from "./route";
import { Shadow } from "./shadow";

export type Studio = {
  base: string;
  scene: Scene;
  camera: Camera;
  renderer: WebGLRenderer;
  shadowSize: number;
  model: (name: string) => Promise<Model>;
};

type Piece = ReturnType<typeof makeMesh>;

const UP = new Vector3(0, 1, 0);

/** The parts that move, loaded beside the scenery. */
const extras: Partial<Record<SceneId, string[]>> = {
  takeoff: ["title-ahmed", "title-aziz", "title-mhiri"],
  france: ["parts-pole", "parts-pole-frame"],
  london: ["parts-wheel"],
  sousse: ["robot-body", "robot-head", "robot-arm"],
};

/** Where the three words of the name stand, on wide and on upright screens. */
const words: { wide: Triple; tall: Triple }[] = [
  { wide: [-3, 2.05, 0], tall: [0, 3.2, 0] },
  { wide: [4, 2.05, 0], tall: [0, 0.8, 0] },
  { wide: [0.45, -0.42, 0.5], tall: [0, -1.6, 0] },
];

/** One stop of the trip: its scenery, what moves in it, its lamps and shadows. */
export class World {
  readonly group = new Group();
  readonly frame: Matrix4;
  ready = false;
  /** 0 to 1: a world that arrives late grows into place. */
  grown = 0;
  private building: Promise<void> | null = null;
  private readonly lamps: ShaderMaterial[] = [];
  private readonly living: Living[] = [];
  private readonly letters: Mesh[] = [];
  private shadow: Shadow | null = null;
  private tall = false;

  constructor(readonly stop: Stop) {
    this.frame = frameOf(stop);
    this.group.applyMatrix4(this.frame);
    this.group.visible = false;
  }

  /** Loads the world once, however often it is asked for. */
  prepare(studio: Studio) {
    this.building ??= this.build(studio).catch((error) => {
      this.building = null;
      throw error;
    });
    return this.building;
  }

  private async build(studio: Studio) {
    const { scene: name, model } = this.stop;
    const [scenery, models] = await Promise.all([
      model ? studio.model(model) : null,
      Promise.all((extras[name] ?? []).map(studio.model)),
    ]);
    const pieces = models.map(makeMesh);
    if (scenery) await this.addScenery(studio, scenery, pieces);
    else if (name === "takeoff") this.addName(studio, pieces);

    this.group.traverse((object) => {
      const material = (object as Mesh).material as ShaderMaterial | undefined;
      if (material?.uniforms?.uLights) this.lamps.push(material);
    });
    studio.scene.add(this.group);
    const { camera, renderer, scene } = studio;
    // Without this extension the browser compiles on first use anyway.
    if (renderer.extensions.has("KHR_parallel_shader_compile")) {
      await renderer.compileAsync(this.group, camera, scene);
    }
    this.ready = true;
  }

  private addName(studio: Studio, letters: Mesh[]) {
    this.letters.push(...letters.map(upright));
    this.group.add(...letters);
    this.arrange(this.tall);
    this.shine(studio, letters, [], new Vector3(0, 0.6, 0), 7);
  }

  private async addScenery(studio: Studio, model: Model, pieces: Piece[]) {
    const { scene: name } = this.stop;
    const land = upright(makeMesh(model));
    const casters = [land];
    const add = (
      { group, live }: { group: Group; live: Living },
      to = this.group as Group | Mesh,
    ) => {
      to.add(group);
      this.living.push(live);
    };

    let map = null;
    if (name === "world") {
      map = await new TextureLoader().loadAsync(`${studio.base}land.webp`);
      map.colorSpace = "";
      map.generateMipmaps = false;
      map.minFilter = LinearFilter;
      add(routes(), land);
    }
    const sea = makeSea(model, map);
    this.group.add(land, sea);

    if (name === "france") add(barberPole(pieces[0], pieces[1]));
    if (name === "london") add(bigWheel(pieces[0]));
    if (name === "sousse") {
      const [body, head, left] = pieces;
      const right = left.clone();
      add(invoiceRobot(body, head, left, right));
      casters.push(body, head);
      for (const live of this.living) live(0, 0);
    }
    this.shine(
      studio,
      casters,
      [sea],
      new Vector3(0, name === "world" ? 0 : model.meta.R, 0),
      name === "world" ? 10.4 : 7.6,
    );
  }

  /** Sunlight and shadows, once everything stands where it belongs. */
  private shine(
    { renderer, shadowSize }: Studio,
    casters: Mesh[],
    others: Mesh[],
    centre: Vector3,
    radius: number,
  ) {
    this.group.updateMatrixWorld(true);
    const shadow = new Shadow(
      renderer,
      casters,
      shared.uSunDir.value,
      centre.applyMatrix4(this.group.matrixWorld),
      radius,
      shadowSize,
    );
    for (const mesh of [...casters, ...others]) {
      const { uniforms } = mesh.material as ShaderMaterial;
      uniforms.uShadow.value = shadow.texture;
      uniforms.uShadowMatrix.value = shadow.matrix;
      uniforms.uShadowOn.value = 1;
      uniforms.uShadowSize.value = shadowSize;
      uniforms.uModel?.value.copy(mesh.matrixWorld);
    }
    this.shadow = shadow;
  }

  arrange(tall: boolean) {
    this.tall = tall;
    this.letters.forEach((letter, i) =>
      letter.position.set(...words[i][tall ? "tall" : "wide"]),
    );
  }

  setLamps(value: number) {
    for (const { uniforms } of this.lamps) uniforms.uLights.value = value;
  }

  /** near: distance on the scroll to the middle of the stop. */
  update(near: number, time: number, dt: number) {
    const { scene, lights } = this.stop;
    if (this.grown < 1) {
      this.grown = Math.min(1, this.grown + dt / 1.1);
      this.group.scale.setScalar(Math.max(0.001, 1 - (1 - this.grown) ** 4));
    }
    // The windows of the name light up while the page opens.
    const [before, at] = lights;
    this.setLamps(
      scene === "takeoff"
        ? smooth(0.2, 3.2, time)
        : before + (at - before) * smooth(-0.32, 0.22, near),
    );
    for (const live of this.living) live(time, near);
    this.letters.forEach((letter, i) => {
      letter.position.y =
        words[i][this.tall ? "tall" : "wide"][1] +
        Math.sin(time * 0.7 + i * 1.7) * 0.05;
    });
  }

  /** Only the Earth turns, and its shadows with it. */
  turnTo(angle: number) {
    this.group.quaternion.setFromAxisAngle(UP, angle);
    this.group.updateMatrixWorld(true);
    for (const child of this.group.children) {
      const { uniforms } = (child as Mesh).material as ShaderMaterial;
      uniforms.uModel?.value.copy(child.matrixWorld);
    }
    this.shadow?.draw();
  }
}
