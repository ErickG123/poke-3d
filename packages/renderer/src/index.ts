import type { SceneDefinition } from "../../scene-content/src/index";
import { XRHitProvider } from "../../ar-tracking/src/xr";
import type { HitSession, HitFrame } from "../../ar-tracking/src/xr";
import type { Effect } from "../../effects/src/index";
import { effectForMove } from "../../effects/src/index";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  creatureById,
  moveById,
  spriteUrl,
  catalogFraming,
  animationFrame,
} from "../../catalog/src/index";
import { spriteFraming } from "../../catalog/src/sprite-framing";
import type { Pose } from "../../ar-tracking/src/index";
import type { ArenaId } from "../../catalog/src/index";
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function mesh(
  g: THREE.BufferGeometry,
  c: string,
  opts: THREE.MeshStandardMaterialParameters = {},
) {
  return new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      color: c,
      flatShading: true,
      roughness: 0.83,
      ...opts,
    }),
  );
}
function oval(
  parent: THREE.Group,
  c: string,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  d: number,
  detail = 1,
) {
  const m = mesh(new THREE.IcosahedronGeometry(1, detail), c);
  m.scale.set(a, b, d);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function cone(
  parent: THREE.Group,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  n = 5,
) {
  const m = mesh(new THREE.ConeGeometry(r, h, n), c);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function limb(
  parent: THREE.Group,
  c: string,
  a: THREE.Vector3,
  b: THREE.Vector3,
  r: number,
) {
  const m = mesh(
    new THREE.CylinderGeometry(r * 0.75, r, r * 0 + a.distanceTo(b), 5),
    c,
  );
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  parent.add(m);
}
function special(id: string): THREE.Group {
  const c = creatureById[id],
    g = new THREE.Group(),
    b = c.color,
    a = c.accent;
  if (c.body === "serpent") {
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      oval(
        g,
        b,
        Math.sin(t * 4) * 0.35,
        0.27 + Math.sin(t * Math.PI) * 0.25,
        -1.2 + t * 1.8,
        0.23 + t * 0.17,
        0.23 + t * 0.16,
        0.3,
      );
      if (i % 2 === 0)
        cone(
          g,
          a,
          Math.sin(t * 4) * 0.35,
          0.55 + t * 0.25,
          -1.2 + t * 1.8,
          0.11,
          0.35,
          4,
        );
    }
    oval(g, b, 0, 1, 0.55, 0.48, 0.45, 0.52);
    oval(g, a, 0, 0.83, 0.86, 0.35, 0.16, 0.24, 0);
  } else if (c.body === "tortoise") {
    oval(g, b, 0, 0.75, 0, 0.87, 0.55, 0.92);
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3;
      oval(
        g,
        a,
        Math.cos(t) * 0.48,
        1.05,
        Math.sin(t) * 0.48,
        0.31,
        0.21,
        0.31,
        0,
      );
    }
    for (const x of [-0.6, 0.6])
      for (const z of [-0.5, 0.5]) oval(g, b, x, 0.25, z, 0.24, 0.28, 0.31, 0);
    oval(g, b, 0, 0.65, 0.91, 0.43, 0.34, 0.44);
  } else if (c.body === "moth") {
    oval(g, b, 0, 1.15, 0, 0.3, 0.64, 0.36);
    oval(g, a, 0, 1.63, 0.14, 0.34, 0.32, 0.34);
    for (const sign of [-1, 1]) {
      const wing = oval(g, b, sign * 0.88, 1.38, -0.19, 0.78, 0.11, 0.64, 1);
      wing.rotation.z = sign * 0.38;
      oval(g, a, sign * 1.06, 1.5, -0.12, 0.25, 0.1, 0.27, 0);
      limb(g, a, V(sign * 0.15, 1.8, 0.14), V(sign * 0.4, 2.12, 0.23), 0.055);
    }
  } else if (c.body === "stag") {
    oval(g, b, 0, 0.91, 0, 0.39, 0.43, 0.77);
    for (const x of [-0.27, 0.27])
      for (const z of [-0.49, 0.48]) {
        limb(g, b, V(x, 0.83, z), V(x * 1.25, 0.13, z + 0.05), 0.11);
        oval(g, a, x * 1.25, 0.1, z + 0.1, 0.14, 0.12, 0.19, 0);
      }
    limb(g, b, V(0, 0.9, 0.5), V(0, 1.45, 0.64), 0.21);
    oval(g, b, 0, 1.52, 0.7, 0.33, 0.32, 0.41);
    for (const sign of [-1, 1]) {
      limb(g, a, V(sign * 0.18, 1.7, 0.6), V(sign * 0.54, 2.21, 0.42), 0.07);
      limb(g, a, V(sign * 0.4, 2, 0.48), V(sign * 0.75, 2.15, 0.48), 0.045);
    }
  } else if (c.body === "jelly") {
    oval(g, b, 0, 1.34, 0, 0.78, 0.49, 0.78);
    oval(g, a, 0, 1.6, 0, 0.46, 0.21, 0.46);
    for (let i = 0; i < 7; i++) {
      const t = (i * Math.PI * 2) / 7,
        x = Math.cos(t) * 0.5,
        z = Math.sin(t) * 0.5;
      limb(
        g,
        b,
        V(x, 1.15, z),
        V(x * 0.8, 0.48 + (i % 2) * 0.15, z * 0.8),
        0.08,
      );
      oval(g, a, x * 0.8, 0.45 + (i % 2) * 0.15, z * 0.8, 0.1, 0.15, 0.1, 0);
    }
  } else {
    oval(g, b, 0, 0.78, 0, 0.66, 0.48, 0.76);
    oval(g, a, 0, 0.8, 0.63, 0.44, 0.27, 0.42, 0);
    for (const sign of [-1, 1]) {
      oval(g, b, sign * 0.57, 0.43, 0.39, 0.33, 0.27, 0.42);
      for (let j = 0; j < 3; j++)
        cone(g, a, sign * (0.4 + j * 0.17), 0.25, 0.74, 0.1, 0.29, 4);
    }
    for (let j = 0; j < 4; j++)
      oval(g, a, 0, 1.08, -0.56 + j * 0.32, 0.4, 0.13, 0.21, 0);
  }
  if (c.body !== "moth" && c.body !== "jelly") {
    const y = c.body === "stag" ? 1.55 : c.body === "serpent" ? 1 : 0.7,
      z = c.body === "stag" ? 0.97 : c.body === "serpent" ? 0.94 : 0.96;
    for (const x of [-0.2, 0.2]) {
      oval(g, "#172631", x, y + 0.08, z, 0.105, 0.12, 0.07);
      oval(g, "#eef5d8", x, y + 0.12, z + 0.055, 0.035, 0.04, 0.03, 0);
    }
  } else
    for (const x of [-0.18, 0.18])
      oval(g, "#172631", x, 1.44, 0.64, 0.1, 0.12, 0.07);
  return g;
}
export function creature(id: string): THREE.Group {
  const c = creatureById[id];
  if (
    ["serpent", "tortoise", "moth", "stag", "jelly", "burrower"].includes(
      c.body,
    )
  )
    return special(id);
  const g = new THREE.Group(),
    base = c.color,
    accent = c.accent;
  const quad = c.body === "quad" || c.body === "amphibian" || c.body === "rock";
  const bodyY = quad ? 0.8 : 1.05;
  oval(g, base, 0, bodyY, 0, 0.58, quad ? 0.48 : 0.72, quad ? 0.9 : 0.48);
  oval(g, accent, 0, bodyY + 0.02, 0.38, 0.38, 0.45, 0.17);
  if (quad) {
    for (const x of [-0.4, 0.4])
      for (const z of [-0.56, 0.5]) {
        limb(g, base, V(x, 0.75, z), V(x * 1.15, 0.18, z + 0.08), 0.18);
        oval(g, accent, x * 1.15, 0.13, z + 0.14, 0.2, 0.13, 0.26, 0);
      }
  } else {
    for (const x of [-0.38, 0.38]) {
      limb(g, base, V(x, 0.85, 0), V(x, 0.2, 0.1), 0.21);
      oval(g, accent, x, 0.14, 0.19, 0.23, 0.15, 0.32, 0);
      limb(g, base, V(x * 1.4, 1.35, 0), V(x * 1.7, 0.85, 0.25), 0.17);
      oval(g, accent, x * 1.7, 0.83, 0.26, 0.17, 0.2, 0.18, 0);
    }
  }
  const hy = quad ? 1.18 : 1.78,
    hz = quad ? 0.65 : 0.18;
  oval(g, base, 0, hy, hz, 0.56, 0.48, 0.49);
  oval(g, accent, 0, hy - 0.18, hz + 0.36, 0.36, 0.2, 0.23, 0);
  for (const x of [-0.27, 0.27]) {
    oval(g, "#14202a", x, hy + 0.06, hz + 0.4, 0.14, 0.18, 0.095);
    oval(g, "#f1fbdf", x - 0.025, hy + 0.13, hz + 0.48, 0.055, 0.06, 0.04, 0);
  }
  if (c.body === "rock") {
    for (let i = 0; i < 5; i++) {
      const m = mesh(new THREE.OctahedronGeometry(0.34), accent);
      m.position.set(
        ((i % 3) - 1) * 0.32,
        1.27 + Math.floor(i / 3) * 0.2,
        -0.5 + Math.floor(i / 3) * 0.4,
      );
      m.scale.y = 1.5;
      g.add(m);
    }
  } else if (c.body === "fly") {
    for (const sign of [-1, 1]) {
      const wing = oval(
        g,
        accent,
        sign * 1.02,
        1.4,
        -0.18,
        0.95,
        0.12,
        0.44,
        0,
      );
      wing.rotation.z = sign * 0.3;
      const tip = oval(g, base, sign * 1.55, 1.53, -0.4, 0.47, 0.1, 0.32, 0);
      tip.rotation.z = sign * 0.4;
    }
  } else {
    const count = c.body === "plant" ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const m = cone(
        g,
        accent,
        (i - (count - 1) / 2) * 0.23,
        hy + 0.43,
        hz - 0.14,
        0.19,
        0.48 + (i % 2) * 0.22,
        4,
      );
      m.rotation.z = (i - (count - 1) / 2) * -0.23;
    }
  }
  if (quad || c.body === "biped") {
    limb(g, base, V(0, bodyY, -0.5), V(0, bodyY + 0.15, -1.17), 0.23);
    oval(g, accent, 0, bodyY + 0.23, -1.23, 0.24, 0.27, 0.35, 0);
  }
  return g;
}
function random(seed: number) {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function environment(arena: ArenaId): THREE.Group {
  const g = new THREE.Group(),
    r = random(319),
    forest = arena === "forest",
    crater = arena === "crater";
  const ground = forest ? "#548d64" : crater ? "#665680" : "#c9a56d";
  const base = mesh(
    new THREE.CylinderGeometry(5.25, 4.45, 0.85, 12),
    "#344857",
  );
  base.position.y = -0.65;
  g.add(base);
  const rim = mesh(
    new THREE.CylinderGeometry(5.32, 5.22, 0.16, 12),
    forest ? "#a6c27e" : crater ? "#a391c3" : "#eed09a",
  );
  rim.position.y = -0.23;
  g.add(rim);
  const land = mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.2, 12), ground);
  land.position.y = -0.09;
  g.add(land);
  // Broad central clearing, with the scenery confined to the perimeter.
  const path = mesh(
    new THREE.CylinderGeometry(3.85, 3.85, 0.022, 12),
    forest ? "#8ca578" : crater ? "#847099" : "#dec18c",
  );
  path.position.y = 0.02;
  g.add(path);
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2,
      rad = 4.05 + r() * 0.9,
      x = Math.cos(a) * rad,
      z = Math.sin(a) * rad;
    if (z > 2.8) continue;
    if (forest && i % 3 === 0) {
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);
      const trunk = mesh(
        new THREE.CylinderGeometry(0.11, 0.17, 0.8, 5),
        "#715744",
      );
      trunk.position.y = 0.4;
      tree.add(trunk);
      cone(tree, "#337854", 0, 1.08, 0, 0.63, 1.18, 6);
      cone(tree, "#62ab69", 0, 1.6, 0, 0.44, 0.9, 6);
      tree.scale.setScalar(0.65 + r() * 0.65);
      g.add(tree);
    } else if (crater && i % 2 === 0) {
      const m = mesh(
        new THREE.OctahedronGeometry(0.4 + r() * 0.25),
        "#ad8cfc",
        { emissive: "#442373", emissiveIntensity: 0.22 },
      );
      m.position.set(x, 0.34, z);
      m.scale.set(0.7, 1.6 + r(), 0.7);
      m.rotation.z = r() * 0.35;
      g.add(m);
    } else {
      const rock = oval(
        g,
        forest ? "#67856c" : crater ? "#635778" : "#897e70",
        x,
        0.12,
        z,
        0.16 + r() * 0.35,
        0.12 + r() * 0.34,
        0.18 + r() * 0.3,
        0,
      );
      rock.rotation.y = r() * 6;
      if (forest && i % 2 === 0) cone(g, "#9ec86c", x, 0.19, z, 0.13, 0.4, 4);
    }
  }
  for (const [x, z] of [
    [-1.9, 1.1],
    [1.9, -1.2],
  ]) {
    const disk = mesh(
      new THREE.CylinderGeometry(1.12, 1.2, 0.045, 32),
      forest ? "#6c956a" : crater ? "#74618b" : "#bca374",
    );
    disk.position.set(x, 0.055, z);
    g.add(disk);
    const ring = mesh(
      new THREE.RingGeometry(1.02, 1.045, 48),
      forest ? "#b1d391" : "#ddc9a5",
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.082, z);
    g.add(ring);
  }
  return g;
}
export interface SceneOptions {
  arena: ArenaId;
  left: string;
  right: string;
  quality: "low" | "high";
  reduced: boolean;
  ar?: boolean;
  diorama?: "village" | "woodland" | "ruins";
  explore?: boolean;
  extra?: [string, string];
  custom?: SceneDefinition;
  effectOverrides?: Record<string, Effect>;
}
export class ArenaScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private sprites: THREE.Sprite[] = [];
  private spriteIds: string[] = [];
  private spriteDirections = [1.12, -1.12];
  private root = new THREE.Group();
  private frame = 0;
  private resize: ResizeObserver;
  private clock = new THREE.Clock();
  private left: THREE.Group;
  private right: THREE.Group;
  private world: THREE.Group;
  private sparks: THREE.Group;
  private options: SceneOptions;
  private impact = 0;
  private fx = new THREE.Group();
  private fxStart = 0;
  private fxSide = 0;
  private fxMove = "spark";
  private fxDuration = 750;
  private fxArc = 0.7;
  private disposed = false;
  private xrSession: XRSession | null = null;
  private xrProvider = new XRHitProvider();
  private reticle: THREE.Mesh | null = null;
  constructor(
    private host: HTMLElement,
    options: SceneOptions,
  ) {
    this.options = options;
    this.scene.add(this.root);
    if (options.ar) this.root.visible = false;
    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, options.quality === "high" ? 2 : 1),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    host.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    this.camera.position.set(0, 6.2, 13.5);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.65, 0);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 20;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.scene.add(new THREE.HemisphereLight("#d5f8ff", "#9b7890", 2.3));
    const sun = new THREE.DirectionalLight("#fff0c6", 3.1);
    sun.position.set(-4, 9, 5);
    this.scene.add(sun);
    const rim = new THREE.DirectionalLight("#70d8ff", 2);
    rim.position.set(3, 4, -6);
    this.scene.add(rim);
    this.world = environment(options.arena);
    this.root.add(this.world);
    if (options.custom) {
      const props = new THREE.Group();
      for (const p of options.custom.props) {
        const g = new THREE.Group();
        g.position.set(p.x, 0.06, p.z);
        g.rotation.y = p.rotation;
        g.scale.setScalar(p.scale);
        if (p.type === "rock")
          oval(g, "#879a91", 0, 0.22, 0, 0.31, 0.3, 0.35, 0);
        if (p.type === "crystal") {
          const m = mesh(new THREE.OctahedronGeometry(0.28), "#af91e9");
          m.scale.y = 2;
          m.position.y = 0.42;
          g.add(m);
        }
        if (p.type === "tree") {
          limb(g, "#775840", V(0, 0, 0), V(0, 0.5, 0), 0.09);
          cone(g, "#528d60", 0, 0.68, 0, 0.28, 0.72, 6);
        }
        props.add(g);
      }
      this.root.add(props);
    }
    new GLTFLoader().load(
      "/generated/" + (options.diorama ?? options.arena) + ".glb",
      (gltf) => {
        if (this.disposed) {
          gltf.scene.traverse((o) => {
            if (o instanceof THREE.Mesh) o.geometry.dispose();
          });
          return;
        }
        gltf.scene.updateMatrixWorld(true);
        const groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
        gltf.scene.traverse((o) => {
          if (o instanceof THREE.Mesh && !Array.isArray(o.material)) {
            const geo = o.geometry.index
              ? o.geometry.toNonIndexed()
              : o.geometry.clone();
            geo.applyMatrix4(o.matrixWorld);
            for (const key of Object.keys(geo.attributes))
              if (key !== "position" && key !== "normal")
                geo.deleteAttribute(key);
            const list = groups.get(o.material) ?? [];
            list.push(geo);
            groups.set(o.material, list);
            o.geometry.dispose();
          }
        });
        const world = new THREE.Group();
        for (const [mat, geos] of groups) {
          const merged = mergeGeometries(geos);
          geos.forEach((g) => g.dispose());
          if (merged) world.add(new THREE.Mesh(merged, mat));
        }
        this.root.remove(this.world);
        this.world.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            (o.material as THREE.Material).dispose();
          }
        });
        this.world = world;
        this.root.add(world);
      },
      undefined,
      () => {
        /* Procedural fallback remains available. */
      },
    );
    this.left = this.addCreature(options.left, -1.9, 1.1, 1);
    this.right = this.addCreature(options.right, 1.9, -1.2, -1);
    if (options.extra) {
      this.spriteDirections.push(1.12, -1.12);
      this.addCreature(options.extra[0], -2.7, -1.25, 1);
      this.addCreature(options.extra[1], 2.7, 1.25, -1);
    }
    this.sparks = new THREE.Group();
    const r = random(8);
    for (let i = 0; i < 32; i++) {
      const m = mesh(
        new THREE.OctahedronGeometry(0.025 + r() * 0.035),
        "#b5f5cf",
        { emissive: "#63b99b", emissiveIntensity: 1 },
      );
      m.position.set((r() - 0.5) * 10, 0.3 + r() * 3, (r() - 0.5) * 9);
      this.sparks.add(m);
    }
    this.root.add(this.sparks);
    this.root.add(this.fx);
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(host);
    this.fit();
    this.tick();
  }
  private addCreature(id: string, x: number, z: number, dir: number) {
    const root = new THREE.Group(),
      model =
        id && !spriteUrl(id).startsWith("/api/")
          ? creature(id)
          : new THREE.Group();
    root.position.set(x, 0.1, z);
    model.rotation.y = dir === 1 ? 1.12 : -1.12;
    model.scale.setScalar(1.25);
    root.add(model);
    const shadow = mesh(new THREE.CircleGeometry(0.64, 24), "#263e37", {
      transparent: true,
      opacity: 0.38,
    });
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    root.add(shadow);
    this.root.add(root);
    if (!id) root.visible = false;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        transparent: true,
        alphaTest: 0.035,
        depthWrite: true,
      }),
    );
    sprite.visible = false;
    const framing = catalogFraming(id) ?? { ...spriteFraming(id), pivotX: 48 };
    sprite.center.set(framing.pivotX / 96, 1 - framing.pivotY / 96);
    sprite.scale.set(4.5 * framing.zoom, 4.5 * framing.zoom, 1);
    root.add(sprite);
    this.sprites.push(sprite);
    this.spriteIds.push(id);
    if (!id) return root;
    new THREE.TextureLoader().load(
      spriteUrl(id),
      (texture) => {
        if (this.disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.generateMipmaps = false;
        texture.repeat.set(1 / 24, 1 / 7);
        texture.offset.set(0, 1 - 1 / 7);
        sprite.visible = true;
        sprite.material.map = texture;
        sprite.material.needsUpdate = true;
        model.visible = false;
      },
      undefined,
      () => {
        /* Keep the 3D model on missing atlas. */
      },
    );
    return root;
  }
  private fit() {
    const w = this.host.clientWidth,
      h = this.host.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
  metrics() {
    const { render, memory } = this.renderer.info;
    return {
      drawCalls: render.calls,
      triangles: render.triangles,
      geometries: memory.geometries,
      textures: memory.textures,
    };
  }
  private tick = () => {
    if (this.disposed) return;
    const t = this.clock.getElapsedTime();
    if (!this.options.ar && !this.xrSession) this.controls.update();
    if (!this.options.reduced) {
      this.left.children[0].position.y = Math.sin(t * 2) * 0.035;
      this.right.children[0].position.y = Math.sin(t * 2 + 2) * 0.035;
      this.sparks.rotation.y = Math.sin(t * 0.12) * 0.06;
    }
    if (this.impact > 0) {
      this.right.children[0].rotation.z = Math.sin(this.impact * 0.6) * 0.12;
      this.left.children[0].rotation.z = -Math.sin(this.impact * 0.6) * 0.08;
    } else {
      this.right.children[0].rotation.z = 0;
      this.left.children[0].rotation.z = 0;
    }
    if (this.options.explore) {
      for (const [i, root] of [this.left, this.right].entries()) {
        const a = t * 0.24 + i * Math.PI;
        root.position.x = Math.cos(a) * 2.35;
        root.position.z = Math.sin(a) * 2.35;
        this.spriteDirections[i] = Math.atan2(-Math.sin(a), Math.cos(a));
      }
    }
    const cameraLocal = this.camera.position.clone();
    this.root.updateWorldMatrix(true, false);
    this.root.worldToLocal(cameraLocal);
    for (let i = 0; i < this.sprites.length; i++) {
      const sprite = this.sprites[i],
        root = sprite.parent!,
        map = sprite.material.map;
      if (!map) continue;
      const angle =
        this.spriteDirections[i] -
        Math.atan2(
          cameraLocal.x - root.position.x,
          cameraLocal.z - root.position.z,
        );
      const dir = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
      const action =
          this.impact > 0
            ? i % 2 === this.fxSide
              ? moveById[this.fxMove]?.effect === "damage"
                ? 2
                : 3
              : 4
            : this.options.explore
              ? 1
              : 0,
        frame = this.options.reduced
          ? 0
          : (animationFrame(this.spriteIds[i], action, dir, t * 1000) ??
            Math.floor(t * (this.impact > 0 ? 12 : 4)) % 3);
      map.offset.set((dir * 3 + frame) / 24, 1 - (action + 1) / 7);
    }
    if (this.impact > 0) {
      const u = Math.min(
        1,
        (performance.now() - this.fxStart) / this.fxDuration,
      );
      const from = this.fxSide === 0 ? V(-1.9, 1.5, 1.1) : V(1.9, 1.5, -1.2),
        to = this.fxSide === 0 ? V(1.9, 1.5, -1.2) : V(-1.9, 1.5, 1.1);
      const p = from.clone().lerp(to, Math.min(1, u * 1.45));
      p.y += Math.sin(u * Math.PI) * this.fxArc;
      this.fx.position.copy(p);
      this.fx.children.forEach((o, i) => {
        o.rotation.x += 0.08;
        o.rotation.y += 0.13;
        const k =
          u > 0.68
            ? Math.max(0.02, (1 - u) * 3)
            : 0.65 + Math.sin(u * 9 + i) * 0.16;
        o.scale.setScalar(k);
      });
      if (u >= 1) {
        this.impact = 0;
        this.fx.visible = false;
      }
    }
    this.renderer.render(this.scene, this.camera);
    if (!this.xrSession) this.frame = requestAnimationFrame(this.tick);
  };
  setPose(
    p: Pose | null,
    aspect: number,
    placement?: { scale: number; yaw: number; tilt: number },
  ) {
    if (!this.options.ar) return;
    this.root.visible = !!p;
    if (!p) return;
    const r = p.rotation,
      t = p.translation;
    this.camera.position.set(0, 0, 0);
    this.camera.quaternion.identity();
    this.camera.fov = (2 * Math.atan(1 / (2 * aspect)) * 180) / Math.PI;
    this.camera.near = 0.01;
    this.camera.far = 100;
    this.camera.updateProjectionMatrix();
    const m = new THREE.Matrix4().set(
      r[0][0],
      r[0][1],
      -r[0][2],
      t[0],
      r[1][0],
      r[1][1],
      -r[1][2],
      t[1],
      -r[2][0],
      -r[2][1],
      r[2][2],
      -t[2],
      0,
      0,
      0,
      1,
    );
    m.multiply(
      new THREE.Matrix4().makeRotationX(
        Math.PI / 2 + ((placement?.tilt ?? 0) * Math.PI) / 180,
      ),
    );
    m.multiply(
      new THREE.Matrix4().makeRotationY(
        ((placement?.yaw ?? 0) * Math.PI) / 180,
      ),
    );
    m.decompose(this.root.position, this.root.quaternion, this.root.scale);
    this.root.scale.multiplyScalar(0.11 * (placement?.scale ?? 1));
  }
  async startXR() {
    if (!navigator.xr || this.xrSession) throw Error("WebXR indisponível");
    const session = await navigator.xr.requestSession("immersive-ar", {
      requiredFeatures: ["hit-test"],
    });
    try {
      await this.xrProvider.start(session as HitSession);
      if (this.disposed) throw Error("Cena encerrada");
      this.xrSession = session;
      this.root.visible = false;
      this.reticle = mesh(new THREE.RingGeometry(0.08, 0.095, 32), "#a5f3c9", {
        side: THREE.DoubleSide,
      });
      this.reticle.geometry.rotateX(-Math.PI / 2);
      this.reticle.matrixAutoUpdate = false;
      this.reticle.visible = false;
      this.scene.add(this.reticle);
      session.addEventListener("select", () => {
        if (!this.reticle?.visible) return;
        this.reticle.matrix.decompose(
          this.root.position,
          this.root.quaternion,
          this.root.scale,
        );
        this.root.scale.setScalar(0.11);
        this.root.visible = true;
      });
      session.addEventListener("end", () => this.endXR(), { once: true });
      cancelAnimationFrame(this.frame);
      this.renderer.xr.enabled = true;
      await this.renderer.xr.setSession(session);
      this.renderer.setAnimationLoop((_time, frame) => {
        const space = this.renderer.xr.getReferenceSpace();
        if (frame && space && this.reticle) {
          const matrix = this.xrProvider.matrix(frame as HitFrame, space);
          this.reticle.visible = !!matrix;
          if (matrix) this.reticle.matrix.fromArray(matrix);
        }
        this.tick();
      });
    } catch (e) {
      this.xrProvider.stop();
      await session.end().catch(() => {});
      this.endXR();
      throw e;
    }
  }
  private endXR() {
    this.xrProvider.stop();
    this.xrSession = null;
    this.renderer.setAnimationLoop(null);
    this.renderer.xr.enabled = false;
    if (this.reticle) {
      this.scene.remove(this.reticle);
      this.reticle.geometry.dispose();
      (this.reticle.material as THREE.Material).dispose();
      this.reticle = null;
    }
    this.root.position.set(0, 0, 0);
    this.root.quaternion.identity();
    this.root.scale.setScalar(1);
    this.root.visible = true;
    this.camera.position.set(0, 6.2, 13.5);
    this.camera.quaternion.identity();
    this.controls.target.set(0, 0.65, 0);
    this.controls.update();
    if (!this.disposed) this.frame = requestAnimationFrame(this.tick);
  }
  hit(move = "spark", side = 0, override?: Effect) {
    this.fx.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    this.fx.clear();
    const m = moveById[move] ?? moveById.spark,
      e = override ?? this.options.effectOverrides?.[m.id] ?? effectForMove(m),
      r = random(43);
    this.fxDuration = e.duration;
    this.fxArc = e.arc;
    for (let i = 0; i < e.particles; i++) {
      const geometry =
        i === 0
          ? new THREE.IcosahedronGeometry(0.23, 1)
          : m.element === "mineral"
            ? new THREE.OctahedronGeometry(0.11)
            : m.element === "flora"
              ? new THREE.TetrahedronGeometry(0.12)
              : new THREE.SphereGeometry(0.075, 5, 4);
      const part = mesh(geometry, e.color, {
        emissive: e.color,
        emissiveIntensity: 1.4,
      });
      if (i > 0)
        part.position.set(
          (r() - 0.5) * 0.9,
          (r() - 0.5) * 0.9,
          (r() - 0.5) * 0.9,
        );
      this.fx.add(part);
    }
    this.fxMove = move;
    this.fxSide = side;
    this.fxStart = performance.now();
    this.fx.visible = true;
    this.impact = 1;
  }
  reset() {
    this.camera.position.set(0, 6.2, 13.5);
    this.controls.target.set(0, 0.65, 0);
    this.controls.update();
  }
  dispose() {
    this.disposed = true;
    if (this.xrSession) void this.xrSession.end().catch(() => {});
    this.xrProvider.stop();
    this.renderer.setAnimationLoop(null);
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.controls.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => m.dispose());
      } else if (o instanceof THREE.Sprite) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
