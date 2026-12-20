import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const FINISHES = {
  titanium: { color: 0xc9ccd1, roughness: 0.28, metalness: 1.0 },
  gold: { color: 0xe8b65a, roughness: 0.22, metalness: 1.0 },
  stealth: { color: 0x1c1e23, roughness: 0.42, metalness: 0.85 },
};

/** Rounded-rectangle cross-section of the band, revolved around the Y axis. */
function bandGeometry({ inner = 0.9, outer = 1.06, height = 0.42, radius = 0.06, segments = 220 } = {}) {
  const pts = [];
  const corner = (cx, cy, start) => {
    for (let i = 0; i <= 8; i++) {
      const a = start + (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius));
    }
  };
  const h = height / 2;
  corner(inner + radius, -h + radius, Math.PI);           // inner bottom
  corner(outer - radius, -h + radius, Math.PI * 1.5);     // outer bottom
  corner(outer - radius, h - radius, 0);                  // outer top
  corner(inner + radius, h - radius, Math.PI / 2);        // inner top
  pts.push(pts[0].clone());
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

export function createScene(canvas, { reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 5);
  const rim = new THREE.DirectionalLight(0x7cf3c5, 1.4);
  rim.position.set(-4, -1, -3);
  scene.add(key, rim);

  // The ring
  const ring = new THREE.Group();
  const material = new THREE.MeshPhysicalMaterial({ ...FINISHES.titanium, clearcoat: 1, clearcoatRoughness: 0.15 });
  const band = new THREE.Mesh(bandGeometry(), material);
  ring.add(band);

  // Sensor bumps on the inside of the band
  const sensorMat = new THREE.MeshStandardMaterial({ color: 0x0f1a17, emissive: 0x2fe3a6, emissiveIntensity: 1.6, roughness: 0.3 });
  const bumpGeo = new THREE.SphereGeometry(0.06, 24, 16);
  [-0.35, 0, 0.35].forEach((a) => {
    const bump = new THREE.Mesh(bumpGeo, sensorMat);
    bump.scale.set(1, 1.5, 0.45);
    bump.position.set(Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9);
    bump.lookAt(0, 0, 0);
    ring.add(bump);
  });
  scene.add(ring);

  // Dust particles for depth
  const count = 1400;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 18;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 3;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0x9fb4c7, size: 0.018, transparent: true, opacity: 0.55, depthWrite: false,
  }));
  scene.add(dust);

  // State animated by the scroll timeline (applied every frame)
  const state = { x: 1.3, y: 0, rx: 1.15, ry: 0.4, rz: -0.35, scale: 1, glow: 1.6 };
  const pointer = { x: 0, y: 0 };
  let spread = 1;
  let sizeFactor = 1;
  let lift = 0;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const narrow = w / h < 0.9;
    // Wide screens: ring beside the text. Squarer screens: smaller ring pushed
    // further to the side. Portrait screens: small ring centred above the text.
    const wideness = Math.min(1, (w / h) / 1.6);
    spread = narrow ? 0.1 : Math.sqrt(wideness);
    sizeFactor = narrow ? 0.5 : wideness;
    lift = narrow ? 0.95 : 0;
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX / window.innerWidth - 0.5;
    pointer.y = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  const start = performance.now();
  let running = true;

  function frame() {
    const t = (performance.now() - start) / 1000;
    const float = reducedMotion ? 0 : Math.sin(t * 0.8) * 0.06;
    ring.position.set(state.x * spread, state.y + lift + float, 0);
    ring.rotation.set(state.rx + pointer.y * 0.15, state.ry + pointer.x * 0.25 + (reducedMotion ? 0 : t * 0.05), state.rz);
    ring.scale.setScalar(state.scale * sizeFactor);
    sensorMat.emissiveIntensity = state.glow;
    if (!reducedMotion) dust.rotation.y = t * 0.01;
    renderer.render(scene, camera);
  }

  function loop() {
    if (!running) return;
    frame();
    requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) loop();
  });
  loop();

  return { state, material, sensorMat, render: frame };
}
