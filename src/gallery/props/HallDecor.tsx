import { Suspense, useMemo, type ReactNode } from "react";
import { useTexture } from "@react-three/drei";
import { CuboidCollider } from "@react-three/rapier";
import { RepeatWrapping, SRGBColorSpace } from "three";
import { hallPhotos } from "@/data/rooms";
import { hallRect, lobbyRect, placedRooms } from "../layout";
import { BODY_FONT, createCanvasTexture, DISPLAY_FONT, INK, type Draw } from "./canvas";
import { Ball, Block, Cone, Cylinder, Picture, Poster, Props, type V3 } from "./parts";
import { Bench, Plant } from "./common";
import { HeroFigure } from "./figures";

// The Main Hall's set dressing: hobby corners, photo posters, benches and plants.
//
// Each piece sits in a "station" against one of the hall's long walls. Station local frame:
// origin on the wall's inner face, +z pointing into the hall, x running along the wall. Stations
// stay within ~1.3 m of the wall (2.2 m in the Lobby) so the middle of the hall stays clear for
// driving and auto-drive.

const WALL_X = hallRect.maxX - 0.25;

const Station = ({ side, z, children }: { side: "west" | "east"; z: number; children: ReactNode }) => (
  <group position={[side === "west" ? -WALL_X : WALL_X, 0, z]} rotation={[0, side === "west" ? Math.PI / 2 : -Math.PI / 2, 0]}>
    <Props>{children}</Props>
  </group>
);

/** A hobby poster: a simple illustration over a title band. */
const hobbyPoster =
  (title: string, tagline: string, bg: string, art: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): Draw =>
  (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    art(ctx, w, h * 0.74);
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.fillRect(0, h * 0.74, w, h * 0.26);
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.font = `700 ${Math.round(h * 0.11)}px ${DISPLAY_FONT}`;
    ctx.fillText(title, w / 2, h * 0.86, w * 0.9);
    ctx.font = `600 ${Math.round(h * 0.045)}px ${BODY_FONT}`;
    ctx.fillStyle = "#C9CDE0";
    ctx.fillText(tagline, w / 2, h * 0.94, w * 0.9);
  };

const sun = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour = "#FFD166") => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

const POSTERS = {
  golf: hobbyPoster("GOLF", "fairways & greens", "#9AD7F5", (ctx, w, h) => {
    sun(ctx, w * 0.78, h * 0.22, w * 0.1);
    ctx.fillStyle = "#5DB56A";
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 1.05, w * 0.8, h * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(w * 0.45, h * 0.3, w * 0.02, h * 0.4);
    ctx.fillStyle = "#E85D4A";
    ctx.beginPath();
    ctx.moveTo(w * 0.47, h * 0.3);
    ctx.lineTo(w * 0.62, h * 0.36);
    ctx.lineTo(w * 0.47, h * 0.42);
    ctx.fill();
    sun(ctx, w * 0.3, h * 0.74, w * 0.035, "#FFFFFF");
  }),
  lifting: hobbyPoster("LIFT", "one more rep", "#F2C230", (ctx, w, h) => {
    ctx.fillStyle = INK;
    ctx.fillRect(w * 0.1, h * 0.48, w * 0.8, h * 0.05);
    [0.16, 0.26, 0.68, 0.78].forEach((x, i) => {
      const ph = i % 3 === 0 ? 0.42 : 0.32;
      ctx.fillStyle = i % 3 === 0 ? INK : "#E85D4A";
      ctx.fillRect(w * x, h * (0.505 - ph / 2), w * 0.07, h * ph);
    });
  }),
  hiking: hobbyPoster("HIKE", "see you at the summit", "#BFE3D0", (ctx, w, h) => {
    sun(ctx, w * 0.25, h * 0.25, w * 0.09);
    const mountain = (x: number, peak: number, width: number, colour: string) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(w * (x - width), h);
      ctx.lineTo(w * x, h * peak);
      ctx.lineTo(w * (x + width), h);
      ctx.fill();
    };
    mountain(0.35, 0.35, 0.4, "#6C8FA6");
    mountain(0.7, 0.2, 0.45, "#47677D");
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(w * 0.7, h * 0.2);
    ctx.lineTo(w * 0.77, h * 0.36);
    ctx.lineTo(w * 0.63, h * 0.36);
    ctx.fill();
  }),
  games: hobbyPoster("PLAY", "press start", "#2E2350", (ctx, w, h) => {
    ctx.fillStyle = "#FFFFFF";
    for (let i = 0; i < 30; i++) ctx.fillRect(((i * 97) % 100) / 100 * w, ((i * 53) % 100) / 100 * h * 0.9, 4, 4);
    // A controller.
    ctx.fillStyle = "#9B5DE5";
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.55, w * 0.34, h * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(w * 0.27, h * 0.53, w * 0.12, h * 0.04);
    ctx.fillRect(w * 0.31, h * 0.49, w * 0.04, h * 0.12);
    ["#E85D4A", "#F2C230", "#4CD97B", "#3D7BD9"].forEach((c, i) => {
      sun(ctx, w * (0.66 + (i % 2) * 0.07), h * (0.5 + Math.floor(i / 2) * 0.08), w * 0.025, c);
    });
  }),
  anime: hobbyPoster("アニメ", "anime night", "#FFE3EE", (ctx, w, h) => {
    ctx.strokeStyle = "rgba(217,87,122,0.45)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * w * 0.12, h / 2 + Math.sin(a) * w * 0.12);
      ctx.lineTo(w / 2 + Math.cos(a) * w, h / 2 + Math.sin(a) * w);
      ctx.stroke();
    }
    // A big sparkle.
    ctx.fillStyle = "#D9577A";
    ctx.beginPath();
    const r = w * 0.16;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.32;
      ctx.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr);
    }
    ctx.fill();
  }),
};

