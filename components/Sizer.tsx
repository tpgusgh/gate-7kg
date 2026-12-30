"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { BELT, BIN, buildCutscene, captionAt, FLOOR, GATE, LOADER, sample, SLOPE, type Cutscene } from "@/lib/cutscene";
import type { Bag, Dims, Over } from "@/lib/fit";

type Props = { shape: Bag["shape"]; dims: Dims; box: Dims | null; over: Over[]; sumLimit: number | null; play: number; flight: string | null; seats: 2 | 3; onReady: () => void; onFail: () => void; onCaption: (text: string | null) => void };
type Target = { size: THREE.Vector3; y: number; aim: number; far: number };

const TUBE = 1.4;
const sorted = (d: Dims) => [...d].sort((a, b) => b - a) as Dims;

// Sizes in cm. Inner faces of the tubes sit exactly on the airline's limit.
function buildFrame(box: Dims) {
  const [h, w, d] = sorted(box);
  const steel = new THREE.MeshStandardMaterial({ color: 0x8b9698, metalness: 0.9, roughness: 0.32 });
  const group = new THREE.Group();
  const bar = (x: number, y: number, z: number, px: number, py: number, pz: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), steel);
    m.position.set(px, py, pz);
    m.castShadow = true;
    group.add(m);
  };
  const ox = w / 2 + TUBE / 2, oz = d / 2 + TUBE / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bar(TUBE, h + FLOOR, TUBE, sx * ox, (h + FLOOR) / 2, sz * oz);
  for (const y of [FLOOR - TUBE / 2, FLOOR + h - TUBE / 2]) {
    for (const sz of [-1, 1]) bar(w, TUBE, TUBE, 0, y, sz * oz);
    for (const sx of [-1, 1]) bar(TUBE, TUBE, d, sx * ox, y, 0);
  }
  bar(w, 0.6, d, 0, FLOOR - 0.3, 0);
  return group;
}

function sign(text: string, color: string, ink: string) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 144;
  const g = c.getContext("2d")!;
  g.fillStyle = color; g.fillRect(0, 0, 512, 144);
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `700 78px ${getComputedStyle(document.body).fontFamily}`;
  g.fillText(text, 256, 78);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(64, 18), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
}

// The gate on the right and the checked-baggage belt on the left. Only shown during the cutscene.
function buildAirport(gate: string) {
  const group = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x14181a, roughness: 0.7 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8b9698, metalness: 0.9, roughness: 0.35 });
  const wall = new THREE.MeshStandardMaterial({ color: 0xf6f7f6, roughness: 0.9 });
  const add = (m: THREE.Material, s: [number, number, number], x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...s), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  const portal = (x: number, z: number, hole: number, label: THREE.Mesh) => {
    for (const s of [-1, 1]) add(wall, [12, 104, 8], x + s * (hole / 2 + 6), 52, z);
    add(wall, [hole + 24, 26, 8], x, 117, z);
    add(dark, [hole, 104, 1], x, 52, z - 40);
    label.position.set(x, 117, z + 4.2);
    group.add(label);
  };
  portal(GATE[0], GATE[2], 58, sign(gate, "#ffc814", "#14181a"));
  portal(BELT[0], GATE[2], 58, sign("부치는 짐", "#b3200f", "#ffffff"));
  add(dark, [52, 3, 170], BELT[0], BELT[1] - 1.5, -40);
  for (const s of [-1, 1]) add(steel, [3, 9, 170], BELT[0] + s * 27.5, BELT[1] - 2, -40);
  for (const z of [36, -20]) for (const s of [-1, 1]) add(steel, [3, BELT[1] - 6, 3], BELT[0] + s * 24, (BELT[1] - 6) / 2, z);
  group.visible = false;
  return group;
}

