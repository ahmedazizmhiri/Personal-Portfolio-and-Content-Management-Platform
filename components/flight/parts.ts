import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  type DataTexture,
  DoubleSide,
  GLSL3,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LineSegments,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  Vector3,
} from "three";

import type { Model } from "./format";
import { coastTexture, seaMaterial, shared, worldMaterial } from "./materials";

/** Something that moves. near: distance on the scroll to the middle of its stop. */
export type Living = (time: number, near: number) => void;

const RADIUS = 8;

/** The models have z up. This turns them the way the scene is built. */
export const upright = <T extends Mesh | Group>(object: T) => {
  object.rotation.x = -Math.PI / 2;
  return object;
};

export const makeMesh = ({ geometry, meta }: Model) => {
  const mesh = new Mesh(geometry, worldMaterial(meta));
  mesh.frustumCulled = false;
  return mesh;
};

export const makeSea = ({ meta }: Model, globe: Texture | null = null) => {
  const mesh = new Mesh(
    new SphereGeometry(meta.R, 160, 100),
    seaMaterial(
      coastTexture(meta.coast.length ? meta.coast : [5]) as DataTexture,
      meta.R,
      globe,
    ),
  );
  return upright(mesh);
};

/** Puts something on the planet, at a point of the flat plan it was drawn on. */
const standOn = (
  object: Mesh | Group,
  x: number,
  y: number,
  z: number,
  turn = 0,
) => {
  const reach = Math.hypot(x, y);
  const angle = reach / RADIUS;
  const k = reach > 1e-6 ? Math.sin(angle) / reach : 1 / RADIUS;
  const up = new Vector3(x * k, y * k, Math.cos(angle));
  const east = new Vector3(1, 0, 0).addScaledVector(up, -up.x).normalize();
  const north = new Vector3().crossVectors(up, east);
  object.position.copy(up).multiplyScalar(RADIUS + z);
  object.quaternion
    .setFromRotationMatrix(new Matrix4().makeBasis(east, north, up))
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), turn));
  return object;
};

const GROUND = 0.2;

/** France: the pole of the barbershop turns. */
export function barberPole(pole: Mesh, frame: Mesh) {
  const group = new Group();
  const stand = new Group();
  stand.add(pole, frame);
  standOn(stand, -0.2, 0.24, GROUND + 0.03);
  stand.scale.setScalar(0.92);
  group.add(stand);
  const live: Living = (time) => {
    pole.rotation.z = -time * 1.6;
  };
  return { group: upright(group), live };
}

/** London: the big wheel turns, and it rains until the agency's sun comes on. */
export function bigWheel(wheel: Mesh) {
  const group = new Group();
  const axis = new Group();
  standOn(axis, 3.1, 0.53, GROUND + 1.78);
  axis.add(wheel);
  group.add(axis);

  const drops = 900;
  const spots = new Float32Array(drops * 2 * 4);
  for (let i = 0; i < drops; i += 1) {
    const reach = Math.sqrt(Math.random()) * 6.4;
    const angle = Math.random() * Math.PI * 2;
    const seed = Math.random();
    for (let end = 0; end < 2; end += 1)
      spots.set(
        [Math.cos(angle) * reach, Math.sin(angle) * reach, seed, end],
        (i * 2 + end) * 4,
      );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(drops * 2 * 3), 3),
  );
  geometry.setAttribute("aDrop", new BufferAttribute(spots, 4));
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: shared.uTime, uRain: { value: 1 } },
    vertexShader: /* glsl */ `
      in vec4 aDrop;
      uniform float uTime;
      out float vA;
      void main() {
        float t = fract(aDrop.z * 7.3 + uTime * (0.85 + aDrop.z * 0.3));
        float z = 15.5 - t * 7.4;
        vec3 p = vec3(aDrop.xy + vec2(0.05, 0.0) * z, z + aDrop.w * 0.34);
        vA = aDrop.w * 0.6 + 0.2;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      in float vA;
      uniform float uRain;
      out vec4 o;
      void main() {
        o = vec4(vec3(0.62, 0.70, 1.0) * vA * 0.42 * uRain, 1.0);
      }
    `,
  });
  const rain = new LineSegments(geometry, material);
  rain.frustumCulled = false;
  rain.renderOrder = 7;
  group.add(rain);
  const live: Living = (time, near) => {
    wheel.rotation.y = time * 0.12;
    // it stops when the sun of the agency comes on
    const wet =
      Math.min(1, Math.max(0, (near + 1) / 0.3)) *
      (1 - Math.min(1, Math.max(0, (near + 0.05) / 0.3)));
    material.uniforms.uRain.value = wet;
    rain.visible = wet > 0.01;
  };
  return { group: upright(group), live };
}

