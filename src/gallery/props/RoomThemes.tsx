import type { ReactNode } from "react";
import { CuboidCollider } from "@react-three/rapier";
import { education, skillGroups } from "@/data/portfolio";
import { exhibits } from "../exhibitLayout";
import { placedRooms, type PlacedRoom } from "../layout";
import { BODY_FONT, DISPLAY_FONT, INK, roundRect, signDraw, type Draw } from "./canvas";
import { Ball, Block, Cone, Cylinder, Picture, Poster, Props, roomFrame, type V3 } from "./parts";
import { Bench, Cloud, Crate, Plant, ServerRack } from "./common";
import { AgentBot, MailCarrier, YellowJacketStatue } from "./figures";
import { GolfSim } from "./GolfSim";
import { SportsCarDisplay } from "./SportsCar";
import DogPark from "./DogPark";

/** A flat floor decal (rug, paint, scattered paper). No collision. */
const Decal = ({ draw, size, position, rotation = 0, pixels = 64 }: { draw: Draw; size: [number, number]; position: [number, number]; rotation?: number; pixels?: number }) => (
  <Picture draw={draw} size={size} position={[position[0], 0.011, position[1]]} rotation={[-Math.PI / 2, 0, rotation]} pixels={pixels} />
);

/** A post-and-rope barrier between two points on the floor. */
const Stanchions = ({ from, to, rope = "#D94A3D" }: { from: [number, number]; to: [number, number]; rope?: string }) => {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(-dz, dx);
  return (
    <>
      {[from, to].map(([x, z]) => (
        <group key={`${x}${z}`}>
          <Cylinder radius={0.18} height={0.06} position={[x, 0.03, z]} color="#C9A227" outline={false} />
          <Cylinder radius={0.04} height={0.95} position={[x, 0.5, z]} color="#C9A227" solid />
          <Ball radius={0.07} position={[x, 1.0, z]} color="#C9A227" outline={false} />
        </group>
      ))}
      <Cylinder radius={0.035} height={length} position={[(from[0] + to[0]) / 2, 0.82, (from[1] + to[1]) / 2]} rotation={[0, angle, Math.PI / 2]} color={rope} outline={false} />
    </>
  );
};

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
      <Plant position={[-7, 0, 2.8]} />

      <YellowJacketStatue position={[-5.2, 0, 1.4]} rotation={0.9} />
      <Decal
        draw={(ctx, w, h) => {
          ctx.fillStyle = GT_NAVY;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = GT_GOLD;
          ctx.lineWidth = 8;
          ctx.strokeRect(10, 10, w - 20, h - 20);
          ctx.fillStyle = GT_GOLD;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `800 ${h * 0.24}px ${DISPLAY_FONT}`;
          ctx.fillText("CLASS OF '26 · '27", w / 2, h / 2, w * 0.85);
        }}
        size={[4.6, 1.6]}
        position={[0, 1.4]}
      />
      {/* Balloon bunch by the chairs. */}
      <group position={[7, 0, 1.6]}>
        {[
          [0, 2.2, 0, GT_GOLD],
          [0.3, 2.45, 0.1, GT_NAVY],
          [-0.25, 2.5, -0.1, "#FFFFFF"],
          [0.1, 2.75, -0.15, GT_GOLD],
        ].map(([x, y, z, c]) => (
          <group key={`${x}${y}`}>
            <Ball radius={0.22} scale={[1, 1.2, 1]} position={[x as number, y as number, z as number]} color={c as string} detail={2} />
            <Cylinder radius={0.005} height={(y as number) - 0.3} position={[(x as number) / 2, ((y as number) - 0.2) / 2, (z as number) / 2]} color={INK} outline={false} />
          </group>
        ))}
        <Block size={[0.3, 0.2, 0.3]} position={[0, 0.1, 0]} color={GT_NAVY} solid />
      </group>
      {/* Bookshelf of textbooks on the left wall. */}
      <Block size={[0.5, 1.7, 2.2]} position={[-7.45, 0.85, -0.75]} color="#8A5A2B" solid />
      {[0.4, 0.95, 1.5].map((y, row) =>
        Array.from({ length: 9 }, (_, i) => (
          <Block
            key={`${y}${i}`}
            size={[0.3, 0.38 + ((i * 5 + row) % 3) * 0.04, 0.16]}
            position={[-7.15, y + 0.15, -1.63 + i * 0.22]}
            color={[GT_GOLD, GT_NAVY, "#E85D4A", "#FFFFFF", "#22A58D"][(i + row) % 5]}
            outline={false}
          />
        )),
      )}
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
    <OnWall wall="left" at={4.8} y={2.0}>
      <Picture draw={signDraw("SELF CHECKOUT", { bg: "#1B1F33", fg: "#7CF29C" })} size={[2.6, 0.5]} position={[0, 0, 0.02]} glow />
    </OnWall>

    {/* The Edge Agent itself, plus its pipeline painted on the floor. */}
    <AgentBot position={[4.4, 0, 0.6]} rotation={-0.7} />
    <Decal
      draw={(ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#E9F6E0";
        ctx.fillRect(0, 0, w, h);
        const steps = ["ISSUE", "PLAN", "CODE", "TEST", "PR"];
        steps.forEach((step, i) => {
          const x = w * (0.02 + i * 0.2);
          ctx.fillStyle = i === 4 ? "#F2C230" : "#4C9F45";
          roundRect(ctx, x, h * 0.18, w * 0.15, h * 0.64, 12);
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `800 ${h * 0.26}px ${DISPLAY_FONT}`;
          ctx.fillText(step, x + w * 0.075, h * 0.5, w * 0.14);
          if (i < 4) {
            ctx.fillStyle = "#4C9F45";
            ctx.beginPath();
            ctx.moveTo(x + w * 0.16, h * 0.38);
            ctx.lineTo(x + w * 0.19, h * 0.5);
            ctx.lineTo(x + w * 0.16, h * 0.62);
            ctx.fill();
          }
        });
      }}
      size={[5.2, 0.9]}
      position={[0, 2.6]}
      pixels={96}
    />
    {/* Shopping carts and a basket stack. */}
    {[
      [-3.9, 1.2, 0.3],
      [-4.4, -1.6, -0.4],
    ].map(([x, z, r]) => (
      <group key={x} position={[x, 0, z]} rotation={[0, r, 0]}>
        <Block size={[0.6, 0.5, 0.9]} position={[0, 0.65, 0]} color="#C8CCD6" solid />
        <Block size={[0.5, 0.05, 0.8]} position={[0, 0.41, 0]} color="#9AA3B5" outline={false} />
        <Cylinder radius={0.025} height={0.6} position={[0, 0.95, 0.5]} rotation={[0, 0, Math.PI / 2]} color="#4C9F45" outline={false} />
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => <Ball key={`${sx}${sz}`} radius={0.07} position={[sx * 0.25, 0.07, sz * 0.38]} color={INK} outline={false} />),
        )}
        <Block size={[0.2, 0.2, 0.2]} position={[0.1, 0.95, -0.1]} color={PRODUCT_COLOURS[0]} outline={false} />
      </group>
    ))}
    {[0, 1, 2, 3].map((i) => (
      <Block key={i} size={[0.5, 0.22, 0.4]} position={[-6.6 - 0.04 * i, 0.11 + i * 0.16, 2.2]} color="#E85D4A" />
    ))}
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

    {/* Cardboard stand-in being "detected" by the tripod camera. */}
    <group position={[5.0, 0, 1.2]} rotation={[0, -0.5, 0]}>
      <Block size={[0.7, 0.04, 0.4]} position={[0, 0.02, 0]} color="#B98552" />
      <Ball radius={0.2} position={[0, 1.45, 0]} color="#C99B62" />
      <Block size={[0.55, 0.8, 0.06]} position={[0, 0.95, 0]} color="#C99B62" solid />
      <Block size={[0.12, 0.5, 0.06]} position={[-0.15, 0.3, 0]} color="#C99B62" />
      <Block size={[0.12, 0.5, 0.06]} position={[0.15, 0.3, 0]} color="#C99B62" />
      {/* Bounding box */}
      {[
        [0, 1.82, 0.9, 0.04],
        [0, 0.08, 0.9, 0.04],
        [-0.45, 0.95, 0.04, 1.78],
        [0.45, 0.95, 0.04, 1.78],
      ].map(([x, y, w, h], i) => (
        <Block key={i} size={[w, h, 0.02]} position={[x, y, 0.06]} color="#7FF3D4" glow outline={false} shadow={false} />
      ))}
      <Picture draw={signDraw("person 0.97", { bg: "#7FF3D4", fg: INK })} size={[0.8, 0.18]} position={[0, 1.95, 0.07]} glow />
    </group>
    {/* Robot arm on a pedestal. */}
    <group position={[-5.4, 0, 1.6]}>
      <Cylinder radius={0.35} height={0.8} position={[0, 0.4, 0]} color="#F2F4F7" solid />
      <Cylinder radius={0.18} height={0.2} position={[0, 0.9, 0]} color="#22A58D" />
      <Block size={[0.14, 0.8, 0.14]} position={[0.15, 1.3, 0]} rotation={[0, 0, -0.4]} color="#F2C230" />
      <Block size={[0.12, 0.6, 0.12]} position={[0.55, 1.7, 0]} rotation={[0, 0, -1.4]} color="#F2C230" />
      <Ball radius={0.09} position={[0.3, 1.66, 0]} color="#2B2F3F" />
      <Block size={[0.08, 0.2, 0.2]} position={[0.85, 1.62, 0]} color="#2B2F3F" />
    </group>
    {/* Rolling whiteboard with network sketches. */}
    <group position={[3.6, 0, -2.0]} rotation={[0, -0.4, 0]}>
      <Block size={[1.8, 1.1, 0.06]} position={[0, 1.4, 0]} color="#FFFFFF" />
      <Picture
        draw={(ctx, w, h) => {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
          const layers = [3, 4, 4, 2];
          const pts = layers.map((n, li) => Array.from({ length: n }, (_, i) => [w * (0.15 + li * 0.23), h * ((i + 1) / (n + 1))]));
          ctx.strokeStyle = "rgba(61,123,217,0.5)";
          ctx.lineWidth = 2;
          pts.slice(0, -1).forEach((layer, li) =>
            layer.forEach(([x1, y1]) =>
              pts[li + 1].forEach(([x2, y2]) => {
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
              }),
            ),
          );
          pts.flat().forEach(([x, y]) => {
            ctx.fillStyle = "#22A58D";
            ctx.beginPath();
            ctx.arc(x, y, 10, 0, Math.PI * 2);
            ctx.fill();
          });
        }}
        size={[1.7, 1.0]}
        position={[0, 1.4, 0.035]}
      />
      {[-0.8, 0.8].map((x) => (
        <Block key={x} size={[0.06, 1.0, 0.06]} position={[x, 0.5, 0]} color="#9AA3B5" outline={false} />
      ))}
      <Block size={[1.8, 0.06, 0.5]} position={[0, 0.06, 0]} color="#9AA3B5" outline={false} />
      <CuboidCollider args={[0.95, 1.0, 0.25]} position={[0, 1.0, 0]} />
    </group>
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

    {/* Velvet ropes in front of the vault door, and paper towers waiting to upload. */}
    <Stanchions from={[-5.6, -4.3]} to={[-5.6, -0.7]} />
    {[
      [-4.4, 1.4, 6],
      [-4.0, 2.2, 9],
      [-4.8, 2.4, 4],
    ].map(([x, z, n]) => (
      <group key={`${x}${z}`}>
        {Array.from({ length: n }, (_, i) => (
          <Block key={i} size={[0.42, 0.08, 0.32]} position={[x, 0.04 + i * 0.085, z]} rotation={[0, (i * 0.37) % 0.4, 0]} color={i % 3 ? "#FFFFFF" : "#F6E6BF"} outline={false} />
        ))}
      </group>
    ))}
    <CuboidCollider args={[0.65, 0.4, 0.75]} position={[-4.4, 0.4, 1.95]} />
    {/* Hand truck with a box of records. */}
    <group position={[4.2, 0, 1.2]} rotation={[0, -0.6, 0]}>
      <Block size={[0.06, 1.3, 0.06]} position={[-0.25, 0.7, -0.15]} rotation={[-0.25, 0, 0]} color="#D94A3D" outline={false} />
      <Block size={[0.06, 1.3, 0.06]} position={[0.25, 0.7, -0.15]} rotation={[-0.25, 0, 0]} color="#D94A3D" outline={false} />
      <Block size={[0.6, 0.04, 0.35]} position={[0, 0.06, 0.05]} color="#9AA3B5" outline={false} />
      {[-1, 1].map((s) => (
        <Cylinder key={s} radius={0.12} height={0.06} position={[s * 0.32, 0.12, -0.2]} rotation={[0, 0, Math.PI / 2]} color={INK} outline={false} />
      ))}
      <Crate position={[0, 0.4, 0.05]} size={0.6} />
      <Picture draw={signDraw("RECORDS", { bg: "#C99B62", fg: INK })} size={[0.5, 0.15]} position={[0, 0.45, 0.36]} />
    </group>
    <Decal
      draw={(ctx, w, h) => {
        ctx.fillStyle = "#F2C230";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = INK;
        for (let x = -h; x < w; x += h * 0.8) {
          ctx.beginPath();
          ctx.moveTo(x, h);
          ctx.lineTo(x + h * 0.4, h);
          ctx.lineTo(x + h * 0.4 + h, 0);
          ctx.lineTo(x + h, 0);
          ctx.fill();
        }
      }}
      size={[3.4, 0.3]}
      position={[-5.95, -2.5]}
      rotation={Math.PI / 2}
    />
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

    {/* Dumpster of old licences. */}
    <group position={[-6.4, 0, -0.6]}>
      <Block size={[1.4, 1.0, 2.2]} position={[0, 0.55, 0]} color="#2F7D4F" solid />
      <Block size={[1.5, 0.08, 1.1]} position={[0, 1.12, -0.55]} rotation={[0.25, 0, 0]} color="#245E3C" />
      {[0, 1, 2].map((i) => (
        <Block key={i} size={[0.3, 0.06, 0.4]} position={[-0.3 + i * 0.3, 1.08, 0.5]} rotation={[0.3 * i, 0.5 * i, 0.2]} color="#FFFFFF" outline={false} />
      ))}
      {[-1, 1].map((s) => (
        <Ball key={s} radius={0.08} position={[s * 0.55, 0.06, 0.9]} color={INK} outline={false} />
      ))}
    </group>
    {/* Mop bucket and a wet-floor sign. */}
    <group position={[4.0, 0, 2.4]}>
      <Cylinder radius={0.28} radiusTop={0.32} height={0.45} position={[0, 0.23, 0]} color="#F2C230" solid />
      <Cylinder radius={0.03} height={1.3} position={[0.1, 0.8, 0.05]} rotation={[0.25, 0, -0.15]} color="#8A5A2B" outline={false} />
      <Ball radius={0.16} scale={[1.2, 0.6, 1.2]} position={[0.05, 0.45, 0]} color="#E6E9F0" outline={false} />
    </group>
    <group position={[3.2, 0, 3.6]} rotation={[0, 0.4, 0]}>
      {[-1, 1].map((s) => (
        <Block key={s} size={[0.45, 0.8, 0.03]} position={[0, 0.4, s * 0.16]} rotation={[s * 0.38, 0, 0]} color="#F2C230" solid />
      ))}
      <Picture draw={signDraw("WET FLOOR", { bg: "#F2C230", fg: INK })} size={[0.4, 0.18]} position={[0, 0.5, 0.19]} rotation={[0.38, 0, 0]} />
    </group>
    {/* Shredder with paper confetti on the floor. */}
    <group position={[5.6, 0, -4.6]}>
      <Block size={[0.7, 0.9, 0.55]} position={[0, 0.45, 0]} color="#3A4060" solid />
      <Block size={[0.5, 0.04, 0.06]} position={[0, 0.91, 0]} color={INK} outline={false} />
      <Block size={[0.3, 0.3, 0.02]} position={[0, 1.05, 0]} rotation={[0.1, 0, 0]} color="#FFFFFF" outline={false} />
    </group>
    <Decal
      draw={(ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#EEDFCB";
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) {
          ctx.fillStyle = i % 4 ? "#FFFFFF" : "#BFD9F7";
          ctx.save();
          ctx.translate(((i * 37) % 100) / 100 * w, ((i * 59) % 100) / 100 * h);
          ctx.rotate(i);
          ctx.fillRect(-10, -2, 20, 4);
          ctx.restore();
        }
      }}
      size={[1.6, 1.6]}
      position={[5.2, -3.4]}
      pixels={96}
    />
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

    <MailCarrier position={[3.4, 0, 4.0]} rotation={-0.7} />
    {/* Mail cart full of letters and parcels. */}
    <group position={[5.8, 0, 2.2]} rotation={[0, -0.5, 0]}>
      <Block size={[0.9, 0.6, 1.2]} position={[0, 0.55, 0]} color="#3D7BD9" solid />
      <Block size={[0.8, 0.04, 1.1]} position={[0, 0.86, 0]} color="#FFFFFF" outline={false} />
      {[0, 1, 2].map((i) => (
        <Block key={i} size={[0.3, 0.22, 0.28]} position={[-0.2 + i * 0.2, 0.98 + (i % 2) * 0.1, -0.3 + i * 0.25]} rotation={[0, i, 0]} color="#C99B62" />
      ))}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => <Ball key={`${sx}${sz}`} radius={0.09} position={[sx * 0.38, 0.09, sz * 0.5]} color={INK} outline={false} />),
      )}
    </group>
    {/* Sorting table. */}
    <group position={[3.7, 0, -6.6]}>
      <Block size={[2.2, 0.08, 1.0]} position={[0, 0.85, 0]} color="#B98552" />
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => <Block key={`${sx}${sz}`} size={[0.08, 0.82, 0.08]} position={[sx * 1.0, 0.41, sz * 0.42]} color="#5A3A1E" outline={false} />),
      )}
      {[0, 1, 2, 3, 4].map((i) => (
        <Block key={i} size={[0.3, 0.02, 0.2]} position={[-0.8 + i * 0.4, 0.9 + (i % 2) * 0.02, -0.1 + (i % 3) * 0.12]} rotation={[0, i * 0.3, 0]} color={i % 2 ? "#FFFFFF" : "#FFE0C2"} outline={false} />
      ))}
      <CuboidCollider args={[1.1, 0.45, 0.5]} position={[0, 0.45, 0]} />
    </group>
    <Decal
      draw={(ctx, w, h) => {
        ctx.fillStyle = "#F6D9E1";
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 9; i++) {
          ctx.save();
          ctx.translate(((i * 31) % 100) / 100 * w * 0.8 + w * 0.1, ((i * 53) % 100) / 100 * h * 0.8 + h * 0.1);
          ctx.rotate(i * 0.7);
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(-28, -18, 56, 36);
          ctx.strokeStyle = "#D9577A";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-28, -18);
          ctx.lineTo(0, 4);
          ctx.lineTo(28, -18);
          ctx.stroke();
          ctx.restore();
        }
      }}
      size={[3.2, 2.2]}
      position={[-3.4, 4.8]}
      pixels={80}
    />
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
      // A giant phone verifying a goal photo.
      return (
        <group rotation={[0, -0.3, 0]}>
          <Block size={[0.9, 1.7, 0.14]} position={[0, 1.0, 0]} color={INK} solid />
          <Picture
            draw={(ctx, w, h) => {
              ctx.fillStyle = "#FFF4E8";
              ctx.fillRect(0, 0, w, h);
              ctx.fillStyle = "#FF8A3D";
              ctx.fillRect(0, 0, w, h * 0.12);
              ctx.fillStyle = "#FFFFFF";
              ctx.font = `800 ${h * 0.06}px ${DISPLAY_FONT}`;
              ctx.fillText("BORD", w * 0.08, h * 0.085);
              ctx.fillStyle = "#BFD9F7";
              ctx.fillRect(w * 0.1, h * 0.17, w * 0.8, h * 0.4);
              ctx.fillStyle = "#4E9F5B";
              ctx.beginPath();
              ctx.moveTo(w * 0.1, h * 0.57);
              ctx.lineTo(w * 0.4, h * 0.35);
              ctx.lineTo(w * 0.62, h * 0.48);
              ctx.lineTo(w * 0.9, h * 0.3);
              ctx.lineTo(w * 0.9, h * 0.57);
              ctx.fill();
              ctx.fillStyle = "#4CD97B";
              ctx.beginPath();
              ctx.arc(w * 0.5, h * 0.72, w * 0.14, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = "#FFFFFF";
              ctx.lineWidth = w * 0.04;
              ctx.beginPath();
              ctx.moveTo(w * 0.42, h * 0.72);
              ctx.lineTo(w * 0.48, h * 0.76);
              ctx.lineTo(w * 0.59, h * 0.68);
              ctx.stroke();
              ctx.fillStyle = INK;
              ctx.textAlign = "center";
              ctx.font = `700 ${h * 0.045}px ${BODY_FONT}`;
              ctx.fillText("Goal verified · $20 back", w / 2, h * 0.9, w * 0.9);
            }}
            size={[0.78, 1.55]}
            position={[0, 1.0, 0.075]}
            glow
          />
          <Block size={[0.6, 0.12, 0.4]} position={[0, 0.06, 0.1]} color="#3A4060" />
        </group>
      );
    case "CosmoSim":
      return (
        <>
          {/* A satellite on a display stand: bus, two solar wings and a downward dish. */}
          <Cylinder radius={0.05} height={1.3} position={[0, 0.65, 0]} color="#9AA3B5" outline={false} />
          <Block size={[0.6, 0.08, 0.6]} position={[0, 0.04, 0]} color="#3A4060" />
          <group position={[0, 1.55, 0]} rotation={[0, 0.4, 0.12]}>
            <Block size={[0.42, 0.42, 0.55]} position={[0, 0, 0]} color="#D9D4C7" />
            <Block size={[0.44, 0.06, 0.4]} position={[0, 0.24, 0]} color="#C9A227" outline={false} />
            {[-1, 1].map((side) => (
              <group key={side}>
                <Block size={[0.3, 0.03, 0.03]} position={[side * 0.36, 0, 0]} color="#9AA3B5" outline={false} />
                <Block size={[0.85, 0.04, 0.45]} position={[side * 0.92, 0, 0]} color="#2D4E9E" />
                <Block size={[0.02, 0.045, 0.45]} position={[side * 0.92, 0, 0]} color="#BFE3F2" outline={false} />
              </group>
            ))}
            <Cone radius={0.17} height={0.14} position={[0, -0.3, 0]} rotation={[Math.PI, 0, 0]} color="#F2F4F7" segments={14} />
            <Ball radius={0.04} position={[0, 0.08, 0.29]} color="#FF2D3F" glow outline={false} />
          </group>
          <CuboidCollider args={[0.35, 1, 0.35]} position={[0, 1, 0]} />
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
          <Cloud position={[0, 2.5, -0.2]} color="#D8E6FA" scale={0.8} />
        </>
      );
    default:
      return <Crate position={[0, 0.4, 0]} />;
  }
};

