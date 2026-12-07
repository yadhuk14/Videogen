// Toy lab: our 3D vinyl-toy cast standing in the real bridge world (same light rig, ink, lens blur, bloom, grade,
// house style) so the look can be approved before any short uses it. The world's flat card cast is hidden.
// Frames:  0-2  line-up of 4 figures at yaw 0 / 40 / 90 deg (front, 3/4, side)
//          10-17 soldier close-up, one expression each (EXPR_CYCLE)
//          20-35 walk cycle strip (marching line-up), 30 fps
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "../videos/bridge/world";
import { InkPass, noInkFallback } from "../videos/bridge/ink";
import { LensBlur } from "../videos/bridge/lensblur";
import { GradeEffect, GRADES, gradeFor } from "../videos/bridge/grade";
import { Kit } from "../videos/bridge/build";
import { LOOK, LIGHTS } from "../videos/bridge/lights";
import { applyHouse } from "../house/style";
import { ToyRig } from "./rig";
import { walk, idle, blinkAt, EXPR_CYCLE, mix } from "./pose";
import { soldier, OFFICER, KID, PARENT } from "../videos/bridge/toon";

applyHouse((getInputProps() as { house?: string }).house, LOOK, LIGHTS, GRADES);
export const TOYLAB_FRAMES = 36;
const SHOT = 1, SHOT_F = 60; // a calm day shot looking along the bridge deck

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("toy kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const fwd = new THREE.Vector3(), right = new THREE.Vector3(), base = new THREE.Vector3();

const Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const cast = useMemo(() => {
    const g = new THREE.Group();
    const rigs = [soldier(0), OFFICER, PARENT, KID].map((o) => new ToyRig(o));
    rigs.forEach((r) => g.add(r.root));
    return { g, rigs };
  }, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, 1),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);

  const cam = camera as THREE.PerspectiveCamera;
  world.update(SHOT, SHOT_F, cam, scene);
  // hide the template's flat card cast + effect cards
  const w = world as unknown as { actors: { mesh: THREE.Mesh }[]; swing?: { mesh: THREE.Mesh }; fxs?: { mesh: THREE.Mesh }[] };
  for (const a of w.actors ?? []) a.mesh.visible = false;
  if (w.swing) w.swing.mesh.visible = false;
  for (const e of w.fxs ?? []) e.mesh.visible = false;
  if (!cast.g.parent) world.root.add(cast.g);

  // stage the toys on the deck in front of the lens
  cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  right.set(-fwd.z, 0, fwd.x);
  const closeUp = f >= 10 && f < 20, walking = f >= 20;
  const dist = closeUp ? 1.55 : 8.6;
  base.copy(cam.position).addScaledVector(fwd, dist);
  base.y = cam.position.y - (closeUp ? 1.25 : 1.55);
  const faceCam = Math.atan2(-fwd.x, -fwd.z);
  const yaw = f === 1 ? 0.7 : f === 2 ? Math.PI / 2 : 0;
  cast.rigs.forEach((r, i) => {
    const show = !closeUp || i === 0;
    r.root.visible = show;
    if (!show) return;
    const x = closeUp ? 0 : (i - 1.5) * 0.85 - 0.35;
    r.root.position.copy(base).addScaledVector(right, x);
    r.root.rotation.set(0, faceCam + (walking ? -Math.PI / 2 : yaw), 0);
    const t = f / 30;
    if (closeUp) r.pose(mix(idle(t, i), { expr: EXPR_CYCLE[f - 10], blink: 0 }));
    else if (walking) r.pose(mix(walk((f - 20) / 10 + i * 0.5, i === 3 ? 1.2 : 1, i === 0), { expr: i === 3 ? "laugh" : "smile", blink: blinkAt(f, i) }));
    else r.pose(mix(idle(t, i), { expr: (["grin", "stern", "smile", "laugh"] as const)[i], blink: 0 }));
  });
  noInkFallback(world.root);
  fx.lens.focus = dist; fx.lens.cInf = closeUp ? 13 : 9;
  gradeFor(fx.grade, "day");
  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    </>
  );
};

export const ToyLab: React.FC = () => {
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.2, far: 1500 }}>
        <Inner kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
