import { useEffect, useRef } from "react";
import { zones } from "@/data/rooms";
import { bounds, hallRect, placedRooms, walls } from "../layout";
import { playerState } from "../player/playerState";

// One SVG map drawn straight from layout.ts, used both as the minimap (a window that follows the
// rover) and as the full map (the whole building, labelled). SVG x = world x, SVG y = world z,
// so north (-z) is up.

const INK = "#1B1F33";
const MINI_VIEW = 34; // metres across the minimap
const PAD = 3;

interface MapViewProps {
  mode: "mini" | "full";
  currentRoom: string;
  visited: string[];
}

const MapView = ({ mode, currentRoom, visited }: MapViewProps) => {
  const svg = useRef<SVGSVGElement>(null);
  const rover = useRef<SVGGElement>(null);

  // Follow the rover every animation frame without re-rendering React.
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const { x, z } = playerState.position;
      rover.current?.setAttribute(
        "transform",
        `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${((-playerState.yaw * 180) / Math.PI).toFixed(1)})`,
      );
      if (mode === "mini") {
        svg.current?.setAttribute(
          "viewBox",
          `${(x - MINI_VIEW / 2).toFixed(2)} ${(z - MINI_VIEW / 2).toFixed(2)} ${MINI_VIEW} ${MINI_VIEW}`,
        );
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode]);

  const full = mode === "full";
  const viewBox = full
    ? `${bounds.minX - PAD} ${bounds.minZ - PAD} ${bounds.maxX - bounds.minX + PAD * 2} ${bounds.maxZ - bounds.minZ + PAD * 2}`
    : `0 0 ${MINI_VIEW} ${MINI_VIEW}`;
  const hallActive = currentRoom === zones.lobby.id || currentRoom === zones.mainHall.id;

  return (
    <svg ref={svg} viewBox={viewBox} className="h-full w-full" role="img" aria-label="Map of the gallery">
      {!full && <rect x={-500} y={-500} width={1000} height={1000} fill="#2E3453" />}

      {/* Floors: the current room is outlined in its accent colour; unvisited rooms are dimmed. */}
      <rect
        x={hallRect.minX}
        y={hallRect.minZ}
        width={hallRect.maxX - hallRect.minX}
        height={hallRect.maxZ - hallRect.minZ}
        fill={zones.mainHall.floor}
        opacity={hallActive ? 1 : 0.85}
      />
      {placedRooms.map(({ def, rect }) => {
        const active = def.id === currentRoom;
        const seen = visited.includes(def.id);
        return (
          <rect
            key={def.id}
            x={rect.minX}
            y={rect.minZ}
            width={rect.maxX - rect.minX}
            height={rect.maxZ - rect.minZ}
            fill={active ? def.accent : def.floor}
            fillOpacity={active ? 0.45 : seen ? 1 : 0.7}
          />
        );
      })}

      {/* Walls, drawn from the same segments as the 3D colliders. */}
      {walls.map(({ x1, z1, x2, z2 }, i) => (
        <line key={i} x1={x1} y1={z1} x2={x2} y2={z2} stroke={INK} strokeWidth={0.6} strokeLinecap="square" />
      ))}

      {/* Room numbers (mini) or names (full). */}
      {placedRooms.map(({ def, number, rect }) => {
        const cx = (rect.minX + rect.maxX) / 2;
        const cy = (rect.minZ + rect.maxZ) / 2;
        const seen = visited.includes(def.id);
        if (!full) {
          return (
            <g key={def.id} transform={`translate(${cx} ${cy})`}>
              <circle r={1.7} fill={def.accent} stroke={INK} strokeWidth={0.3} />
              <text y={0.65} textAnchor="middle" fontSize={1.9} fontWeight={700} fill="#FFFFFF" fontFamily="Rubik, sans-serif">
                {number}
              </text>
            </g>
          );
        }
        return (
          <g key={def.id} transform={`translate(${cx} ${cy})`} fontFamily="Rubik, sans-serif">
            <circle cy={-3.4} r={1.6} fill={def.accent} stroke={INK} strokeWidth={0.25} />
            <text y={-2.8} textAnchor="middle" fontSize={1.7} fontWeight={700} fill="#FFFFFF">
              {number}
            </text>
            <text y={0.4} textAnchor="middle" fontSize={1.9} fontWeight={700} fill={INK}>
              {def.name}
            </text>
            {/* "Role · Company" on two lines so it fits inside the room. */}
            {def.subtitle.split(" · ").map((line, i) => (
              <text key={line} y={2.5 + i * 1.5} textAnchor="middle" fontSize={1.1} fill="#3A4060" fontFamily="Inter, sans-serif">
                {line}
              </text>
            ))}
            {seen && (
              <text y={5.6} textAnchor="middle" fontSize={1} fill={def.accent} fontWeight={700} fontFamily="Inter, sans-serif">
                VISITED
              </text>
            )}
          </g>
        );
      })}
      {full && (
        <text
          x={(hallRect.minX + hallRect.maxX) / 2}
          y={hallRect.maxZ - 2}
          textAnchor="middle"
          fontSize={1.6}
          fontWeight={700}
          fill={INK}
          fontFamily="Rubik, sans-serif"
        >
          Lobby
        </text>
      )}

      {/* The rover: an arrow pointing where it's heading. */}
      <g ref={rover}>
        <circle r={full ? 2.4 : 1.9} fill="#FF8A3D" opacity={0.25} />
        <path
          d={full ? "M0 -1.9 L1.4 1.3 L0 0.6 L-1.4 1.3 Z" : "M0 -1.5 L1.1 1 L0 0.45 L-1.1 1 Z"}
          fill="#FF8A3D"
          stroke={INK}
          strokeWidth={0.3}
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};

export default MapView;
