import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CylinderCollider } from "@react-three/rapier";
import type { Group } from "three";
import { DISPLAY_FONT, INK } from "./canvas";
import { Ball, Block, Cylinder, Picture, type V3 } from "./parts";

// A toy-style rear-engine sports coupe (911 Turbo S-inspired: fastback roofline, round
// headlights, wide rear hips, big rear wing). No badges or logos. It turns slowly on a display
// platform.

const PAINT = "#C8102E";
const TRIM = "#1E2028";
const GLASS = "#9CC7E0";

const Wheel = ({ position }: { position: V3 }) => (
  <group position={position}>
    <Cylinder radius={0.36} height={0.3} rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]} color={TRIM} segments={20} />
    <Cylinder radius={0.22} height={0.31} rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]} color="#C9CDD6" segments={10} outline={false} />
  </group>
);

const Coupe = () => (
  <group>
    {/* Lower body, a touch wider at the back. */}
    <Block size={[1.75, 0.42, 4.2]} position={[0, 0.5, 0]} color={PAINT} />
    {[-1, 1].map((side) => (
      <Block key={side} size={[0.16, 0.38, 1.5]} position={[side * 0.92, 0.55, -1.05]} color={PAINT} />
    ))}
    {/* Bonnet sloping down to the nose. */}
    <Block size={[1.6, 0.14, 1.4]} position={[0, 0.74, 1.35]} rotation={[0.12, 0, 0]} color={PAINT} />
    {/* Rounded bubble roof sloping down into the tail, with a glass band around it. */}
    <Ball radius={1} scale={[0.7, 0.5, 1.45]} position={[0, 0.62, -0.45]} color={PAINT} detail={3} />
    <Ball radius={1} scale={[0.71, 0.4, 1.05]} position={[0, 0.66, -0.2]} color={GLASS} detail={3} outline={false} />
    <Ball radius={1} scale={[0.66, 0.42, 0.95]} position={[0, 0.72, -0.3]} color={PAINT} detail={3} outline={false} />
    {/* Round headlights and a full-width tail-light bar. */}
    {[-1, 1].map((side) => (
      <group key={side}>
        <Cylinder radius={0.17} height={0.1} position={[side * 0.55, 0.72, 2.06]} rotation={[Math.PI / 2 - 0.15, 0, 0]} color="#FFF6D8" glow outline={false} />
        <Block size={[0.06, 0.28, 0.55]} position={[side * 0.88, 0.5, 1.6]} color={TRIM} outline={false} />
      </group>
    ))}
    <Block size={[1.7, 0.08, 0.04]} position={[0, 0.66, -2.11]} color="#FF2D3F" glow outline={false} />
    <Block size={[1.4, 0.16, 0.05]} position={[0, 0.38, 2.1]} color={TRIM} outline={false} />
    {/* Rear wing on two stands. */}
    {[-0.45, 0.45].map((x) => (
      <Block key={x} size={[0.06, 0.2, 0.1]} position={[x, 1.02, -1.75]} color={TRIM} outline={false} />
    ))}
    <Block size={[1.7, 0.05, 0.38]} position={[0, 1.13, -1.8]} rotation={[-0.08, 0, 0]} color={TRIM} />
    {/* Mirrors */}
    {[-1, 1].map((side) => (
      <Ball key={side} radius={0.07} scale={[1.3, 0.8, 1]} position={[side * 0.82, 0.92, 0.55]} color={PAINT} outline={false} />
    ))}
    <Wheel position={[0.86, 0.36, 1.35]} />
    <Wheel position={[-0.86, 0.36, 1.35]} />
    <Wheel position={[0.92, 0.36, -1.3]} />
    <Wheel position={[-0.92, 0.36, -1.3]} />
  </group>
);

export const SportsCarDisplay = ({ position, scale = 1 }: { position: V3; scale?: number }) => {
  const spin = useRef<Group>(null);
  useFrame((_, delta) => {
    if (spin.current) spin.current.rotation.y += delta * 0.25;
  });
  return (
    <group position={position}>
      {/* The whole turntable is solid (sized here, outside the scale group, so it matches what
          you see): the puppy walks round it instead of onto the platform or into the car. */}
      <CylinderCollider args={[0.75, 2.6 * scale + 0.05]} position={[0, 0.75, 0]} />
      <group scale={scale}>
      <Cylinder radius={2.6} height={0.14} position={[0, 0.07, 0]} color="#2B2F3F" segments={48} />
      <Cylinder radius={2.45} height={0.02} position={[0, 0.15, 0]} color="#9AA3B5" segments={48} outline={false} />
      <group ref={spin} position={[0, 0.16, 0]}>
        <Coupe />
      </group>
      </group>
      {/* Stanchion sign beside the platform, on the room side, facing the camera. */}
      <group position={[2.6 * scale + 0.7, 0, -0.6]}>
        <Cylinder radius={0.04} height={0.9} position={[0, 0.45, 0]} color={INK} outline={false} />
        <Picture
          draw={(ctx, w, h) => {
            ctx.fillStyle = "#1B1F33";
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#FF8A3D";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.font = `800 ${h * 0.42}px ${DISPLAY_FONT}`;
            ctx.fillText("DREAM GARAGE", w / 2, h * 0.38, w * 0.9);
            ctx.fillStyle = "#FFFFFF";
            ctx.font = `600 ${h * 0.24}px ${DISPLAY_FONT}`;
            ctx.fillText("one day…", w / 2, h * 0.75);
          }}
          size={[1.1, 0.4]}
          position={[0, 1.0, 0.02]}
          rotation={[-0.4, 0, 0]}
          glow
        />
      </group>
    </group>
  );
};