/** A low-poly bull, for the market bay. */
const Bull = () => (
  <group rotation={[0, -0.5, 0]}>
    <Block size={[0.5, 0.45, 0.95]} position={[0, 0.6, 0]} color="#B8732F" />
    <Block size={[0.4, 0.35, 0.35]} position={[0, 0.7, 0.6]} rotation={[0.3, 0, 0]} color="#B8732F" />
    {[-1, 1].map((s) => (
      <group key={s}>
        <Cone radius={0.05} height={0.3} position={[s * 0.25, 0.95, 0.62]} rotation={[0, 0, s * -1.1]} color="#F2EEE4" segments={6} />
        <Block size={[0.12, 0.4, 0.12]} position={[s * 0.16, 0.2, 0.32]} color="#8A5A2B" outline={false} />
        <Block size={[0.12, 0.4, 0.12]} position={[s * 0.16, 0.2, -0.32]} color="#8A5A2B" outline={false} />
      </group>
    ))}
    <CuboidCollider args={[0.3, 0.45, 0.65]} position={[0, 0.45, 0.1]} />
  </group>
);

const CoinStack = ({ position, n }: { position: V3; n: number }) => (
  <group position={position}>
    {Array.from({ length: n }, (_, i) => (
      <Cylinder key={i} radius={0.16} height={0.06} position={[(i % 2) * 0.015, 0.03 + i * 0.065, 0]} color="#F2C230" segments={16} outline={false} />
    ))}
  </group>
);

