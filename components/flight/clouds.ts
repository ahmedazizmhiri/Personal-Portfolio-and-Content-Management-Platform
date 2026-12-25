import {
  type Camera,
  Color,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type Texture,
  TextureLoader,
  Vector3,
  Vector4,
} from "three";

import { skyChunk } from "./glsl";
import { shared } from "./materials";

/** kind: which of the eight pictures. */
export type Cloud = {
  x: number;
  y: number;
  z: number;
  width: number;
  kind: number;
  flip: number;
  turn: number;
};

/** The part of each picture that holds the cloud: left, bottom, right, top. */
const crops = [
  [0.191, 0.201, 0.859, 0.734],
  [0.205, 0.209, 0.855, 0.697],
  [0.025, 0.26, 0.963, 0.613],
  [0.025, 0.264, 0.949, 0.641],
  [0.043, 0.309, 0.91, 0.703],
  [0.102, 0.201, 0.855, 0.734],
  [0.021, 0.246, 0.961, 0.621],
  [0.125, 0.281, 0.934, 0.721],
].map((crop) => new Vector4(...crop));

const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Clouds that are lit from the real side of the sun. The low ones form an endless sea around the camera. */
export class Clouds {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly clouds: Cloud[] = [];
  private readonly placed: InstancedBufferAttribute;
  private readonly look: InstancedBufferAttribute;
  private readonly order: {
    index: number;
    depth: number;
    x: number;
    z: number;
  }[] = [];
  private readonly eye = new Vector3();
  private readonly ahead = new Vector3();
  static readonly span = 760;

  get uShade() {
    return this.mesh.material.uniforms.uShade.value as Color;
  }

  get uUnder() {
    return this.mesh.material.uniforms.uUnder.value as Color;
  }

  static async load(base: string) {
    const loader = new TextureLoader();
    const [a, b] = await Promise.all([
      loader.loadAsync(`${base}clouds-a.webp`),
      loader.loadAsync(`${base}clouds-b.webp`),
    ]);
    for (const texture of [a, b]) {
      texture.colorSpace = "";
      texture.anisotropy = 4;
      texture.premultiplyAlpha = false;
    }
    return new Clouds(a, b);
  }