// A slice of the cabin seen from the aisle: rows of two or three seats, windows and the overhead bins.
function buildCabin(seats: 2 | 3) {
  const group = new THREE.Group();
  const mat = (color: number, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });
  const shell = mat(0xf6f7f6), seat = mat(0x5d6a6d, 0.9), cover = mat(0xffc814, 0.9), dark = mat(0x2a3133), glass = new THREE.MeshBasicMaterial({ color: 0xa9cfe6 });
  const add = (m: THREE.Material, s: [number, number, number], at: [number, number, number], r = 0, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(r ? new RoundedBoxGeometry(...s, 3, r) : new THREE.BoxGeometry(...s), m);
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const wall = BIN.front - 128;
  add(shell, [330, 215, 3], [0, 107, wall]);
  for (const x of [-120, -60, 0, 60, 120]) {
    add(dark, [28, 38, 20], [x, 104, wall - 5], 9.5);
    add(glass, [23, 33, 20], [x, 104, wall - 4.4], 9.5);
  }
  for (const x of [-92, -8, 76]) for (const z of seats === 3 ? [-50, -90, -130] : [-62, -104]) {
    add(seat, [48, 13, 38], [x, 42, z], 4);
    add(seat, [13, 72, 38], [x + 25, 76, z], 5).rotation.z = -0.12;
    add(cover, [15, 18, 32], [x + 28.5, 103, z], 4).rotation.z = -0.12;
    add(dark, [40, 5, 30], [x, 30, z]);
    for (const s of [-1, 1]) add(dark, [4, 30, 4], [x + s * 15, 15, z]);
  }
  const { floor, height, front, depth } = BIN;
  const W = 96, back = front - depth / 2, top = floor + height;
  add(shell, [330, 4, depth], [0, floor - 2, back]);
  add(shell, [330, 5, depth], [0, top + 2.5, back]);
  add(dark, [330, height, 2], [0, floor + height / 2, front - depth]);
  for (const x of [-W / 2, W / 2]) add(shell, [3, height, depth], [x, floor + height / 2, back]);
  for (const s of [-1, 1]) {
    add(shell, [W, height + 4, 3], [s * (W + 2), floor + height / 2 - 1, front + 1.5], 1.4);
    add(dark, [16, 3, 1], [s * (W + 2), floor + 5, front + 3.4]);
  }
  const door = new THREE.Group();
  door.position.set(0, top + 1, front + 1.5);
  add(shell, [W, height + 4, 3], [0, -height / 2 - 2, 0], 1.4, door);
  add(dark, [16, 3, 1], [0, -height + 4, 1.9], 0, door);
  group.add(door);
  group.visible = false;
  return { group, door };
}

