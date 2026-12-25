import {
  BackSide,
  Color,
  DataTexture,
  DoubleSide,
  FloatType,
  GLSL3,
  LinearFilter,
  Matrix4,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  type Texture,
  Vector3,
} from "three";

import type { WorldMeta } from "./format";
import { shadowChunk, skyChunk } from "./glsl";

/** Values that the whole scene shares. Changing one here changes it everywhere. */
export const shared = {
  uTime: { value: 0 },
  uSunDir: { value: new Vector3(-0.86, 0.25, 0.2).normalize() },
  uSunTint: { value: new Color("#ffb066") },
  uSunPower: { value: 2.3 },
  uSunGlow: { value: 1 },
  uSkyPower: { value: 0.82 },
  uSky: {
    value: (
      [
        ["#54307f", 0.75],
        ["#ffa573", 1.12],
        ["#ff7382", 1.0],
        ["#9a4cc6", 0.8],
        ["#241f86", 0.7],
      ] as const
    ).map(([c, power]) => new Color(c).multiplyScalar(power)),
  },
  uFog: { value: 0.0016 },
  uStars: { value: 1 },
};

export const worldMaterial = (meta: WorldMeta) =>
  new ShaderMaterial({
    glslVersion: GLSL3,
    side: DoubleSide,
    uniforms: {
      ...shared,
      uLo: { value: new Vector3(...meta.lo) },
      uSize: { value: meta.size },
      uRange: { value: [meta.gi, meta.lamp] },
      uLights: { value: 1 },
      uWind: { value: 1 },
      uShadow: { value: null },
      uShadowMatrix: { value: new Matrix4() },
      uShadowOn: { value: 0 },
      uShadowSize: { value: 2048 },
    },
    vertexShader: /* glsl */ `
      in vec4 aPos;
      in vec4 aNor;
      in vec4 aCol;
      in vec4 aGi;
      in vec4 aLamp;
      uniform vec3 uLo;
      uniform float uSize;
      uniform float uTime;
      uniform float uWind;
      uniform float uRange[2];
      out vec3 vWorld;
      out vec3 vNormal;
      out vec3 vColor;
      out vec3 vGi;
      out vec3 vLamp;
      out vec4 vSurface;
      void main() {
        vec3 p = uLo + aPos.xyz * uSize;
        float w = aPos.w;
        if (w > 0.0) {
          float t = uTime * 1.25 + p.x * 0.9 + p.y * 0.7;
          vec2 gust = vec2(sin(t) + 0.45 * sin(t * 2.3 + 1.0), cos(t * 0.8 + 2.0) + 0.4 * sin(t * 1.9));
          p.xy += gust * w * 0.020 * uWind;
          p.z += sin(t * 2.1 + p.y * 9.0) * w * 0.012 * uWind;
        }
        vec4 world = modelMatrix * vec4(p, 1.0);
        vWorld = world.xyz;
        vNormal = normalize(mat3(modelMatrix) * aNor.xyz);
        vColor = aCol.rgb * aCol.rgb * (aCol.rgb * 0.305306011 + 0.682171111) + aCol.rgb * 0.012522878;
        vGi = aGi.rgb * aGi.rgb * uRange[0];
        vLamp = aLamp.rgb * aLamp.rgb * uRange[1];
        vSurface = vec4(aCol.a, aGi.a * 6.0, w, aLamp.a);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${skyChunk}
      ${shadowChunk}
      uniform float uSunPower;
      uniform float uSkyPower;
      uniform float uLights;
      uniform float uFog;
      uniform float uTime;
      in vec3 vWorld;
      in vec3 vNormal;
      in vec3 vColor;
      in vec3 vGi;
      in vec3 vLamp;
      in vec4 vSurface;
      out vec4 outColor;
      void main() {
        vec3 v = normalize(cameraPosition - vWorld), n = normalize(vNormal);
        if (!gl_FrontFacing) n = -n;
        float water = 1.0 - step(0.03, vSurface.x);
        if (water > 0.5) { // swimming pools: small waves, and light dancing on the bottom
          vec3 q = vWorld * 5.0;
          float t = uTime * 0.7;
          n = normalize(n + vec3(noise3(q + vec3(t, 0.0, t)) - 0.5, 0.0, noise3(q.zyx + vec3(-t, t, 0.0)) - 0.5) * 0.22);
        }
        float rough = vSurface.x, leaf = step(0.001, vSurface.z), ndl = dot(n, uSunDir), lit0 = sunlight(vWorld, n);
        vec3 sun = uSunTint * uSunPower;
        vec3 light = sun * max(ndl, 0.0) * lit0 + vGi * uSkyPower + vLamp * uLights * 0.42;
        light += sun * leaf * 0.35 * max(-ndl, 0.0) * lit0;
        vec3 c = vColor * light;
        if (water > 0.5) {
          vec3 q = vWorld * 6.0;
          float w1 = noise3(q + uTime * 0.35), w2 = noise3(q * 1.7 - uTime * 0.28);
          c += vColor * (sun * 0.5 * lit0 + 0.25) * smoothstep(0.10, 0.0, abs(w1 - w2)) * 0.9 + vColor * uLights * 0.22;
        }
        // sheen of paint, glass and water-smooth stone
        vec3 h = normalize(uSunDir + v), r = reflect(-v, n);
        float nh = clamp(dot(n, h), 0.0, 1.0), nv = clamp(dot(n, v), 0.0, 1.0);
        float a = max(rough * rough, 0.02), d = nh * nh * (a * a - 1.0) + 1.0, open = clamp(dot(vGi, vec3(1.4)), 0.0, 1.0);
        float f = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
        c += sun * (a * a / (12.56 * d * d)) * f * lit0 * max(ndl, 0.0) * 2.0;
        c += skyColor(r) * f * pow(1.0 - rough, 1.6) * open * 1.5;
        // lamps and windows come on one after the other
        float on = smoothstep(vSurface.w * 0.86, vSurface.w * 0.86 + 0.14, uLights);
        c += vColor * vSurface.y * on * 1.25;
        float far = 1.0 - exp(-pow(length(cameraPosition - vWorld) * uFog, 2.0));
        c = mix(c, skyColor(-v), far);
        outColor = vec4(max(c, 0.0), 1.0);
      }
    `,
  });