// ---------------------------------------------------------------------------------------------
// Hobby corners
// ---------------------------------------------------------------------------------------------

const Golf = () => (
  <>
    <Picture
      draw={(ctx, w, h) => {
        ctx.fillStyle = "#F3EBDD";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#5DB56A";
        ctx.beginPath();
        ctx.ellipse(w / 2, h / 2, w * 0.49, h * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.25)";
        ctx.lineWidth = 10;
        for (let x = -w; x < w * 2; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + h, h);
          ctx.stroke();
        }
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(w * 0.8, h * 0.5, h * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }}
      size={[6, 2.1]}
      position={[0, 0.012, 1.15]}
      rotation={[-Math.PI / 2, 0, 0]}
      pixels={80}
    />
    <Cylinder radius={0.025} height={1.6} position={[2.4, 0.8, 1.15]} color="#FFFFFF" outline={false} />
    <Block size={[0.5, 0.32, 0.02]} position={[2.66, 1.42, 1.15]} color="#E85D4A" />
    {[
      [-1.2, 1.0],
      [0.2, 1.5],
      [1.5, 0.8],
    ].map(([x, z]) => (
      <Ball key={x} radius={0.06} position={[x, 0.06, z]} color="#FFFFFF" outline={false} />
    ))}
    {/* Golf bag with clubs. */}
    <group position={[-2.6, 0, 0.45]} rotation={[0.15, 0, 0.1]}>
      <Cylinder radius={0.22} height={1.0} position={[0, 0.5, 0]} color="#1E3A6B" solid />
      {[-0.08, 0.04, 0.12].map((x, i) => (
        <group key={x}>
          <Cylinder radius={0.015} height={0.5} position={[x, 1.2, 0.02 * i]} color="#9AA3B5" outline={false} />
          <Block size={[0.12, 0.06, 0.06]} position={[x + 0.04, 1.46, 0.02 * i]} color="#5A6380" outline={false} />
        </group>
      ))}
    </group>
    <Poster draw={POSTERS.golf} size={[1.1, 1.5]} position={[-0.6, 1.35, 0]} />
  </>
);

