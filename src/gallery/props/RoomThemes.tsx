import type { ReactNode } from "react";
import { CuboidCollider } from "@react-three/rapier";
import { education, skillGroups } from "@/data/portfolio";
import { exhibits } from "../exhibitLayout";
import { placedRooms, type PlacedRoom } from "../layout";
import { BODY_FONT, DISPLAY_FONT, INK, roundRect, signDraw, type Draw } from "./canvas";
import { Ball, Block, Cone, Cylinder, Picture, Poster, Props, roomFrame, type V3 } from "./parts";
import { Bench, Cloud, Crate, Plant, ServerRack } from "./common";

// Set dressing for each room, keyed by room id. Each theme is laid out in its room's local frame
// (see roomFrame): the doorway is at +z, the back wall (with the exhibit) at -z. Every theme keeps
// a lane down the middle (|x| < 2.6) and the exhibit area clear so the rover, and Tab's
// auto-drive, can always reach the exhibit.

const HALF = 7.75; // inner half-size of a standard side room
const WALL_Y = 1.35;

/** Something hung flat on the left / right / back wall of a side room. */
const OnWall = ({ wall, at, y = WALL_Y, children }: { wall: "left" | "right" | "back"; at: number; y?: number; children: ReactNode }) => {
  if (wall === "back") return <group position={[at, y, -HALF]}>{children}</group>;
  const side = wall === "left" ? -1 : 1;
  return (
    <group position={[side * HALF, y, at]} rotation={[0, -side * (Math.PI / 2), 0]}>
      {children}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Graduation Hall
// ---------------------------------------------------------------------------------------------
const GT_GOLD = "#B3A369";
const GT_NAVY = "#003057";
const WALL_BG = "#F4F1E8";

const bannerDraw =
  (top: string, bottom: string, colour: string, text: string): Draw =>
  (ctx, w, h) => {
    ctx.fillStyle = WALL_BG;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(w * 0.1, 0);
    ctx.lineTo(w * 0.9, 0);
    ctx.lineTo(w * 0.9, h * 0.82);
    ctx.lineTo(w * 0.5, h * 0.98);
    ctx.lineTo(w * 0.1, h * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = text;
    ctx.textAlign = "center";
    ctx.font = `700 ${Math.round(w * 0.22)}px ${DISPLAY_FONT}`;
    ctx.fillText(top, w / 2, h * 0.32);
    ctx.font = `600 ${Math.round(w * 0.14)}px ${BODY_FONT}`;
    ctx.fillText(bottom, w / 2, h * 0.52);
  };

const diplomaDraw =
  (degree: string, focus: string, date: string): Draw =>
  (ctx, w, h) => {
    ctx.fillStyle = "#FBF6E9";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = GT_GOLD;
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.font = `700 ${Math.round(h * 0.085)}px Georgia, serif`;
    ctx.fillText("Georgia Institute of Technology", w / 2, h * 0.24, w * 0.85);
    ctx.font = `italic ${Math.round(h * 0.07)}px Georgia, serif`;
    ctx.fillText(degree, w / 2, h * 0.42, w * 0.85);
    ctx.font = `${Math.round(h * 0.06)}px Georgia, serif`;
    ctx.fillText(focus, w / 2, h * 0.54, w * 0.85);
    ctx.fillText(date, w / 2, h * 0.66, w * 0.85);
    ctx.fillStyle = GT_GOLD;
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.8, h * 0.09, 0, Math.PI * 2);
    ctx.fill();
  };

const Chair = ({ position }: { position: V3 }) => (
  <group position={position}>
    <Block size={[0.5, 0.08, 0.5]} position={[0, 0.45, 0]} color={GT_NAVY} />
    <Block size={[0.5, 0.5, 0.06]} position={[0, 0.72, 0.24]} color={GT_NAVY} />
    <Block size={[0.06, 0.45, 0.06]} position={[0.2, 0.22, 0.2]} color={INK} outline={false} />
    <Block size={[0.06, 0.45, 0.06]} position={[-0.2, 0.22, 0.2]} color={INK} outline={false} />
    <Block size={[0.06, 0.45, 0.06]} position={[0.2, 0.22, -0.2]} color={INK} outline={false} />
    <Block size={[0.06, 0.45, 0.06]} position={[-0.2, 0.22, -0.2]} color={INK} outline={false} />
  </group>
);

const GraduationHall = () => {
  const [ms, bs] = education;
  return (
    <>
      {/* Class banners along both side walls. */}
      {[-6, -2.5, 1, 4.5].map((z, i) => (
        <group key={z}>
          <OnWall wall="left" at={z} y={1.5}>
            <Picture draw={bannerDraw(i % 2 ? "'27" : "'26", i % 2 ? "M.S." : "B.S.", i % 2 ? GT_NAVY : GT_GOLD, i % 2 ? GT_GOLD : GT_NAVY)} size={[0.8, 1.3]} position={[0, 0, 0.01]} />
          </OnWall>
          <OnWall wall="right" at={z} y={1.5}>
            <Picture draw={bannerDraw(i % 2 ? "'26" : "'27", i % 2 ? "B.S." : "M.S.", i % 2 ? GT_GOLD : GT_NAVY, i % 2 ? GT_NAVY : GT_GOLD)} size={[0.8, 1.3]} position={[0, 0, 0.01]} />
          </OnWall>
        </group>
      ))}

      {/* Diplomas, from the education data. */}
      {bs && (
        <OnWall wall="back" at={-5.6} y={1.45}>
          <Poster draw={diplomaDraw(bs.degree, bs.focus, bs.graduation)} size={[1.6, 1.15]} position={[0, 0, 0]} frame="#5A3A1E" />
        </OnWall>
      )}
      {ms && (
        <OnWall wall="back" at={5.9} y={1.45}>
          <Poster draw={diplomaDraw(ms.degree, ms.focus, `${ms.graduation} (in progress)`)} size={[1.6, 1.15]} position={[0, 0, 0]} frame="#5A3A1E" />
        </OnWall>
      )}

      {/* Podium (front left) and rows of chairs (front right) facing the exhibit. */}
      <Block size={[1.0, 1.1, 0.8]} position={[-5.8, 0.55, 5]} color={GT_NAVY} solid />
      <Block size={[1.1, 0.08, 0.9]} position={[-5.8, 1.15, 5]} rotation={[-0.3, 0, 0]} color={GT_GOLD} />
      <Cylinder radius={0.02} height={0.4} position={[-5.8, 1.35, 4.75]} color={INK} outline={false} />
      {[3.6, 5.1].map((z) =>
        [4.4, 5.3, 6.2, 7.1].map((x) => <Chair key={`${x}${z}`} position={[x, 0, z]} />),
      )}
      <CuboidCollider args={[1.7, 0.5, 1.05]} position={[5.75, 0.5, 4.35]} />

      {/* Grad cap on a pedestal (back left). */}
      <Cylinder radius={0.42} height={1.0} position={[-5.8, 0.5, -4.6]} color="#F2EEE4" solid />
      <Cylinder radius={0.24} height={0.18} position={[-5.8, 1.1, -4.6]} color={GT_NAVY} />
      <Block size={[0.85, 0.05, 0.85]} position={[-5.8, 1.22, -4.6]} rotation={[0, 0.5, 0]} color={GT_NAVY} />
      <Block size={[0.04, 0.35, 0.04]} position={[-5.45, 1.05, -4.35]} color={GT_GOLD} outline={false} />

      {/* Trophy shelf (right wall, back). */}
      <Block size={[0.5, 1.6, 2.0]} position={[7.45, 0.8, -4.25]} color="#8A5A2B" solid />
      {[0.5, 1.05].map((y) =>
        [-4.95, -4.5, -4.05, -3.6].map((z, i) => (
          <Block key={`${y}${z}`} size={[0.12, 0.4, 0.3]} position={[7.12, y + 0.22, z]} color={[GT_GOLD, GT_NAVY, "#7B61C9", "#D9577A"][i]} outline={false} />
        )),
      )}
      <Cylinder radius={0.12} radiusTop={0.2} height={0.3} position={[7.3, 1.75, -4.25]} color={GT_GOLD} />
      <Plant position={[-7, 0, 1.2]} />
    </>
  );
};

// ---------------------------------------------------------------------------------------------
// Checkout Floor (NCR Voyix)
// ---------------------------------------------------------------------------------------------
const PRODUCT_COLOURS = ["#E85D4A", "#F2C230", "#4C9F45", "#3D7BD9", "#F28C38", "#9B5DE5", "#FFFFFF"];

const CheckoutLane = ({ x }: { x: number }) => (
  <group position={[x, 0, 4.8]}>
    <Block size={[0.9, 0.9, 2.8]} position={[0, 0.45, 0]} color="#C8CCD6" solid />
    <Block size={[0.7, 0.04, 2.0]} position={[0, 0.92, 0.3]} color="#2B2F3F" outline={false} />
    {[0.9, 0.5, 0.1].map((z, i) => (
      <Block key={z} size={[0.22, 0.22, 0.28]} position={[0.05 - i * 0.05, 1.05, z]} color={PRODUCT_COLOURS[i + 2]} />
    ))}
    {/* Self-checkout screen facing the shopper. */}
    <Block size={[0.08, 0.5, 0.6]} position={[-Math.sign(x) * 0.35, 1.25, -1.05]} rotation={[0, 0, Math.sign(x) * 0.25]} color="#2B2F3F" />
    <Picture
      draw={(ctx, w, h) => {
        ctx.fillStyle = "#0F3D2B";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#7CF29C";
        ctx.font = `700 ${h * 0.16}px ${BODY_FONT}`;
        ctx.fillText("TOTAL", w * 0.1, h * 0.3);
        ctx.font = `700 ${h * 0.24}px ${DISPLAY_FONT}`;
        ctx.fillText("$4.20", w * 0.1, h * 0.62);
        ctx.fillRect(w * 0.1, h * 0.75, w * 0.8, h * 0.1);
      }}
      size={[0.5, 0.4]}
      position={[-Math.sign(x) * 0.3, 1.27, -1.05]}
      rotation={[0, -Math.sign(x) * (Math.PI / 2), -Math.sign(x) * 0.25]}
      glow
    />
    <Cylinder radius={0.04} height={1.4} position={[Math.sign(x) * 0.3, 1.6, -1.25]} color={INK} outline={false} />
    <Picture draw={signDraw("1", { bg: "#4C9F45", fg: "#FFFFFF" })} size={[0.35, 0.35]} position={[Math.sign(x) * 0.3, 2.4, -1.25]} rotation={[0, 0, 0]} glow />
  </group>
);

const Shelf = ({ side }: { side: -1 | 1 }) => (
  <group position={[side * 7.35, 0, -4.4]}>
    <Block size={[0.7, 1.8, 3.0]} position={[0, 0.9, 0]} color="#E8E2D6" solid />
    {[0.35, 0.9, 1.45].map((y, row) =>
      [-1.2, -0.75, -0.3, 0.15, 0.6, 1.05].map((z, i) => (
        <Block
          key={`${y}${z}`}
          size={[0.25, 0.32, 0.36]}
          position={[-side * 0.42, y + 0.16, z]}
          color={PRODUCT_COLOURS[(row * 3 + i) % PRODUCT_COLOURS.length]}
          outline={false}
        />
      )),
    )}
  </group>
);

const CheckoutFloor = () => (
  <>
    <CheckoutLane x={-5.4} />
    <CheckoutLane x={5.4} />
    <Shelf side={-1} />
    <Shelf side={1} />
    <ServerRack position={[-7.2, 0, 0.6]} rotation={Math.PI / 2} height={2} />
    <ServerRack position={[-7.2, 0, -0.4]} rotation={Math.PI / 2} height={2} />
    <OnWall wall="right" at={0.2} y={1.6}>
      <Poster draw={signDraw("Aisle 4", { bg: "#4C9F45", fg: "#FFFFFF", subtitle: "Go · GraphQL · Kubernetes" })} size={[2.2, 0.8]} position={[0, 0, 0]} />
    </OnWall>
    <OnWall wall="back" at={-5.4} y={1.6}>
      <Picture draw={signDraw("SELF CHECKOUT", { bg: "#1B1F33", fg: "#7CF29C" })} size={[2.6, 0.5]} position={[0, 0, 0.02]} glow />
    </OnWall>
  </>
);

// ---------------------------------------------------------------------------------------------
// Vision Lab (research)
// ---------------------------------------------------------------------------------------------
const detectionDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#0E2A2A";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#7FF3D4";
  ctx.lineWidth = 4;
  ctx.strokeRect(w * 0.15, h * 0.2, w * 0.35, h * 0.55);
  ctx.strokeStyle = "#FFB37A";
  ctx.strokeRect(w * 0.58, h * 0.3, w * 0.25, h * 0.45);
  ctx.fillStyle = "#7FF3D4";
  ctx.font = `600 ${h * 0.1}px ${BODY_FONT}`;
  ctx.fillText("0.94", w * 0.16, h * 0.17);
  ctx.fillStyle = "#FFB37A";
  ctx.fillText("0.88", w * 0.59, h * 0.27);
};

const lossDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#0E2A2A";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(127,243,212,0.25)";
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (h * i) / 5);
    ctx.lineTo(w, (h * i) / 5);
    ctx.stroke();
  }
  ctx.strokeStyle = "#7FF3D4";
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let x = 0; x <= w * 0.9; x += 8) {
    const t = x / (w * 0.9);
    const y = h * 0.2 + h * 0.6 * Math.exp(-t * 3.5) + Math.sin(t * 40) * 4 + h * 0.08;
    if (x === 0) ctx.moveTo(w * 0.05 + x, h - y);
    else ctx.lineTo(w * 0.05 + x, h - y);
  }
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 ${h * 0.1}px ${BODY_FONT}`;
  ctx.fillText("training · epoch 42", w * 0.05, h * 0.12);
};

const fairnessDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = INK;
  ctx.font = `700 ${h * 0.11}px ${DISPLAY_FONT}`;
  ctx.fillText("Fairness audit", w * 0.06, h * 0.16);
  const bars = [0.82, 0.79, 0.84, 0.8, 0.81];
  bars.forEach((v, i) => {
    const bw = w * 0.12;
    const x = w * 0.08 + i * (bw + w * 0.05);
    ctx.fillStyle = ["#22A58D", "#3D7BD9", "#7B61C9", "#F28C38", "#D9577A"][i];
    ctx.fillRect(x, h * 0.9 - h * 0.62 * v, bw, h * 0.62 * v);
  });
  ctx.strokeStyle = INK;
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.05, h * 0.9 - h * 0.62 * 0.8);
  ctx.lineTo(w * 0.95, h * 0.9 - h * 0.62 * 0.8);
  ctx.stroke();
};

const VisionLab = () => (
  <>
    {/* Bench with two monitors facing into the room. */}
    <Block size={[1.0, 0.9, 3.0]} position={[-6.2, 0.45, 4.6]} color="#F2F4F7" solid />
    {[3.9, 5.3].map((z) => (
      <group key={z}>
        <Block size={[0.06, 0.55, 0.9]} position={[-6.4, 1.25, z]} color="#2B2F3F" />
        <Picture draw={detectionDraw} size={[0.82, 0.48]} position={[-6.36, 1.25, z]} rotation={[0, Math.PI / 2, 0]} glow />
        <Block size={[0.3, 0.03, 0.6]} position={[-5.95, 0.92, z]} color="#3A4060" outline={false} />
      </group>
    ))}

    {/* Camera on a tripod (front right). */}
    <group position={[5.6, 0, 5]}>
      {[0, 2.1, 4.2].map((a) => (
        <Cylinder key={a} radius={0.025} height={1.4} position={[Math.sin(a) * 0.25, 0.68, Math.cos(a) * 0.25]} rotation={[Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2]} color={INK} outline={false} />
      ))}
      <Block size={[0.4, 0.28, 0.5]} position={[0, 1.5, 0]} rotation={[0, 0.6, 0]} color="#2B2F3F" />
      <Cylinder radius={0.11} height={0.25} position={[-0.17, 1.5, -0.24]} rotation={[Math.PI / 2, 0, 0.6]} color="#5A6080" />
      <CuboidCollider args={[0.35, 0.8, 0.35]} position={[0, 0.8, 0]} />
    </group>

    {/* Training run on the left wall above a GPU box; fairness board on the right wall. */}
    <OnWall wall="left" at={-3.6} y={1.5}>
      <Block size={[2.7, 1.5, 0.08]} position={[0, 0, 0.04]} color="#2B2F3F" outline={false} />
      <Picture draw={lossDraw} size={[2.5, 1.3]} position={[0, 0, 0.09]} glow />
    </OnWall>
    <ServerRack position={[-7.25, 0, -5.6]} rotation={Math.PI / 2} height={1.2} />
    <OnWall wall="right" at={-3.6} y={1.45}>
      <Poster draw={fairnessDraw} size={[2.2, 1.4]} position={[0, 0, 0]} frame="#C9CDE0" />
    </OnWall>
    <Plant position={[6.9, 0, -6.8]} />
    <Plant position={[-6.9, 0, 1.4]} size={0.8} />
  </>
);

// ---------------------------------------------------------------------------------------------
// Document Vault (Centene)
// ---------------------------------------------------------------------------------------------
const DocumentVault = () => (
  <>
    {/* Round vault door on the left wall. */}
    <OnWall wall="left" at={-2.5} y={1.2}>
      <Cylinder radius={1.0} height={0.2} position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]} color="#9AA3B5" segments={32} />
      <Cylinder radius={0.75} height={0.06} position={[0, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]} color="#B8C0CF" segments={32} outline={false} />
      {[0, Math.PI / 3, (2 * Math.PI) / 3].map((a) => (
        <Block key={a} size={[1.1, 0.07, 0.07]} position={[0, 0, 0.3]} rotation={[0, 0, a]} color="#5A6380" outline={false} />
      ))}
      <Cylinder radius={0.14} height={0.12} position={[0, 0, 0.32]} rotation={[Math.PI / 2, 0, 0]} color="#3D7BD9" />
    </OnWall>
    <CuboidCollider args={[0.25, 1.1, 1.05]} position={[-7.5, 1.1, -2.5]} />

    {/* Conveyor carrying files up into the cloud (front left). */}
    <Block size={[0.9, 0.6, 3.4]} position={[-6.4, 0.3, 4.4]} color="#3A4060" solid />
    {[3.0, 3.6, 4.2, 4.8, 5.4].map((z) => (
      <Cylinder key={z} radius={0.06} height={0.85} position={[-6.4, 0.62, z]} rotation={[0, 0, Math.PI / 2]} color="#9AA3B5" outline={false} />
    ))}
    {[3.2, 4.3, 5.4].map((z, i) => (
      <Block key={z} size={[0.5, 0.04 + i * 0.03, 0.4]} position={[-6.4, 0.7 + i * 0.015, z]} rotation={[0, 0.2 * i, 0]} color="#FFFFFF" />
    ))}
    <Cloud position={[-6.2, 2.6, 2.3]} color="#D8E6FA" />
    <Picture draw={signDraw("S3", { bg: "#3D7BD9", fg: "#FFFFFF" })} size={[0.5, 0.35]} position={[-6.2, 2.6, 2.95]} glow />

    {/* Filing cabinets along the right wall. */}
    {[-5.6, -4.7, -3.8, -2.9].map((z) => (
      <group key={z}>
        <Block size={[0.7, 1.3, 0.85]} position={[7.35, 0.65, z]} color="#7D8BA6" solid />
        {[0.3, 0.7, 1.1].map((y) => (
          <Block key={y} size={[0.04, 0.05, 0.3]} position={[6.98, y, z]} color="#E6E9F0" outline={false} />
        ))}
      </group>
    ))}

    {/* Keycard reader and archive boxes. */}
    <Cylinder radius={0.05} height={1.1} position={[5.4, 0.55, 6.6]} color={INK} outline={false} />
    <Block size={[0.22, 0.3, 0.1]} position={[5.4, 1.2, 6.6]} color="#2B2F3F" />
    <Block size={[0.12, 0.06, 0.02]} position={[5.4, 1.25, 6.54]} color="#7FF3D4" glow outline={false} />
    <Crate position={[6.6, 0.4, 5.2]} />
    <Crate position={[6.7, 0.4, 4.2]} rotation={0.3} />
    <Crate position={[6.6, 1.2, 4.7]} size={0.7} rotation={0.1} />
    <OnWall wall="right" at={0} y={1.6}>
      <Poster draw={signDraw("FileNet", { bg: "#3D7BD9", fg: "#FFFFFF", subtitle: "multi-GB uploads · 35% faster" })} size={[2.2, 0.8]} position={[0, 0, 0]} />
    </OnWall>
  </>
);

// ---------------------------------------------------------------------------------------------
// Cleanup Depot (World Wide Technology)
// ---------------------------------------------------------------------------------------------
const checklistDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = INK;
  ctx.font = `700 ${h * 0.12}px ${DISPLAY_FONT}`;
  ctx.fillText("Retirement checklist", w * 0.07, h * 0.17);
  ["Dry run first", "Retention scoped", "Exceptions handled", "Alerts wired up", "Deployed via Ansible"].forEach((item, i) => {
    const y = h * (0.32 + i * 0.14);
    ctx.fillStyle = "#4C9F45";
    ctx.font = `700 ${h * 0.1}px ${BODY_FONT}`;
    ctx.fillText("✓", w * 0.07, y);
    ctx.fillStyle = INK;
    ctx.font = `500 ${h * 0.085}px ${BODY_FONT}`;
    ctx.fillText(item, w * 0.16, y);
  });
};

const CleanupDepot = () => (
  <>
    {/* Recycling bins for retired apps. */}
    {[
      ["#3D7BD9", 3.4],
      ["#4C9F45", 4.4],
      ["#F2C230", 5.4],
    ].map(([colour, z]) => (
      <group key={z as number}>
        <Cylinder radius={0.38} radiusTop={0.42} height={0.95} position={[-6.8, 0.48, z as number]} color={colour as string} solid />
        <Cylinder radius={0.45} height={0.08} position={[-6.8, 1.0, z as number]} color="#2B2F3F" />
      </group>
    ))}
    <OnWall wall="left" at={4.4} y={1.7}>
      <Poster draw={signDraw("Unused 5+ years?", { bg: "#B8732F", fg: "#FFFFFF", subtitle: "M365 apps · retire here" })} size={[2.4, 0.8]} position={[0, 0, 0]} />
    </OnWall>

    {/* A little cleaning robot with its broom. */}
    <group position={[5.6, 0, 4.8]} rotation={[0, -0.6, 0]}>
      <Cylinder radius={0.55} height={0.35} position={[0, 0.22, 0]} color="#F2EEE4" solid />
      <Ball radius={0.42} scale={[1, 0.6, 1]} position={[0, 0.42, 0]} color="#22A58D" detail={2} />
      <Block size={[0.08, 0.1, 0.02]} position={[-0.13, 0.55, 0.36]} color="#7FF3D4" glow outline={false} />
      <Block size={[0.08, 0.1, 0.02]} position={[0.13, 0.55, 0.36]} color="#7FF3D4" glow outline={false} />
      <Cylinder radius={0.03} height={1.3} position={[0.55, 0.75, 0.15]} rotation={[0.3, 0, -0.3]} color="#8A5A2B" outline={false} />
      <Block size={[0.4, 0.15, 0.12]} position={[0.75, 0.1, 0.35]} color="#F2C230" />
    </group>

    {/* Stacked crates of retired apps and an Azure-blue cloud. */}
    <Crate position={[-6.6, 0.4, -4.6]} />
    <Crate position={[-6.6, 0.4, -3.7]} rotation={0.2} />
    <Crate position={[-6.6, 1.2, -4.15]} size={0.7} rotation={-0.15} />
    <Picture draw={signDraw("RETIRED", { bg: "#C99B62", fg: INK, border: INK })} size={[0.6, 0.25]} position={[-6.19, 0.45, -4.6]} rotation={[0, Math.PI / 2, 0]} />
    <Cloud position={[5.6, 2.6, -1.5]} color="#BFD9F7" scale={1.2} />
    <OnWall wall="right" at={-4.2} y={1.4}>
      <Poster draw={checklistDraw} size={[1.9, 1.5]} position={[0, 0, 0]} frame="#B8732F" />
    </OnWall>
    <Plant position={[6.9, 0, 1.6]} size={0.8} />
  </>
);

// ---------------------------------------------------------------------------------------------
// Workshop (skills): one pegboard tool wall per skill group, straight from portfolio.ts.
// ---------------------------------------------------------------------------------------------
const pegboardDraw =
  (title: string, tools: string[]): Draw =>
  (ctx, w, h) => {
    ctx.fillStyle = "#C8A16A";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(60,35,10,0.35)";
    for (let x = 18; x < w; x += 28) for (let y = 70; y < h; y += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, w, 58);
    ctx.fillStyle = "#F6E6BF";
    ctx.font = `700 34px ${DISPLAY_FONT}`;
    ctx.fillText(title, 20, 41, w - 40);
    // Tools hang as tags.
    ctx.font = `600 24px ${BODY_FONT}`;
    let x = 20;
    let y = 86;
    tools.forEach((tool, i) => {
      const tw = ctx.measureText(tool).width + 26;
      if (x + tw > w - 16) {
        x = 20;
        y += 56;
      }
      if (y > h - 44) return;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + tw / 2, y - 10);
      ctx.lineTo(x + tw / 2, y);
      ctx.stroke();
      roundRect(ctx, x, y, tw, 38, 8);
      ctx.fillStyle = ["#FFFFFF", "#F6E6BF", "#FFE0C2", "#E3F1DD"][i % 4];
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillText(tool, x + 13, y + 27);
      x += tw + 12;
    });
  };

const Workshop = () => {
  const spots: { wall: "left" | "right"; at: number }[] = [
    { wall: "left", at: -3.6 },
    { wall: "right", at: -3.6 },
    { wall: "left", at: 1.4 },
    { wall: "right", at: 1.4 },
  ];
  return (
    <>
      {skillGroups.slice(0, spots.length).map((group, i) => (
        <OnWall key={group.title} wall={spots[i].wall} at={spots[i].at} y={1.4}>
          <Poster draw={pegboardDraw(group.title, group.tech)} size={[3.4, 1.8]} position={[0, 0, 0]} frame="#8A5A2B" />
        </OnWall>
      ))}
      {/* Workbench with a vise (front left), rolling toolbox (front right). */}
      <group position={[-6.3, 0, 5.2]}>
        <Block size={[1.1, 0.12, 2.6]} position={[0, 0.9, 0]} color="#B98552" />
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => <Block key={`${sx}${sz}`} size={[0.1, 0.85, 0.1]} position={[sx * 0.45, 0.42, sz * 1.15]} color="#5A3A1E" outline={false} />),
        )}
        <Block size={[0.3, 0.25, 0.25]} position={[0.3, 1.08, -0.8]} color="#3A4060" />
        <Block size={[0.5, 0.06, 0.14]} position={[0.1, 1.0, 0.4]} rotation={[0, 0.4, 0]} color="#9AA3B5" />
        <CuboidCollider args={[0.55, 0.5, 1.3]} position={[0, 0.5, 0]} />
      </group>
      <group position={[6.6, 0, 5]}>
        <Block size={[0.8, 1.1, 1.2]} position={[0, 0.6, 0]} color="#D94A3D" solid />
        {[0.35, 0.65, 0.95].map((y) => (
          <Block key={y} size={[0.02, 0.04, 0.6]} position={[-0.41, y, 0]} color="#F2EEE4" outline={false} />
        ))}
        {[-1, 1].map((s) => (
          <Cylinder key={s} radius={0.06} height={0.05} position={[-0.3, 0.06, s * 0.45]} rotation={[0, 0, Math.PI / 2]} color={INK} outline={false} />
        ))}
      </group>
      <Plant position={[6.9, 0, -6.8]} size={0.8} />
    </>
  );
};

// ---------------------------------------------------------------------------------------------
// Mailroom (contact)
// ---------------------------------------------------------------------------------------------
const slotsDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#8A5A2B";
  ctx.fillRect(0, 0, w, h);
  const cols = 8;
  const rows = 4;
  const cw = w / cols;
  const ch = h / rows;
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = "#3B2412";
      ctx.fillRect(c * cw + 6, r * ch + 6, cw - 12, ch - 12);
      if ((c * 3 + r * 5) % 4 === 0) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(c * cw + 14, r * ch + ch * 0.45, cw - 28, ch * 0.4);
        ctx.fillStyle = "#D9577A";
        ctx.fillRect(c * cw + cw - 30, r * ch + ch * 0.5, 10, 10);
      }
    }
};

const Postbox = ({ x, colour, label }: { x: number; colour: string; label: string }) => (
  <group position={[x, 0, 5.4]}>
    <Block size={[0.7, 1.0, 0.6]} position={[0, 0.5, 0]} color={colour} solid />
    <Cylinder radius={0.3} height={0.7} position={[0, 1.0, 0]} rotation={[0, 0, Math.PI / 2]} color={colour} />
    <Block size={[0.4, 0.05, 0.02]} position={[0, 0.85, 0.31]} color={INK} outline={false} />
    <Picture draw={signDraw(label, { bg: "#FFFFFF" })} size={[0.6, 0.18]} position={[0, 0.55, 0.305]} />
  </group>
);

const Mailroom = () => (
  <>
    <Block size={[0.5, 1.9, 4.2]} position={[-7.5, 0.95, -1.2]} color="#8A5A2B" solid />
    <Picture draw={slotsDraw} size={[4.0, 1.7]} position={[-7.24, 0.95, -1.2]} rotation={[0, Math.PI / 2, 0]} pixels={160} />
    <Postbox x={4.4} colour="#0A66C2" label="LinkedIn" />
    <Postbox x={5.5} colour="#2B2F3F" label="GitHub" />
    <Postbox x={6.6} colour="#D9577A" label="Email" />
    <Crate position={[-6.6, 0.4, 5.3]} />
    <Crate position={[-6.5, 0.3, 4.3]} size={0.6} rotation={0.4} />
    <Crate position={[-6.6, 1.1, 5.3]} size={0.6} rotation={-0.2} />
    <Block size={[0.9, 0.8, 1.6]} position={[7.1, 0.4, -4.4]} color="#B98552" solid />
    <Block size={[0.5, 0.04, 0.35]} position={[7.0, 0.82, -4.6]} rotation={[0, 0.3, 0]} color="#FFFFFF" />
    <OnWall wall="right" at={0.5} y={1.6}>
      <Poster draw={signDraw("Thanks for visiting!", { bg: "#D9577A", fg: "#FFFFFF", subtitle: "Drop me a line" })} size={[2.4, 0.9]} position={[0, 0, 0]} />
    </OnWall>
    <Plant position={[-6.9, 0, -5.8]} />
  </>
);

// ---------------------------------------------------------------------------------------------
// The Garage: a themed bay per project, plus garage clutter around the edges.
// ---------------------------------------------------------------------------------------------
const tickerDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#0B1220";
  ctx.fillRect(0, 0, w, h);
  const bars = [0.4, 0.55, 0.5, 0.7, 0.62, 0.8, 0.74, 0.9];
  bars.forEach((v, i) => {
    ctx.fillStyle = i > 0 && v < bars[i - 1] ? "#E85D4A" : "#4CD97B";
    ctx.fillRect(w * 0.08 + i * w * 0.105, h * 0.85 - v * h * 0.55, w * 0.07, v * h * 0.55);
  });
  ctx.fillStyle = "#4CD97B";
  ctx.font = `700 ${h * 0.12}px ${BODY_FONT}`;
  ctx.fillText("▲ r/stocks sentiment +12%", w * 0.06, h * 0.16, w * 0.9);
};

const BayProp = ({ title }: { title: string }) => {
  switch (title) {
    case "Trade Lens":
      return (
        <>
          <Block size={[1.5, 1.2, 0.25]} position={[0, 1.2, 0]} color="#2B2F3F" />
          <Picture draw={tickerDraw} size={[1.35, 1.05]} position={[0, 1.2, 0.13]} glow />
          <Cylinder radius={0.05} height={0.7} position={[0, 0.35, 0]} color={INK} outline={false} />
          <CuboidCollider args={[0.75, 0.9, 0.2]} position={[0, 0.9, 0]} />
        </>
      );
    case "BORD":
      return (
        <>
          {[0, 1, 2].map((i) => (
            <Cylinder key={i} radius={0.25} height={0.08 + i * 0.12} position={[-0.35 + i * 0.35, 0.04 + i * 0.06, 0.2]} color="#F2C230" segments={24} />
          ))}
          <Cylinder radius={0.05} height={1.1} position={[0.4, 0.55, -0.3]} color={INK} outline={false} />
          <Cone radius={0.25} height={0.3} position={[0.4, 1.2, -0.3]} color="#F2C230" segments={16} />
          <Picture draw={signDraw("GOAL!", { bg: "#FF8A3D", fg: "#FFFFFF" })} size={[0.6, 0.25]} position={[0.4, 0.75, -0.24]} />
          <CuboidCollider args={[0.75, 0.6, 0.5]} position={[0, 0.6, 0]} />
        </>
      );
    case "Sid's BlockChain":
      return (
        <>
          {[0, 1, 2, 3].map((i) => (
            <group key={i}>
              <Block size={[0.45, 0.45, 0.45]} position={[i % 2 ? 0.3 : -0.3, 0.23 + i * 0.47, 0]} rotation={[0, i * 0.3, 0]} color={["#7B61C9", "#3D7BD9", "#22A58D", "#FF8A3D"][i]} />
              {i > 0 && <Cylinder radius={0.03} height={0.3} position={[0, i * 0.47, 0]} rotation={[0, 0, Math.PI / 2.6]} color="#9AA3B5" outline={false} />}
            </group>
          ))}
          <CuboidCollider args={[0.6, 1, 0.35]} position={[0, 1, 0]} />
        </>
      );
    case "Portfolio Website":
      return (
        <>
          {/* A mini rover on a lift. */}
          {[-0.6, 0.6].map((x) => (
            <Block key={x} size={[0.12, 1.6, 0.12]} position={[x, 0.8, 0]} color="#F2C230" />
          ))}
          <Block size={[1.3, 0.08, 0.8]} position={[0, 0.9, 0]} color="#3A4060" />
          <Block size={[0.6, 0.35, 0.7]} position={[0, 1.2, 0]} color="#FF8A3D" />
          <Block size={[0.4, 0.15, 0.03]} position={[0, 1.22, 0.36]} color="#10132A" outline={false} />
          <Block size={[0.06, 0.05, 0.02]} position={[-0.08, 1.23, 0.38]} color="#7FF3D4" glow outline={false} />
          <Block size={[0.06, 0.05, 0.02]} position={[0.08, 1.23, 0.38]} color="#7FF3D4" glow outline={false} />
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <Cylinder key={`${sx}${sz}`} radius={0.1} height={0.08} position={[sx * 0.33, 1.05, sz * 0.22]} rotation={[0, 0, Math.PI / 2]} color={INK} outline={false} />
            )),
          )}
          <CuboidCollider args={[0.7, 0.8, 0.45]} position={[0, 0.8, 0]} />
        </>
      );
    case "Edge Sync Platform":
      return (
        <>
          <ServerRack position={[-0.45, 0, 0]} height={1.3} />
          <ServerRack position={[0.45, 0, 0]} height={1.3} />
          <Block size={[0.18, 0.18, 0.18]} position={[0, 1.6, 0.2]} color="#7FF3D4" glow />
        </>
      );
    default:
      return <Crate position={[0, 0.4, 0]} />;
  }
};

const BAY_NAMES: Record<string, string> = {
  "Trade Lens": "Trading Bay",
  BORD: "Arcade Bay",
  "Sid's BlockChain": "Block Yard",
  "Portfolio Website": "Workbench",
  "Edge Sync Platform": "Server Corner",
};

const Tire = ({ position }: { position: V3 }) => (
  <mesh position={position} rotation={[Math.PI / 2, 0, 0]} castShadow>
    <torusGeometry args={[0.36, 0.16, 10, 20]} />
    <meshStandardMaterial color="#22252F" />
  </mesh>
);

const rollUpDoorDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#AEB4C2";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#9299AA";
  for (let y = 0; y < h; y += 26) ctx.fillRect(0, y, w, 8);
  ctx.fillStyle = INK;
  ctx.fillRect(w * 0.45, h * 0.86, w * 0.1, 10);
};

const Garage = ({ room }: { room: PlacedRoom }) => {
  const frame = roomFrame(room);
  const bays = exhibits.filter((exhibit) => exhibit.roomId === room.def.id);
  const hw = frame.halfWidth;
  const hd = frame.halfDepth;
  return (
    <>
      {bays.map((exhibit) => {
        // The Garage's frame has no rotation, so local = world minus the room centre.
        const x = exhibit.placement.x - frame.position[0];
        const z = exhibit.placement.z - frame.position[2];
        const title = exhibit.content.kind === "project" ? exhibit.content.project.title : exhibit.title;
        return (
          <group key={exhibit.id}>
            {/* Painted bay lines and name on the floor. */}
            {[
              [x - 2.7, z + 1.6, 0.12, 7.6],
              [x + 2.7, z + 1.6, 0.12, 7.6],
              [x, z + 5.35, 5.52, 0.12],
            ].map(([px, pz, sx, sz], i) => (
              <mesh key={i} position={[px, 0.012, pz]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[sx, sz]} />
                <meshBasicMaterial color="#F2C230" />
              </mesh>
            ))}
            <Picture
              draw={(ctx, w, h) => {
                ctx.clearRect(0, 0, w, h);
                ctx.fillStyle = "#DADCE3";
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#C97A2B";
                ctx.font = `800 ${h * 0.62}px ${DISPLAY_FONT}`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText((BAY_NAMES[title] ?? "Bay").toUpperCase(), w / 2, h / 2, w * 0.95);
              }}
              size={[4, 0.6]}
              position={[x, 0.013, z + 4.7]}
              rotation={[-Math.PI / 2, 0, 0]}
            />
            <group position={[x + 3, 0, z - 0.6]}>
              <BayProp title={title} />
            </group>
          </group>
        );
      })}

      {/* Roll-up doors on the side walls. */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * hw, 1.15, 2]} rotation={[0, -side * (Math.PI / 2), 0]}>
          <Picture draw={rollUpDoorDraw} size={[5, 2.2]} position={[0, 0, 0.02]} pixels={64} />
        </group>
      ))}

      {/* Tyre stacks, oil drums and tool chests around the edges. */}
      {[-1, 1].map((side) => (
        <group key={side}>
          {[0.16, 0.48, 0.8].map((y) => (
            <Tire key={y} position={[side * (hw - 1.2), y, hd - 1.5]} />
          ))}
          <CuboidCollider args={[0.55, 0.5, 0.55]} position={[side * (hw - 1.2), 0.5, hd - 1.5]} />
          <Cylinder radius={0.35} height={0.95} position={[side * (hw - 1), 0.48, hd - 3.3]} color="#D94A3D" solid />
          <Cylinder radius={0.35} height={0.95} position={[side * (hw - 1.8), 0.48, hd - 3.6]} color="#3D7BD9" solid />
          <Block size={[0.8, 1.1, 1.8]} position={[side * (hw - 0.5), 0.55, -3]} color="#D94A3D" solid />
          <Block size={[0.6, 1.0, 3.0]} position={[side * (hw - 0.4), 0.5, -7.5]} color="#B98552" solid />
        </group>
      ))}
      <Picture
        draw={signDraw("THE GARAGE", { bg: "#1B1F33", fg: "#FF8A3D", subtitle: "every project gets a bay" })}
        size={[4, 1.1]}
        position={[hw - 4, 1.5, -hd + 0.02]}
        glow
      />
      <Plant position={[hw - 1, 0, -hd + 1]} />
      <Plant position={[-hw + 1, 0, -hd + 1]} />
    </>
  );
};

// ---------------------------------------------------------------------------------------------

const THEMES: Record<string, (room: PlacedRoom) => ReactNode> = {
  "graduation-hall": () => <GraduationHall />,
  "checkout-floor": () => <CheckoutFloor />,
  "vision-lab": () => <VisionLab />,
  "document-vault": () => <DocumentVault />,
  "cleanup-depot": () => <CleanupDepot />,
  workshop: () => <Workshop />,
  mailroom: () => <Mailroom />,
  garage: (room) => <Garage room={room} />,
};

/** Every room's props, each placed in its own room frame. */
const RoomThemes = () => (
  <>
    {placedRooms.map((room) => {
      const theme = THEMES[room.def.id];
      if (!theme) return null;
      const frame = roomFrame(room);
      return (
        <group key={room.def.id} position={frame.position} rotation={[0, frame.rotationY, 0]}>
          <Props>{theme(room)}</Props>
        </group>
      );
    })}
  </>
);

export default RoomThemes;