const TrafficCone = ({ position }: { position: V3 }) => (
  <group position={position}>
    <Block size={[0.4, 0.05, 0.4]} position={[0, 0.025, 0]} color="#FF8A3D" outline={false} />
    <Cone radius={0.17} height={0.55} position={[0, 0.32, 0]} color="#FF8A3D" segments={12} solid />
    <Cylinder radius={0.11} radiusTop={0.09} height={0.08} position={[0, 0.36, 0]} color="#FFFFFF" outline={false} />
  </group>
);

/** Floor art painted in front of each project's board. */
const bayDecal = (title: string): Draw => (ctx, w, h) => {
  ctx.fillStyle = "#DADCE3";
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  switch (title) {
    case "Trade Lens": {
      ctx.strokeStyle = "#4CD97B";
      ctx.lineWidth = h * 0.08;
      ctx.beginPath();
      [0.05, 0.75, 0.25, 0.6, 0.4, 0.62, 0.55, 0.35, 0.75, 0.42, 0.9, 0.12].forEach((v, i, a) => {
        if (i % 2) return;
        const x = w * v;
        const y = h * a[i + 1];
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.fillStyle = "#4CD97B";
      ctx.beginPath();
      ctx.moveTo(w * 0.95, h * 0.05);
      ctx.lineTo(w * 0.8, h * 0.08);
      ctx.lineTo(w * 0.92, h * 0.22);
      ctx.fill();
      break;
    }
    case "BORD": {
      ["#FF8A3D", "#FFFFFF", "#FF8A3D", "#FFFFFF", "#FF8A3D"].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(w / 2, h / 2, w * 0.45 * (1 - i * 0.2), h * 0.45 * (1 - i * 0.2), 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${h * 0.12}px ${DISPLAY_FONT}`;
      ctx.fillText("GOAL", w / 2, h / 2);
      break;
    }
    case "CosmoSim": {
      // Earth's limb with a hex grid of ground cells and beams from two satellites.
      ctx.fillStyle = "#3D7BD9";
      ctx.beginPath();
      ctx.arc(w / 2, h * 2.1, h * 1.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        const cx = w * (0.14 + i * 0.09);
        const cy = h * (0.78 + Math.abs(i - 4) * 0.035);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) ctx.lineTo(cx + Math.cos((k * Math.PI) / 3) * h * 0.06, cy + Math.sin((k * Math.PI) / 3) * h * 0.06);
        ctx.closePath();
        ctx.stroke();
      }
      [
        [0.3, 0.2],
        [0.68, 0.16],
      ].forEach(([sx, sy], i) => {
        ctx.fillStyle = "rgba(242,194,48,0.35)";
        ctx.beginPath();
        ctx.moveTo(w * sx, h * sy);
        ctx.lineTo(w * (sx - 0.1), h * 0.8);
        ctx.lineTo(w * (sx + 0.1), h * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = INK;
        ctx.fillRect(w * sx - 12, h * sy - 8, 24, 16);
        ctx.fillStyle = "#2D4E9E";
        ctx.fillRect(w * sx - 40, h * sy - 4, 22, 8);
        ctx.fillRect(w * sx + 18, h * sy - 4, 22, 8);
        if (i === 0) {
          // Inter-satellite link
          ctx.strokeStyle = "#FF8A3D";
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(w * 0.3 + 40, h * 0.2);
          ctx.lineTo(w * 0.68 - 40, h * 0.16);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });
      break;
    }
    case "Portfolio Website": {
      ctx.fillStyle = "#FF8A3D";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? h * 0.4 : h * 0.17;
        ctx.lineTo(w / 2 + Math.cos(a) * r, h * 0.45 + Math.sin(a) * r);
      }
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.font = `800 ${h * 0.12}px ${DISPLAY_FONT}`;
      ctx.fillText("YOU ARE HERE", w / 2, h * 0.95);
      break;
    }
    case "Edge Sync Platform": {
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${h * 0.14}px ${DISPLAY_FONT}`;
      ctx.fillText("STORE", w * 0.15, h / 2);
      ctx.fillText("CLOUD", w * 0.85, h / 2);
      ctx.strokeStyle = "#22A58D";
      ctx.lineWidth = h * 0.05;
      ctx.setLineDash([h * 0.1, h * 0.08]);
      [0.4, 0.6].forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(w * 0.3, h * y);
        ctx.lineTo(w * 0.7, h * y);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      break;
    }
  }
};

/** Smaller props on the floor near each bay's front corners. */
const BayExtras = ({ title }: { title: string }) => {
  switch (title) {
    case "Trade Lens":
      return (
        <>
          <group position={[-3.4, 0, 0.6]}>
            <Bull />
          </group>
          <CoinStack position={[-2.0, 0, 5.1]} n={5} />
          <CoinStack position={[-1.7, 0, 5.4]} n={3} />
          <CoinStack position={[2.0, 0, 5.2]} n={7} />
        </>
      );
    case "BORD":
      return (
        <>
          {/* Coin jar for the stakes. */}
          <group position={[-3.3, 0, 0.6]}>
            <Cylinder radius={0.35} height={0.8} position={[0, 0.4, 0]} color="#BFE3F2" solid />
            <Cylinder radius={0.3} height={0.4} position={[0, 0.22, 0]} color="#F2C230" outline={false} />
            <Cylinder radius={0.37} height={0.1} position={[0, 0.85, 0]} color="#3A4060" />
          </group>
          <CoinStack position={[-2.0, 0, 5.2]} n={4} />
          <TrafficCone position={[2.0, 0, 5.2]} />
        </>
      );
    case "CosmoSim":
      return (
        <>
          {/* A ground-station dish tipped up at the sky. */}
          <group position={[-3.3, 0, 0.8]}>
            <Block size={[0.5, 0.5, 0.5]} position={[0, 0.25, 0]} color="#9AA3B5" solid />
            <Cylinder radius={0.06} height={0.5} position={[0, 0.7, 0]} color="#C9CDD6" outline={false} />
            <group position={[0, 1.05, 0]} rotation={[-0.7, 0, 0]}>
              <Cylinder radius={0.55} radiusTop={0.55} height={0.06} position={[0, 0, 0]} color="#F2F4F7" segments={20} />
              <Cylinder radius={0.02} height={0.5} position={[0, 0.25, 0]} color={INK} outline={false} />
              <Ball radius={0.05} position={[0, 0.5, 0]} color="#FF2D3F" glow outline={false} />
            </group>
          </group>
          {/* User terminals waiting to deploy: a flat dish on a crate. */}
          <Crate position={[2.0, 0.3, 5.2]} size={0.6} rotation={0.4} />
          <group position={[2.0, 0.62, 5.2]} rotation={[0, 0.4, 0]}>
            <Block size={[0.5, 0.05, 0.36]} position={[0, 0.03, 0]} rotation={[-0.35, 0, 0]} color="#F2F4F7" />
          </group>
          {/* A results chart on an easel: proposed allocator vs the best baseline. */}
          <group position={[-2.1, 0, 5.2]} rotation={[0, 0.3, 0]}>
            {[-0.25, 0.25].map((x) => (
              <Block key={x} size={[0.05, 1.3, 0.05]} position={[x, 0.65, -0.12]} rotation={[0.18, 0, 0]} color="#B98552" outline={false} />
            ))}
            <Picture
              draw={(ctx, w, h) => {
                ctx.fillStyle = "#FFFFFF";
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = INK;
                ctx.font = `700 ${h * 0.09}px ${BODY_FONT}`;
                ctx.fillText("Delivered Gbps", w * 0.08, h * 0.14);
                [0.55, 0.6, 0.72, 0.78].forEach((v, i) => {
                  ctx.fillStyle = i % 2 ? "#FF8A3D" : "#9AA3B5";
                  ctx.fillRect(w * (0.12 + i * 0.21), h * (0.9 - v * 0.8), w * 0.15, h * v * 0.8);
                });
              }}
              size={[0.7, 0.55]}
              position={[0, 1.05, -0.08]}
              rotation={[-0.18, 0, 0]}
              pixels={96}
            />
            <CuboidCollider args={[0.35, 0.6, 0.15]} position={[0, 0.6, -0.1]} />
          </group>
        </>
      );
    case "Portfolio Website":
      return (
        <>
          <TrafficCone position={[-2.0, 0, 5.1]} />
          <TrafficCone position={[2.0, 0, 5.1]} />
          {/* Paint cans in the site's colours. */}
          {["#FF8A3D", "#7FF3D4", "#7B61C9"].map((c, i) => (
            <group key={c} position={[-3.4 + (i % 2) * 0.35, 0, 0.3 + i * 0.35]}>
              <Cylinder radius={0.15} height={0.3} position={[0, 0.15, 0]} color="#C9CDE0" solid />
              <Cylinder radius={0.152} height={0.08} position={[0, 0.2, 0]} color={c} outline={false} />
            </group>
          ))}
        </>
      );
    case "Edge Sync Platform":
      return (
        <>
          {/* A shop till that syncs up to the racks. */}
          <group position={[-3.3, 0, 0.6]}>
            <Block size={[0.8, 0.9, 0.6]} position={[0, 0.45, 0]} color="#F2F4F7" solid />
            <Block size={[0.5, 0.35, 0.05]} position={[0, 1.15, 0]} rotation={[-0.3, 0, 0]} color="#2B2F3F" />
            <Block size={[0.42, 0.26, 0.01]} position={[0, 1.15, 0.03]} rotation={[-0.3, 0, 0]} color="#7FF3D4" glow outline={false} />
          </group>
          {/* Cable run along the floor. */}
          <Cylinder radius={0.04} height={5.6} position={[0.1, 0.04, 0.5]} rotation={[0, 0, Math.PI / 2]} color="#22A58D" outline={false} />
          <TrafficCone position={[2.0, 0, 5.1]} />
        </>
      );
    default:
      return null;
  }
};

const BAY_NAMES: Record<string, string> = {
  "Trade Lens": "Trading Bay",
  BORD: "Goal Bay",
  CosmoSim: "Orbit Bay",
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

const oilDraw: Draw = (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#DADCE3";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(40,40,50,0.35)";
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.5, w * 0.4, h * 0.3, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w * 0.75, h * 0.7, w * 0.12, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
};

const garageLogoDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#DADCE3";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#FF8A3D";
  ctx.lineWidth = w * 0.03;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = w * 0.01;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w * 0.38, 0, Math.PI * 2);
  ctx.stroke();
  // A wrench and a lightning bolt crossed in the middle.
  ctx.fillStyle = "#3A4060";
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.7);
  ctx.fillRect(-w * 0.04, -h * 0.2, w * 0.08, h * 0.4);
  ctx.beginPath();
  ctx.arc(0, -h * 0.22, w * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#F2C230";
  ctx.beginPath();
  ctx.moveTo(w * 0.56, h * 0.28);
  ctx.lineTo(w * 0.44, h * 0.52);
  ctx.lineTo(w * 0.52, h * 0.52);
  ctx.lineTo(w * 0.44, h * 0.72);
  ctx.lineTo(w * 0.6, h * 0.46);
  ctx.lineTo(w * 0.52, h * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3A4060";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${h * 0.07}px ${DISPLAY_FONT}`;
  ctx.fillText("SID'S GARAGE", w / 2, h * 0.86);
};

const Garage = ({ room }: { room: PlacedRoom }) => {
  const frame = roomFrame(room);
  const bays = exhibits.filter((exhibit) => exhibit.roomId === room.def.id);
  const hw = frame.halfWidth;
  const hd = frame.halfDepth;
  return (
    <>
      {bays.map((exhibit) => {
        // The Garage's frame has no rotation, so local = world minus the room centre. Each bay
        // is drawn in its board's own frame: board at the origin facing +z.
        const x = exhibit.placement.x - frame.position[0];
        const z = exhibit.placement.z - frame.position[2];
        const title = exhibit.content.kind === "project" ? exhibit.content.project.title : exhibit.title;
        return (
          <group key={exhibit.id} position={[x, 0, z]} rotation={[0, exhibit.placement.rotationY, 0]}>
            {/* Painted bay lines, name and project art on the floor. */}
            {[
              [-2.7, 2.6, 0.12, 7.2],
              [2.7, 2.6, 0.12, 7.2],
              [0, 6.2, 5.52, 0.12],
            ].map(([px, pz, sx, sz], i) => (
              <mesh key={i} position={[px, 0.012, pz]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[sx, sz]} />
                <meshBasicMaterial color="#F2C230" />
              </mesh>
            ))}
            <Picture
              draw={(ctx, w, h) => {
                ctx.fillStyle = "#DADCE3";
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#C97A2B";
                ctx.font = `800 ${h * 0.62}px ${DISPLAY_FONT}`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText((BAY_NAMES[title] ?? "Bay").toUpperCase(), w / 2, h / 2, w * 0.95);
              }}
              size={[4, 0.6]}
              position={[0, 0.013, 5.6]}
              rotation={[-Math.PI / 2, 0, 0]}
            />
            <Picture draw={bayDecal(title)} size={[2.6, 1.4]} position={[0, 0.013, 1.9]} rotation={[-Math.PI / 2, 0, 0]} pixels={128} />
            <group position={[3.4, 0, 0.3]}>
              <BayProp title={title} />
            </group>
            <BayExtras title={title} />
          </group>
        );
      })}

      {/* Big logo painted in the middle of the floor, plus a few oil stains. */}
      <Picture draw={garageLogoDraw} size={[6, 6]} position={[0, 0.011, 1.2]} rotation={[-Math.PI / 2, 0, 0]} pixels={64} />
      {[
        [-8, 5, 0.3],
        [9, 6.5, 1.2],
        [-13, -6, 2.0],
        [14, -2, 0.7],
      ].map(([px, pz, r]) => (
        <Picture key={`${px}${pz}`} draw={oilDraw} size={[1.4, 1.0]} position={[px, 0.011, pz]} rotation={[-Math.PI / 2, 0, r]} pixels={48} />
      ))}

      {/* Roll-up door on the front wall left of the doorway (the golf screen covers the right one). */}
      {[-1].map((side) => (
        <group key={side} position={[side * 12.5, 1.15, hd - 0.02]} rotation={[0, Math.PI, 0]}>
          <Picture draw={rollUpDoorDraw} size={[5, 2.2]} position={[0, 0, 0]} pixels={64} />
        </group>
      ))}

      {/* Clutter in the corners: tyres and drums at the front, a workbench and a parked car at the back. */}
      {[-1, 1].map((side) => (
        <group key={side}>
          {/* The front-left corner holds the show car, so tyres and drums stay on the right. */}
          {side === 1 && (
            <>
              {[0.16, 0.48, 0.8].map((y) => (
            <Tire key={y} position={[side * (hw - 1.2), y, hd - 1.5]} />
          ))}
          <Tire position={[side * (hw - 2.4), 0.16, hd - 1.2]} />
          <CuboidCollider args={[1.2, 0.5, 0.6]} position={[side * (hw - 1.8), 0.5, hd - 1.4]} />
          <Cylinder radius={0.35} height={0.95} position={[side * (hw - 1), 0.48, hd - 3.6]} color="#D94A3D" solid />
          <Cylinder radius={0.35} height={0.95} position={[side * (hw - 1.8), 0.48, hd - 3.9]} color="#3D7BD9" solid />
          <Cylinder radius={0.35} height={0.95} position={[side * (hw - 1), 0.48, hd - 4.5]} color="#F2C230" solid />
            </>
          )}
          <Block size={[0.6, 1.0, 3.0]} position={[side * (hw - 0.4), 0.5, -8]} color="#B98552" solid />
          {[0.3, 0.7].map((y) =>
            [-9, -8.2, -7.4].map((pz, i) => (
              <Block key={`${y}${pz}`} size={[0.3, 0.25, 0.4]} position={[side * (hw - 0.5), y + 0.5, pz]} color={["#D94A3D", "#3D7BD9", "#F2C230"][i]} outline={false} />
            )),
          )}
        </group>
      ))}

      {/* Back-left: workbench with a pegboard. */}
      <group position={[-16, 0, -hd + 0.6]}>
        <Block size={[3.2, 0.12, 0.9]} position={[0, 0.9, 0]} color="#B98552" />
        {[-1.5, 1.5].map((px) => (
          <Block key={px} size={[0.1, 0.85, 0.8]} position={[px, 0.42, 0]} color="#5A3A1E" outline={false} />
        ))}
        <CuboidCollider args={[1.6, 0.5, 0.45]} position={[0, 0.5, 0]} />
        <Block size={[3.0, 1.2, 0.05]} position={[0, 1.75, -0.4]} color="#C8A16A" outline={false} />
        {[-1.1, -0.5, 0.2, 0.8].map((px, i) => (
          <Block key={px} size={[0.08, 0.5, 0.04]} position={[px, 1.75, -0.36]} rotation={[0, 0, i * 0.3]} color={["#D94A3D", "#3A4060", "#F2C230", "#9AA3B5"][i]} outline={false} />
        ))}
        <Block size={[0.5, 0.3, 0.3]} position={[0.9, 1.11, 0]} color="#D94A3D" />
      </group>

      {/* Front-right: an open golf simulator, its screen over the right roll-up door. */}
      <GolfSim position={[12.5, 0, hd]} rotation={Math.PI} />
      {/* Back-right: a little project car up on blocks, and the garage sign. */}
      <group position={[16, 0, -hd + 2.4]} rotation={[0, -0.25, 0]}>
        <Block size={[1.6, 0.5, 2.6]} position={[0, 0.75, 0]} color="#7B61C9" solid />
        <Block size={[1.3, 0.45, 1.3]} position={[0, 1.2, -0.2]} color="#9B85E0" />
        <Block size={[1.2, 0.35, 0.02]} position={[0, 1.22, 0.46]} rotation={[-0.3, 0, 0]} color="#BFE3F2" outline={false} />
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <group key={`${sx}${sz}`}>
              <Block size={[0.3, 0.35, 0.3]} position={[sx * 0.6, 0.17, sz * 0.9]} color="#9AA3B5" outline={false} />
              <Cylinder radius={0.25} height={0.2} position={[sx * 0.85, 0.5, sz * 0.9]} rotation={[0, 0, Math.PI / 2]} color={INK} outline={false} />
            </group>
          )),
        )}
      </group>
      <Picture
        draw={signDraw("THE GARAGE", { bg: "#1B1F33", fg: "#FF8A3D", subtitle: "every project gets a bay" })}
        size={[4, 1.1]}
        position={[16, 1.75, -hd + 0.02]}
        glow
      />
      <SportsCarDisplay position={[-15.6, 0, 6.6]} scale={1.45} />
      <Plant position={[hw - 1, 0, -hd + 1]} />
      <Plant position={[-hw + 1, 0, -hd + 1]} />
      <Plant position={[hw - 1, 0, 4.5]} />
    </>
  );
};


