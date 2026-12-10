import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// Lift a coral out of the pool and turn it in your hands. Out of the water you see the bare museum scan.
const POSE = { elkhorn: [-0.95, 0, 0], staghorn: [Math.PI - 0.15, 0, 0], brain: [0.3, 0, 0], needle: [0.35, 0, 0], hood: [0.45, 0, 0], galaxy: [0.6, 0, 0], mushroom: [0.95, 0, 0], table: [0.55, 0, 0], honeycomb: [0.5, 0, 0], starfish: [1.2, 0, 0], clamshell: [0.8, 0, 0], cauliflower: [0.5, 0, 0], suncoral: [0.6, 0, 0], lobster: [1.0, 0, 0], oyster: [0, 0, 0], oysterteeth: [Math.PI / 2 + 0.75, 0, 0], oysterpipe: [0, 0, 0], oysterpipe2: [Math.PI / 2, 0, 0], bluecrab: [1.05, 0, 0], roots: [0.75, 0, 0], roots2: [0.75, 0, 0], root: [0.1, 0, 0] };
export class Specimen {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20); this.camera.position.z = 3.4;
    const key = new THREE.DirectionalLight(0xfff1dc, 3.2); key.position.set(-2, 3, 2.5); const rim = new THREE.DirectionalLight(0x9fe6ee, 2.2); rim.position.set(2.5, -0.5, -2);
    this.scene.add(key, rim); this.spin = new THREE.Group(); this.scene.add(this.spin);
    this.amount = 0; this.kind = null; this.vel = new THREE.Vector2(); this.held = null; this.zero = new THREE.Matrix4().makeScale(0, 0, 0); this.meshes = {};
  }
  lift(pick, reef) {
    this.pick = pick; this.kind = pick.kind; this.spin.clear(); this.spin.rotation.set(0, 0, 0); this.vel.set(0.012, 0);
    const file = reef.scans[pick.kind] ? pick.kind : pick.kind + "-far", scan = reef.scans[file]; const m = (this.meshes[file] ??= new THREE.Mesh(scan.geometry, new THREE.MeshStandardMaterial({ map: scan.material.map, normalMap: scan.material.normalMap, aoMap: scan.material.aoMap, roughness: 0.75, vertexColors: !!scan.geometry.attributes.color, color: scan.geometry.attributes.color ? 0x9a9a9a : pick.kind === "elkhorn" ? 0xffffff : 0xfff6ea })));
    if (pick.kind.startsWith("root")) m.material.normalScale.set(2.2, 2.2); m.rotation.set(...POSE[pick.kind]); this.spin.add(m);
    pick.mesh.setMatrixAt(pick.index, this.zero); pick.mesh.instanceMatrix.needsUpdate = true;
  }
  back() { const p = this.pick; if (!p) return; p.mesh.setMatrixAt(p.index, p.matrix); p.mesh.instanceMatrix.needsUpdate = true; this.pick = this.kind = null; }
  grab(e) { this.held = [e.clientX, e.clientY]; }
  release() { this.held = null; }
  drag(e) { if (!this.held) return; this.vel.set((e.clientX - this.held[0]) * 0.006, (e.clientY - this.held[1]) * 0.006); this.spin.rotation.y += this.vel.x; this.spin.rotation.x = THREE.MathUtils.clamp(this.spin.rotation.x + this.vel.y, -1.1, 1.1); this.held = [e.clientX, e.clientY]; }
  update(dt) {
    this.amount += ((this.kind ? 1 : 0) - this.amount) * (1 - Math.exp(-dt * (this.kind ? 4 : 6))); if (this.amount < 0.004) this.amount = 0;
    if (!this.held) { this.vel.x += (0.22 * dt - this.vel.x) * (1 - Math.exp(-dt * 2.2)); this.spin.rotation.y += this.vel.x; this.spin.rotation.x *= Math.exp(-dt * 0.7); }
  }
  render(renderer) {
    if (this.amount === 0) return;
    if (!this.scene.environment) { const g = new THREE.PMREMGenerator(renderer); this.scene.environment = g.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.55; }
    const a = innerWidth / innerHeight, tall = innerWidth <= 820; this.camera.aspect = a; this.camera.updateProjectionMatrix();
    const e = 1 - Math.pow(1 - this.amount, 2); this.spin.position.set(tall ? 0 : 0.36 * Math.min(a, 1.9), (tall ? 0.36 : 0) - (1 - e) * 1.1, 0); this.spin.scale.setScalar((tall ? Math.min(1, a * 1.12) : 1.22) * (0.5 + 0.5 * e));
    renderer.clearDepth(); renderer.render(this.scene, this.camera);
  }
}
