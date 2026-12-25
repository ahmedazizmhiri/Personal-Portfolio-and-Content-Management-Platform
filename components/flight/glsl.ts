/** Shared by everything that needs to know what the sky looks like in a direction. */
export const skyChunk = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uSunTint;
  uniform vec3 uSky[5]; // below, horizon, low, high, zenith
  uniform float uSunGlow;
  vec3 skyColor(vec3 d) {
    float y = d.y;
    vec3 c = mix(uSky[1], uSky[2], smoothstep(0.0, 0.20, y));
    c = mix(c, uSky[3], smoothstep(0.12, 0.46, y));
    c = mix(c, uSky[4], smoothstep(0.36, 0.95, y));
    c = mix(c, uSky[0], smoothstep(0.02, -0.42, y));
    float s = clamp(dot(d, uSunDir), 0.0, 1.0);
    float flat0 = pow(clamp(dot(normalize(vec3(d.x, d.y * 2.4, d.z)), normalize(vec3(uSunDir.x, uSunDir.y * 2.4, uSunDir.z))), 0.0, 1.0), 5.0);
    c += uSunTint * uSunGlow * (0.30 * flat0 * exp(-abs(y - 0.02) * 3.4) + 0.32 * pow(s, 24.0) + 0.55 * pow(s, 180.0));
    return c;
  }
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float hash31(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x), mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x), mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
`;

export const shadowChunk = /* glsl */ `
  uniform highp sampler2DShadow uShadow;
  uniform mat4 uShadowMatrix;
  uniform float uShadowOn;
  uniform float uShadowSize;
  float sunlight(vec3 world, vec3 n) {
    if (uShadowOn < 0.5) return 1.0;
    vec4 q = uShadowMatrix * vec4(world + n * 0.035, 1.0);
    vec3 s = q.xyz * 0.5 + 0.5;
    if (s.x < 0.002 || s.y < 0.002 || s.x > 0.998 || s.y > 0.998 || s.z > 1.0) return 1.0;
    s.z -= 0.0011;
    float t = 1.0 / uShadowSize, sum = 0.0;
    float a = hash21(gl_FragCoord.xy) * 6.2831;
    vec2 r = vec2(cos(a), sin(a)) * t;
    for (int i = 0; i < 6; i++) {
      float w = 0.55 + float(i) * 0.24;
      sum += texture(uShadow, vec3(s.xy + r * w, s.z));
      r = mat2(-0.7374, -0.6755, 0.6755, -0.7374) * r;
    }
    return sum / 6.0;
  }
`;
