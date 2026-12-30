"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { Bag, Dims } from "@/lib/fit";

type Props = { shape: Bag["shape"]; dims: Dims; box: Dims | null; onReady: () => void };
type Target = { size: THREE.Vector3; y: number; aim: number; far: number };

const TUBE = 1.4;
const FLOOR = 5; // the sizer stands on short legs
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

// Too wide or too deep: the bag rests on the rim. Otherwise it goes down to the base.
function targetFor(dims: Dims, box: Dims | null): Target {
  const [h, w, d] = sorted(dims);
  const lim = box && sorted(box);
  const jammed = lim && (w > lim[1] || d > lim[2]);
  return { size: new THREE.Vector3(w, h, d), y: !lim ? 0 : jammed ? FLOOR + lim[0] : FLOOR, aim: jammed ? 57 : 28, far: jammed ? 300 : 205 };
}

export default function Sizer({ shape, dims, box, onReady }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const update = useRef<((dims: Dims, box: Dims | null) => void) | null>(null);
  const latest = useRef({ dims, box, onReady });
  latest.current = { dims, box, onReady };

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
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
    }, undefined, () => {}); // Model failed to load: the flat drawing stays.

    return () => {
      alive = false;
      update.current = null;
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

  return <div ref={host} style={{ position: "absolute", inset: 0 }} aria-hidden="true" />;
}