  private constructor(a: Texture, b: Texture, amount = 250) {
    const next = random(4021);
    const { span } = Clouds;
    for (let i = 0; i < amount; i += 1) {
      const deep = i / amount;
      this.clouds.push({
        x: (next() - 0.5) * span,
        z: (next() - 0.5) * span,
        y: -46 - next() * 16 + 10 * deep,
        width: 74 + next() * 74,
        kind: [0, 1, 2, 3, 5, 6, 2, 3][Math.floor(next() * 8)],
        flip: next() < 0.5 ? -1 : 1,
        turn: (next() - 0.5) * 0.16,
      });
    }
    const quad = new PlaneGeometry(1, 1);
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(quad.index);
    geometry.setAttribute("position", quad.attributes.position);
    geometry.setAttribute("uv", quad.attributes.uv);
    this.placed = new InstancedBufferAttribute(new Float32Array(400 * 4), 4);
    this.look = new InstancedBufferAttribute(new Float32Array(400 * 3), 3);
    geometry.setAttribute("aPlace", this.placed);
    geometry.setAttribute("aLook", this.look);
    const material = new ShaderMaterial({
      glslVersion: GLSL3,
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      uniforms: {
        ...shared,
        uCrop: { value: crops },
        uA: { value: a },
        uB: { value: b },
        uShade: { value: new Color("#5b42c0") },
        uUnder: { value: new Color("#c2508c") },
      },
      vertexShader: /* glsl */ `
        in vec4 aPlace;
        in vec3 aLook;
        uniform vec3 uSunDir;
        uniform float uTime;
        uniform vec4 uCrop[8];
        out vec2 vUv;
        out vec2 vTile;
        out vec3 vWorld;
        out vec3 vTowards;
        out float vNear;
        out float vFlip;
        void main() {
          vec3 centre = aPlace.xyz, z = normalize(cameraPosition - centre), x = normalize(cross(vec3(0.0, 1.0, 0.0), z)), y = cross(z, x);
          float c = cos(aLook.z), s = sin(aLook.z);
          vec4 crop = uCrop[int(aLook.x + 0.5)];
          vUv = mix(crop.xy, crop.zw, position.xy + 0.5);
          vec2 q = vUv - 0.5;
          q.x *= aLook.y;
          q = mat2(c, s, -s, c) * q;
          q.y *= 0.86;
          vWorld = centre + (x * q.x + y * q.y) * aPlace.w;
          vFlip = aLook.y;
          vTile = vec2(mod(aLook.x, 4.0), 1.0 - floor(aLook.x / 4.0));
          vTowards = vec3(dot(uSunDir, x) * aLook.y, dot(uSunDir, y), dot(uSunDir, z));
          vNear = length(cameraPosition - vWorld) / aPlace.w;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        ${skyChunk}
        uniform sampler2D uA, uB;
        uniform vec3 uShade, uUnder;
        uniform float uSunPower, uFog, uTime;
        in vec2 vUv;
        in vec2 vTile;
        in vec3 vWorld;
        in vec3 vTowards;
        in float vNear;
        in float vFlip;
        out vec4 outColor;
        void main() {
          vec2 uv = (vTile + clamp(vUv, 0.004, 0.996)) * vec2(0.25, 0.5);
          vec4 a = texture(uA, uv);
          if (a.a < 0.004) discard;
          vec3 b = texture(uB, uv).rgb;
          vec3 l = normalize(vTowards), w = l * l;
          float sun = w.x * (l.x > 0.0 ? a.r : a.g) + w.y * (l.y > 0.0 ? a.b : b.r) + w.z * (l.z > 0.0 ? b.g : b.b);
          float lining = max(-l.z, 0.0);
          sun += lining * pow(1.0 - a.a, 1.5) * 1.6;
          vec3 v = normalize(vWorld - cameraPosition);
          vec3 c = uSunTint * uSunPower * sun * 1.02 + mix(uUnder * 0.34, uShade * 0.62, clamp(a.b * 1.25 - b.r * 0.25, 0.0, 1.0)) * (0.55 + 0.75 * b.g);
          float dist = length(vWorld - cameraPosition), far = 1.0 - exp(-pow(dist * uFog * 2.1, 2.0));
          vec3 haze = skyColor(normalize(vec3(v.x, max(v.y, 0.0) * 0.5 + 0.012, v.z)));
          c = mix(c, haze, far);
          float alpha = a.a * smoothstep(0.10, 0.42, vNear) * (1.0 - smoothstep(330.0, 372.0, dist) );
          outColor = vec4(c * alpha, alpha);
        }
      `,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.order = this.clouds.map((_, index) => ({
      index,
      depth: 0,
      x: 0,
      z: 0,
    }));
  }

  /** Clouds at chosen places, for example between two worlds. */
  add(clouds: Cloud[]) {
    for (const cloud of clouds) {
      this.order.push({ index: this.clouds.length, depth: 0, x: 0, z: 0 });
      this.clouds.push(cloud);
    }
  }

  update(camera: Camera, time: number) {
    const { span } = Clouds;
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    camera.getWorldDirection(this.ahead);
    const half = span / 2;
    for (const item of this.order) {
      const cloud = this.clouds[item.index];
      let { x, z } = cloud;
      if (item.index < 250) {
        x =
          ((((x + time * 1.1 - this.eye.x) % span) + span + half) % span) -
          half +
          this.eye.x;
        z =
          ((((z - this.eye.z) % span) + span + half) % span) -
          half +
          this.eye.z;
      }
      item.x = x;
      item.z = z;
      item.depth =
        (x - this.eye.x) * this.ahead.x +
        (cloud.y - this.eye.y) * this.ahead.y +
        (z - this.eye.z) * this.ahead.z;
    }
    this.order.sort((left, right) => right.depth - left.depth);
    let count = 0;
    for (const { index, depth, x, z } of this.order) {
      const cloud = this.clouds[index];
      if (depth < -cloud.width * 0.2 || count >= 400) continue;
      this.placed.setXYZW(
        count,
        x,
        cloud.y + Math.sin(time * 0.12 + index) * 0.02 * cloud.width,
        z,
        cloud.width,
      );
      this.look.setXYZ(count, cloud.kind, cloud.flip, cloud.turn);
      count += 1;
    }
    this.placed.needsUpdate = true;
    this.look.needsUpdate = true;
    this.mesh.geometry.instanceCount = count;
  }
}
