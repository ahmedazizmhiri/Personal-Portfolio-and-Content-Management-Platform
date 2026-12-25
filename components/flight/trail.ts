import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  GLSL3,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three";

import { shared } from "./materials";

const LENGTH = 90;
const STEP = 0.032;

/** The two white lines a plane leaves behind. */
export class Trail {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly points: Vector3[] = [];
  private readonly spots = new Float32Array(LENGTH * 2 * 3);
  private readonly sides = new Float32Array(LENGTH * 2 * 4);
  private clock = 0;
  private readonly previous = new Vector3();

  constructor(private readonly width = 0.075) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(this.spots, 3));
    geometry.setAttribute("aSide", new BufferAttribute(this.sides, 4));
    const index: number[] = [];
    for (let i = 0; i < LENGTH - 1; i += 1)
      index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    geometry.setIndex(index);
    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        glslVersion: GLSL3,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: { ...shared, uWidth: { value: width } },
        vertexShader: /* glsl */ `
          in vec4 aSide;
          uniform float uWidth;
          out float vAge;
          out float vSide;
          void main() {
            vAge = abs(aSide.w);
            vSide = sign(aSide.w + 1e-5);
            vec3 v = normalize(cameraPosition - position), s = cross(normalize(aSide.xyz), v);
            s /= max(length(s), 0.001);
            gl_Position = projectionMatrix * viewMatrix * vec4(position + s * vSide * uWidth * (0.35 + 2.6 * vAge), 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision highp float;
          uniform vec3 uSunTint;
          uniform float uSunPower;
          in float vAge;
          in float vSide;
          out vec4 outColor;
          void main() {
            float age = clamp(vAge, 0.0, 1.0), a = (1.0 - smoothstep(0.25, 1.0, abs(vSide))) * pow(1.0 - age, 1.6) * smoothstep(0.0, 0.06, age) * 0.7;
            outColor = vec4(mix(vec3(1.0), uSunTint, 0.35) * (0.55 + uSunPower * 0.35), a);
          }
        `,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
  }

  /** After a jump, the line starts again. */
  clear() {
    this.points.length = 0;
  }

  update(head: Vector3, dt: number) {
    const { points } = this;
    if (points.length === 0 || points[0].distanceTo(head) > 14) {
      points.length = 0;
      for (let i = 0; i < LENGTH; i += 1) points.push(head.clone());
    }
    this.clock += dt;
    // Slow frames get the points in between as well, so the line never breaks.
    const before0 = this.previous.copy(points[0]);
    const steps = Math.floor(this.clock / STEP);
    this.clock -= steps * STEP;
    for (let i = 1; i <= steps; i += 1) {
      const last = points.pop() as Vector3;
      points.splice(1, 0, last.lerpVectors(before0, head, i / (steps + 1)));
    }
    points[0].copy(head);
    for (let i = 0; i < LENGTH; i += 1) {
      const point = points[i];
      const next = points[Math.min(i + 1, LENGTH - 1)];
      const before = points[Math.max(i - 1, 0)];
      const age = Math.max(i / (LENGTH - 1), 0.0001);
      for (let side = 0; side < 2; side += 1) {
        const at = i * 2 + side;
        this.spots.set([point.x, point.y, point.z], at * 3);
        this.sides.set(
          [
            before.x - next.x,
            before.y - next.y,
            before.z - next.z + 1e-6,
            side ? age : -age,
          ],
          at * 4,
        );
      }
    }
    const { position, aSide } = this.mesh.geometry.attributes;
    position.needsUpdate = true;
    aSide.needsUpdate = true;
  }
}