const Games = () => (
  <>
    {/* Arcade cabinet. */}
    <group position={[-2.2, 0, 0.55]}>
      <Block size={[1.0, 1.9, 0.9]} position={[0, 0.95, 0]} color="#5B3FD9" solid />
      <Block size={[1.0, 0.14, 0.4]} position={[0, 1.0, 0.6]} rotation={[0.25, 0, 0]} color="#2B2F3F" />
      <Cylinder radius={0.03} height={0.16} position={[-0.2, 1.15, 0.6]} color={INK} outline={false} />
      <Ball radius={0.05} position={[-0.2, 1.24, 0.6]} color="#E85D4A" outline={false} />
      {[0.1, 0.25].map((x) => (
        <Cylinder key={x} radius={0.04} height={0.04} position={[x, 1.1, 0.62]} color="#F2C230" outline={false} />
      ))}
      <Picture
        draw={(ctx, w, h) => {
          ctx.fillStyle = "#0B0820";
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = "#FFFFFF";
          for (let i = 0; i < 25; i++) ctx.fillRect(((i * 37) % 100) / 100 * w, ((i * 61) % 100) / 100 * h, 3, 3);
          // A tiny pixel rover.
          ctx.fillStyle = "#FF8A3D";
          ctx.fillRect(w * 0.4, h * 0.62, w * 0.2, h * 0.12);
          ctx.fillStyle = "#7FF3D4";
          ctx.fillRect(w * 0.45, h * 0.65, w * 0.03, h * 0.04);
          ctx.fillRect(w * 0.52, h * 0.65, w * 0.03, h * 0.04);
          ctx.fillStyle = "#7FF3D4";
          ctx.font = `700 ${h * 0.1}px ${BODY_FONT}`;
          ctx.fillText("1UP 004200", w * 0.06, h * 0.14);
        }}
        size={[0.75, 0.6]}
        position={[0, 1.45, 0.455]}
        glow
      />
      <Picture draw={(ctx, w, h) => {
        ctx.fillStyle = "#F2C230";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = INK;
        ctx.textAlign = "center";
        ctx.font = `800 ${h * 0.6}px ${DISPLAY_FONT}`;
        ctx.fillText("ROVER RUN", w / 2, h * 0.72, w * 0.9);
      }} size={[0.9, 0.22]} position={[0, 1.82, 0.455]} glow />
    </group>
    {/* TV, console and a beanbag. */}
    <Block size={[1.6, 0.5, 0.5]} position={[1.4, 0.25, 0.3]} color="#B98552" solid />
    <Block size={[1.4, 0.85, 0.08]} position={[1.4, 0.95, 0.2]} color="#111320" />
    <Picture
      draw={(ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#4CC9F0");
        g.addColorStop(1, "#7209B7");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.font = `800 ${h * 0.2}px ${DISPLAY_FONT}`;
        ctx.fillText("PRESS START", w / 2, h * 0.58);
      }}
      size={[1.3, 0.74]}
      position={[1.4, 0.95, 0.245]}
      glow
    />
    <Block size={[0.4, 0.08, 0.3]} position={[1.0, 0.54, 0.35]} color="#F2EEE4" />
    <Ball radius={0.55} scale={[1, 0.55, 1]} position={[1.4, 0.3, 1.6]} color="#E85D4A" solid detail={2} />
    <Block size={[0.22, 0.05, 0.12]} position={[1.25, 0.62, 1.5]} rotation={[0, 0.4, 0]} color="#2B2F3F" outline={false} />
    <Poster draw={POSTERS.games} size={[1.1, 1.5]} position={[-0.6, 1.35, 0]} />
  </>
);

