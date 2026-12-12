import { CuboidCollider } from "@react-three/rapier";
import { DISPLAY_FONT, INK, roundRect, type Draw } from "./canvas";
import { Ball, Block, Cylinder, Picture, type V3 } from "./parts";

// A home golf simulator bay: a black frame with net sides, a projected fairway on the impact
// screen, a hitting mat with a ball on a tee, a launch monitor reading the last shot, and a golf
// bag. The screen is at the back (-z) facing +z; you walk up to it from the open front.

const FRAME = "#22252E";
const W = 3.8; // outside width
const D = 3.4; // outside depth
const H = 2.9;

const fairwayDraw: Draw = (ctx, w, h) => {
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.5);
  sky.addColorStop(0, "#7CC4F0");
  sky.addColorStop(1, "#D6EEFA");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Distant tree line
  ctx.fillStyle = "#3E7A4A";
  for (let i = 0; i < 14; i++) {
    const x = (i / 13) * w;
    ctx.beginPath();
    ctx.arc(x, h * 0.47, h * (0.05 + (i % 3) * 0.015), Math.PI, 0);
    ctx.fill();
  }
  // Rough, then the fairway narrowing to the green
  ctx.fillStyle = "#5E9E4A";
  ctx.fillRect(0, h * 0.47, w, h * 0.53);
  ctx.fillStyle = "#86C25C";
  ctx.beginPath();
  ctx.moveTo(w * 0.2, h);
  ctx.lineTo(w * 0.46, h * 0.5);
  ctx.lineTo(w * 0.56, h * 0.5);
  ctx.lineTo(w * 0.85, h);
  ctx.closePath();
  ctx.fill();
  // Mowing stripes
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let i = 0; i < 6; i++) ctx.fillRect(0, h * (0.55 + i * 0.08), w, h * 0.035);
  // Green and flag
  ctx.fillStyle = "#A6D676";
  ctx.beginPath();
  ctx.ellipse(w * 0.52, h * 0.52, w * 0.07, h * 0.025, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = w * 0.004;
  ctx.beginPath();
  ctx.moveTo(w * 0.53, h * 0.52);
  ctx.lineTo(w * 0.53, h * 0.4);
  ctx.stroke();
  ctx.fillStyle = "#E6402E";
  ctx.beginPath();
  ctx.moveTo(w * 0.53, h * 0.4);
  ctx.lineTo(w * 0.57, h * 0.42);
  ctx.lineTo(w * 0.53, h * 0.44);
  ctx.fill();
  // Ball flight arc
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = w * 0.006;
  ctx.setLineDash([w * 0.012, w * 0.01]);
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.98);
  ctx.quadraticCurveTo(w * 0.47, h * 0.05, w * 0.515, h * 0.5);
  ctx.stroke();
  ctx.setLineDash([]);
  // Hole card
  ctx.fillStyle = "rgba(27,31,51,0.8)";
  roundRect(ctx, w * 0.03, h * 0.05, w * 0.27, h * 0.2, h * 0.03);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${h * 0.08}px ${DISPLAY_FONT}`;
  ctx.textBaseline = "top";
  ctx.fillText("HOLE 7", w * 0.05, h * 0.07);
  ctx.font = `600 ${h * 0.06}px ${DISPLAY_FONT}`;
  ctx.fillText("PAR 4 · 412 YDS", w * 0.05, h * 0.16);
};

const netDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#2E323D";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  const step = w / 24;
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
};

const monitorDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#0E1A14";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#5CFF9D";
  ctx.textAlign = "center";
  ctx.font = `700 ${h * 0.2}px ${DISPLAY_FONT}`;
  ctx.fillText("CARRY", w / 2, h * 0.3);
  ctx.font = `800 ${h * 0.42}px ${DISPLAY_FONT}`;
  ctx.fillText("247", w / 2, h * 0.78);
};

/** A golf club leaning in the bag: shaft plus a head. */
const Club = ({ x, tilt, wood }: { x: number; tilt: number; wood?: boolean }) => (
  <group position={[x, 0.9, 0]} rotation={[0, 0, tilt]}>
    <Cylinder radius={0.015} height={0.5} position={[0, 0.25, 0]} color="#C9CDD6" outline={false} segments={6} />
    {wood ? (
      <Ball radius={0.07} scale={[1, 0.8, 1.2]} position={[0, 0.52, 0]} color={INK} outline={false} />
    ) : (
      <Block size={[0.05, 0.1, 0.09]} position={[0, 0.52, 0]} color="#9AA3B5" outline={false} />
    )}
  </group>
);

export const GolfSim = ({ position, rotation = 0 }: { position: V3; rotation?: number }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    {/* Frame: four posts and a top rim. */}
    {[-1, 1].map((sx) =>
      [-1, 1].map((sz) => (
        <Block key={`${sx}${sz}`} size={[0.1, H, 0.1]} position={[(sx * W) / 2, H / 2, (sz * D) / 2]} color={FRAME} outline={false} />
      )),
    )}
    {[-1, 1].map((sz) => (
      <Block key={sz} size={[W, 0.1, 0.1]} position={[0, H, (sz * D) / 2]} color={FRAME} outline={false} />
    ))}
    {[-1, 1].map((sx) => (
      <Block key={sx} size={[0.1, 0.1, D]} position={[(sx * W) / 2, H, 0]} color={FRAME} outline={false} />
    ))}

    {/* Net side walls (seen from inside and out) and the back behind the screen. */}
    {[-1, 1].map((sx) => (
      <group key={sx}>
        <Picture draw={netDraw} size={[D - 0.1, H - 0.1]} position={[(sx * W) / 2 - sx * 0.03, H / 2, 0]} rotation={[0, (-sx * Math.PI) / 2, 0]} pixels={96} />
        <Picture draw={netDraw} size={[D - 0.1, H - 0.1]} position={[(sx * W) / 2 + sx * 0.03, H / 2, 0]} rotation={[0, (sx * Math.PI) / 2, 0]} pixels={96} />
      </group>
    ))}
    <Block size={[W, H, 0.08]} position={[0, H / 2, -D / 2 - 0.02]} color="#2E323D" outline={false} />

    {/* The impact screen with the projected hole, and the projector hanging from the rim. */}
    <Picture draw={fairwayDraw} size={[W - 0.3, 2.2]} position={[0, 1.4, -D / 2 + 0.05]} glow pixels={256} />
    <Block size={[0.4, 0.16, 0.34]} position={[0, H - 0.14, 0.6]} color="#E4E2DC" />
    <Cylinder radius={0.06} height={0.04} position={[0, H - 0.14, 0.42]} rotation={[Math.PI / 2, 0, 0]} color="#BFE3F2" glow outline={false} />

    {/* Hitting mat with a ball on a tee. */}
    <Block size={[1.7, 0.05, 1.3]} position={[0, 0.025, 0.6]} color="#2F7D4A" outline={false} />
    <Block size={[0.55, 0.06, 1.3]} position={[0.55, 0.03, 0.6]} color="#3E9A5C" outline={false} />
    <Cylinder radius={0.012} height={0.05} position={[0.55, 0.08, 0.5]} color="#F2C230" outline={false} segments={6} />
    <Ball radius={0.045} position={[0.55, 0.14, 0.5]} color="#FFFFFF" outline={false} detail={2} />

    {/* Launch monitor on the floor, screen tipped up toward the golfer. */}
    <group position={[-0.25, 0, -0.35]}>
      <Block size={[0.4, 0.18, 0.25]} position={[0, 0.09, 0]} color={INK} />
      <Picture draw={monitorDraw} size={[0.32, 0.14]} position={[0, 0.16, 0.126]} rotation={[-0.4, 0, 0]} glow pixels={64} />
    </group>

    {/* Golf bag outside the bay, by the front corner, with a few clubs. */}
    <group position={[W / 2 + 0.45, 0, D / 2 - 0.3]}>
      <Cylinder radius={0.2} height={0.9} position={[0, 0.45, 0]} color="#D94A3D" segments={14} />
      <Cylinder radius={0.21} height={0.08} position={[0, 0.88, 0]} color={INK} segments={14} outline={false} />
      <Block size={[0.06, 0.6, 0.04]} position={[0, 0.5, 0.2]} color={INK} outline={false} />
      <Club x={-0.08} tilt={0.12} wood />
      <Club x={0} tilt={-0.05} />
      <Club x={0.08} tilt={-0.15} />
    </group>

    {/* Sign on the top rim. */}
    <Picture
      draw={(ctx, w, h) => {
        ctx.fillStyle = INK;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#86C25C";
        ctx.font = `800 ${h * 0.6}px ${DISPLAY_FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("SWING BAY", w / 2, h / 2, w * 0.92);
      }}
      size={[1.8, 0.36]}
      position={[0, H + 0.24, D / 2 + 0.02]}
      glow
    />

    {/* Solid sides and back; the front is open so the puppy can step up to the tee. */}
    {[-1, 1].map((sx) => (
      <CuboidCollider key={sx} args={[0.08, 0.8, D / 2]} position={[(sx * W) / 2, 0.8, 0]} />
    ))}
    <CuboidCollider args={[W / 2, 0.8, 0.1]} position={[0, 0.8, -D / 2]} />
    <CuboidCollider args={[0.22, 0.45, 0.22]} position={[W / 2 + 0.45, 0.45, D / 2 - 0.3]} />
  </group>
);