// ---------------------------------------------------------------------------------------------
// Extra set dressing for the Vision Lab, Document Vault and Cleanup Depot (kept clear of the
// middle lane, |x| < 2.6).
// ---------------------------------------------------------------------------------------------

/** A wheeled office chair; it faces -z before rotation. */
const OfficeChair = ({ position, rotation = 0, color = "#3A4060" }: { position: V3; rotation?: number; color?: string }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    {[0, 1.26, 2.51, 3.77, 5.03].map((a) => (
      <Block key={a} size={[0.06, 0.05, 0.36]} position={[Math.sin(a) * 0.16, 0.06, Math.cos(a) * 0.16]} rotation={[0, a, 0]} color={INK} outline={false} />
    ))}
    <Cylinder radius={0.04} height={0.4} position={[0, 0.28, 0]} color="#9AA3B5" outline={false} />
    <Block size={[0.55, 0.1, 0.52]} position={[0, 0.52, 0]} color={color} />
    <Block size={[0.52, 0.6, 0.08]} position={[0, 0.88, 0.26]} rotation={[-0.12, 0, 0]} color={color} />
    <CuboidCollider args={[0.3, 0.5, 0.3]} position={[0, 0.5, 0]} />
  </group>
);

/** A desk with legs; the top's centre is at `position`, height 0.8. */
const Desk = ({ position, rotation = 0, width = 1.6, top = "#D9C3A0", children }: { position: V3; rotation?: number; width?: number; top?: string; children?: ReactNode }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <Block size={[width, 0.07, 0.75]} position={[0, 0.8, 0]} color={top} />
    {[-1, 1].map((sx) =>
      [-1, 1].map((sz) => <Block key={`${sx}${sz}`} size={[0.06, 0.78, 0.06]} position={[sx * (width / 2 - 0.08), 0.39, sz * 0.3]} color="#5A6080" outline={false} />),
    )}
    <CuboidCollider args={[width / 2, 0.42, 0.38]} position={[0, 0.42, 0]} />
    <group position={[0, 0.835, 0]}>{children}</group>
  </group>
);