const Lifting = () => (
  <>
    <Picture
      draw={(ctx, w, h) => {
        ctx.fillStyle = "#2B2F3F";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#3A4060";
        ctx.lineWidth = 4;
        for (let x = 0; x < w; x += w / 6) ctx.strokeRect(x, 0, w / 6, h);
      }}
      size={[6, 1.3]}
      position={[0.2, 0.012, 0.7]}
      rotation={[-Math.PI / 2, 0, 0]}
      pixels={40}
    />
    {/* Squat rack with a loaded barbell. */}
    <group position={[-1.6, 0, 0.55]}>
      {[-0.65, 0.65].map((x) => (
        <Block key={x} size={[0.1, 2.0, 0.1]} position={[x, 1.0, 0]} color="#3A4060" />
      ))}
      <Block size={[1.4, 0.08, 0.08]} position={[0, 1.98, 0]} color="#3A4060" />
      <Cylinder radius={0.025} height={2.0} position={[0, 1.4, 0.08]} rotation={[0, 0, Math.PI / 2]} color="#C9CDE0" outline={false} />
      {[-1, 1].map((side) =>
        [0, 1].map((i) => (
          <Cylinder
            key={`${side}${i}`}
            radius={i ? 0.28 : 0.36}
            height={0.07}
            position={[side * (0.82 + i * 0.08), 1.4, 0.08]}
            rotation={[0, 0, Math.PI / 2]}
            color={i ? "#E85D4A" : INK}
            segments={24}
          />
        )),
      )}
      <CuboidCollider args={[1.0, 1.0, 0.4]} position={[0, 1.0, 0.05]} />
    </group>
    {/* Bench and a dumbbell rack. */}
    <Block size={[0.4, 0.45, 1.2]} position={[0.6, 0.22, 0.7]} color="#E85D4A" solid />
    <group position={[2.6, 0, 0.35]}>
      <Block size={[1.8, 0.6, 0.45]} position={[0, 0.3, 0]} color="#3A4060" solid />
      {[-0.65, -0.2, 0.25, 0.7].map((x, i) => (
        <group key={x}>
          <Cylinder radius={0.03} height={0.3} position={[x, 0.68, 0]} rotation={[0, 0, Math.PI / 2]} color="#C9CDE0" outline={false} />
          {[-1, 1].map((s) => (
            <Cylinder key={s} radius={0.07 + i * 0.01} height={0.08} position={[x + s * 0.15, 0.68, 0]} rotation={[0, 0, Math.PI / 2]} color={INK} outline={false} />
          ))}
        </group>
      ))}
    </group>
    <Poster draw={POSTERS.lifting} size={[1.1, 1.5]} position={[0.6, 1.35, 0]} />
  </>
);

const PineTree = ({ position, scale = 1 }: { position: V3; scale?: number }) => (
  <group position={position} scale={scale}>
    <Cylinder radius={0.1} height={0.5} position={[0, 0.25, 0]} color="#8A5A2B" outline={false} />
    <Cone radius={0.6} height={0.9} position={[0, 0.85, 0]} color="#3F8F5B" />
    <Cone radius={0.45} height={0.75} position={[0, 1.35, 0]} color="#4E9F5B" />
    <CuboidCollider args={[0.45, 0.8, 0.45]} position={[0, 0.8, 0]} />
  </group>
);

const Hiking = () => (
  <>
    <PineTree position={[-3.2, 0, 0.7]} />
    <PineTree position={[-2.2, 0, 0.45]} scale={0.75} />
    <Ball radius={0.35} scale={[1.3, 0.8, 1]} position={[-1.2, 0.25, 0.6]} color="#9AA3B5" detail={0} solid />
    <Ball radius={0.22} scale={[1, 0.7, 1]} position={[-0.6, 0.15, 0.9]} color="#B8C0CF" detail={0} />
    {/* Trail sign. */}
    <Cylinder radius={0.05} height={1.7} position={[0.8, 0.85, 0.6]} color="#8A5A2B" solid />
    <Block size={[0.9, 0.24, 0.05]} position={[1.1, 1.5, 0.6]} color="#B98552" />
    <Picture draw={(ctx, w, h) => {
      ctx.fillStyle = "#B98552";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 ${h * 0.55}px ${BODY_FONT}`;
      ctx.fillText("SUMMIT →", w * 0.06, h * 0.72, w * 0.9);
    }} size={[0.85, 0.2]} position={[1.1, 1.5, 0.63]} />
    <Block size={[0.8, 0.22, 0.05]} position={[0.55, 1.15, 0.6]} rotation={[0, 0, 0.05]} color="#B98552" />
    <Picture draw={(ctx, w, h) => {
      ctx.fillStyle = "#B98552";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 ${h * 0.55}px ${BODY_FONT}`;
      ctx.fillText("← CAMP", w * 0.1, h * 0.72, w * 0.85);
    }} size={[0.75, 0.18]} position={[0.55, 1.15, 0.63]} rotation={[0, 0, 0.05]} />
    {/* Backpack and trekking poles. */}
    <group position={[2.3, 0, 0.45]} rotation={[0, -0.3, 0]}>
      <Block size={[0.55, 0.75, 0.35]} position={[0, 0.38, 0]} color="#E07A2E" solid />
      <Block size={[0.4, 0.25, 0.1]} position={[0, 0.3, 0.2]} color="#B85F1F" />
      <Cylinder radius={0.12} height={0.55} position={[0, 0.82, 0.05]} rotation={[0, 0, Math.PI / 2]} color="#4E9F5B" />
    </group>
    {[0.1, -0.1].map((r) => (
      <Cylinder key={r} radius={0.015} height={1.3} position={[3.0 + r, 0.65, 0.2]} rotation={[0.15, 0, r]} color="#5A6380" outline={false} />
    ))}
    <Poster draw={POSTERS.hiking} size={[1.1, 1.5]} position={[-0.3, 1.35, 0]} />
  </>
);

