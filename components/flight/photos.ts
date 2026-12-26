import {
  BufferAttribute,
  BufferGeometry,
  type Camera,
  GLSL3,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  MathUtils,
  type Matrix4,
  Mesh,
  PerspectiveCamera,
  type Scene,
  ShaderMaterial,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";

import { shared } from "./materials";
import type { Triple } from "./route";

/** Sixteen views of the island: one for each hotel of the group. */
const views: [Triple, Triple, number][] = [
  [[2.4, 9.6, 4.6], [0, 8.5, -0.6], 40],
  [[-1.2, 8.75, 2.4], [0.6, 8.55, 0.2], 46],
  [[0.9, 9.4, 6.4], [0.2, 7.9, 2.6], 38],
  [[-4.6, 10.6, 3.2], [-0.4, 9.2, -1.4], 40],
  [[0, 9.2, 1.6], [0, 9.35, -1.4], 48],
  [[3.8, 9.2, 5.6], [2.4, 7.6, 3.6], 40],
  [[-3.4, 9.0, 5.2], [-1.6, 7.9, 3.0], 42],
  [[5.4, 11.2, 1.0], [2.6, 9.0, -1.4], 40],
  [[0, 12.4, 3.6], [0, 8.4, 0.4], 44],
  [[-2.6, 8.9, 3.6], [-0.4, 8.3, 0.8], 40],
  [[1.6, 8.7, 3.4], [0.3, 7.9, 3.0], 48],
  [[-6.2, 9.8, -1.6], [-2.6, 9.0, -1.4], 40],
  [[1.9, 10.7, 0.2], [2.4, 9.8, -1.8], 46],
  [[-0.6, 9.0, 4.6], [0.8, 8.1, 1.2], 38],
  [[4.4, 9.4, -5.2], [0.4, 8.6, -2.4], 42],
  [[-3.2, 11.6, 5.4], [-0.6, 8.6, 0], 36],
];
const COLUMNS = 4;

/** The Media Center: photos leave the hotels one by one and find their place on one wall. */
export class Photos {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly atlas: WebGLRenderTarget;
  private readonly spot = new InstancedBufferAttribute(
    new Float32Array(16 * 4),
    4,
  );
  private readonly face = new InstancedBufferAttribute(
    new Float32Array(16 * 3),
    3,
  );
  private readonly from: Vector3[];
  private wall: Vector3[] = [];
  private look = new Vector3();

  private taken = 0;

  constructor(private readonly frame: Matrix4) {
    this.atlas = new WebGLRenderTarget(1024, 768, {
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      samples: 4,
    });

    this.from = views.map((_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return this.at(
        Math.cos(a) * 2.7,
        9.9 + (i % 3) * 0.3,
        -1.5 + Math.sin(a) * 1.3,
      );
    });
    this.arrange(false);

    // a thin card: front, and a pale edge around the picture
    const base = new BufferGeometry();
    base.setAttribute(
      "position",
      new BufferAttribute(
        new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]),
        3,
      ),
    );
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute("position", base.attributes.position);
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.setAttribute("aSpot", this.spot);
    geometry.setAttribute("aFace", this.face);
    geometry.instanceCount = 16;
    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        glslVersion: GLSL3,
        side: 2,
        transparent: true,
        uniforms: { ...shared, uAtlas: { value: this.atlas.texture } },
        vertexShader: /* glsl */ `
          in vec4 aSpot;
          in vec3 aFace;
          out vec2 vUv;
          flat out float vId;
          out float vShow;
          void main() {
            vec3 z = normalize(aFace), x = normalize(cross(vec3(0.0, 1.0, 0.0), z)), y = cross(z, x);
            vUv = position.xy;
            vId = float(gl_InstanceID);
            vShow = aSpot.w;
            vec3 p = aSpot.xyz + (x * position.x * 0.80 + y * position.y * 0.61) * aSpot.w;
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision highp float;
          uniform sampler2D uAtlas;
          in vec2 vUv;
          flat in float vId;
          in float vShow;
          out vec4 outColor;
          void main() {
            vec2 size = vec2(0.80, 0.61), q = abs(vUv) * size - size + 0.07;
            float edge = length(max(q, 0.0)) - 0.07;
            float aa = fwidth(edge);
            float a = 1.0 - smoothstep(-aa, aa, edge);
            if (a < 0.01) discard;
            vec2 inner = vUv * size / (size - 0.055);
            vec2 cell = vec2(mod(vId, 4.0), floor(vId / 4.0));
            vec3 picture = texture(uAtlas, (cell + clamp(inner * 0.5 + 0.5, 0.01, 0.99)) / 4.0).rgb * 1.2;
            vec2 e = step(abs(inner), vec2(1.0));
            vec3 c = mix(vec3(1.05, 0.97, 0.90), picture, e.x * e.y);
            outColor = vec4(c, a);
          }
        `,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }

  get complete() {
    return this.taken === views.length;
  }

  /** Takes the next picture. One at a time, so that no frame has to wait. */
  take(renderer: WebGLRenderer, scene: Scene) {
    const [eye, look, fov] = views[this.taken];
    const lens = new PerspectiveCamera(fov, 4 / 3, 0.05, 900);
    lens.position.set(...eye).applyMatrix4(this.frame);
    lens.lookAt(new Vector3(...look).applyMatrix4(this.frame));
    lens.updateMatrixWorld(true);
    const column = this.taken % COLUMNS;
    const row = Math.floor(this.taken / COLUMNS);
    this.atlas.viewport.set(column * 256, row * 192, 256, 192);
    this.atlas.scissor.copy(this.atlas.viewport);
    this.atlas.scissorTest = true;
    renderer.setRenderTarget(this.atlas);
    renderer.clear();
    renderer.render(scene, lens);
    renderer.setRenderTarget(null);
    this.taken += 1;
  }

  private at(x: number, y: number, z: number) {
    return new Vector3(x, y, z).applyMatrix4(this.frame);
  }

  /** Where the wall of photos stands, on wide and on upright screens. */
  arrange(tall: boolean) {
    this.wall = views.map((_, i) => {
      const column = (i % COLUMNS) - 1.5;
      const row = Math.floor(i / COLUMNS);
      return tall
        ? this.at(
            column * 1.62,
            15.4 - row * 1.26,
            -1.2 + Math.abs(column) * 0.12,
          )
        : this.at(
            0.2 + column * 1.72,
            16.0 - row * 1.34,
            -2.6 + Math.abs(column) * 0.16,
          );
    });
    this.look = this.at(tall ? 0 : -1.4, 12.8, 14);
  }

  /** part: 0 = still in the hotels, 1 = all on the wall. */
  update(part: number, leave: number, time: number, camera: Camera) {
    this.mesh.visible = part > 0.001 && leave < 0.999;
    if (!this.mesh.visible) return;
    const eye = new Vector3().setFromMatrixPosition(camera.matrixWorld);
    for (let i = 0; i < 16; i += 1) {
      const start = ((i * 7) % 16) / 16;
      const t = MathUtils.clamp((part * 1.7 - start * 0.7) / 1, 0, 1);
      const e = 1 - (1 - t) ** 3;
      const away = MathUtils.clamp(leave * 1.6 - (i / 16) * 0.6, 0, 1) ** 2;
      const point = this.from[i].clone().lerp(this.wall[i], e);
      point.y +=
        Math.sin(Math.PI * t) * 1.3 +
        Math.sin(time * 0.9 + i * 1.3) * 0.045 +
        away * 9;
      const spin = (1 - e) * 5 + Math.sin(time * 0.6 + i) * 0.05;
      const face = eye
        .clone()
        .lerp(this.look, 0.35)
        .sub(point)
        .applyAxisAngle(new Vector3(0, 1, 0), spin);
      this.spot.setXYZW(
        i,
        point.x,
        point.y,
        point.z,
        MathUtils.smoothstep(t, 0.02, 0.4) * (1 - away),
      );
      this.face.setXYZ(i, face.x, face.y, face.z);
    }
    this.spot.needsUpdate = true;
    this.face.needsUpdate = true;
  }
}
