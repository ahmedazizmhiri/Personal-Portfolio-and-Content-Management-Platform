import {
  type Camera,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NoToneMapping,
  OrthographicCamera,
  PlaneGeometry,
  RawShaderMaterial,
  type Scene,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

const quadVertex = /* glsl */ `
  in vec3 position;
  out vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const pass = (fragment: string, uniforms: Record<string, { value: unknown }>) =>
  new RawShaderMaterial({
    glslVersion: GLSL3,
    depthTest: false,
    depthWrite: false,
    uniforms,
    vertexShader: quadVertex,
    fragmentShader: `precision highp float; in vec2 vUv; out vec4 outColor;\n${fragment}`,
  });

const LEVELS = 6;

/** Draws the scene in high dynamic range, adds glow, and grades it like film. */
export class Stage {
  readonly renderer: WebGLRenderer;
  private readonly scene0: WebGLRenderTarget;
  private readonly down: WebGLRenderTarget[] = [];
  private readonly up: WebGLRenderTarget[] = [];
  private readonly flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad = new Mesh(new PlaneGeometry(2, 2));
  private readonly downPass = pass(
    /* glsl */ `
      uniform sampler2D uMap;
      uniform vec2 uStep;
      uniform float uFirst;
      vec3 tap(vec2 o) {
        vec3 c = texture(uMap, vUv + o * uStep).rgb;
        if (!(c.r + c.g + c.b < 1e5)) c = vec3(0.0);
        if (uFirst > 0.5) {
          float l = max(c.r, max(c.g, c.b));
          c *= smoothstep(1.1, 2.6, l);
          c = min(c, vec3(14.0));
          c /= 1.0 + l * 0.12;
        }
        return c;
      }
      void main() {
        vec3 c = tap(vec2(0.0)) * 0.125 + (tap(vec2(-1, 1)) + tap(vec2(1, 1)) + tap(vec2(-1, -1)) + tap(vec2(1, -1))) * 0.125;
        c += (tap(vec2(-2, 2)) + tap(vec2(2, 2)) + tap(vec2(-2, -2)) + tap(vec2(2, -2))) * 0.03125 + (tap(vec2(0, 2)) + tap(vec2(0, -2)) + tap(vec2(2, 0)) + tap(vec2(-2, 0))) * 0.0625;
        outColor = vec4(c, 1.0);
      }
    `,
    {
      uMap: { value: null },
      uStep: { value: new Vector2() },
      uFirst: { value: 0 },
    },
  );
  private readonly upPass = pass(
    /* glsl */ `
      uniform sampler2D uMap, uBase;
      uniform vec2 uStep;
      uniform float uMix;
      void main() {
        vec3 c = vec3(0.0);
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture(uMap, vUv + vec2(x, y) * uStep).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
        outColor = vec4(texture(uBase, vUv).rgb + c / 16.0 * uMix, 1.0);
      }
    `,
    {
      uMap: { value: null },
      uBase: { value: null },
      uStep: { value: new Vector2() },
      uMix: { value: 1 },
    },
  );
  private readonly grade = pass(
    /* glsl */ `
      uniform sampler2D uMap, uGlow;
      uniform float uExposure, uGlowMix, uTime, uAspect, uFade, uContrast, uColour;
      // AgX, as used by film-like renderers: bright colours roll off to white without turning neon.
      vec3 agx(vec3 c) {
        const mat3 a = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
        c = a * c;
        c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
        vec3 x2 = c * c, x4 = x2 * x2;
        return 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
      }
      vec3 agxOut(vec3 c) {
        const mat3 b = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
        return b * c;
      }
      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      void main() {
        vec2 q = vUv - 0.5;
        vec3 c = texture(uMap, vUv).rgb + texture(uGlow, vUv).rgb * uGlowMix;
        c *= uExposure * (1.0 - 0.34 * dot(q * vec2(1.0, 0.85), q * vec2(1.0, 0.85)) * 1.9);
        c = agx(c);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = pow(max(c, 0.0), vec3(uContrast));
        l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = l + (c - l) * uColour;
        c = clamp(agxOut(c), 0.0, 1.0);
        c += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.018;
        outColor = vec4(c, 1.0);
      }
    `,
    {
      uMap: { value: null },
      uGlow: { value: null },
      uExposure: { value: 1.12 },
      uGlowMix: { value: 0.055 },
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uFade: { value: 1 },
      uContrast: { value: 1.34 },
      uColour: { value: 1.36 },
    },
  );

  constructor(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
    this.renderer = new WebGLRenderer({ canvas, context });
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    this.scene0 = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      samples: 4,
    });
    for (let i = 0; i < LEVELS; i += 1) {
      const options = {
        type: HalfFloatType,
        depthBuffer: false,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
      } as const;
      this.down.push(new WebGLRenderTarget(1, 1, options));
      if (i < LEVELS - 1) this.up.push(new WebGLRenderTarget(1, 1, options));
    }
  }

  resize(width: number, height: number, ratio: number) {
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    let [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
    this.scene0.setSize(w, h);
    this.down.forEach((target, i) => {
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
      target.setSize(w, h);
      this.up[i]?.setSize(w, h);
    });
  }

  setExposure(value: number) {
    this.grade.uniforms.uExposure.value = value;
  }

  private run(material: RawShaderMaterial, target: WebGLRenderTarget | null) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quad, this.flat);
  }

  render(scene: Scene, camera: Camera, time: number) {
    const { renderer, downPass, upPass, grade } = this;
    renderer.info.reset();
    renderer.setRenderTarget(this.scene0);
    renderer.clear();
    renderer.render(scene, camera);

    let source = this.scene0;
    this.down.forEach((target, i) => {
      downPass.uniforms.uMap.value = source.texture;
      (downPass.uniforms.uStep.value as Vector2).set(
        1 / source.width,
        1 / source.height,
      );
      downPass.uniforms.uFirst.value = i === 0 ? 1 : 0;
      this.run(downPass, target);
      source = target;
    });
    for (let i = LEVELS - 2; i >= 0; i -= 1) {
      upPass.uniforms.uMap.value = source.texture;
      upPass.uniforms.uBase.value = this.down[i].texture;
      (upPass.uniforms.uStep.value as Vector2).set(
        1 / source.width,
        1 / source.height,
      );
      this.run(upPass, this.up[i]);
      source = this.up[i];
    }
    grade.uniforms.uMap.value = this.scene0.texture;
    grade.uniforms.uGlow.value = source.texture;
    grade.uniforms.uTime.value = time;
    this.run(grade, null);
  }

  dispose() {
    for (const target of [this.scene0, ...this.down, ...this.up])
      target.dispose();
    this.renderer.dispose();
  }
}
