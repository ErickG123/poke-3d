import * as THREE from "three";
import { creature } from "./scene";
import { creatureById } from "../../../packages/catalog/src/index";
import { spriteFraming } from "../../../packages/catalog/src/sprite-framing";
export const actions = [
  "idle",
  "walk",
  "attack",
  "cast",
  "hit",
  "faint",
  "win",
] as const;
export function exportSprite(id: string) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: false,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(96, 96);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  const framing = spriteFraming(id);
  const extent = 1.8 * framing.zoom;
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(
      -extent,
      extent,
      extent,
      -extent,
      0.1,
      50,
    );
  camera.position.set(0, 3.1, 7);
  camera.lookAt(0, 0.95, 0);
  scene.add(new THREE.HemisphereLight("#d5f8ff", "#9b7890", 2.3));
  const sun = new THREE.DirectionalLight("#fff0c6", 3.1);
  sun.position.set(-4, 9, 5);
  scene.add(sun);
  const rim = new THREE.DirectionalLight("#70d8ff", 2);
  rim.position.set(3, 4, -6);
  scene.add(rim);
  const model = creature(id);
  scene.add(model);
  const sheet = document.createElement("canvas");
  sheet.width = 96 * 24;
  sheet.height = 96 * 7;
  const ctx = sheet.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const frames: {
    action: string;
    direction: number;
    frame: number;
    x: number;
    y: number;
    duration: number;
  }[] = [];
  actions.forEach((action, row) => {
    for (let dir = 0; dir < 8; dir++)
      for (let frame = 0; frame < 3; frame++) {
        const phase = frame - 1;
        model.rotation.order = "YXZ";
        model.rotation.set(0, (dir * Math.PI) / 4, 0);
        model.position.set(0, 0, 0);
        model.scale.setScalar(1);
        if (action === "idle") model.position.y = frame === 1 ? 0.025 : 0;
        if (action === "walk") {
          const body = creatureById[id].body;
          const flying = ["fly", "moth", "jelly"].includes(body);
          model.rotation.z = phase * (body === "serpent" ? 0.16 : 0.06);
          model.position.y = frame === 1 ? (flying ? 0.14 : 0.045) : 0;
          if (flying) model.rotation.x = phase * 0.09;
        }
        if (action === "attack") {
          model.rotation.x = [-0.12, 0.32, 0][frame];
          model.position.y = frame === 1 ? 0.08 : 0;
        }
        if (action === "cast") {
          model.scale.setScalar([0.97, 1.05, 1][frame]);
          model.rotation.x = [-0.15, 0.08, 0][frame];
        }
        if (action === "hit") model.rotation.z = [-0.08, 0.23, 0][frame];
        if (action === "faint") {
          model.rotation.z = [0, 0.55, 1.05][frame];
          model.position.y = frame * 0.025;
          model.scale.setScalar([1, 0.98, 0.9][frame]);
        }
        if (action === "win") {
          model.position.y = frame === 1 ? 0.18 : 0;
          model.rotation.z = phase * 0.08;
        }
        renderer.render(scene, camera);
        const x = (dir * 3 + frame) * 96,
          y = row * 96;
        ctx.drawImage(renderer.domElement, x, y);
        frames.push({
          action,
          direction: dir,
          frame,
          x,
          y,
          duration: action === "idle" ? 250 : 110,
        });
      }
  });
  model.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  renderer.dispose();
  return {
    png: sheet.toDataURL("image/png"),
    metadata: {
      version: 1,
      id,
      width: 96,
      height: 96,
      columns: 24,
      rows: 7,
      pivot: [48, framing.pivotY],
      directions: 8,
      frames,
    },
  };
}
