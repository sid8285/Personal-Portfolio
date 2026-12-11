import { Ball, Block, Cylinder, type V3 } from "./parts";

// Small props used in several places.

export const Plant = ({ position, size = 1 }: { position: V3; size?: number }) => (
  <group position={position} scale={size}>
    <Cylinder radius={0.28} radiusTop={0.34} height={0.5} position={[0, 0.25, 0]} color="#C8643B" solid />
    <Ball radius={0.42} position={[0, 0.85, 0]} color="#4E9F5B" />
    <Ball radius={0.3} position={[0.22, 1.15, 0.1]} color="#5DB56A" />
    <Ball radius={0.26} position={[-0.2, 1.1, -0.12]} color="#438F50" />
  </group>
);

/** A bench along local x, seat facing local +z. */
export const Bench = ({ position, length = 2 }: { position: V3; length?: number }) => (
  <group position={position}>
    <Block size={[length, 0.1, 0.55]} position={[0, 0.48, 0]} color="#B98552" solid />
    <Block size={[length, 0.45, 0.08]} position={[0, 0.78, -0.24]} color="#B98552" />
    {[-1, 1].map((side) => (
      <Block key={side} size={[0.1, 0.45, 0.5]} position={[side * (length / 2 - 0.15), 0.22, 0]} color="#3A4060" />
    ))}
  </group>
);

/** A wooden crate. */
export const Crate = ({ position, size = 0.8, rotation = 0 }: { position: V3; size?: number; rotation?: number }) => (
  <Block size={[size, size, size]} position={position} rotation={[0, rotation, 0]} color="#C99B62" solid />
);

/** A floating cartoon cloud (no collision: it's above head height). */
export const Cloud = ({ position, color = "#EAF2FF", scale = 1 }: { position: V3; color?: string; scale?: number }) => (
  <group position={position} scale={scale}>
    <Ball radius={0.55} position={[0, 0, 0]} color={color} detail={2} />
    <Ball radius={0.42} position={[0.6, -0.1, 0]} color={color} detail={2} />
    <Ball radius={0.4} position={[-0.6, -0.12, 0.05]} color={color} detail={2} />
    <Ball radius={0.35} position={[0.25, 0.32, -0.1]} color={color} detail={2} />
  </group>
);

/** A small server rack with rows of glowing lights on its front (local +z). */
export const ServerRack = ({ position, height = 1.8, rotation = 0 }: { position: V3; height?: number; rotation?: number }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <Block size={[0.7, height, 0.8]} position={[0, height / 2, 0]} color="#2A2E45" solid />
    {Array.from({ length: Math.floor(height / 0.22) - 1 }, (_, row) => (
      <group key={row}>
        <Block size={[0.5, 0.04, 0.02]} position={[0, 0.25 + row * 0.22, 0.41]} color="#3E4466" outline={false} shadow={false} />
        <Block
          size={[0.05, 0.05, 0.02]}
          position={[0.2, 0.25 + row * 0.22, 0.42]}
          color={row % 3 === 0 ? "#FFB37A" : "#7FF3D4"}
          glow
          outline={false}
          shadow={false}
        />
      </group>
    ))}
  </group>
);