// The plane from outside, with the hold door open and a belt loader running up to it.
function buildHold() {
  const group = new THREE.Group();
  const mat = (color: number, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const white = mat(0xf6f7f6, 0.45), yellow = mat(0xffc814), dark = mat(0x1b2123, 0.9), steel = mat(0x8b9698, 0.35, 0.9), belly = mat(0xaab4b5, 0.5);
  const add = (m: THREE.Material, g: THREE.BufferGeometry, at: [number, number, number], rx = 0) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...at);
    mesh.rotation.x = rx;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const R = 130, cy = 190, cz = -170;
  // A point on the hull; angle 0 faces the camera, positive is lower.
  const hull = (x: number, a: number, r = R): [number, number, number] => [x, cy - r * Math.sin(a), cz + r * Math.cos(a)];
  add(white, new THREE.CylinderGeometry(R, R, 900, 72, 1, true), [0, cy, cz]).rotation.z = Math.PI / 2;
  // Cylinder arcs start at +z here once the axis is turned to run along x.
  const band = (m: THREE.Material, from: number, to: number) => {
    const shape = new THREE.CylinderGeometry(R + 0.6, R + 0.6, 900, 24, 1, true, 0, to - from);
    shape.rotateZ(Math.PI / 2);
    shape.rotateX(from);
    const mesh = add(m, shape, [0, cy, cz]);
    mesh.castShadow = false;
    (m as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  };
  band(yellow, 0.06, 0.14);
  band(belly, 0.98, 2.2);
  for (let x = -330; x <= 330; x += 55) add(dark, new RoundedBoxGeometry(17, 25, 8, 3, 3.9), hull(x, -0.2, R - 2), -0.2);
  const DOOR = 0.61;
  add(steel, new RoundedBoxGeometry(100, 86, 8, 3, 3.9), hull(0, DOOR, R - 0.5), DOOR);
  add(dark, new RoundedBoxGeometry(90, 76, 8, 3, 3.9), hull(0, DOOR, R + 0.6), DOOR);
  const [, hy, hz] = hull(0, DOOR - 0.33, R + 4);
  add(white, new RoundedBoxGeometry(92, 4, 70, 3, 1.9), [0, hy + 14, hz + 32], -0.42); // door leaf, swung up

  const [a, b] = [LOADER.from, LOADER.to];
  const length = Math.hypot(b[1] - a[1], b[2] - a[2]);
  const mid: [number, number, number] = [0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const below = (n: number): [number, number, number] => [mid[0], mid[1] - Math.cos(SLOPE) * n, mid[2] - Math.sin(SLOPE) * n];
  add(dark, new THREE.BoxGeometry(50, 3, length), below(1.5), SLOPE);
  for (const s of [-1, 1]) { const rail = add(yellow, new THREE.BoxGeometry(4, 9, length), below(3), SLOPE); rail.position.x = s * 27; }
  add(yellow, new RoundedBoxGeometry(58, 15, 120, 3, 3), [0, 17, 22]);
  for (const z of [62, -20]) for (const s of [-1, 1]) add(dark, new THREE.CylinderGeometry(11, 11, 9, 28), [s * 30, 11, z]).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) add(steel, new THREE.BoxGeometry(4, 52, 4), [s * 18, 46, -22]);
  group.visible = false;
  return group;
}

// Too wide or too deep: the bag rests on the rim. Otherwise it goes down to the base.
function targetFor(dims: Dims, box: Dims | null): Target {
  const [h, w, d] = sorted(dims);
  const lim = box && sorted(box);
  const jammed = lim && (w > lim[1] || d > lim[2]);
  return { size: new THREE.Vector3(w, h, d), y: !lim ? 0 : jammed ? FLOOR + lim[0] : FLOOR, aim: jammed ? 57 : 28, far: jammed ? 300 : 205 };
}

export default function Sizer(props: Props) {
  const { shape, dims, box, play } = props;
  const host = useRef<HTMLDivElement>(null);
  const update = useRef<((dims: Dims, box: Dims | null) => void) | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const start = useRef<(() => void) | null>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      latest.current.onFail();
      return; // No WebGL: the flat drawing under this layer stays visible.
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.NeutralToneMapping;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.75;
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(-50, 150, 80);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 6;
    Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 130, bottom: -60, near: 10, far: 320 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ opacity: 0.22 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(sun, ground);

    const camera = new THREE.PerspectiveCamera(28, 1, 10, 900);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = controls.enablePan = false;
    controls.minPolarAngle = 0.9;
    controls.maxPolarAngle = 1.5;
    renderer.domElement.style.touchAction = "pan-y"; // keep page scrolling on phones

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let bag: THREE.Group | null = null;
    let natural = new THREE.Vector3(1, 1, 1);
    let frame: THREE.Group | null = null;
    let frameKey = "";
    let raf = 0, last = 0, alive = true;
    let y = 0, speed = 0;
    const size = new THREE.Vector3();
    let target: Target = targetFor(latest.current.dims, latest.current.box);

    const draw = () => renderer.render(scene, camera);
    const free = (g: THREE.Object3D) => g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) {
        m.map?.dispose(); m.normalMap?.dispose(); m.roughnessMap?.dispose(); m.metalnessMap?.dispose(); m.dispose();
      }
    });
    // Closer when the bag is down, further back when it sits on the rim. Keeps the angle the visitor turned to.
    const look = (t: number) => {
      const offset = camera.position.clone().sub(controls.target);
      controls.target.y += (target.aim - controls.target.y) * t;
      offset.setLength(offset.length() + (target.far - offset.length()) * t);
      camera.position.copy(controls.target).add(offset);
    };
    const place = () => {
      if (!bag) return;
      bag.scale.set(size.x / natural.x, size.y / natural.y, size.z / natural.z);
      bag.position.y = y;
    };
    let airport = buildAirport("탑승구");
    let cabin = buildCabin(3);
    let built = "null|3";
    const hold = buildHold();
    scene.add(airport, cabin.group, hold);
    // The scenes are wider than the sizer, so the shadow area grows while one plays.
    const shadowReach = (r: number) => {
      Object.assign(sun.shadow.camera, { left: -r, right: r });
      sun.shadow.camera.updateProjectionMatrix();
    };
    let cut: Cutscene | null = null, cutAt = 0, said = "";
    const home = new THREE.Vector3(150, 71, 250); // resting view direction

    const endCut = () => {
      if (!cut) return;
      cut = null;
      said = "";
      airport.visible = cabin.group.visible = hold.visible = false;
      if (frame) frame.visible = true;
      bag?.rotation.set(0, 0, 0);
      shadowReach(80);
      controls.enabled = true;
      latest.current.onCaption(null);
      bag?.position.set(0, target.y, 0);
      y = target.y;
      speed = 0;
      size.copy(target.size);
      controls.target.set(0, target.aim, 0);
      camera.position.copy(controls.target).add(home.clone().setLength(target.far));
      controls.update();
      place();
      draw();
    };
    const cutStep = (now: number) => {
      if (!cut || !bag) return;
      const t = (now - cutAt) / 1000;
      if (t >= cut.length) { raf = 0; return endCut(); }
      const inside = t >= cut.planeAt;
      airport.visible = !inside;
      cabin.group.visible = inside && cut.plane === "cabin";
      hold.visible = inside && cut.plane === "hold";
      if (frame) frame.visible = !inside;
      bag.position.set(...sample(cut.bag, t));
      bag.rotation.x = sample(cut.tilt, t)[0];
      cabin.door.rotation.x = sample(cut.door, t)[0];
      camera.position.set(...sample(cut.camera, t));
      const [ax, ay, az] = sample(cut.aim, t);
      camera.lookAt(ax, ay - 15, az); // leaves room for the caption at the bottom
      const text = captionAt(cut, t);
      if (text !== said) latest.current.onCaption((said = text));
      draw();
      raf = requestAnimationFrame(cutStep);
    };
    const startCut = () => {
      const now = latest.current;
      if (still || !bag) return;
      cancelAnimationFrame(raf);
      const wanted = `${now.flight}|${now.seats}`;
      if (wanted !== built) {
        scene.remove(airport, cabin.group);
        free(airport); free(cabin.group);
        airport = buildAirport(now.flight ?? "탑승구");
        cabin = buildCabin(now.seats);
        scene.add(airport, cabin.group);
        built = wanted;
      }
      cut = buildCutscene(now.dims, now.box, now.over, now.sumLimit);
      if (now.flight) cut.captions[0][1] = `${now.flight} ${cut.captions[0][1]}`;
      size.copy(target.size);
      place();
      airport.visible = true;
      controls.enabled = false;
      shadowReach(170);
      cutAt = performance.now();
      raf = requestAnimationFrame(cutStep);
    };

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      size.lerp(target.size, 1 - Math.exp(-12 * dt));
      speed -= 420 * dt;
      y += speed * dt;
      if (y <= target.y) { y = target.y; speed = speed < -30 ? -speed * 0.16 : 0; } // one small knock on landing
      look(1 - Math.exp(-7 * dt));
      place();
      draw();
      const moving = Math.abs(controls.target.y - target.aim) > 0.05 || y !== target.y || speed !== 0 || size.distanceTo(target.size) > 0.02;
      raf = moving && alive ? requestAnimationFrame(step) : 0;
    };

    const set = (nextDims: Dims, nextBox: Dims | null) => {
      if (cut) { cancelAnimationFrame(raf); raf = 0; endCut(); }
      const key = String(nextBox);
      const newFrame = key !== frameKey;
      if (newFrame) {
        if (frame) { scene.remove(frame); free(frame); }
        frame = nextBox && buildFrame(nextBox);
        if (frame) scene.add(frame);
        frameKey = key;
      }
      const next = targetFor(nextDims, nextBox);
      const lifted = newFrame || next.y !== target.y;
      target = next;
      if (still) { y = target.y; size.copy(target.size); look(1); place(); draw(); return; }
      if (lifted) { y = 72; speed = 0; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    };

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    };
    controls.target.set(0, 57, 0);
    camera.position.set(150, 128, 250);
    controls.update();
    controls.addEventListener("change", draw);
    const watch = new ResizeObserver(resize);
    watch.observe(el);

    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    loader.load(`/models/${shape}.glb`, ({ scene: model }) => {
      if (!alive) return free(model);
      const bounds = new THREE.Box3().setFromObject(model);
      const s = bounds.getSize(new THREE.Vector3());
      const turn = s.z > s.x; // width must run along x
      const inner = new THREE.Group();
      inner.add(model);
      if (turn) inner.rotation.y = -Math.PI / 2;
      const b2 = new THREE.Box3().setFromObject(inner);
      const c = b2.getCenter(new THREE.Vector3());
      inner.position.set(-c.x, -b2.min.y, -c.z);
      natural = b2.getSize(new THREE.Vector3());
      model.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
      bag = new THREE.Group();
      bag.add(inner);
      scene.add(bag);
      size.copy(target.size);
      el.append(renderer.domElement);
      resize();
      latest.current.onReady();
      frameKey = "none";
      set(latest.current.dims, latest.current.box);
      update.current = set;
      start.current = startCut;
      stop.current = () => { cancelAnimationFrame(raf); raf = 0; endCut(); };
      if (latest.current.play > 0) startCut();
    }, undefined, () => alive && latest.current.onFail()); // Model failed to load: the flat drawing stays.

    return () => {
      alive = false;
      update.current = start.current = stop.current = null;
      latest.current.onCaption(null);
      free(airport);
      free(cabin.group);
      free(hold);
      cancelAnimationFrame(raf);
      watch.disconnect();
      controls.dispose();
      if (bag) free(bag);
      if (frame) free(frame);
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [shape]);

  const key = `${dims}|${box}`;
  useEffect(() => { update.current?.(latest.current.dims, latest.current.box); }, [key]);

  // play counts up for each viewing; 0 means skipped or not wanted.
  useEffect(() => { play > 0 ? start.current?.() : stop.current?.(); }, [play]);

  return <div ref={host} style={{ position: "absolute", inset: 0 }} aria-hidden="true" />;
}