/** Distance from the centre of an island to its shore, by direction. */
export const coastTexture = (coast: number[]) => {
  const texture = new DataTexture(
    new Float32Array(coast),
    coast.length,
    1,
    RedFormat,
    FloatType,
  );
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
};

export const seaMaterial = (
  coast: DataTexture,
  radius: number,
  globe: Texture | null = null,
) =>
  new ShaderMaterial({
    glslVersion: GLSL3,
    uniforms: {
      ...shared,
      uCoast: { value: coast },
      uGlobe: { value: globe },
      uIsGlobe: { value: globe ? 1 : 0 },
      uRadius: { value: radius },
      uModel: { value: new Matrix4() },
      uShallow: { value: new Color("#1cc3c4") },
      uDeep: { value: new Color("#0b3f8f") },
      uShadow: { value: null },
      uShadowMatrix: { value: new Matrix4() },
      uShadowOn: { value: 0 },
      uShadowSize: { value: 2048 },
    },
    vertexShader: /* glsl */ `
      out vec3 vWorld;
      out vec3 vLocal;
      void main() {
        vLocal = position;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${skyChunk}
      ${shadowChunk}
      uniform sampler2D uCoast, uGlobe;
      uniform float uIsGlobe;
      uniform mat4 uModel;
      uniform float uRadius, uTime, uSunPower, uFog;
      uniform vec3 uShallow, uDeep;
      in vec3 vWorld;
      in vec3 vLocal;
      out vec4 outColor;
      float swell(vec3 p) {
        float t = uTime * 0.55;
        return noise3(p * 2.6 + vec3(t, t * 0.6, -t * 0.4)) * 0.55 + noise3(p * 6.3 + vec3(-t * 1.3, t, t * 0.8)) * 0.28 + noise3(p * 14.0 + vec3(t * 1.7, -t * 1.4, t)) * 0.17;
      }
      void main() {
        vec3 n0 = normalize(vLocal), v = normalize(cameraPosition - vWorld);
        vec3 p = n0 * uRadius;
        // the model is z up: angle and arc length from the top give the place on the map
        float arc = acos(clamp(n0.z, -1.0, 1.0)) * uRadius, ang = atan(n0.y, n0.x);
        float shore = arc - texture(uCoast, vec2(ang / 6.2831853, 0.5)).r;
        if (uIsGlobe > 0.5) {
          vec2 at = vec2(atan(n0.x, -n0.y) / 6.2831853 + 0.5, 0.5 - asin(clamp(n0.z, -1.0, 1.0)) / 3.14159265);
          shore = (128.0 - texture(uGlobe, vec2(at.x, 1.0 - at.y)).r * 255.0) / 8.0 * 0.20;
        }
        float e = 0.045, h = swell(p);
        vec3 t1 = normalize(cross(n0, vec3(0.13, 0.31, 0.94))), t2 = cross(n0, t1);
        float amp = 0.030 * smoothstep(-0.1, 1.6, shore) + 0.012;
        vec3 nl = normalize(n0 - (t1 * (swell(p + t1 * e) - h) + t2 * (swell(p + t2 * e) - h)) / e * amp * 2.6);
        vec3 n = normalize(mat3(uModel) * nl);
        float lit0 = sunlight(vWorld, n), nv = clamp(dot(n, v), 0.0, 1.0), fres = 0.025 + 0.975 * pow(1.0 - nv, 5.0);
        float depth = 1.0 - exp(-max(shore, 0.0) * 0.72);
        vec3 water = mix(uShallow, uDeep, depth);
        float ndl = max(dot(normalize(mat3(uModel) * n0), uSunDir) * 0.75 + 0.25, 0.0);
        vec3 c = water * (uSunTint * uSunPower * 0.42 * ndl * mix(0.55, 1.0, lit0) + skyColor(vec3(0.0, 1.0, 0.0)) * 0.45 + skyColor(normalize(vec3(n.x, 0.35, n.z))) * 0.30);
        // light through the crests
        c += uShallow * uSunTint * smoothstep(0.52, 0.80, h) * 0.22 * (0.4 + ndl);
        vec3 r = reflect(-v, n);
        r.y = abs(r.y);
        c = mix(c, skyColor(r), clamp(fres * 0.92, 0.0, 1.0));
        vec3 hv = normalize(uSunDir + v);
        float nh = clamp(dot(n, hv), 0.0, 1.0);
        c += uSunTint * uSunPower * (pow(nh, 260.0) * 3.4 + pow(nh, 46.0) * 0.16) * lit0;
        // foam: lines that roll up the beach
        float roll = sin(shore * 9.0 + uTime * 1.1 + noise3(p * 1.7) * 5.0), edge = smoothstep(0.42, 0.0, shore) * smoothstep(-0.05, 0.02, shore);
        float foam = edge * smoothstep(0.55, 0.95, roll * 0.5 + 0.5 + 0.35 * (noise3(p * 16.0) - 0.5)) + smoothstep(0.075, 0.01, shore + 0.05 * (noise3(p * 7.0 + uTime * 0.4) - 0.5)) * 0.9;
        c = mix(c, vec3(1.0, 0.95, 0.90) * (uSunTint * uSunPower * 0.42 * lit0 + 0.42), clamp(foam, 0.0, 1.0) * 0.82);
        float far = 1.0 - exp(-pow(length(cameraPosition - vWorld) * uFog, 2.0));
        c = mix(c, skyColor(-v), far);
        // thin air around the planet
        c += skyColor(normalize(vec3(n.x, 0.1, n.z))) * pow(1.0 - clamp(dot(normalize(mat3(uModel) * n0), v), 0.0, 1.0), 3.5) * 0.55;
        outColor = vec4(c, 1.0);
      }
    `,
  });

