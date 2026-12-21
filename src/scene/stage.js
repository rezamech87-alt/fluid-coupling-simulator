import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';

export const FLOOR_Y = -0.5;

/**
 * Draws the scene with smooth edges (4× multisampling) and keeps its depth. The ambient-occlusion pass reads this depth
 * instead of drawing the scene again without the cutaway planes, which would shade the removed quarter as a ghost.
 */
class ScenePass extends Pass {
  constructor(scene, camera) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true });
    this.target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedInt248Type);
    this.target.depthTexture.format = THREE.DepthStencilFormat; // the stencil fills the cut faces
    this.quad = new FullScreenQuad(new THREE.MeshBasicMaterial({ map: this.target.texture, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
  }
  setSize(w, h) { this.target.setSize(w, h); }
  render(renderer, writeBuffer) {
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
}

/**
 * Renderer, light studio (white paper, like a technical catalogue), PMREM reflections, soft shadows, post-processing
 * (ground-truth ambient occlusion + depth of field), CSS2D label layer and orbit controls.
 * Tuned for Apple Silicon (Metal-backed WebGL2): DPR ≤ 2, one shadow-casting key light.
 */
export function createStage(canvas, labelHost, { capture = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture, stencil: false,
  });
  renderer.setPixelRatio(capture ? window.devicePixelRatio : Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const PAPER = 0xe9edf0;
  scene.background = new THREE.Color(PAPER);
  scene.fog = new THREE.Fog(PAPER, 6, 15);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 60);
  camera.position.set(0.95, 0.42, 1.05);

  // ── studio lighting ──
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb9c2ca, 0.55);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfffaf3, 2.1);
  key.position.set(2.2, 3.6, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 10 });
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.015;
  key.shadow.radius = 5;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe4efff, 1.0);
  rim.position.set(-3.0, 1.8, -2.6);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5);
  fill.position.set(-2.2, 0.6, 3.2);
  scene.add(fill);

  // ── floor: only catches the shadow, so the coupling stands on the paper ──
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.ShadowMaterial({ color: 0x2a3947, opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  floor.receiveShadow = true;
  scene.add(floor);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.25;
  controls.maxDistance = 9;
  controls.maxPolarAngle = Math.PI * 0.56;
  controls.target.set(0, 0, 0);
  controls.screenSpacePanning = true;
  controls.autoRotateSpeed = 0.6;

  // ── post-processing ──
  const composer = new EffectComposer(renderer);
  const scenePass = new ScenePass(scene, camera);
  composer.addPass(scenePass);
  const gtao = new GTAOPass(scene, camera, 1, 1, { depthTexture: scenePass.target.depthTexture });
  gtao.updateGtaoMaterial({ radius: 0.12, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 12 });
  gtao.blendIntensity = 0.85;
  composer.addPass(gtao);
  const bokeh = new BokehPass(scene, camera, { focus: 1.4, aperture: 0.0016, maxblur: 0.008 });
  bokeh.enabled = false;
  composer.addPass(bokeh);
  composer.addPass(new OutputPass());

  const labels = new CSS2DRenderer({ element: labelHost });

  const view = { w: 1, h: 1, shift: 0 };
  /** Move the picture sideways (px), e.g. to keep the coupling clear of the part information. */
  function setShift(px) {
    if (Math.abs(px - view.shift) < 0.25) return;
    view.shift = px;
    applyView();
  }
  function applyView() {
    camera.aspect = view.w / view.h;
    if (view.shift) camera.setViewOffset(view.w, view.h, -view.shift, 0, view.w, view.h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function resize(w, h) {
    view.w = Math.max(1, w); view.h = Math.max(1, h);
    renderer.setSize(view.w, view.h, false);
    applyView();
    composer.setSize(view.w, view.h);
    labels.setSize(view.w, view.h);
  }
  function setQuality({ ao = true, dof = false } = {}) {
    gtao.enabled = ao;
    bokeh.enabled = dof;
  }
  function render() {
    composer.render();
    labels.render(scene, camera);
  }

  return { renderer, scene, camera, controls, composer, gtao, bokeh, labels, resize, setQuality, setShift, render, get shift() { return view.shift; }, get aspect() { return view.w / view.h; }, floor };
}
