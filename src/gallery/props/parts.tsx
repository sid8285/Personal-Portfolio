import { useMemo, type ReactNode } from "react";
import { Outlines } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { PlacedRoom } from "../layout";
import { WALL } from "../layout";
import { createCanvasTexture, INK, type Draw } from "./canvas";

// Building blocks for set dressing. Everything is static: `solid` pieces get a box collider so the
// rover bumps into them, but nothing ever moves. Put solid pieces inside a <Props> group.

export type V3 = [number, number, number];

interface PartProps {
  position: V3;
  color: string;
  rotation?: V3;
  /** Adds a collider the size of the part's bounding box. */
  solid?: boolean;
  outline?: boolean;
  /** Makes the part glow (screens, lights). */
  glow?: boolean;
  shadow?: boolean;
}

const Material = ({ color, glow }: { color: string; glow?: boolean }) =>
  glow ? (
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.1} toneMapped={false} />
  ) : (
    <meshStandardMaterial color={color} />
  );

export const Block = ({ size, position, color, rotation = [0, 0, 0], solid, outline = true, glow, shadow = true }: PartProps & { size: V3 }) => (
  <>
    <mesh position={position} rotation={rotation} castShadow={shadow} receiveShadow>
      <boxGeometry args={size} />
      <Material color={color} glow={glow} />
      {outline && <Outlines thickness={0.035} color={INK} />}
    </mesh>
    {solid && <CuboidCollider args={[size[0] / 2, size[1] / 2, size[2] / 2]} position={position} rotation={rotation} />}
  </>
);

export const Cylinder = ({
  radius,
  radiusTop,
  height,
  position,
  color,
  rotation = [0, 0, 0],
  solid,
  outline = true,
  glow,
  segments = 20,
}: PartProps & { radius: number; radiusTop?: number; height: number; segments?: number }) => (
  <>
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <cylinderGeometry args={[radiusTop ?? radius, radius, height, segments]} />
      <Material color={color} glow={glow} />
      {outline && <Outlines thickness={0.035} color={INK} />}
    </mesh>
    {solid && <CuboidCollider args={[radius, height / 2, radius]} position={position} rotation={rotation} />}
  </>
);

export const Ball = ({ radius, position, color, scale = [1, 1, 1], solid, outline = true, glow, detail = 1 }: PartProps & { radius: number; scale?: V3; detail?: number }) => (
  <>
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <icosahedronGeometry args={[radius, detail]} />
      <Material color={color} glow={glow} />
      {outline && <Outlines thickness={0.035} color={INK} />}
    </mesh>
    {solid && <CuboidCollider args={[radius * scale[0], radius * scale[1], radius * scale[2]]} position={position} />}
  </>
);

export const Cone = ({ radius, height, position, color, rotation = [0, 0, 0], solid, outline = true, segments = 8 }: PartProps & { radius: number; height: number; segments?: number }) => (
  <>
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <coneGeometry args={[radius, height, segments]} />
      <Material color={color} />
      {outline && <Outlines thickness={0.035} color={INK} />}
    </mesh>
    {solid && <CuboidCollider args={[radius * 0.7, height / 2, radius * 0.7]} position={position} />}
  </>
);

/** A flat canvas-drawn picture: signs, posters, screens, floor paint. */
export const Picture = ({
  draw,
  size,
  position,
  rotation = [0, 0, 0],
  pixels = 256,
  glow,
}: {
  draw: Draw;
  size: [number, number];
  position: V3;
  rotation?: V3;
  /** Texture pixels per metre. */
  pixels?: number;
  glow?: boolean;
}) => {
  const texture = useMemo(
    () => createCanvasTexture(Math.round(size[0] * pixels), Math.round(size[1] * pixels), draw),
    // The draw function is defined inline by callers; textures are built once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      {glow ? (
        <meshBasicMaterial map={texture} toneMapped={false} />
      ) : (
        <meshStandardMaterial map={texture} />
      )}
    </mesh>
  );
};

/** A framed poster hung flat on a wall, facing local +z. */
export const Poster = ({ draw, size, position, frame = INK }: { draw: Draw; size: [number, number]; position: V3; frame?: string }) => (
  <group position={position}>
    <Block size={[size[0] + 0.14, size[1] + 0.14, 0.06]} position={[0, 0, 0.03]} color={frame} outline={false} shadow={false} />
    <Picture draw={draw} size={size} position={[0, 0, 0.065]} />
  </group>
);

/** A static rigid body for a group of solid parts. */
export const Props = ({ children }: { children: ReactNode }) => (
  <RigidBody type="fixed" colliders={false}>
    {children}
  </RigidBody>
);

/**
 * A room's local frame: origin at the room's centre, local -z pointing from the doorway toward the
 * back wall, local +x to the right of someone walking in. So the doorway is at (0, +depth/2) and
 * the back wall at -depth/2, whichever way the room actually faces.
 */
export function roomFrame({ rect, door }: PlacedRoom) {
  const centre = { x: (rect.minX + rect.maxX) / 2, z: (rect.minZ + rect.maxZ) / 2 };
  const inward =
    door.along === "x" ? { x: 0, z: Math.sign(centre.z - door.z) } : { x: Math.sign(centre.x - door.x), z: 0 };
  const rotationY = Math.atan2(-inward.x, -inward.z);
  const spanX = rect.maxX - rect.minX;
  const spanZ = rect.maxZ - rect.minZ;
  const depth = inward.x !== 0 ? spanX : spanZ;
  const width = inward.x !== 0 ? spanZ : spanX;
  return {
    position: [centre.x, 0, centre.z] as V3,
    rotationY,
    /** Half extents of the floor inside the walls' inner faces. */
    halfWidth: width / 2 - WALL.thickness / 2,
    halfDepth: depth / 2 - WALL.thickness / 2,
  };
}
