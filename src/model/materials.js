import * as THREE from 'three';

/**
 * Procedural PBR material library — all textures are generated on <canvas> at start-up
 * (no external image assets). A deterministic PRNG keeps every load and every video export identical.
 */

function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvasTexture(size, draw, { repeat = [1, 1], srgb = false } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Lathe-turned / ground surface: fine circumferential streaks (U runs around the axis). */
function turnedRoughness(base = 0.3, amp = 0.16, seed = 3) {
  const r = rng(seed);
  return canvasTexture(512, (g, n) => {
    const v = Math.round(base * 255);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < 1400; i++) {
      const y = r() * n;
      const c = Math.max(0, Math.min(255, v + (r() - 0.5) * amp * 255));
      g.strokeStyle = `rgba(${c},${c},${c},0.5)`;
      g.lineWidth = 0.5 + r() * 1.4;
      g.beginPath(); g.moveTo(0, y); g.lineTo(n, y + (r() - 0.5) * 1.5); g.stroke();
    }
  }, { repeat: [1, 3] });
}

/** Sand-cast skin: low-frequency mottling + pits, used as roughness and bump. */
function castSkin(seed = 5, base = 140, spread = 70, count = 9000) {
  const r = rng(seed);
  return canvasTexture(512, (g, n) => {
    g.fillStyle = `rgb(${base},${base},${base})`;
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < count; i++) {
      const x = r() * n, y = r() * n, rad = 0.6 + r() * 2.6;
      const c = Math.round(base + (r() - 0.5) * spread);
      g.fillStyle = `rgba(${c},${c},${c},0.45)`;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
  }, { repeat: [4, 4] });
}

/** Orange-peel micro texture of industrial enamel. */
function paintBump(seed = 7) {
  const r = rng(seed);
  return canvasTexture(256, (g, n) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < 4500; i++) {
      const c = 105 + r() * 50;
      g.fillStyle = `rgba(${c},${c},${c},0.35)`;
      g.beginPath(); g.arc(r() * n, r() * n, 1 + r() * 3, 0, Math.PI * 2); g.fill();
    }
  }, { repeat: [10, 10] });
}

/** Rubber conveyor belt top cover with cleats/wear. */
function beltTexture(seed = 13) {
  const r = rng(seed);
  return canvasTexture(512, (g, n) => {
    g.fillStyle = '#1a1b1d';
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < 2600; i++) {
      const c = 22 + r() * 22;
      g.fillStyle = `rgba(${c},${c},${c + 2},0.6)`;
      g.fillRect(r() * n, r() * n, 1 + r() * 6, 1 + r() * 2);
    }
    g.fillStyle = 'rgba(80,72,60,0.25)';
    for (let i = 0; i < 40; i++) g.fillRect(r() * n, 0, 2 + r() * 8, n);
  }, { repeat: [1, 6], srgb: true });
}

