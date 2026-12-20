import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';

export const FLOOR_Y = -0.5;

/**
 * Renderer, dark industrial studio, PMREM reflections, soft shadows, post-processing
 * (ground-truth ambient occlusion + depth of field), CSS2D label layer and orbit controls.
 * Tuned for Apple Silicon (Metal-backed WebGL2): DPR ≤ 2, one shadow-casting key light.
 */
export function createStage(canvas, labelHost, { capture = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture, stencil: false,
  });
  renderer.setPixelRatio(capture ? window.devicePixelRatio : Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const bg = new THREE.Color(0x0c0f13);
  scene.background = bg;
  scene.fog = new THREE.Fog(0x0c0f13, 6, 16);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 60);
  camera.position.set(0.95, 0.42, 1.05);

  // ── studio lighting ──
  const hemi = new THREE.HemisphereLight(0xc4d8ff, 0x1a1612, 0.32);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1e2, 2.7);
  key.position.set(2.2, 3.6, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 10 });
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.015;
  key.shadow.radius = 5;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8dbbff, 1.7);
  rim.position.set(-3.0, 1.8, -2.6);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5);
  fill.position.set(-2.2, 0.6, 3.2);
  scene.add(fill);
  const kick = new THREE.SpotLight(0x5f9dff, 6, 6, 0.5, 0.6, 1.5);
  kick.position.set(0, 1.6, -1.8);
  scene.add(kick);

  // ── floor: dark satin with radial falloff and faint engineering grid ──
  const floorTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(512, 512, 30, 512, 512, 512);
    grd.addColorStop(0, '#1a2029');
    grd.addColorStop(0.4, '#10141a');
    grd.addColorStop(1, '#0c0f13');
    g.fillStyle = grd;
    g.fillRect(0, 0, 1024, 1024);
    g.strokeStyle = 'rgba(120,170,230,0.04)';
    for (let i = 0; i <= 1024; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  })();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(16, 96),
    new THREE.MeshStandardMaterial({ map: floorTex, color: 0x8a9099, roughness: 0.62, metalness: 0.15, envMapIntensity: 0.25 }),
  );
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
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 1, 1);
  gtao.updateGtaoMaterial({ radius: 0.12, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 12 });
  gtao.blendIntensity = 0.85;
  composer.addPass(gtao);
  const bokeh = new BokehPass(scene, camera, { focus: 1.4, aperture: 0.0016, maxblur: 0.008 });
  bokeh.enabled = false;
  composer.addPass(bokeh);
  composer.addPass(new OutputPass());

  const labels = new CSS2DRenderer({ element: labelHost });

  const view = { w: 1, h: 1, insetRight: 0, insetBottom: 0, insetTop: 0 };
  function resize(w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight) {
    view.w = w; view.h = h;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    labels.setSize(w, h);
    // shift the optical centre into the area not covered by the UI panels
    const r = Math.min(view.insetRight, w * 0.45), b = Math.min(view.insetBottom, h * 0.5), tp = Math.min(view.insetTop, h * 0.2);
    if (r > 0 || b > 0 || tp > 0) {
      const fw = w + r, fh = h + b + tp;
      camera.aspect = fw / fh;
      camera.setViewOffset(fw, fh, r, b, w, h);
      camera.zoom = h / fh;
    } else {
      camera.aspect = w / h;
      camera.clearViewOffset();
      camera.zoom = 1;
    }
    camera.updateProjectionMatrix();
  }
  function setInsets(right, bottom = 0, top = 0) {
    view.insetRight = right; view.insetBottom = bottom; view.insetTop = top;
    resize(view.w, view.h);
  }
  function setQuality({ ao = true, dof = false } = {}) {
    gtao.enabled = ao;
    bokeh.enabled = dof;
  }
  function render() {
    composer.render();
    labels.render(scene, camera);
  }

  return { renderer, scene, camera, controls, composer, gtao, bokeh, labels, resize, setInsets, setQuality, render, lights: { key, rim, fill, hemi, kick }, floor };
}