const SHEETS = 16;

/** Sousse: papers travel around the belt, and the robot checks each of them. */
export function invoiceRobot(body: Mesh, head: Mesh, left: Mesh, right: Mesh) {
  const group = new Group();
  const robot = new Group();
  robot.add(body, head, left, right);
  head.position.set(0, 0, 1.34);
  left.position.set(-0.56, 0, 0.98);
  right.position.set(0.56, 0, 0.98);
  standOn(robot, 0, -1.02, GROUND + 0.02);
  robot.scale.setScalar(1.16);
  group.add(robot);

  const quad = new PlaneGeometry(0.21, 0.28);
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(quad.index);
  geometry.setAttribute("position", quad.attributes.position);
  geometry.setAttribute("uv", quad.attributes.uv);
  geometry.instanceCount = SHEETS;
  const state = new InstancedBufferAttribute(new Float32Array(SHEETS * 2), 2);
  for (let column = 0; column < 4; column += 1)
    geometry.setAttribute(
      `aM${column}`,
      new InstancedBufferAttribute(new Float32Array(SHEETS * 4), 4),
    );
  geometry.setAttribute("aState", state);
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    side: DoubleSide,
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      in vec4 aM0;
      in vec4 aM1;
      in vec4 aM2;
      in vec4 aM3;
      in vec2 aState;
      out vec2 vUv;
      out vec2 vState;
      void main() {
        vUv = uv;
        vState = aState;
        gl_Position = projectionMatrix * modelViewMatrix * mat4(aM0, aM1, aM2, aM3) * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uSunTint;
      uniform float uSunPower, uSkyPower;
      in vec2 vUv;
      in vec2 vState;
      out vec4 o;
      float seg(vec2 p, vec2 a, vec2 b) {
        vec2 q = p - a, d = b - a;
        return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0));
      }
      void main() {
        vec3 paper = vec3(1.0, 0.97, 0.90), ink = vec3(0.35, 0.42, 0.72);
        float row = fract(vUv.y * 9.0), line = step(0.30, row) * step(row, 0.52) * step(0.14, vUv.x) * step(vUv.x, 0.62 + 0.24 * fract(floor(vUv.y * 9.0) * 0.37)) * step(0.12, vUv.y) * step(vUv.y, 0.78);
        vec3 c = mix(paper, ink, line * 0.75);
        c = mix(c, vec3(1.0, 0.44, 0.32), step(0.84, vUv.y) * step(vUv.y, 0.93) * step(0.14, vUv.x) * step(vUv.x, 0.5));
        c *= 0.34 + uSunTint * uSunPower * 0.10 + uSkyPower * 0.42;
        vec2 p = (vUv - vec2(0.68, 0.24)) * vec2(0.75, 1.0);
        float ok = vState.x, bad = vState.y, disc = 1.0 - smoothstep(0.15, 0.165, length(p)), mark = 1.0 - smoothstep(0.018, 0.028, mix(min(seg(p, vec2(-0.07, 0.0), vec2(-0.02, -0.05)), seg(p, vec2(-0.02, -0.05), vec2(0.08, 0.06))), min(seg(p, vec2(0.0, 0.07), vec2(0.0, -0.01)), length(p - vec2(0.0, -0.065))), bad));
        vec3 seal = mix(vec3(0.05, 0.75, 0.62), vec3(1.0, 0.30, 0.22), bad);
        c = mix(c, mix(seal, vec3(1.0), mark) * 1.35, disc * ok);
        o = vec4(c, 1.0);
      }
    `,
  });
  const papers = new Mesh(geometry, material);
  papers.frustumCulled = false;
  group.add(papers);

  const holder = new Group();
  const matrix = new Matrix4();
  const live: Living = (time) => {
    head.rotation.z = Math.sin(time * 0.9) * 0.34;
    head.position.z = 1.34 + Math.sin(time * 1.8) * 0.012;
    const beat = Math.max(0, Math.sin(time * 1.55)) ** 3;
    left.rotation.x = -0.25 - beat * 0.5;
    left.rotation.z = 0.35;
    right.rotation.x =
      -0.25 - Math.max(0, Math.sin(time * 1.55 + Math.PI)) ** 3 * 0.5;
    right.rotation.z = -0.35;
    for (let i = 0; i < SHEETS; i += 1) {
      const t = (i / SHEETS + time * 0.022) % 1;
      const a = t * Math.PI * 2;
      const [x, y] = [1.72 * Math.cos(a), -1.05 + 1.02 * Math.sin(a)];
      standOn(
        holder,
        x,
        y,
        GROUND + 0.372 + 0.004 * (i % 3),
        Math.atan2(1.02 * Math.cos(a), -1.72 * Math.sin(a)) - Math.PI / 2,
      );
      holder.updateMatrix();
      matrix.copy(holder.matrix);
      for (let column = 0; column < 4; column += 1)
        (
          geometry.attributes[`aM${column}`] as InstancedBufferAttribute
        ).setXYZW(
          i,
          ...(matrix.elements.slice(column * 4, column * 4 + 4) as [
            number,
            number,
            number,
            number,
          ]),
        );
      // the robot looks at the front of the belt: papers come from the right and leave checked
      const seen = Math.min(
        1,
        Math.max(0, (1 - ((t - 0.75 + 1) % 1) - 0.5) * 30),
      );
      state.setXY(i, seen, i % 8 === 5 ? 1 : 0);
    }
    for (let column = 0; column < 4; column += 1)
      geometry.attributes[`aM${column}`].needsUpdate = true;
    state.needsUpdate = true;
  };
  return { group: upright(group), live };
}

/** Earth: dashed lines go out from Tunisia to the places still to see. */
const homes: [number, number] = [9.8, 36.2];
const goals: [number, number][] = [
  [2.3, 48.4],
  [12.2, 43.9],
  [23, 38.4],
  [35.5, 39],
  [31, 29],
  [54.6, 24.4],
  [78, 27],
  [101.5, 17],
  [116, 40],
  [138, 36],
  [147, -32],
  [46.6, -19],
  [36.5, -3.4],
  [-45.5, -21],
  [-92.5, 19],
  [-75.5, 41.4],
  [-119.5, 38.2],
];

export function routes() {
  const group = new Group();
  const at = ([longitude, latitude]: [number, number]) => {
    const [a, b] = [(longitude * Math.PI) / 180, (latitude * Math.PI) / 180];
    return new Vector3(
      Math.cos(b) * Math.sin(a),
      -Math.cos(b) * Math.cos(a),
      Math.sin(b),
    );
  };
  const position: number[] = [];
  const line: number[] = [];
  const index: number[] = [];
  goals.forEach((goal, n) => {
    const [from, to] = [at(homes), at(goal)];
    const angle = from.angleTo(to);
    const steps = 48;
    const base = position.length / 3;
    const side = new Vector3().crossVectors(from, to).normalize();
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const point = from
        .clone()
        .multiplyScalar(Math.sin((1 - t) * angle))
        .addScaledVector(to, Math.sin(t * angle))
        .divideScalar(Math.sin(angle));
      point.multiplyScalar(
        RADIUS + 0.2 + Math.sin(Math.PI * t) * (0.5 + angle * 0.95),
      );
      for (const s of [-1, 1]) {
        const p = point.clone().addScaledVector(side, s * 0.035);
        position.push(p.x, p.y, p.z);
        line.push(t, angle, n / goals.length);
      }
      if (i < steps)
        index.push(
          base + i * 2,
          base + i * 2 + 1,
          base + i * 2 + 2,
          base + i * 2 + 1,
          base + i * 2 + 3,
          base + i * 2 + 2,
        );
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(position), 3),
  );
  geometry.setAttribute(
    "aLine",
    new BufferAttribute(new Float32Array(line), 3),
  );
  geometry.setIndex(index);
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    side: DoubleSide,
    transparent: true,
    uniforms: { uTime: shared.uTime, uDrawn: { value: 0 } },
    vertexShader:
      "in vec3 aLine; out vec3 vLine; void main(){ vLine = aLine; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      precision highp float;
      in vec3 vLine;
      uniform float uTime, uDrawn;
      out vec4 o;
      void main() {
        float reach = clamp(uDrawn * 2.0 - vLine.z, 0.0, 1.0), dash = smoothstep(0.42, 0.5, abs(fract(vLine.x * vLine.y * 9.0 - uTime * 0.25) - 0.5) * 2.0 - 0.1);
        if (vLine.x > reach || dash < 0.05) discard;
        float head = smoothstep(0.05, 0.0, reach - vLine.x) * step(reach, 0.999);
        o = vec4(vec3(1.35, 1.12, 0.86) + head * 1.5, dash * 0.95);
      }
    `,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  group.add(mesh);
  const live: Living = (_, near) => {
    material.uniforms.uDrawn.value = Math.min(
      1,
      Math.max(0, (near + 0.35) / 0.8),
    );
  };
  return { group, live };
}
