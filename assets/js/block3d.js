// Her glass block in 3D: a rounded crystal with her mark etched inside, lit like the photo. Drag to turn it.
import * as THREE from '../vendor/three/three.module.min.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/three/RoundedBoxGeometry.js';

export function mountBlock(host, reduced) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60); cam.position.set(0, 0.55, 7.4); cam.lookAt(0, -0.1, 0);

  const group = new THREE.Group(); scene.add(group);
  const geo = new RoundedBoxGeometry(2, 2, 2, 6, 0.045);
  // inside faces first, faint, so the block reads as thick glass; then the outside with sharp reflections
  const back = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xc8d6ef, roughness: .05, metalness: 0, transparent: true, opacity: .1, side: THREE.BackSide, envMapIntensity: 1.2, depthWrite: false }));
  const front = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xe9f0ff, roughness: .02, metalness: 0, transparent: true, opacity: .16, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2.2, specularIntensity: 1, depthWrite: false }));
  back.renderOrder = 1; front.renderOrder = 3; group.add(back, front);
  // bright edges, like the photo's rim light catching the bevel
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)), new THREE.LineBasicMaterial({ color: 0xdfe8f7, transparent: true, opacity: .35 }));
  edges.renderOrder = 4; group.add(edges);
  // the etching: a few layers of the mark, additive, always drawn inside the glass
  const tex = new THREE.TextureLoader().load('/assets/img/etch.png'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  [-.05, -.017, .017, .05].forEach((z, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.72), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: i === 1 || i === 2 ? .7 : .28, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    m.position.z = z; m.renderOrder = 2; group.add(m);
  });
  // the pool of window light under it
  const pc = document.createElement('canvas'); pc.width = pc.height = 256; const pg = pc.getContext('2d'), gr = pg.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(210,225,250,.5)'); gr.addColorStop(.35, 'rgba(170,192,222,.14)'); gr.addColorStop(.75, 'rgba(170,192,222,.03)'); gr.addColorStop(1, 'rgba(170,192,222,0)'); pg.fillStyle = gr; pg.fillRect(0, 0, 256, 256);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = -1.32; scene.add(pool);
  const key = new THREE.DirectionalLight(0xd6e4ff, 2.4); key.position.set(3, 4, -4); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(-4, 1, 5); scene.add(fill);

  // motion: idle turn, drag to spin with inertia, a little tilt toward the pointer
  let yaw = -.5, pitch = .12, vy = reduced ? 0 : .0035, drag = false, lx = 0, ly = 0, tx = 0, ty = 0, visible = true, raf = 0, t0 = performance.now();
  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5); ty = ((e.clientY - r.top) / r.height - .5);
    if (!drag) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; yaw += dx * .008; pitch = Math.max(-.5, Math.min(.6, pitch + dy * .005)); vy = dx * .0009;
  });
  const up = () => { drag = false; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', () => { tx = 0; ty = 0; });
  const size = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; const k = Math.max(1, 1.15 / cam.aspect); cam.position.set(0, .55 * k, 7.4 * k); cam.lookAt(0, -.1, 0); cam.updateProjectionMatrix(); };
  size(); addEventListener('resize', size);
  new IntersectionObserver(es => { visible = es.some(x => x.isIntersecting); if (visible && !raf) raf = requestAnimationFrame(frame); }, { rootMargin: '100px' }).observe(host);
  function frame(t) {
    raf = 0; if (!visible) return; raf = requestAnimationFrame(frame);
    if (!drag) { yaw += vy; vy += ((reduced ? 0 : .0035) - vy) * .02; }
    const bob = reduced ? 0 : Math.sin((t - t0) / 1400) * .05;
    group.rotation.y = yaw + tx * .25; group.rotation.x = pitch + ty * .15; group.position.y = bob;
    renderer.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);
  return true;
}
