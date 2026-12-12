import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider } from "@react-three/rapier";
import type { Group } from "three";
import { BODY_FONT, DISPLAY_FONT, INK, roundRect, type Draw } from "./canvas";
import { Ball, Block, Cone, Cylinder, Picture, type V3 } from "./parts";

// Character figures, built from simple parts so they match the toy look. Each faces local +z and
// brings its own collider. All original designs.

/** A plinth with a name plate on its front. */
const Plinth = ({ width, height, color, label, labelColor = INK }: { width: number; height: number; color: string; label?: string; labelColor?: string }) => (
  <>
    <Block size={[width, height, width]} position={[0, height / 2, 0]} color={color} />
    <Block size={[width + 0.15, 0.1, width + 0.15]} position={[0, height + 0.05, 0]} color={color} />
    {label && (
      <Picture
        draw={(ctx, w, h) => {
          ctx.fillStyle = "#C9A227";
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = labelColor;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `700 ${h * 0.5}px ${DISPLAY_FONT}`;
          ctx.fillText(label, w / 2, h / 2, w * 0.9);
        }}
        size={[width * 0.8, 0.22]}
        position={[0, height * 0.6, width / 2 + 0.01]}
      />
    )}
    <CuboidCollider args={[width / 2 + 0.05, height / 2 + 0.6, width / 2 + 0.05]} position={[0, height / 2 + 0.6, 0]} />
  </>
);

// ---------------------------------------------------------------------------------------------

const GOLD = "#E3B23C";
const NAVY = "#003057";

/** A gold-and-navy yellow jacket on a plinth, wings up, mid-buzz. */
export const YellowJacketStatue = ({ position, rotation = 0 }: { position: V3; rotation?: number }) => {
  const wings = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (wings.current) wings.current.rotation.x = Math.sin(clock.elapsedTime * 3) * 0.12;
  });
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <Plinth width={1.2} height={0.9} color="#F2EEE4" label="STING 'EM" labelColor={NAVY} />
      <group position={[0, 0.95, 0]}>
        {/* Legs */}
        {[-1, 1].map((side) =>
          [-0.18, 0.05, 0.25].map((z) => (
            <Cylinder key={`${side}${z}`} radius={0.03} height={0.5} position={[side * 0.2, 0.22, z]} rotation={[0, 0, side * 0.35]} color={INK} outline={false} />
          )),
        )}
        {/* Abdomen: striped, tipped back */}
        <group position={[0, 0.75, -0.35]} rotation={[-0.5, 0, 0]}>
          {[0, 1, 2, 3].map((i) => (
            <Cylinder
              key={i}
              radius={0.32 - Math.abs(i - 1) * 0.05}
              radiusTop={0.32 - Math.abs(i - 0.6) * 0.06}
              height={0.16}
              position={[0, -i * 0.16, 0]}
              color={i % 2 ? NAVY : GOLD}
              segments={16}
            />
          ))}
          <Cone radius={0.12} height={0.22} position={[0, -0.72, 0]} rotation={[Math.PI, 0, 0]} color={NAVY} segments={10} />
        </group>
        {/* Thorax and head */}
        <Ball radius={0.3} position={[0, 0.85, 0.05]} color={GOLD} detail={2} />
        <Ball radius={0.27} position={[0, 1.25, 0.28]} color={GOLD} detail={2} />
        {[-1, 1].map((side) => (
          <group key={side}>
            <Ball radius={0.1} scale={[0.8, 1.2, 0.6]} position={[side * 0.14, 1.3, 0.49]} color={INK} outline={false} />
            <Ball radius={0.03} position={[side * 0.12, 1.34, 0.55]} color="#FFFFFF" outline={false} />
            <Cylinder radius={0.018} height={0.4} position={[side * 0.12, 1.6, 0.36]} rotation={[0.4, 0, side * -0.3]} color={INK} outline={false} />
            <Ball radius={0.05} position={[side * 0.19, 1.79, 0.44]} color={NAVY} outline={false} />
            {/* Arms: one flexing, one waving */}
            <Cylinder radius={0.05} height={0.45} position={[side * 0.36, 0.95, 0.15]} rotation={[0, 0, side * (side > 0 ? 2.2 : 0.9)]} color={NAVY} />
          </group>
        ))}
        <Block size={[0.22, 0.03, 0.02]} position={[0, 1.15, 0.53]} rotation={[0, 0, 0]} color={INK} outline={false} />
        {/* Wings */}
        <group ref={wings} position={[0, 1.0, -0.1]}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.42, 0.25, -0.1]} rotation={[0.3, side * 0.5, side * -0.5]}>
              <sphereGeometry args={[0.38, 16, 8]} />
              <meshStandardMaterial color="#DDF1FF" transparent opacity={0.55} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------------------------------------

