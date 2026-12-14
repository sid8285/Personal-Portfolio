import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider } from "@react-three/rapier";
import type { Group, Mesh } from "three";
import { useGuestbook } from "@/data/guestbook";
import { DOGHOUSE_LOCAL } from "../interactables";
import type { PlacedRoom } from "../layout";
import { playerState } from "../player/playerState";
import { useGalleryStore } from "../store";
import { createCanvasTexture, DISPLAY_FONT, BODY_FONT, INK, roundRect, signDraw, type Draw } from "./canvas";
import { Ball, Block, Cone, Cylinder, Picture, Poster, roomFrame, type V3 } from "./parts";
import { Bench } from "./common";

// The Dog Park, across the hall from the Mailroom: grass, a picket fence, trees, a doghouse with
// the guestbook, a "paw of fame" board of visitors' names, and five dogs who run about, play
// fetch, chase each other, sniff around, sit, and come over to say hi to the puppy.
//
// Laid out in the room's local frame (see roomFrame): doorway at +z, back wall at -z.

const HALF = 7.75;
const GRASS = "#A9DA86";
const GRASS_LIGHT = "#B8E398";

// ---------------------------------------------------------------------------------------------
// Set dressing
// ---------------------------------------------------------------------------------------------

/** Pseudo-random but the same every time, so the flowers don't jump about between visits. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const grassDraw: Draw = (ctx, w, h) => {
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? GRASS : GRASS_LIGHT;
    ctx.fillRect(0, (i * h) / stripes, w, h / stripes + 1);
  }
  // A worn sandy path in from the gate, opening into a patch in the middle.
  ctx.fillStyle = "#E6D3A3";
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.55, w * 0.19, h * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w * 0.42, h * 0.55, w * 0.16, h * 0.45);
  const random = seeded(7);
  for (let i = 0; i < 140; i++) {
    const x = random() * w;
    const y = random() * h;
    if (Math.abs(x - w / 2) < w * 0.2 && y > h * 0.4) continue;
    const kind = random();
    if (kind < 0.55) {
      // Tufts of darker grass.
      ctx.strokeStyle = "#7FBF5E";
      ctx.lineWidth = 2;
      for (let b = -1; b <= 1; b++) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + b * 4, y - 9);
        ctx.stroke();
      }
    } else {
      // Little flowers.
      ctx.fillStyle = ["#FFFFFF", "#FFE27A", "#FF9EBB", "#C9B6FF"][Math.floor(random() * 4)];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#F2A541";
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

/** A white picket fence along a straight line, a little in from the wall. */
const PicketFence = ({ from, to }: { from: [number, number]; to: [number, number] }) => {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(-dz, dx);
  const count = Math.floor(length / 0.5);
  return (
    <group position={[from[0], 0, from[1]]} rotation={[0, angle, 0]}>
      {[0.35, 0.75].map((y) => (
        <Block key={y} size={[length, 0.09, 0.05]} position={[length / 2, y, 0]} color="#FFFFFF" outline={false} />
      ))}
      {Array.from({ length: count + 1 }, (_, i) => (
        <group key={i} position={[(i * length) / count, 0, 0.04]}>
          <Block size={[0.14, 0.9, 0.04]} position={[0, 0.45, 0]} color="#FFFFFF" outline={false} />
          <Cone radius={0.1} height={0.14} position={[0, 0.97, 0]} rotation={[0, Math.PI / 4, 0]} color="#FFFFFF" outline={false} segments={4} />
        </group>
      ))}
    </group>
  );
};

const Tree = ({ position, scale = 1 }: { position: V3; scale?: number }) => (
  <group position={position} scale={scale}>
    <Cylinder radius={0.22} radiusTop={0.16} height={1.6} position={[0, 0.8, 0]} color="#8A5A2B" solid />
    <Ball radius={0.95} position={[0, 2.1, 0]} color="#5DB56A" detail={1} />
    <Ball radius={0.7} position={[0.6, 1.8, 0.2]} color="#4E9F5B" detail={1} />
    <Ball radius={0.65} position={[-0.55, 1.9, -0.25]} color="#6CC478" detail={1} />
  </group>
);