export function createMaterials(renderer) {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const turned = turnedRoughness();
  const turnedFine = turnedRoughness(0.2, 0.1, 9);
  turned.anisotropy = turnedFine.anisotropy = aniso;
  const cast = castSkin();
  const castDark = castSkin(17, 120, 90, 12000);
  const bump = paintBump();

  // Cut planes shared by every clippable material (cutaway view). Constants are animated by the view controller.
  const cutPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 10), new THREE.Plane(new THREE.Vector3(0, 0, -1), 10)];

  const clip = (m) => {
    m.clippingPlanes = cutPlanes;
    m.clipIntersection = true;
    return m;
  };

  const M = {
    // Industrial blue enamel on cast aluminium housing (colour approximated, not a specified RAL shade)
    paint: clip(new THREE.MeshPhysicalMaterial({
      color: 0x0b58a8, metalness: 0.12, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25,
      bumpMap: bump, bumpScale: 0.22, transparent: false,
    })),
    // Raw cast aluminium (blade wheels, interior)
    castAl: clip(new THREE.MeshStandardMaterial({
      color: 0xb4b9c0, metalness: 0.88, roughness: 0.55, roughnessMap: cast, bumpMap: cast, bumpScale: 0.6,
    })),
    castAlBlade: clip(new THREE.MeshStandardMaterial({
      color: 0xc2c7ce, metalness: 0.9, roughness: 0.46, roughnessMap: cast,
    })),
    // Machined / ground steel (shafts, bearing rings)
    steel: clip(new THREE.MeshStandardMaterial({
      color: 0xd4d8de, metalness: 1.0, roughness: 0.24, roughnessMap: turned,
    })),
    steelPolished: clip(new THREE.MeshStandardMaterial({ color: 0xe8ebef, metalness: 1.0, roughness: 0.1 })),
    // Grey / spheroidal cast iron N-EUPEX parts with machined faces
    castIron: clip(new THREE.MeshStandardMaterial({
      color: 0x5b6067, metalness: 0.75, roughness: 0.52, roughnessMap: castDark, bumpMap: castDark, bumpScale: 0.5,
    })),
    castIronMachined: clip(new THREE.MeshStandardMaterial({
      color: 0x8f959c, metalness: 0.95, roughness: 0.3, roughnessMap: turnedFine,
    })),
    blackOxide: clip(new THREE.MeshStandardMaterial({ color: 0x2b2e33, metalness: 0.8, roughness: 0.38 })),
    zinc: clip(new THREE.MeshStandardMaterial({ color: 0xaeb4bb, metalness: 0.95, roughness: 0.32 })),
    brass: clip(new THREE.MeshStandardMaterial({ color: 0xc8a052, metalness: 1.0, roughness: 0.3 })),
    fusible: clip(new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.9, roughness: 0.35, emissive: 0x000000 })),
    rubber: clip(new THREE.MeshStandardMaterial({ color: 0x141619, metalness: 0.0, roughness: 0.82 })),
    elastomer: clip(new THREE.MeshPhysicalMaterial({
      color: 0x24272b, metalness: 0.0, roughness: 0.7, sheen: 0.4, sheenColor: 0x555a60,
    })),
    seal: clip(new THREE.MeshStandardMaterial({ color: 0x1b1d20, metalness: 0.05, roughness: 0.6 })),
    // Context parts (not clipped)
    shaftCtx: new THREE.MeshStandardMaterial({ color: 0xc9ced4, metalness: 1, roughness: 0.28, roughnessMap: turned }),
    keySteel: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.32 }),
    motorPaint: new THREE.MeshPhysicalMaterial({ color: 0x3a4350, metalness: 0.25, roughness: 0.45, clearcoat: 0.3, bumpMap: bump, bumpScale: 0.2 }),
    gearPaint: new THREE.MeshPhysicalMaterial({ color: 0x6d747d, metalness: 0.2, roughness: 0.5, clearcoat: 0.25, bumpMap: bump, bumpScale: 0.2 }),
    frameSteel: new THREE.MeshStandardMaterial({ color: 0x2c3036, metalness: 0.6, roughness: 0.55 }),
    guard: new THREE.MeshStandardMaterial({ color: 0xf2b10f, metalness: 0.2, roughness: 0.5, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe0a40c, metalness: 0.25, roughness: 0.5 }),
    belt: new THREE.MeshStandardMaterial({ map: beltTexture(), roughness: 0.92, metalness: 0 }),
    idler: new THREE.MeshStandardMaterial({ color: 0x4a5058, metalness: 0.7, roughness: 0.45, roughnessMap: turned }),
    ore: new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: 0.95, metalness: 0.05, flatShading: true }),
    fanGrille: new THREE.MeshStandardMaterial({ color: 0x23272d, metalness: 0.6, roughness: 0.5 }),
    nameplate: new THREE.MeshStandardMaterial({ color: 0xbfc4ca, metalness: 0.8, roughness: 0.35 }),
    // Hydraulic oil (realistic mode)
    oil: clip(new THREE.MeshPhysicalMaterial({
      color: 0xe0901c, metalness: 0, roughness: 0.08, transparent: true, opacity: 0.42, depthWrite: false,
      emissive: 0x3a1c00, clearcoat: 1, side: THREE.FrontSide,
    })),
  };

  // Oil waiting in the delay chamber (FVD, FND): own level, so own material
  M.oilDelay = clip(M.oil.clone());
  M.oilDelay.opacity = 0.6;
  M.oilDelaySurface = clip(M.oil.clone());
  M.oilDelaySurface.opacity = 0.75;
  M.oilDelaySurface.side = THREE.DoubleSide;

  M.oilDelaySection = new THREE.MeshBasicMaterial({ color: 0xe8940c, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  M.hole = M.blackOxide;

  // Dedicated copies so the housing interior can fade independently of the pump wheel (transparent view)
  M.castAlHousing = clip(M.castAl.clone());
  M.castAlHousing.clippingPlanes = cutPlanes;

  // Colours of the cut faces (filled in sectionFill.js). Only the oil still uses these as materials.
  const cap = (color) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
    m.clippingPlanes = cutPlanes;
    m.clipIntersection = true;
    return m;
  };
  const CAP = {
    paint: cap(0xb3322a),       // red-painted cut faces, as on exhibition cutaway models
    castAl: cap(0xbcc6ce),      // inner wheel: light grey, so it reads apart from the red housing
    castAlBlade: cap(0xbcc6ce),
    steel: cap(0x9aa1aa),
    steelPolished: cap(0x9aa1aa),
    castIron: cap(0x7b5550),
    castIronMachined: cap(0x7b5550),
    blackOxide: cap(0x555b63),
    zinc: cap(0x8d939b),
    brass: cap(0xa8823d),
    fusible: cap(0xd0d0d0),
    rubber: cap(0x2e3136),
    elastomer: cap(0x3a3f46),
    seal: cap(0x2e3136),
    oil: cap(0xc7780f),
  };
  CAP.castAlHousing = CAP.paint; // belongs to the housing
  CAP.oil.transparent = true;
  CAP.oil.opacity = 0.55;
  CAP.oil.depthWrite = false;

  CAP.hole = cap(0x26313b);

  return { M, CAP, cutPlanes };
}