/**
 * An original anime-style hero figurine: dark coat, red scarf, glowing crystal staff, mid-pose on
 * a display base.
 */
export const HeroFigure = ({ position, rotation = 0 }: { position: V3; rotation?: number }) => {
  const crystal = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (crystal.current) {
      crystal.current.rotation.y = clock.elapsedTime * 1.2;
      crystal.current.position.y = 2.05 + Math.sin(clock.elapsedTime * 2) * 0.04;
    }
  });
  const COAT = "#2E2A4F";
  const SKIN = "#E9B99A";
  const HAIR = "#2B1D2E";
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <Cylinder radius={0.75} height={0.3} position={[0, 0.15, 0]} color="#3A4060" segments={6} />
      <Cylinder radius={0.62} height={0.06} position={[0, 0.33, 0]} color="#7FF3D4" glow segments={6} outline={false} />
      <CuboidCollider args={[0.7, 1.1, 0.7]} position={[0, 1.1, 0]} />
      <group position={[0, 0.36, 0]}>
        {/* Boots and legs in a wide stance */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <Block size={[0.2, 0.18, 0.32]} position={[side * 0.24, 0.09, 0.05]} color="#5A3A1E" />
            <Cylinder radius={0.09} height={0.6} position={[side * 0.2, 0.45, 0]} rotation={[0, 0, side * 0.15]} color="#1E1B33" />
          </group>
        ))}
        {/* Coat with flared tails */}
        <Cylinder radius={0.38} radiusTop={0.26} height={0.75} position={[0, 0.95, 0]} color={COAT} segments={8} />
        <Cone radius={0.45} height={0.5} position={[0, 0.65, -0.05]} rotation={[Math.PI, 0, 0]} color={COAT} segments={8} />
        <Block size={[0.5, 0.08, 0.3]} position={[0, 0.82, 0.06]} color="#C9A227" outline={false} />
        {/* Scarf trailing behind */}
        <Cylinder radius={0.22} height={0.12} position={[0, 1.36, 0]} color="#D94A3D" segments={12} />
        <Block size={[0.14, 0.5, 0.05]} position={[0.12, 1.15, -0.28]} rotation={[0.5, 0, -0.3]} color="#D94A3D" />
        {/* Head and hair */}
        <Ball radius={0.24} position={[0, 1.62, 0.02]} color={SKIN} detail={2} />
        <Ball radius={0.26} scale={[1.05, 0.75, 1.05]} position={[0, 1.76, -0.03]} color={HAIR} detail={1} />
        <Block size={[0.34, 0.12, 0.1]} position={[0.04, 1.72, 0.2]} rotation={[0, 0, -0.25]} color={HAIR} outline={false} />
        {[-1, 1].map((side) => (
          <Block key={side} size={[0.06, 0.08, 0.02]} position={[side * 0.09, 1.62, 0.235]} color={INK} outline={false} shadow={false} />
        ))}
        {/* Arms: right arm raises the staff, left arm out for balance */}
        <Cylinder radius={0.07} height={0.55} position={[0.36, 1.32, 0.08]} rotation={[0.2, 0, -0.6]} color={COAT} />
        <Cylinder radius={0.07} height={0.55} position={[-0.38, 1.12, 0.05]} rotation={[0, 0, 1.1]} color={COAT} />
        <Cylinder radius={0.03} height={1.9} position={[0.52, 1.15, 0.12]} rotation={[0.05, 0, -0.05]} color="#8A5A2B" outline={false} />
      </group>
      <group ref={crystal} position={[0.57, 2.05, 0.15]}>
        <Cone radius={0.12} height={0.22} position={[0, 0.11, 0]} color="#7FF3D4" segments={4} />
        <Cone radius={0.12} height={0.22} position={[0, -0.11, 0]} rotation={[Math.PI, 0, 0]} color="#7FF3D4" segments={4} />
        <pointLight color="#7FF3D4" intensity={2} distance={3} />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------------------------------------

const agentFaceDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#10132A";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#7CF29C";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${h * 0.5}px ${BODY_FONT}`;
  ctx.fillText("</>", w / 2, h * 0.42);
  ctx.fillRect(w * 0.3, h * 0.75, w * 0.4, h * 0.07);
};

const agentHoloDraw: Draw = (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(20,60,40,0.75)";
  roundRect(ctx, 4, 4, w - 8, h - 8, 18);
  ctx.fill();
  ctx.strokeStyle = "#7CF29C";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#7CF29C";
  ctx.font = `700 ${h * 0.14}px ${DISPLAY_FONT}`;
  ctx.fillText("EDGE AGENT", w * 0.07, h * 0.22);
  const steps = ["Issue", "Plan", "Code", "Test", "PR"];
  steps.forEach((step, i) => {
    const x = w * 0.07 + i * w * 0.18;
    const y = h * 0.42;
    ctx.fillStyle = i < 4 ? "#7CF29C" : "#FFD166";
    roundRect(ctx, x, y, w * 0.15, h * 0.28, 10);
    ctx.fill();
    ctx.fillStyle = "#0F2A1E";
    ctx.font = `700 ${h * 0.1}px ${BODY_FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(step, x + w * 0.075, y + h * 0.18);
    ctx.textAlign = "left";
  });
  ctx.fillStyle = "#C8F7D6";
  ctx.font = `600 ${h * 0.09}px ${BODY_FONT}`;
  ctx.fillText("-56% tokens with CONTEXT files", w * 0.07, h * 0.88);
};

/** The AI agent: a friendly bot with a code face and a floating holo-panel of its pipeline. */
export const AgentBot = ({ position, rotation = 0 }: { position: V3; rotation?: number }) => {
  const bob = useRef<Group>(null);
  const holo = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (bob.current) bob.current.position.y = Math.sin(t * 2) * 0.05;
    if (holo.current) holo.current.position.y = 1.95 + Math.sin(t * 1.4) * 0.06;
  });
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <Cylinder radius={0.5} height={0.12} position={[0, 0.06, 0]} color="#3A4060" />
      <Cylinder radius={0.42} height={0.03} position={[0, 0.135, 0]} color="#7CF29C" glow outline={false} />
      <CuboidCollider args={[0.5, 0.8, 0.5]} position={[0, 0.8, 0]} />
      <group ref={bob}>
        {/* Hover base, body, head */}
        <Cylinder radius={0.22} radiusTop={0.32} height={0.35} position={[0, 0.45, 0]} color="#F2F4F7" />
        <Block size={[0.7, 0.6, 0.5]} position={[0, 0.92, 0]} color="#F2F4F7" />
        <Block size={[0.4, 0.12, 0.02]} position={[0, 0.95, 0.26]} color="#4C9F45" glow outline={false} />
        <Block size={[0.62, 0.48, 0.5]} position={[0, 1.5, 0]} color="#E6E9F0" />
        <Picture draw={agentFaceDraw} size={[0.5, 0.36]} position={[0, 1.5, 0.255]} glow />
        <Cylinder radius={0.02} height={0.25} position={[0, 1.86, 0]} color={INK} outline={false} />
        <Ball radius={0.06} position={[0, 2.0, 0]} color="#7CF29C" glow outline={false} />
        {/* Arms: one raised to the holo-panel */}
        <Cylinder radius={0.06} height={0.5} position={[-0.45, 0.85, 0]} rotation={[0, 0, 0.3]} color="#9AA3B5" />
        <Cylinder radius={0.06} height={0.5} position={[0.48, 1.15, 0.1]} rotation={[0.3, 0, -0.9]} color="#9AA3B5" />
        <Ball radius={0.09} position={[0.68, 1.32, 0.2]} color="#9AA3B5" />
      </group>
      <group ref={holo} position={[0.9, 1.95, 0.2]}>
        <Picture draw={agentHoloDraw} size={[1.5, 0.8]} position={[0, 0, 0]} rotation={[0, -0.35, 0]} glow />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------------------------------------

/** A cheerful mail carrier in uniform, with a satchel and a letter held out. */
export const MailCarrier = ({ position, rotation = 0 }: { position: V3; rotation?: number }) => {
  const arm = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (arm.current) arm.current.rotation.z = -2.3 + Math.sin(clock.elapsedTime * 4) * 0.25;
  });
  const UNIFORM = "#2F5DA8";
  const SKIN = "#C98E6B";
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <CuboidCollider args={[0.4, 0.9, 0.35]} position={[0, 0.9, 0]} />
      {/* Shoes and legs */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Block size={[0.18, 0.1, 0.3]} position={[side * 0.14, 0.05, 0.04]} color={INK} />
          <Block size={[0.16, 0.6, 0.18]} position={[side * 0.14, 0.4, 0]} color="#1E3A6B" />
        </group>
      ))}
      {/* Shirt, belt, collar */}
      <Block size={[0.56, 0.62, 0.34]} position={[0, 1.0, 0]} color={UNIFORM} />
      <Block size={[0.58, 0.07, 0.36]} position={[0, 0.72, 0]} color={INK} outline={false} />
      <Block size={[0.1, 0.1, 0.02]} position={[-0.14, 1.12, 0.18]} color="#F2C230" outline={false} />
      {/* Satchel across the body */}
      <Block size={[0.07, 0.8, 0.04]} position={[0.02, 1.0, 0.19]} rotation={[0, 0, 0.7]} color="#6B4226" outline={false} />
      <Block size={[0.38, 0.32, 0.16]} position={[0.32, 0.72, 0.12]} color="#8A5A2B" />
      <Block size={[0.3, 0.06, 0.02]} position={[0.32, 0.9, 0.21]} color="#FFFFFF" outline={false} />
      {/* Head and cap */}
      <Ball radius={0.2} position={[0, 1.52, 0]} color={SKIN} detail={2} />
      <Cylinder radius={0.21} height={0.14} position={[0, 1.67, 0]} color={UNIFORM} />
      <Block size={[0.3, 0.03, 0.18]} position={[0, 1.61, 0.2]} color={INK} outline={false} />
      {[-1, 1].map((side) => (
        <Block key={side} size={[0.05, 0.06, 0.02]} position={[side * 0.07, 1.54, 0.19]} color={INK} outline={false} shadow={false} />
      ))}
      <Block size={[0.12, 0.03, 0.02]} position={[0, 1.45, 0.19]} color="#8A3B2E" outline={false} shadow={false} />
      {/* Left arm holds a letter out, right arm waves */}
      <Cylinder radius={0.06} height={0.5} position={[-0.34, 1.05, 0.18]} rotation={[1.2, 0, 0.2]} color={UNIFORM} />
      <group position={[-0.38, 1.0, 0.48]} rotation={[0, 0.2, 0.1]}>
        <Block size={[0.3, 0.2, 0.02]} color="#FFFFFF" position={[0, 0, 0]} />
        <Block size={[0.06, 0.06, 0.01]} color="#D9577A" position={[0.09, 0.05, 0.015]} outline={false} />
      </group>
      <group ref={arm} position={[0.3, 1.25, 0]}>
        <Cylinder radius={0.06} height={0.5} position={[0, 0.25, 0]} color={UNIFORM} />
        <Ball radius={0.07} position={[0, 0.52, 0]} color={SKIN} outline={false} />
      </group>
    </group>
  );
};