const Anime = () => (
  <>
    {/* Cherry blossom tree. */}
    <group position={[-4.5, 0, 0.9]}>
      <Cylinder radius={0.14} height={1.7} position={[0, 0.85, 0]} color="#6B4226" solid />
      <Cylinder radius={0.06} height={0.7} position={[0.3, 1.6, 0]} rotation={[0, 0, -0.7]} color="#6B4226" outline={false} />
      {[
        [0, 2.1, 0, 0.7],
        [0.6, 1.95, 0.1, 0.5],
        [-0.5, 1.9, -0.1, 0.5],
        [0.2, 2.5, -0.1, 0.45],
      ].map(([x, y, z, r]) => (
        <Ball key={`${x}${y}`} radius={r} position={[x, y, z]} color="#F7B6CE" detail={1} />
      ))}
    </group>
    {[
      [-3.6, 0.6],
      [-3.1, 1.2],
      [-4.0, 1.5],
    ].map(([x, z]) => (
      <Block key={x} size={[0.08, 0.01, 0.08]} position={[x, 0.01, z]} rotation={[0, x, 0]} color="#F7B6CE" outline={false} shadow={false} />
    ))}
    {/* Stone lantern. */}
    <group position={[-2.6, 0, 0.5]}>
      <Block size={[0.5, 0.12, 0.5]} position={[0, 0.06, 0]} color="#9AA3B5" solid />
      <Cylinder radius={0.08} height={0.6} position={[0, 0.42, 0]} color="#9AA3B5" outline={false} />
      <Block size={[0.4, 0.3, 0.4]} position={[0, 0.85, 0]} color="#B8C0CF" />
      <Block size={[0.18, 0.14, 0.02]} position={[0, 0.85, 0.21]} color="#FFD166" glow outline={false} />
      <Cone radius={0.42} height={0.25} segments={4} position={[0, 1.12, 0]} rotation={[0, Math.PI / 4, 0]} color="#7D8BA6" />
    </group>
    {/* Manga shelf. */}
    <group position={[0.4, 0, 0.3]}>
      <Block size={[2.2, 1.4, 0.4]} position={[0, 0.7, 0]} color="#B98552" solid />
      {[0.35, 0.95].map((y) =>
        Array.from({ length: 14 }, (_, i) => (
          <Block
            key={`${y}${i}`}
            size={[0.11, 0.38 + ((i * 7) % 3) * 0.04, 0.3]}
            position={[-0.95 + i * 0.145, y + 0.2, 0.06]}
            color={["#E85D4A", "#3D7BD9", "#F2C230", "#FFFFFF", "#9B5DE5", "#4CD97B", "#D9577A"][(i + (y > 0.5 ? 3 : 0)) % 7]}
            outline={false}
          />
        )),
      )}
    </group>
    {/* Low table with cushions. */}
    <group position={[3.4, 0, 0.9]}>
      <Block size={[1.2, 0.35, 0.8]} position={[0, 0.18, 0]} color="#5A3A1E" solid />
      <Block size={[1.4, 0.04, 1.0]} position={[0, 0.37, 0]} color="#D9577A" />
      <Cylinder radius={0.12} height={0.1} position={[-0.2, 0.44, 0.05]} color="#FFFFFF" />
      <Block size={[0.6, 0.1, 0.6]} position={[-0.95, 0.05, 0.1]} color="#7B61C9" />
      <Block size={[0.6, 0.1, 0.6]} position={[0.95, 0.05, 0.1]} color="#22A58D" />
    </group>
    <Poster draw={POSTERS.anime} size={[1.1, 1.5]} position={[-1.3, 1.35, 0]} />
    <Poster
      draw={hobbyPoster("EPISODE 1", "to be continued…", "#2E2350", (ctx, w, h) => {
        ctx.fillStyle = "#F7B6CE";
        for (let i = 0; i < 18; i++) {
          ctx.beginPath();
          ctx.ellipse(((i * 41) % 100) / 100 * w, ((i * 67) % 100) / 100 * h, 8, 5, i, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#FFD166";
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, w * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2E2350";
        ctx.beginPath();
        ctx.arc(w * 0.58, h * 0.44, w * 0.2, 0, Math.PI * 2);
        ctx.fill();
      })}
      size={[1.1, 1.5]}
      position={[2.2, 1.35, 0]}
    />
  </>
);

// ---------------------------------------------------------------------------------------------
// Photo posters
// ---------------------------------------------------------------------------------------------

const placeholderDraw =
  (caption: string): Draw =>
  (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#FFE0C2");
    g.addColorStop(1, "#E2D8F5");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(27,31,51,0.35)";
    ctx.setLineDash([16, 12]);
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.setLineDash([]);
    // Camera icon.
    ctx.fillStyle = INK;
    ctx.fillRect(w * 0.32, h * 0.4, w * 0.36, h * 0.18);
    ctx.fillRect(w * 0.42, h * 0.37, w * 0.12, h * 0.04);
    ctx.fillStyle = "#FFE0C2";
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.49, h * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.font = `700 ${Math.round(h * 0.05)}px ${DISPLAY_FONT}`;
    ctx.fillText(caption, w / 2, h * 0.7, w * 0.85);
  };

const PHOTO_HEIGHT = 1.9;

const PhotoImage = ({ src, width }: { src: string; width: number }) => {
  const texture = useTexture(src);
  texture.colorSpace = SRGBColorSpace;
  return (
    <mesh position={[0, 0, 0.065]}>
      <planeGeometry args={[width, PHOTO_HEIGHT]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
};

const PhotoPoster = ({ photo }: { photo: (typeof hallPhotos)[number] }) => (
  <>
    <LeaningPhoto photo={photo} />
    <CuboidCollider args={[0.95, 0.8, 0.45]} position={[0, 0.8, 0.45]} />
  </>
);

const LeaningPhoto = ({ photo }: { photo: (typeof hallPhotos)[number] }) => {
  const width = PHOTO_HEIGHT * (photo.aspect ?? 0.75);
  // Leans back against the wall like a big canvas, so the high chase camera sees its face.
  const lean = 0.38;
  const half = PHOTO_HEIGHT / 2 + 0.1;
  return (
    <group position={[0, 0.12 + Math.cos(lean) * half, 0.06 + Math.sin(lean) * half]} rotation={[-lean, 0, 0]}>
      <Block size={[width + 0.2, PHOTO_HEIGHT + 0.2, 0.06]} position={[0, 0, 0.03]} color="#C9A227" outline={false} shadow={false} />
      {photo.src ? (
        <>
          <Suspense fallback={null}>
            <PhotoImage src={photo.src} width={width} />
          </Suspense>
          <Picture
            draw={(ctx, w, h) => {
              ctx.fillStyle = "#FFFFFF";
              ctx.fillRect(0, 0, w, h);
              ctx.fillStyle = INK;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.font = `700 ${h * 0.5}px ${DISPLAY_FONT}`;
              ctx.fillText(photo.caption, w / 2, h / 2, w * 0.9);
            }}
            size={[width * 0.8, 0.22]}
            position={[0, -PHOTO_HEIGHT / 2 - 0.12, 0.08]}
          />
        </>
      ) : (
        <Picture draw={placeholderDraw(photo.caption)} size={[width, PHOTO_HEIGHT]} position={[0, 0, 0.065]} />
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------

// ---------------------------------------------------------------------------------------------
// Persian-style carpet runner down the middle of the hall: a repeating medallion tile.
// ---------------------------------------------------------------------------------------------

const CARPET = { width: 3.4, tile: 5.4 };

const RUG = { field: "#8E1F2B", deep: "#5E1219", navy: "#1E2A4A", ivory: "#F1E4C8", gold: "#D9A441", teal: "#2E6E6A" };

/** A small four-petal flower. */
const rosette = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, centre: string) => {
  ctx.fillStyle = petal;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.28, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centre;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
};

/** A lobed, many-pointed medallion made of layered stars and rings. */
const medallion = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  const star = (radius: number, points: number, inner: number, colour: string, turn = 0) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = (i / (points * 2)) * Math.PI * 2 + turn;
      const rr = i % 2 === 0 ? radius : radius * inner;
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.35);
    }
    ctx.closePath();
    ctx.fill();
  };
  star(r, 16, 0.86, RUG.ivory);
  star(r * 0.9, 16, 0.86, RUG.navy, Math.PI / 16);
  star(r * 0.72, 8, 0.78, RUG.gold);
  star(r * 0.62, 8, 0.78, RUG.deep, Math.PI / 8);
  ctx.fillStyle = RUG.ivory;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.34, r * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  rosette(ctx, cx, cy, r * 0.3, RUG.field, RUG.gold);
  // Pendants above and below the medallion.
  [-1, 1].forEach((s) => {
    ctx.fillStyle = RUG.navy;
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * r * 1.6);
    ctx.lineTo(cx + r * 0.16, cy + s * r * 1.32);
    ctx.lineTo(cx, cy + s * r * 1.2);
    ctx.lineTo(cx - r * 0.16, cy + s * r * 1.32);
    ctx.fill();
    rosette(ctx, cx, cy + s * r * 1.75, r * 0.16, RUG.ivory, RUG.gold);
  });
};

/**
 * One repeat of a Persian-style runner: red field with a central medallion, corner flowers and a
 * navy border band down both sides with a running vine of rosettes.
 */
const carpetTile: Draw = (ctx, w, h) => {
  ctx.fillStyle = RUG.field;
  ctx.fillRect(0, 0, w, h);
  // Fine field texture.
  ctx.fillStyle = "rgba(0,0,0,0.06)";
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

  // Side borders: guard stripes, a navy band with a vine, then more guards.
  const band = w * 0.15;
  [0, w - band].forEach((x0) => {
    ctx.fillStyle = RUG.ivory;
    ctx.fillRect(x0, 0, band, h);
    ctx.fillStyle = RUG.navy;
    ctx.fillRect(x0 + band * 0.12, 0, band * 0.76, h);
    ctx.fillStyle = RUG.gold;
    ctx.fillRect(x0 + band * 0.12, 0, band * 0.04, h);
    ctx.fillRect(x0 + band * 0.84, 0, band * 0.04, h);
    const vx = x0 + band / 2;
    ctx.strokeStyle = RUG.teal;
    ctx.lineWidth = w * 0.008;
    ctx.beginPath();
    for (let y = 0; y <= h; y += 4) ctx.lineTo(vx + Math.sin((y / h) * Math.PI * 4) * band * 0.18, y);
    ctx.stroke();
    for (let k = 0; k < 4; k++) {
      const y = (h * (k + 0.5)) / 4;
      rosette(ctx, vx + Math.sin(((k + 0.5) / 4) * Math.PI * 4) * band * 0.18, y, band * 0.26, k % 2 ? RUG.ivory : "#D9577A", RUG.gold);
    }
  });
  // Thin red guard line just inside the border.
  ctx.fillStyle = RUG.deep;
  ctx.fillRect(band, 0, w * 0.015, h);
  ctx.fillRect(w - band - w * 0.015, 0, w * 0.015, h);

  // Medallion in the middle, small flowers scattered around it.
  medallion(ctx, w / 2, h / 2, w * 0.2);
  [
    [0.27, 0.12],
    [0.73, 0.12],
    [0.27, 0.88],
    [0.73, 0.88],
    [0.25, 0.5],
    [0.75, 0.5],
  ].forEach(([x, y], i) => rosette(ctx, w * x, h * y, w * 0.045, i % 2 ? RUG.gold : RUG.ivory, RUG.navy));
};

/** Tassel fringe for the ends of the runner. */
const fringeDraw: Draw = (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = PAPER_FRINGE;
  for (let x = 2; x < w; x += 6) ctx.fillRect(x, 0, 3, h * (0.75 + ((x * 7) % 5) * 0.05));
};
const PAPER_FRINGE = "#EDE2C8";

const Carpet = () => {
  const start = lobbyRect.maxZ - 7.2; // just past the start pad
  const end = hallRect.minZ + 0.6;
  const length = start - end;
  const texture = useMemo(() => {
    const t = createCanvasTexture(512, 512 * (CARPET.tile / CARPET.width), carpetTile);
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.repeat.set(1, length / CARPET.tile);
    t.anisotropy = 8;
    return t;
  }, [length]);
  return (
    <>
      <mesh position={[0, 0.008, (start + end) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[CARPET.width, length]} />
        <meshStandardMaterial map={texture} roughness={1} />
      </mesh>
      {[start + 0.15, end - 0.15].map((z, i) => (
        <Picture key={z} draw={fringeDraw} size={[CARPET.width, 0.3]} position={[0, 0.009, z]} rotation={[-Math.PI / 2, 0, i ? Math.PI : 0]} pixels={128} />
      ))}
    </>
  );
};

// ---------------------------------------------------------------------------------------------

/** Centre of the wall stretch between two rows of side rooms. */
const between = (rowAbove: number) => -(rowAbove + 1) * 16;

const HallDecor = () => {
  const lobbyZ = (lobbyRect.minZ + lobbyRect.maxZ) / 2 + 0.5;
  // The far east stretch with no doorway (only when the side rooms don't pair up evenly).
  const sideRooms = placedRooms.filter((room) => room.door.along === "z");
  const eastRows = sideRooms.filter((room) => room.door.x > 0).length;
  const westRows = sideRooms.filter((room) => room.door.x < 0).length;
  const openEastZ = eastRows < westRows ? -(eastRows * 16 + 8) - 1 : null;

  return (
    <>
      <Carpet />
      <Station side="west" z={lobbyZ}>
        <Golf />
      </Station>
      <Station side="east" z={lobbyZ}>
        <Games />
      </Station>
      <Station side="west" z={between(0)}>
        <Lifting />
      </Station>
      <Station side="east" z={between(0)}>
        <Hiking />
      </Station>
      {hallPhotos.slice(0, 2).map((photo, i) => (
        <Station key={i} side={i === 0 ? "west" : "east"} z={between(1)}>
          <PhotoPoster photo={photo} />
          <Plant position={[-2.2, 0, 0.5]} />
          <Plant position={[2.2, 0, 0.5]} size={0.85} />
        </Station>
      ))}
      <Station side="west" z={between(2)}>
        <HeroFigure position={[0, 0, 0.85]} />
        <Plant position={[-2.3, 0, 0.5]} />
        <Plant position={[2.3, 0, 0.5]} />
      </Station>
      <Station side="east" z={openEastZ ?? between(2)}>
        <Anime />
      </Station>
      {openEastZ !== null && (
        <Station side="east" z={between(2)}>
          <Bench position={[0, 0, 0.45]} length={2.4} />
          <Plant position={[2.3, 0, 0.5]} />
        </Station>
      )}
    </>
  );
};

export default HallDecor;
