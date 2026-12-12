import { useMemo } from "react";
import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import { Outlines } from "@react-three/drei";
import { skillGroups } from "@/data/portfolio";
import { placedRooms } from "../layout";
import { FENCE_GROUPS, LOOSE_GROUPS } from "../physicsGroups";
import { createCanvasTexture, DISPLAY_FONT, INK } from "./canvas";
import { roomFrame, type V3 } from "./parts";

// Bumpable blocks and barrels labelled with the technologies from the skills data. They live in
// the Workshop: an invisible fence across its doorway stops them (and only them) from leaving.

const COLOURS = ["#FF8A3D", "#3D7BD9", "#22A58D", "#F2C230", "#9B5DE5", "#D9577A", "#4C9F45", "#E85D4A"];
const SPOTS: V3[] = [
  [-4.6, 0, -1.2],
  [-3.4, 0, 0.6],
  [-4.8, 0, 2.4],
  [-3.2, 0, 3.6],
  [3.4, 0, -1.0],
  [4.7, 0, 0.8],
  [3.2, 0, 2.6],
  [4.8, 0, 3.8],
  [-5.2, 0, -5.2],
  [5.2, 0, -5.4],
  [-2.2, 0, -4.4],
  [2.4, 0, -4.6],
];

const labelTexture = (text: string, colour: string) =>
  createCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const size = text.length > 8 ? 40 : text.length > 5 ? 52 : 66;
    ctx.font = `800 ${size}px ${DISPLAY_FONT}`;
    ctx.fillText(text, w / 2, h / 2, w - 36);
  });

const TechBlock = ({ text, colour, position, barrel }: { text: string; colour: string; position: V3; barrel: boolean }) => {
  const texture = useMemo(() => labelTexture(text, colour), [text, colour]);
  return (
    <RigidBody
      position={[position[0], barrel ? 0.45 : 0.35, position[2]]}
      rotation={[0, (position[0] * 7 + position[2] * 3) % Math.PI, 0]}
      colliders={false}
      linearDamping={0.6}
      angularDamping={0.6}
      collisionGroups={LOOSE_GROUPS}
    >
      {barrel ? (
        <>
          <CylinderCollider args={[0.45, 0.38]} mass={6} friction={0.6} collisionGroups={LOOSE_GROUPS} />
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.9, 20]} />
            <meshStandardMaterial map={texture} />
            <Outlines thickness={0.035} color={INK} />
          </mesh>
        </>
      ) : (
        <>
          <CuboidCollider args={[0.35, 0.35, 0.35]} mass={5} friction={0.6} collisionGroups={LOOSE_GROUPS} />
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.7, 0.7, 0.7]} />
            <meshStandardMaterial map={texture} />
            <Outlines thickness={0.035} color={INK} />
          </mesh>
        </>
      )}
    </RigidBody>
  );
};

const LooseTech = () => {
  const room = placedRooms.find((r) => r.def.id === "workshop");
  if (!room) return null;
  const frame = roomFrame(room);
  const tech = skillGroups.flatMap((g) => g.tech).slice(0, SPOTS.length);
  return (
    <group position={frame.position} rotation={[0, frame.rotationY, 0]}>
      {tech.map((name, i) => (
        <TechBlock key={name} text={name} colour={COLOURS[i % COLOURS.length]} position={SPOTS[i]} barrel={i % 3 === 2} />
      ))}
      {/* Fence across the doorway: stops loose props, lets the rover through. */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[room.door.width / 2 + 0.4, 1.5, 0.15]}
          position={[0, 1.5, frame.halfDepth + 0.1]}
          collisionGroups={FENCE_GROUPS}
        />
      </RigidBody>
    </group>
  );
};

export default LooseTech;
