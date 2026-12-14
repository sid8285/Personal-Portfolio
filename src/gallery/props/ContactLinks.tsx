import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider } from "@react-three/rapier";
import type { Group } from "three";
import { interactables, type Interactable } from "../interactables";
import { useGalleryStore } from "../store";
import { BODY_FONT, DISPLAY_FONT, INK } from "./canvas";
import { Block, Cylinder, Picture, Props } from "./parts";

// Big floating icons in the Mailroom (GitHub, email, résumé). Drive up to one and press E.

const githubFace = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.fillStyle = "#24292F";
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${h * 0.3}px ${BODY_FONT}`;
  ctx.fillText("</>", w / 2, h * 0.42);
  ctx.font = `700 ${h * 0.12}px ${DISPLAY_FONT}`;
  ctx.fillText("GitHub", w / 2, h * 0.7);
};

const resumeFace = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#22A58D";
  ctx.fillRect(0, 0, w, h * 0.16);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${h * 0.085}px ${DISPLAY_FONT}`;
  ctx.fillText("RÉSUMÉ", w * 0.08, h * 0.11);
  ctx.fillStyle = INK;
  ctx.font = `700 ${h * 0.05}px ${BODY_FONT}`;
  ctx.fillText("Siddhant Srivastava", w * 0.08, h * 0.25);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 3 === 0 ? "#9AA3B5" : "#D5D9E3";
    ctx.fillRect(w * 0.08, h * (0.32 + i * 0.065), w * (i % 3 === 0 ? 0.45 : 0.84 - (i % 2) * 0.12), h * 0.025);
  }
};

const IconBody = ({ kind }: { kind: Interactable["kind"] }) => {
  switch (kind) {
    case "github":
      return (
        <>
          <Cylinder radius={0.62} height={0.16} position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} color="#24292F" segments={40} />
          {[1, -1].map((side) => (
            <Picture key={side} draw={githubFace} size={[1.2, 1.2]} position={[0, 0, side * 0.085]} rotation={[0, side > 0 ? 0 : Math.PI, 0]} pixels={220} />
          ))}
        </>
      );
    case "email":
      return (
        <>
          <Block size={[1.3, 0.85, 0.16]} position={[0, 0, 0]} color="#FFFFFF" />
          {/* Flap and seal on the front. */}
          {[-1, 1].map((side) => (
            <Block key={side} size={[0.78, 0.06, 0.02]} position={[side * 0.3, 0.2, 0.09]} rotation={[0, 0, side * -0.58]} color="#D9577A" outline={false} />
          ))}
          <Cylinder radius={0.11} height={0.04} position={[0, -0.02, 0.1]} rotation={[Math.PI / 2, 0, 0]} color="#D9577A" outline={false} />
          <Block size={[0.22, 0.26, 0.01]} position={[0.46, 0.22, 0.086]} color="#F2C230" outline={false} />
        </>
      );
    case "resume":
      return (
        <>
          <Block size={[0.9, 1.2, 0.05]} position={[0, 0, 0]} color="#FFFFFF" />
          {[1, -1].map((side) => (
            <Picture key={side} draw={resumeFace} size={[0.86, 1.16]} position={[0, 0, side * 0.027]} rotation={[0, side > 0 ? 0 : Math.PI, 0]} pixels={256} />
          ))}
          <Block size={[0.08, 0.3, 0.03]} position={[0.32, 0.58, 0.03]} color="#9AA3B5" outline={false} />
        </>
      );
  }
};

const ContactLink = ({ item }: { item: Interactable }) => {
  const float = useRef<Group>(null);
  const ring = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + item.position.x;
    const near = useGalleryStore.getState().nearExhibit === item.id;
    if (float.current) {
      float.current.position.y = 1.75 + Math.sin(t * 1.6) * 0.08;
      float.current.rotation.y = Math.sin(t * 0.8) * 0.35 + (near ? Math.sin(t * 6) * 0.08 : 0);
      float.current.scale.setScalar(near ? 1.12 : 1);
    }
    if (ring.current) ring.current.visible = near;
  });
  return (
    <group position={[item.position.x, 0, item.position.z]} rotation={[0, item.rotationY, 0]}>
      <Props>
        <Cylinder radius={0.5} radiusTop={0.4} height={0.9} position={[0, 0.45, 0]} color="#F2EEE4" />
        <Cylinder radius={0.44} height={0.06} position={[0, 0.93, 0]} color={item.accent} glow outline={false} />
        <CuboidCollider args={[0.5, 0.9, 0.5]} position={[0, 0.9, 0]} />
      </Props>
      <group ref={float}>
        <IconBody kind={item.kind} />
      </group>
      {/* Parking ring in front, lit when you're there. */}
      <group ref={ring} position={[0, 0.03, 2.3]} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.0, 1.25, 48]} />
          <meshBasicMaterial color={item.accent} transparent opacity={0.85} />
        </mesh>
      </group>
    </group>
  );
};

const ContactLinks = () => (
  <>
    {interactables
      .filter((item) => item.kind === "github" || item.kind === "email" || item.kind === "resume")
      .map((item) => (
      <ContactLink key={item.id} item={item} />
    ))}
  </>
);

export default ContactLinks;