const Hydrant = ({ position }: { position: V3 }) => (
  <group position={position}>
    <Cylinder radius={0.2} radiusTop={0.17} height={0.62} position={[0, 0.31, 0]} color="#E2473A" solid />
    <Ball radius={0.18} scale={[1, 0.7, 1]} position={[0, 0.66, 0]} color="#E2473A" />
    <Cylinder radius={0.07} height={0.5} position={[0, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} color="#C63A2E" />
    <Cylinder radius={0.24} height={0.06} position={[0, 0.03, 0]} color="#B23328" outline={false} />
  </group>
);

/** Two poles and a striped bar: a little agility jump. */
const AgilityJump = ({ position, rotation = 0 }: { position: V3; rotation?: number }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    {[-0.8, 0.8].map((x) => (
      <Cylinder key={x} radius={0.06} height={0.9} position={[x, 0.45, 0]} color="#FFFFFF" />
    ))}
    <Cylinder radius={0.05} height={1.6} position={[0, 0.5, 0]} rotation={[0, 0, Math.PI / 2]} color="#2E9BD6" />
    {[-0.4, 0.4].map((x) => (
      <Cylinder key={x} radius={0.055} height={0.2} position={[x, 0.5, 0]} rotation={[0, 0, Math.PI / 2]} color="#F2C230" outline={false} />
    ))}
  </group>
);

const WaterBowl = ({ position }: { position: V3 }) => (
  <group position={position}>
    <Cylinder radius={0.3} radiusTop={0.36} height={0.14} position={[0, 0.07, 0]} color="#2E9BD6" />
    {/* Water sits a little above the rim: level with it, the two surfaces flicker (z-fighting). */}
    <Cylinder radius={0.31} height={0.01} position={[0, 0.148, 0]} color="#9AD8F5" outline={false} />
  </group>
);

const roofDraw = signDraw("GUESTBOOK", { bg: "#FFF7E6", fg: "#C0392B", border: "#C0392B" });

const bookDraw: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#FFFDF4";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#D8C9A8";
  ctx.fillRect(w / 2 - 2, 0, 4, h);
  ctx.strokeStyle = "#9FB4D9";
  ctx.lineWidth = 2;
  for (let y = h * 0.2; y < h; y += h * 0.13) {
    ctx.beginPath();
    ctx.moveTo(w * 0.06, y);
    ctx.lineTo(w * 0.46, y);
    ctx.moveTo(w * 0.54, y);
    ctx.lineTo(w * 0.94, y);
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.font = `600 ${h * 0.1}px ${BODY_FONT}`;
  ctx.fillText("🐾", w * 0.1, h * 0.32);
  ctx.fillText("🐾", w * 0.6, h * 0.58);
};

/** The doghouse with the open guestbook on a little stand in front. Faces local +z. */
const Doghouse = ({ accent }: { accent: string }) => {
  const near = useGalleryStore((state) => state.nearExhibit === "guestbook:doghouse");
  const [x, z] = DOGHOUSE_LOCAL;
  return (
    <group position={[x, 0, z]}>
      {/* House: red walls, a dark arched doorway, a pitched blue roof. */}
      <Block size={[1.7, 1.15, 1.6]} position={[0, 0.58, 0]} color="#D9573D" />
      <Block size={[0.62, 0.72, 0.04]} position={[0, 0.42, 0.81]} color="#3A2A22" outline={false} />
      <Cylinder radius={0.31} height={0.04} position={[0, 0.78, 0.81]} rotation={[Math.PI / 2, 0, 0]} color="#3A2A22" outline={false} />
      {[-1, 1].map((side) => (
        <Block key={side} size={[1.2, 0.1, 1.9]} position={[side * 0.45, 1.42, 0]} rotation={[0, 0, side * -0.62]} color={accent} />
      ))}
      <Picture draw={roofDraw} size={[1.1, 0.3]} position={[0, 1.36, 0.92]} pixels={220} />
      {/* Food bowl with the puppy's name on it, and a bone. */}
      <Cylinder radius={0.2} radiusTop={0.24} height={0.1} position={[0.62, 0.05, 1.15]} color="#F2C230" />
      <group position={[-0.7, 0.06, 1.2]} rotation={[0, 0.5, 0]}>
        <Block size={[0.32, 0.08, 0.08]} position={[0, 0, 0]} color="#FFF7E6" outline={false} />
        {[-1, 1].map((s) => [-1, 1].map((t) => <Ball key={`${s}${t}`} radius={0.06} position={[s * 0.17, 0, t * 0.05]} color="#FFF7E6" outline={false} />))}
      </group>
      <CuboidCollider args={[0.85, 0.8, 0.8]} position={[0, 0.8, 0]} />

      {/* The guestbook, open on a lectern. */}
      <group position={[0.15, 0, 1.75]}>
        <Cylinder radius={0.06} height={0.85} position={[0, 0.42, 0]} color="#8A5A2B" />
        <Block size={[0.7, 0.05, 0.5]} position={[0, 0.88, 0]} rotation={[0.45, 0, 0]} color="#8A5A2B" />
        <Picture draw={bookDraw} size={[0.62, 0.42]} position={[0, 0.915, 0.012]} rotation={[0.45 - Math.PI / 2, 0, 0]} pixels={300} />
        <Cylinder radius={0.25} height={0.04} position={[0, 0.02, 0]} color="#8A5A2B" outline={false} />
        <CuboidCollider args={[0.3, 0.45, 0.25]} position={[0, 0.45, 0]} />
      </group>

      {/* Parking ring in front, lit when you're there. */}
      <mesh position={[0, 0.03, 2.4]} rotation={[-Math.PI / 2, 0, 0]} visible={near}>
        <ringGeometry args={[1.0, 1.25, 48]} />
        <meshBasicMaterial color={accent} transparent opacity={0.85} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// The paw of fame: visitors' names on dog tags, on the right-hand wall.
// ---------------------------------------------------------------------------------------------

const FAME_SIZE: [number, number] = [3.6, 1.9];
const FAME_TAGS = 16;

const fameDraw =
  (names: string[]): Draw =>
  (ctx, w, h) => {
    ctx.fillStyle = "#C99B62";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#A87A44";
    ctx.lineWidth = 3;
    for (let y = h / 6; y < h; y += h / 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.fillStyle = "#FFF7E6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${h * 0.1}px ${DISPLAY_FONT}`;
    ctx.fillText("PAW OF FAME", w / 2, h * 0.09);
    if (names.length === 0) {
      ctx.font = `600 ${h * 0.075}px ${BODY_FONT}`;
      ctx.fillText("No paw prints yet. Sign at the doghouse!", w / 2, h * 0.55);
      return;
    }
    const columns = 4;
    const rows = Math.ceil(FAME_TAGS / columns);
    const tagW = w / columns - w * 0.03;
    const tagH = (h * 0.78) / rows - h * 0.03;
    names.slice(0, FAME_TAGS).forEach((name, i) => {
      const cx = (i % columns) * (w / columns) + w / columns / 2;
      const cy = h * 0.2 + Math.floor(i / columns) * (tagH + h * 0.03) + tagH / 2;
      // A hook and a bone-shaped tag.
      ctx.fillStyle = "#7A7F88";
      ctx.beginPath();
      ctx.arc(cx, cy - tagH / 2 - 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ["#F2C230", "#E8E8EC", "#FF9EBB", "#9AD8F5"][i % 4];
      roundRect(ctx, cx - tagW / 2 + tagH * 0.3, cy - tagH / 2, tagW - tagH * 0.6, tagH, tagH * 0.3);
      ctx.fill();
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(cx + sx * (tagW / 2 - tagH * 0.32), cy + sy * tagH * 0.22, tagH * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = INK;
      let size = tagH * 0.42;
      ctx.font = `700 ${size}px ${BODY_FONT}`;
      while (ctx.measureText(name).width > tagW * 0.78 && size > 10) {
        size -= 1;
        ctx.font = `700 ${size}px ${BODY_FONT}`;
      }
      ctx.fillText(name, cx, cy + 1);
    });
  };

const PawOfFame = () => {
  const entries = useGuestbook((state) => state.entries);
  const names = entries.slice(0, FAME_TAGS).map((entry) => entry.name);
  const key = names.join("\n");
  const texture = useMemo(
    () => createCanvasTexture(Math.round(FAME_SIZE[0] * 200), Math.round(FAME_SIZE[1] * 200), fameDraw(key ? key.split("\n") : [])),
    [key],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={[HALF - 0.04, 1.45, -3.0]} rotation={[0, -Math.PI / 2, 0]}>
      <Block size={[FAME_SIZE[0] + 0.16, FAME_SIZE[1] + 0.16, 0.06]} position={[0, 0, 0.03]} color="#5A3A1E" outline={false} shadow={false} />
      <mesh position={[0, 0, 0.065]}>
        <planeGeometry args={FAME_SIZE} />
        <meshStandardMaterial map={texture} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// The dogs
// ---------------------------------------------------------------------------------------------

interface Look {
  coat: string;
  light: string;
  dark: string;
  collar: string;
  ears: "flop" | "up";
  tail: "long" | "curl" | "stub";
  legs: number;
  scale: number;
  spots?: boolean;
}

const LOOKS: Look[] = [
  // Golden retriever: the one who plays fetch.
  { coat: "#E3A857", light: "#F2CF8E", dark: "#C98A3D", collar: "#2E9BD6", ears: "flop", tail: "long", legs: 0.46, scale: 1.0 },
  // Dalmatian.
  { coat: "#F4F1EA", light: "#FFFFFF", dark: "#24252B", collar: "#D94A3D", ears: "flop", tail: "long", legs: 0.5, scale: 0.95, spots: true },
  // Corgi: short legs, big ears, no tail to speak of.
  { coat: "#D9813B", light: "#FFF4E6", dark: "#B8692E", collar: "#7B61C9", ears: "up", tail: "stub", legs: 0.24, scale: 0.85 },
  // Black lab.
  { coat: "#2E2F35", light: "#3D3F47", dark: "#1F2024", collar: "#F2C230", ears: "flop", tail: "long", legs: 0.46, scale: 0.98 },
  // Husky.
  { coat: "#6E7A8A", light: "#F4F4F6", dark: "#4E5866", collar: "#22A58D", ears: "up", tail: "curl", legs: 0.46, scale: 0.95 },
];

interface DogParts {
  root: Group | null;
  body: Group | null;
  head: Group | null;
  tail: Group | null;
  legs: (Group | null)[];
}

const Dog = ({ look, parts }: { look: Look; parts: DogParts }) => {
  const hipY = look.legs + 0.06;
  const hips: V3[] = [
    [0.22, hipY, -0.38],
    [-0.22, hipY, -0.38],
    [0.22, hipY, 0.38],
    [-0.22, hipY, 0.38],
  ];
  return (
    <group ref={(g) => void (parts.root = g)}>
      <group scale={look.scale}>
        {hips.map((hip, i) => (
          <group key={i} position={hip} ref={(g) => void (parts.legs[i] = g)}>
            <Block size={[0.17, look.legs, 0.19]} position={[0, -look.legs / 2, 0]} color={i < 2 ? look.light : look.coat} outline={false} />
            <Ball radius={0.11} scale={[1, 0.6, 1.2]} position={[0, -look.legs, -0.03]} color={look.light} outline={false} />
          </group>
        ))}
        <group ref={(g) => void (parts.body = g)}>
          <Block size={[0.62, 0.44, 1.08]} position={[0, hipY + 0.16, 0]} color={look.coat} />
          <Block size={[0.54, 0.12, 0.86]} position={[0, hipY - 0.06, -0.05]} color={look.light} outline={false} />
          {look.spots &&
            [
              [0.32, 0.22, -0.2],
              [-0.32, 0.1, 0.25],
              [0.32, 0.05, 0.3],
              [-0.32, 0.25, -0.3],
              [0.1, 0.39, 0.1],
              [-0.15, 0.39, -0.25],
            ].map(([x, y, z], i) => (
              <Block key={i} size={x === 0.1 || x === -0.15 ? [0.14, 0.02, 0.14] : [0.02, 0.12, 0.14]} position={[x, hipY + y - 0.04, z]} color={look.dark} outline={false} shadow={false} />
            ))}
          <group ref={(g) => void (parts.tail = g)} position={[0, hipY + 0.3, 0.54]}>
            {look.tail === "long" && <Block size={[0.09, 0.09, 0.5]} position={[0, 0.12, 0.2]} rotation={[-0.6, 0, 0]} color={look.coat} />}
            {look.tail === "curl" && (
              <>
                <Block size={[0.12, 0.3, 0.12]} position={[0, 0.14, 0.02]} rotation={[0.5, 0, 0]} color={look.coat} />
                <Ball radius={0.1} position={[0, 0.3, -0.05]} color={look.light} outline={false} />
              </>
            )}
            {look.tail === "stub" && <Ball radius={0.09} position={[0, 0.02, 0.04]} color={look.coat} outline={false} />}
          </group>
          <group ref={(g) => void (parts.head = g)} position={[0, hipY + 0.5, -0.6]}>
            <Block size={[0.52, 0.46, 0.5]} position={[0, 0.04, 0]} color={look.coat} />
            <Block size={[0.32, 0.24, 0.34]} position={[0, -0.08, -0.36]} color={look.spots ? look.coat : look.light} />
            <Ball radius={0.065} scale={[1.3, 0.9, 1]} position={[0, -0.0, -0.53]} color="#16171B" outline={false} />
            {[-0.13, 0.13].map((x) => (
              <Ball key={x} radius={0.05} position={[x, 0.1, -0.255]} color="#16171B" outline={false} />
            ))}
            {look.ears === "flop"
              ? [-1, 1].map((side) => (
                  <Block key={side} size={[0.1, 0.34, 0.24]} position={[side * 0.3, -0.02, 0.02]} rotation={[0, 0, side * 0.15]} color={look.spots ? look.dark : look.dark} />
                ))
              : [-1, 1].map((side) => (
                  <Cone key={side} radius={0.11} height={0.28} position={[side * 0.16, 0.38, 0.02]} rotation={[0, 0, side * -0.2]} color={look.coat} segments={4} />
                ))}
            <Block size={[0.48, 0.07, 0.44]} position={[0, -0.2, 0.12]} color={look.collar} outline={false} />
            <Ball radius={0.045} position={[0, -0.27, -0.11]} color="#F2C230" outline={false} />
          </group>
        </group>
      </group>
    </group>
  );
};

type Mode = "roam" | "sit" | "sniff" | "zoomies" | "chase" | "greet" | "fetch";

interface Brain {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  mode: Mode;
  timer: number;
  target: { x: number; z: number };
  /** 0 standing … 1 sitting, eased. */
  sit: number;
  /** 0 head up … 1 nose to the ground, eased. */
  sniff: number;
  phase: number;
  greetCooldown: number;
  zoomCentre: { x: number; z: number };
}

/** Things the dogs steer round (local x, z, radius). */
const OBSTACLES: [number, number, number][] = [
  [DOGHOUSE_LOCAL[0], DOGHOUSE_LOCAL[1], 1.4],
  [DOGHOUSE_LOCAL[0] + 0.15, DOGHOUSE_LOCAL[1] + 1.75, 0.5],
  [6.2, -6.1, 0.7],
  [-6.3, 5.5, 0.7],
  [6.3, 5.7, 0.7],
  [5.6, 3.6, 0.45],
  [6.7, 0.2, 0.6],
  [6.7, 1.4, 0.6],
  [-1.2, -5.95, 0.9],
  [0, -5.95, 0.9],
  [1.2, -5.95, 0.9],
];
const LIMIT = { minX: -6.9, maxX: 6.9, minZ: -6.9, maxZ: 6.4 };

const random = (min: number, max: number) => min + Math.random() * (max - min);

function freeSpot(): { x: number; z: number } {
  for (let i = 0; i < 20; i++) {
    const spot = { x: random(LIMIT.minX + 0.5, LIMIT.maxX - 0.5), z: random(LIMIT.minZ + 0.5, LIMIT.maxZ - 0.5) };
    if (OBSTACLES.every(([ox, oz, r]) => Math.hypot(spot.x - ox, spot.z - oz) > r + 0.6)) return spot;
  }
  return { x: 0, z: 2 };
}

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

const START: [number, number][] = [
  [3, 2],
  [-3.5, 1],
  [2.5, -3],
  [-2.5, 4.5],
  [4.5, -1],
];

const FETCH_DOG = 0;
const CHASER = 1;
const LEADER = 4;

interface BallState {
  x: number;
  z: number;
  y: number;
  /** "rest" on the grass, "flying" after a throw, "carried" in the fetch dog's mouth. */
  state: "rest" | "flying" | "carried";
  from: { x: number; z: number };
  to: { x: number; z: number };
  t: number;
}

const ParkDogs = ({ room }: { room: PlacedRoom }) => {
  const parts = useRef<DogParts[]>(LOOKS.map(() => ({ root: null, body: null, head: null, tail: null, legs: [] })));
  const brains = useRef<Brain[]>(
    START.map(([x, z]) => ({
      x,
      z,
      yaw: random(-Math.PI, Math.PI),
      speed: 0,
      mode: "roam",
      timer: random(1, 3),
      target: freeSpot(),
      sit: 0,
      sniff: 0,
      phase: random(0, 6),
      greetCooldown: random(0, 4),
      zoomCentre: { x: 0, z: 0 },
    })),
  );
  const ball = useRef<BallState>({ x: -1, z: 3, y: 0.09, state: "rest", from: { x: 0, z: 0 }, to: { x: 0, z: 0 }, t: 0 });
  const ballMesh = useRef<Mesh>(null);
  const frame = useMemo(() => roomFrame(room), [room]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    // The puppy in this room's frame.
    const cos = Math.cos(frame.rotationY);
    const sin = Math.sin(frame.rotationY);
    const dx = playerState.position.x - frame.position[0];
    const dz = playerState.position.z - frame.position[2];
    const player = { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
    const playerHere = Math.abs(player.x) < HALF + 1 && Math.abs(player.z) < HALF + 1;
    const dogs = brains.current;
    const toy = ball.current;

    // The ball: an arc through the air after a throw, then it sits until fetched.
    if (toy.state === "flying") {
      toy.t = Math.min(1, toy.t + dt / 1.1);
      toy.x = toy.from.x + (toy.to.x - toy.from.x) * toy.t;
      toy.z = toy.from.z + (toy.to.z - toy.from.z) * toy.t;
      toy.y = 0.09 + 4 * 1.6 * toy.t * (1 - toy.t);
      if (toy.t >= 1) toy.state = "rest";
    }

    dogs.forEach((dog, i) => {
      dog.timer -= dt;
      dog.greetCooldown -= dt;
      let wantSpeed = 0;
      let sit = 0;
      let sniff = 0;
      let faceTarget: { x: number; z: number } | null = null;
      const distanceToPlayer = Math.hypot(player.x - dog.x, player.z - dog.z);

      // Anyone not busy comes over to say hi when the puppy is close.
      if (playerHere && dog.mode !== "greet" && dog.mode !== "fetch" && dog.greetCooldown <= 0 && distanceToPlayer < 4.5 && Math.random() < dt * 0.9) {
        dog.mode = "greet";
        dog.timer = random(3.5, 5);
      }

      switch (dog.mode) {
        case "roam":
          wantSpeed = 2.4;
          if (Math.hypot(dog.target.x - dog.x, dog.target.z - dog.z) < 0.5 || dog.timer < -6) {
            const roll = Math.random();
            if (i === FETCH_DOG) dog.mode = "fetch";
            else if (i === LEADER && roll < 0.35) {
              dog.mode = "zoomies";
              dog.zoomCentre = freeSpot();
              dog.timer = random(3, 5);
            } else if (roll < 0.45) {
              dog.mode = "sit";
              dog.timer = random(2, 4);
            } else if (roll < 0.7) {
              dog.mode = "sniff";
              dog.timer = random(2, 3.5);
              dog.target = { x: dog.x + random(-1, 1), z: dog.z + random(-1, 1) };
            } else {
              dog.target = freeSpot();
              dog.timer = 0;
            }
          }
          break;
        case "sit":
          sit = 1;
          if (dog.timer <= 0) {
            dog.mode = "roam";
            dog.target = freeSpot();
          }
          break;
        case "sniff":
          sniff = 1;
          wantSpeed = 0.5;
          if (dog.timer <= 0) {
            dog.mode = "roam";
            dog.target = freeSpot();
          }
          break;
        case "zoomies": {
          // Laps round a little circle; the chaser joins in.
          const angle = Math.atan2(dog.z - dog.zoomCentre.z, dog.x - dog.zoomCentre.x) + 0.9;
          dog.target = { x: dog.zoomCentre.x + Math.cos(angle) * 2.2, z: dog.zoomCentre.z + Math.sin(angle) * 2.2 };
          wantSpeed = 5.2;
          const chaser = dogs[CHASER];
          if (i === LEADER && chaser.mode !== "greet" && chaser.mode !== "chase") chaser.mode = "chase";
          if (dog.timer <= 0) {
            dog.mode = "roam";
            dog.target = freeSpot();
          }
          break;
        }
        case "chase": {
          const leader = dogs[LEADER];
          dog.target = { x: leader.x, z: leader.z };
          wantSpeed = Math.hypot(leader.x - dog.x, leader.z - dog.z) > 1.4 ? 5.4 : 3.5;
          if (leader.mode !== "zoomies") {
            dog.mode = "sit";
            dog.timer = random(1.5, 2.5);
          }
          break;
        }
        case "greet": {
          // Trot over, stop just short of the puppy, sit and wag.
          const away = Math.atan2(dog.z - player.z, dog.x - player.x);
          dog.target = { x: player.x + Math.cos(away) * 2.2, z: player.z + Math.sin(away) * 2.2 };
          const gap = Math.hypot(dog.target.x - dog.x, dog.target.z - dog.z);
          wantSpeed = gap > 0.4 ? Math.min(4, gap * 2.5) : 0;
          if (gap < 0.6) {
            sit = 0.7;
            faceTarget = player;
          }
          if (dog.timer <= 0 || distanceToPlayer > 7 || !playerHere) {
            dog.mode = "roam";
            dog.greetCooldown = random(8, 14);
            dog.target = freeSpot();
          }
          break;
        }
        case "fetch": {
          // Run to the ball, bring it back to the middle, drop it, and it gets thrown again.
          if (toy.state === "rest" && Math.hypot(toy.x - dog.x, toy.z - dog.z) > 0.7) {
            dog.target = { x: toy.x, z: toy.z };
            wantSpeed = 4.6;
          } else if (toy.state === "rest") {
            toy.state = "carried";
            dog.target = { x: random(-1.5, 1.5), z: random(0.5, 2.5) };
          } else if (toy.state === "carried") {
            wantSpeed = 3.2;
            if (Math.hypot(dog.target.x - dog.x, dog.target.z - dog.z) < 0.5) {
              const spot = freeSpot();
              Object.assign(toy, { state: "flying", from: { x: dog.x, z: dog.z }, to: spot, t: 0 });
              sit = 1;
            }
          } else {
            // Watch it fly.
            faceTarget = { x: toy.x, z: toy.z };
            sit = 0.6;
          }
          break;
        }
      }

      // Steer: turn toward the target (or whatever it's watching), walk the way it faces.
      const aim = faceTarget ?? dog.target;
      const want = Math.atan2(-(aim.x - dog.x), -(aim.z - dog.z));
      const turn = wrap(want - dog.yaw);
      if (wantSpeed > 0.05 || faceTarget) dog.yaw += Math.sign(turn) * Math.min(Math.abs(turn), dt * (wantSpeed > 3 ? 5 : 7));
      const forwardness = Math.max(0, Math.cos(turn));
      dog.speed += (wantSpeed * forwardness - dog.speed) * Math.min(1, dt * 5);
      dog.x += -Math.sin(dog.yaw) * dog.speed * dt;
      dog.z += -Math.cos(dog.yaw) * dog.speed * dt;

      // Stay out of the furniture, each other and the puppy, and inside the fence.
      for (const [ox, oz, r] of OBSTACLES) {
        const gx = dog.x - ox;
        const gz = dog.z - oz;
        const d = Math.hypot(gx, gz);
        if (d < r + 0.45 && d > 1e-4) {
          dog.x = ox + (gx / d) * (r + 0.45);
          dog.z = oz + (gz / d) * (r + 0.45);
        }
      }
      dogs.forEach((other, j) => {
        if (j === i) return;
        const gx = dog.x - other.x;
        const gz = dog.z - other.z;
        const d = Math.hypot(gx, gz);
        if (d < 1.0 && d > 1e-4) {
          dog.x += (gx / d) * (1.0 - d) * 0.5;
          dog.z += (gz / d) * (1.0 - d) * 0.5;
        }
      });
      if (playerHere) {
        const gx = dog.x - player.x;
        const gz = dog.z - player.z;
        const d = Math.hypot(gx, gz);
        if (d < 1.8 && d > 1e-4) {
          dog.x = player.x + (gx / d) * 1.8;
          dog.z = player.z + (gz / d) * 1.8;
        }
      }
      dog.x = Math.min(LIMIT.maxX, Math.max(LIMIT.minX, dog.x));
      dog.z = Math.min(LIMIT.maxZ, Math.max(LIMIT.minZ, dog.z));

      // Pose.
      dog.sit += (sit - dog.sit) * Math.min(1, dt * 6);
      dog.sniff += (sniff - dog.sniff) * Math.min(1, dt * 4);
      const moving = Math.min(dog.speed / 3, 1);
      dog.phase += dt * (5 + dog.speed * 2.6);
      const swing = Math.sin(dog.phase) * 0.8 * moving;
      const p = parts.current[i];
      if (!p.root) return;
      p.root.position.set(dog.x, 0, dog.z);
      p.root.rotation.y = dog.yaw;
      p.legs.forEach((leg, k) => {
        if (!leg) return;
        const trot = k === 0 || k === 3 ? swing : -swing;
        leg.rotation.x = trot * (1 - dog.sit) + (k >= 2 ? 1.25 * dog.sit : 0);
      });
      if (p.body) {
        p.body.rotation.x = 0.4 * dog.sit;
        p.body.position.y = Math.abs(Math.sin(dog.phase)) * 0.06 * moving - 0.1 * dog.sit;
      }
      if (p.head) {
        p.head.rotation.x = -0.55 * dog.sniff - 0.3 * dog.sit + Math.sin(dog.phase * 2) * 0.05 * moving;
        p.head.rotation.z = dog.mode === "greet" ? Math.sin(time * 2.2 + i) * 0.18 : 0;
      }
      if (p.tail) {
        const excited = dog.mode === "greet" || dog.mode === "fetch" || dog.mode === "zoomies" || dog.mode === "chase";
        p.tail.rotation.z = Math.sin(time * (excited ? 18 : 8) + i) * (excited ? 0.7 : 0.4);
      }

      // The fetch dog carries the ball in its mouth.
      if (i === FETCH_DOG && toy.state === "carried") {
        toy.x = dog.x - Math.sin(dog.yaw) * 1.05;
        toy.z = dog.z - Math.cos(dog.yaw) * 1.05;
        toy.y = 0.85;
      }
    });

    if (ballMesh.current) ballMesh.current.position.set(toy.x, toy.y, toy.z);
  });

  return (
    <>
      {LOOKS.map((look, i) => (
        <Dog key={i} look={look} parts={parts.current[i]} />
      ))}
      <mesh ref={ballMesh} castShadow>
        <icosahedronGeometry args={[0.11, 1]} />
        <meshStandardMaterial color="#D7F24A" />
      </mesh>
    </>
  );
};

// ---------------------------------------------------------------------------------------------

const DogPark = ({ room }: { room: PlacedRoom }) => {
  const load = useGuestbook((state) => state.load);
  useEffect(() => {
    void load();
  }, [load]);
  const accent = room.def.accent;
  const inner = HALF - 0.35;

  return (
    <>
      <Picture draw={grassDraw} size={[HALF * 2, HALF * 2]} position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} pixels={48} />
      <PicketFence from={[-inner, -inner]} to={[-inner, inner - 0.2]} />
      <PicketFence from={[inner, -inner]} to={[inner, inner - 0.2]} />
      <PicketFence from={[-inner, -inner]} to={[inner, -inner]} />

      <Tree position={[6.2, 0, -6.1]} scale={1.05} />
      <Tree position={[-6.3, 0, 5.5]} />
      <Tree position={[6.3, 0, 5.7]} scale={0.9} />
      <Hydrant position={[5.6, 0, 3.6]} />
      <group position={[6.7, 0, 0.8]} rotation={[0, -Math.PI / 2, 0]}>
        <Bench position={[0, 0, 0]} length={2.2} />
      </group>
      <AgilityJump position={[4.6, 0, -3.6]} rotation={0.5} />
      <WaterBowl position={[-3.2, 0, -4.8]} />
      {[
        [-2.8, 5.6],
        [4.2, 1.4],
        [-6.0, -5.6],
      ].map(([x, z]) => (
        <Ball key={`${x}${z}`} radius={0.1} position={[x, 0.1, z]} color="#D7F24A" outline={false} />
      ))}

      <Doghouse accent={accent} />
      <PawOfFame />
      {/* Middle of the left wall, clear of the tree by the gate and the doghouse. */}
      <group position={[-HALF + 0.04, 1.7, 0.4]} rotation={[0, Math.PI / 2, 0]}>
        <Poster draw={signDraw("DOG PARK", { bg: accent, fg: "#FFFFFF", subtitle: "Leash optional · Sign the guestbook" })} size={[2.6, 0.95]} position={[0, 0, 0]} />
      </group>

      <ParkDogs room={room} />
    </>
  );
};

export default DogPark;