const Laptop = ({ position, rotation = 0, screen }: { position: V3; rotation?: number; screen: Draw }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <Block size={[0.46, 0.025, 0.32]} position={[0, 0.012, 0]} color="#C9CDD6" outline={false} />
    <group position={[0, 0.02, -0.16]} rotation={[-0.25, 0, 0]}>
      <Block size={[0.46, 0.3, 0.02]} position={[0, 0.15, 0]} color="#C9CDD6" outline={false} />
      <Picture draw={screen} size={[0.42, 0.26]} position={[0, 0.15, 0.012]} glow />
    </group>
  </group>
);

const stickyWallDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#F7F3EA";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = INK;
  ctx.font = `800 ${h * 0.11}px ${DISPLAY_FONT}`;
  ctx.fillText("Paper deadline", w * 0.06, h * 0.15);
  const notes = ["augment more", "ablation?", "fix eval split", "re-run seed 3", "write related work", "plots!!"];
  const colours = ["#FFE27A", "#FFB3C7", "#A8E6CF", "#9BD0FF"];
  notes.forEach((note, i) => {
    const x = w * (0.06 + (i % 3) * 0.31);
    const y = h * (0.26 + Math.floor(i / 3) * 0.36);
    ctx.save();
    ctx.translate(x + w * 0.13, y + h * 0.15);
    ctx.rotate(((i * 7) % 5 - 2) * 0.03);
    ctx.fillStyle = colours[i % 4];
    ctx.fillRect(-w * 0.13, -h * 0.15, w * 0.26, h * 0.3);
    ctx.fillStyle = INK;
    ctx.font = `600 ${h * 0.065}px ${BODY_FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(note, 0, 0, w * 0.24);
    ctx.restore();
  });
};

const checkerDraw: Draw = (ctx, w, h) => {
  const n = 8;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    ctx.fillStyle = (i + j) % 2 ? "#1B1F33" : "#FFFFFF";
    ctx.fillRect((i * w) / n, (j * h) / n, w / n + 1, h / n + 1);
  }
};

const codeScreen: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#14182B";
  ctx.fillRect(0, 0, w, h);
  ["#7FF3D4", "#FFB37A", "#9BD0FF", "#FFFFFF", "#7FF3D4", "#D9A8FF"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(w * (0.08 + (i % 2) * 0.06), h * (0.14 + i * 0.13), w * (0.3 + ((i * 13) % 5) * 0.1), h * 0.06);
  });
};

const VisionLabExtras = () => (
  <>
    {/* A coffee by the keyboard. (No chair: the puppy swings wide here when turning to leave.) */}
    <Cylinder radius={0.06} height={0.12} position={[-6.0, 0.96, 3.3]} color="#FFFFFF" outline={false} />

    {/* Drone hovering over its landing pad (back left). */}
    <Decal
      draw={(ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#2B2F3F";
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#7FF3D4";
        ctx.lineWidth = w * 0.03;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w * 0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 ${h * 0.4}px ${DISPLAY_FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("H", w / 2, h / 2);
      }}
      size={[1.6, 1.6]}
      position={[-4.4, -5.2]}
      pixels={128}
    />
    <group position={[-4.4, 1.25, -5.2]} rotation={[0, 0.4, 0]}>
      <Block size={[0.4, 0.14, 0.4]} position={[0, 0, 0]} color="#F2F4F7" />
      <Ball radius={0.08} position={[0, -0.06, -0.2]} color="#2B2F3F" outline={false} />
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`}>
            <Block size={[0.32, 0.04, 0.05]} position={[sx * 0.24, 0.02, sz * 0.24]} rotation={[0, sx * sz * 0.785, 0]} color="#2B2F3F" outline={false} />
            <Cylinder radius={0.16} height={0.02} position={[sx * 0.36, 0.08, sz * 0.36]} color="#7FF3D4" glow outline={false} segments={16} />
          </group>
        )),
      )}
    </group>

    {/* Dataset drives on a low cabinet (back right) and a calibration board by the camera. */}
    <group position={[4.8, 0, -6.6]}>
      <Block size={[1.8, 0.8, 0.6]} position={[0, 0.4, 0]} color="#E6E9F0" solid />
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i}>
          <Block size={[0.24, 0.34, 0.4]} position={[-0.6 + i * 0.3, 0.97, 0]} color={["#3A4060", "#22A58D", "#3A4060", "#7B61C9", "#3A4060"][i]} />
          <Block size={[0.04, 0.04, 0.02]} position={[-0.6 + i * 0.3, 1.06, 0.21]} color="#7FF3D4" glow outline={false} />
        </group>
      ))}
      <Picture draw={signDraw("DATASETS", { bg: "#22A58D", fg: "#FFFFFF" })} size={[0.9, 0.22]} position={[0, 0.5, 0.31]} />
    </group>
    <Decal draw={checkerDraw} size={[1.2, 1.2]} position={[4.4, 3.2]} rotation={0.3} pixels={64} />
    <OnWall wall="back" at={-4.8} y={1.75}>
      <Poster draw={stickyWallDraw} size={[2.2, 1.4]} position={[0, 0, 0.02]} frame="#C9CDE0" />
    </OnWall>
  </>
);

const uploadDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#14182B";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 ${h * 0.2}px ${BODY_FONT}`;
  ctx.fillText("Uploading claims_archive.zip", w * 0.05, h * 0.3, w * 0.9);
  ctx.fillStyle = "#2B2F3F";
  roundRect(ctx, w * 0.05, h * 0.48, w * 0.9, h * 0.22, h * 0.1);
  ctx.fill();
  ctx.fillStyle = "#3D7BD9";
  roundRect(ctx, w * 0.05, h * 0.48, w * 0.9 * 0.87, h * 0.22, h * 0.1);
  ctx.fill();
  ctx.fillStyle = "#7FF3D4";
  ctx.font = `600 ${h * 0.15}px ${BODY_FONT}`;
  ctx.fillText("4.2 GB · 87% · chunked, resumable", w * 0.05, h * 0.9, w * 0.9);
};

const VaultExtras = () => (
  <>
    {/* Safe-deposit boxes set into the back wall (left of the exhibit). */}
    <OnWall wall="back" at={-4.8} y={1.5}>
      <Block size={[2.4, 1.6, 0.12]} position={[0, 0, 0.06]} color="#7D8BA6" />
      {[0, 1, 2, 3].map((c) =>
        [0, 1, 2].map((r) => (
          <group key={`${c}${r}`} position={[-0.84 + c * 0.56, 0.48 - r * 0.48, 0.13]}>
            <Block size={[0.5, 0.42, 0.03]} position={[0, 0, 0]} color={(c + r) % 3 ? "#B8C0CF" : "#C9A227"} outline={false} />
            <Ball radius={0.035} position={[0.16, 0, 0.03]} color={INK} outline={false} />
          </group>
        )),
      )}
    </OnWall>

    {/* Scanning desk (back right) with the upload progress glowing above it. */}
    <Desk position={[4.6, 0, -6.6]}>
      <Block size={[0.6, 0.18, 0.4]} position={[-0.35, 0.09, 0]} color="#E6E9F0" />
      <Block size={[0.42, 0.02, 0.3]} position={[-0.35, 0.19, 0.02]} rotation={[-0.1, 0, 0]} color="#FFFFFF" outline={false} />
      <Laptop position={[0.4, 0, 0.05]} screen={codeScreen} />
    </Desk>
    <OfficeChair position={[4.6, 0, -5.6]} color="#3D7BD9" />
    <OnWall wall="back" at={4.6} y={2.25}>
      <Picture draw={uploadDraw} size={[2.4, 0.6]} position={[0, 0, 0.03]} glow />
    </OnWall>

    {/* Water cooler and a security camera watching the vault. */}
    <group position={[6.9, 0, 2.2]}>
      <Block size={[0.5, 1.0, 0.5]} position={[0, 0.5, 0]} color="#E6E9F0" solid />
      <Cylinder radius={0.22} height={0.5} position={[0, 1.25, 0]} color="#9BD0FF" outline={false} />
      <Block size={[0.08, 0.06, 0.06]} position={[-0.27, 0.8, 0]} color="#3D7BD9" outline={false} />
    </group>
    <OnWall wall="left" at={6.4} y={2.7}>
      <Block size={[0.12, 0.12, 0.3]} position={[0, 0, 0.15]} color="#2B2F3F" outline={false} />
      <Block size={[0.24, 0.16, 0.36]} position={[0.05, -0.1, 0.4]} rotation={[0.4, -0.5, 0]} color="#E6E9F0" />
      <Ball radius={0.03} position={[0.08, -0.04, 0.55]} color="#FF4D4D" glow outline={false} />
    </OnWall>
  </>
);