export const skyMaterial = () =>
  new ShaderMaterial({
    glslVersion: GLSL3,
    side: BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: shared,
    vertexShader: /* glsl */ `
      out vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
        gl_Position = p.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${skyChunk}
      uniform float uTime, uStars;
      in vec3 vDir;
      out vec4 outColor;
      void main() {
        vec3 d = normalize(vDir);
        vec3 c = skyColor(d);
        // the sun itself
        float s = dot(d, uSunDir);
        c += uSunTint * vec3(1.0, 0.82, 0.55) * 9.0 * smoothstep(0.99905, 0.99935, s);
        // stars, and the band of our galaxy, where the sky is dark enough
        float up = smoothstep(0.16, 0.75, d.y) * uStars;
        vec3 g = d * 190.0, id = floor(g);
        float r = hash31(id), size = 0.10 + 0.16 * hash31(id + 7.0);
        float star = step(0.9875, r) * smoothstep(size, 0.0, length(fract(g) - 0.5)) * (0.65 + 0.35 * sin(uTime * (0.7 + 2.0 * r) + r * 900.0));
        float band = exp(-pow(dot(d, normalize(vec3(0.55, 0.42, -0.72))) * 3.2, 2.0));
        float dust = noise3(d * 5.0) * 0.6 + noise3(d * 13.0) * 0.4;
        c += up * (star * vec3(1.0, 0.93, 0.86) * 1.7 + band * smoothstep(0.35, 0.8, dust) * vec3(0.16, 0.12, 0.30));
        outColor = vec4(c, 1.0);
      }
    `,
  });
