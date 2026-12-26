import {
  Group,
  type Matrix4,
  Matrix4 as Matrix,
  type Mesh,
  type PerspectiveCamera,
  Quaternion,
  Vector3,
} from "three";

import { damp } from "./ease";
import { Trail } from "./trail";

const UP = new Vector3(0, 1, 0);
const NOSE = new Vector3(1, 0, 0);

/** The two engines, where the white lines start. */
const engines = [-0.4, 0.4].map((side) => new Vector3(-0.35, -0.17, side));

export type Circle = [
  width: number,
  depth: number,
  height: number,
  speed: number,
];

/** Where the plane flies when it leads the way: to the right and up from the middle. */
export type Lead = { ahead: number; right: number; up: number };

/** The plane circles a world, or flies ahead of the visitor. */
export class Plane {
  readonly group = new Group();
  readonly trails = engines.map(() => new Trail());
  private bank = 0;

  constructor(model: Mesh) {
    this.group.add(model);
  }

  update(
    {
      circle,
      frame,
      leading,
      lead,
      size,
    }: {
      circle: Circle;
      frame: Matrix4;
      leading: number;
      lead: Lead;
      size: number;
    },
    camera: PerspectiveCamera,
    time: number,
    dt: number,
  ) {
    const [width, depth, height, speed] = circle;
    const angle = time * speed + 2.2;
    const spot = new Vector3(
      Math.cos(angle) * width,
      height + Math.sin(angle + 0.8) * 0.75,
      Math.sin(angle) * depth,
    ).applyMatrix4(frame);
    const heading = new Vector3(
      -Math.sin(angle) * width * speed,
      Math.cos(angle + 0.8) * 0.75 * Math.abs(speed),
      Math.cos(angle) * depth * speed,
    ).transformDirection(frame);

    const forward = camera.getWorldDirection(new Vector3());
    const right = new Vector3().crossVectors(forward, camera.up).normalize();
    const front = camera.position
      .clone()
      .addScaledVector(forward, lead.ahead)
      .addScaledVector(right, lead.right + Math.sin(time * 0.5) * 0.7)
      .addScaledVector(camera.up, lead.up + Math.sin(time * 0.8) * 0.12);
    spot.lerp(front, leading);
    heading.lerp(forward.addScaledVector(right, 0.12), leading).normalize();

    const lean =
      Math.sign(speed) * -0.42 * (1 - leading) +
      Math.sin(time * 0.5) * 0.12 * leading;
    this.bank = damp(this.bank, lean, 3, dt);
    const side = new Vector3().crossVectors(heading, UP).normalize();
    const up = new Vector3().crossVectors(side, heading);
    this.group.position.copy(spot);
    this.group.quaternion
      .setFromRotationMatrix(new Matrix().makeBasis(heading, up, side))
      .multiply(new Quaternion().setFromAxisAngle(NOSE, this.bank));
    this.group.scale.setScalar(size);
    this.group.updateMatrixWorld(true);
    this.trails.forEach((trail, i) =>
      trail.update(engines[i].clone().applyMatrix4(this.group.matrixWorld), dt),
    );
  }

  /** After a jump, the white lines start again. */
  clear() {
    for (const trail of this.trails) trail.clear();
  }

  show(visible: boolean) {
    this.group.visible = visible;
    for (const { mesh } of this.trails) mesh.visible = visible;
  }
}
