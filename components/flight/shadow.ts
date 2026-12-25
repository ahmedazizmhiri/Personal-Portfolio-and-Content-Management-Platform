import {
  DepthFormat,
  DepthTexture,
  DoubleSide,
  GLSL3,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  Mesh,
  OrthographicCamera,
  RedFormat,
  Scene,
  ShaderMaterial,
  UnsignedShortType,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";

const REACH = 4;

/**
 * The sun's shadows on one place. Most places stand still, so their shadows
 * are drawn only once.
 */
export class Shadow {
  readonly matrix = new Matrix4();
  private readonly target: WebGLRenderTarget;
  private readonly depth: DepthTexture;
  private readonly camera: OrthographicCamera;
  private readonly scene = new Scene();
  private readonly copies: { from: Mesh; to: Mesh }[];

  constructor(
    private readonly renderer: WebGLRenderer,
    casters: Mesh[],
    sun: Vector3,
    centre: Vector3,
    radius: number,
    size: number,
  ) {
    this.target = new WebGLRenderTarget(size, size, { format: RedFormat });
    this.depth = new DepthTexture(size, size, UnsignedShortType);
    this.depth.format = DepthFormat;
    this.depth.compareFunction = LessEqualCompare;
    this.depth.minFilter = LinearFilter;
    this.depth.magFilter = LinearFilter;
    this.target.depthTexture = this.depth;

    const camera = new OrthographicCamera(
      -radius,
      radius,
      radius,
      -radius,
      0.1,
      radius * REACH,
    );
    camera.position.copy(centre).addScaledVector(sun, radius * (REACH / 2));
    camera.lookAt(centre);
    camera.updateMatrixWorld();
    this.camera = camera;
    this.matrix.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );

    this.copies = casters.map((from) => {
      const { uLo, uSize } = (from.material as ShaderMaterial).uniforms;
      const to = new Mesh(
        from.geometry,
        new ShaderMaterial({
          glslVersion: GLSL3,
          side: DoubleSide,
          uniforms: { uLo, uSize },
          vertexShader: /* glsl */ `
            in vec4 aPos;
            uniform vec3 uLo;
            uniform float uSize;
            void main() {
              vec4 world = modelMatrix * vec4(uLo + aPos.xyz * uSize, 1.0);
              gl_Position = projectionMatrix * viewMatrix * world;
            }`,
          fragmentShader: /* glsl */ `
            out vec4 outColor;
            void main() { outColor = vec4(1.0); }`,
        }),
      );
      to.matrixAutoUpdate = false;
      to.frustumCulled = false;
      this.scene.add(to);
      return { from, to };
    });
    this.draw();
  }

  get texture() {
    return this.depth;
  }

  draw() {
    for (const { from, to } of this.copies) {
      from.updateWorldMatrix(true, false);
      to.matrix.copy(from.matrixWorld);
    }
    this.renderer.setRenderTarget(this.target);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
  }
}