const VaultExtrasFloor = () => (
  <Decal
    draw={(ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#3D7BD9";
      [0.15, 0.5, 0.85].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(w * (x - 0.1), h * 0.25);
        ctx.lineTo(w * (x + 0.06), h * 0.5);
        ctx.lineTo(w * (x - 0.1), h * 0.75);
        ctx.lineTo(w * (x - 0.04), h * 0.5);
        ctx.fill();
      });
    }}
    size={[1.6, 0.6]}
    position={[-5.0, 3.6]}
    rotation={Math.PI / 2 + 0.6}
    pixels={64}
  />
);

const DepotExtras = () => (
  <>
    {/* Racks waiting to be decommissioned (back left). */}
    {[-5.3, -4.3].map((x) => (
      <group key={x}>
        <ServerRack position={[x, 0, -6.9]} height={1.8} />
        <Picture draw={signDraw("DECOM", { bg: "#D94A3D", fg: "#FFFFFF" })} size={[0.6, 0.2]} position={[x, 1.5, -6.44]} glow />
      </group>
    ))}
    {/* Pallet of old monitors (back right). */}
    <group position={[3.9, 0, -6.4]}>
      <Block size={[1.4, 0.14, 1.0]} position={[0, 0.07, 0]} color="#B98552" solid />
      {[
        [-0.35, 0.2, 0],
        [0.35, 0.2, 0.1],
        [0, 0.62, 0.05],
      ].map(([x, y, r], i) => (
        <group key={i} position={[x, 0.14 + y, 0]} rotation={[0, r, 0]}>
          <Block size={[0.6, 0.4, 0.3]} position={[0, 0.2, 0]} color="#C9CDD6" />
          <Block size={[0.5, 0.3, 0.01]} position={[0, 0.22, 0.155]} color="#2B2F3F" outline={false} />
        </group>
      ))}
    </group>
    <OnWall wall="back" at={4.6} y={2.3}>
      <Picture
        draw={(ctx, w, h) => {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = INK;
          ctx.textAlign = "center";
          ctx.font = `700 ${h * 0.2}px ${DISPLAY_FONT}`;
          ctx.fillText("DAYS SINCE LAST INCIDENT", w / 2, h * 0.28, w * 0.9);
          ctx.fillStyle = "#4C9F45";
          ctx.font = `800 ${h * 0.52}px ${DISPLAY_FONT}`;
          ctx.fillText("128", w / 2, h * 0.85);
        }}
        size={[1.6, 0.8]}
        position={[0, 0, 0.03]}
      />
    </OnWall>

    {/* Bags of old licences behind the dumpster, and a lectern holding the playbook. */}
    {[
      [-6.6, -2.2, 0.34],
      [-6.0, -2.5, 0.28],
      [-6.5, -2.8, 0.3],
    ].map(([x, z, r]) => (
      <Ball key={`${x}${z}`} radius={r} scale={[1, 1.2, 1]} position={[x, r * 1.1, z]} color="#2B2F3F" detail={2} />
    ))}
    <CuboidCollider args={[0.6, 0.4, 0.5]} position={[-6.3, 0.4, -2.5]} />
    <group position={[6.2, 0, -1.6]} rotation={[0, -Math.PI / 2, 0]}>
      <Block size={[0.5, 1.0, 0.4]} position={[0, 0.5, 0]} color="#8A5A2B" solid />
      <Block size={[0.62, 0.06, 0.5]} position={[0, 1.08, 0.02]} rotation={[0.35, 0, 0]} color="#8A5A2B" />
      <Block size={[0.42, 0.05, 0.3]} position={[0, 1.13, 0.03]} rotation={[0.35, 0, 0]} color="#D94A3D" outline={false} />
      <Picture draw={signDraw("PLAYBOOK", { bg: "#D94A3D", fg: "#FFFFFF" })} size={[0.36, 0.1]} position={[0, 1.165, 0.04]} rotation={[0.35 - Math.PI / 2, 0, 0]} />
    </group>

    {/* Recycling arrows painted by the bins. */}
    <Decal
      draw={(ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = "#4C9F45";
        ctx.lineWidth = w * 0.08;
        ctx.lineCap = "round";
        for (let i = 0; i < 3; i++) {
          const a0 = (i * 2 * Math.PI) / 3 + 0.25;
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, w * 0.32, a0, a0 + 1.5);
          ctx.stroke();
          const a1 = a0 + 1.5;
          const x = w / 2 + Math.cos(a1) * w * 0.32;
          const y = h / 2 + Math.sin(a1) * w * 0.32;
          ctx.fillStyle = "#4C9F45";
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(a1 + 1.57) * w * 0.12, y + Math.sin(a1 + 1.57) * w * 0.12);
          ctx.lineTo(x + Math.cos(a1) * w * 0.1, y + Math.sin(a1) * w * 0.1);
          ctx.lineTo(x - Math.cos(a1) * w * 0.1, y - Math.sin(a1) * w * 0.1);
          ctx.fill();
        }
      }}
      size={[1.4, 1.4]}
      position={[-4.6, 4.4]}
      pixels={128}
    />
  </>
);

// ---------------------------------------------------------------------------------------------

const THEMES: Record<string, (room: PlacedRoom) => ReactNode> = {
  "graduation-hall": () => <GraduationHall />,
  "checkout-floor": () => <CheckoutFloor />,
  "vision-lab": () => (
    <>
      <VisionLab />
      <VisionLabExtras />
    </>
  ),
  "document-vault": () => (
    <>
      <DocumentVault />
      <VaultExtras />
      <VaultExtrasFloor />
    </>
  ),
  "cleanup-depot": () => (
    <>
      <CleanupDepot />
      <DepotExtras />
    </>
  ),
  workshop: () => <Workshop />,
  mailroom: () => <Mailroom />,
  "dog-park": (room) => <DogPark room={room} />,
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
