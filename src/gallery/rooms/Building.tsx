import { useMemo } from "react";
import { Outlines } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { zones } from "@/data/rooms";
import {
  bounds,
  DOOR_FRAME,
  hallRect,
  lobbyRect,
  placedRooms,
  START_POSITION,
  WALL,
  walls,
  type Door,
  type Rect,
  type WallSegment,
} from "../layout";

// The building shell: floors, walls and door frames, all generated from layout.ts.
// Room themes (props, wall pieces, photos) arrive in milestone 5.

const INK = "#1B1F33";
const WALL_COLOUR = "#F4F1E8";

/** 1 m checker tiles in two shades of the room's floor colour. */
function createFloorTexture(colour: string, rect: Rect): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "rgba(60, 40, 20, 0.05)";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillRect(64, 64, 64, 64);
    ctx.strokeStyle = "rgba(60, 40, 20, 0.08)";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 128, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set((rect.maxX - rect.minX) / 2, (rect.maxZ - rect.minZ) / 2);
  texture.anisotropy = 8;
  return texture;
}

const Floor = ({ rect, colour }: { rect: Rect; colour: string }) => {
  const texture = useMemo(() => createFloorTexture(colour, rect), [colour, rect]);
  return (
    <mesh
      position={[(rect.minX + rect.maxX) / 2, 0, (rect.minZ + rect.maxZ) / 2]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[rect.maxX - rect.minX, rect.maxZ - rect.minZ]} />
      <meshStandardMaterial map={texture} />
    </mesh>
  );
};

/** Box centre and size for a wall segment, lengthened by half a thickness each end to close corners. */
function wallBox({ x1, z1, x2, z2 }: WallSegment) {
  const alongX = z1 === z2;
  const length = Math.abs(alongX ? x2 - x1 : z2 - z1) + WALL.thickness;
  return {
    position: [(x1 + x2) / 2, WALL.height / 2, (z1 + z2) / 2] as [number, number, number],
    size: (alongX ? [length, WALL.height, WALL.thickness] : [WALL.thickness, WALL.height, length]) as [
      number,
      number,
      number,
    ],
  };
}

/** Two posts and a lintel in the room's accent colour, plus a welcome mat just inside. */
function doorFrameParts(door: Door, inward: [number, number]) {
  const { post, height } = DOOR_FRAME;
  const half = door.width / 2 + post / 2;
  const offset = (d: number): [number, number] => (door.along === "x" ? [door.x + d, door.z] : [door.x, door.z + d]);
  const [ax, az] = offset(-half);
  const [bx, bz] = offset(half);
  const span = door.width + post * 2;
  return {
    posts: [
      [ax, height / 2, az],
      [bx, height / 2, bz],
    ] as [number, number, number][],
    lintel: {
      position: [door.x, height - 0.25, door.z] as [number, number, number],
      size: (door.along === "x" ? [span, 0.5, post] : [post, 0.5, span]) as [number, number, number],
    },
    mat: {
      position: [door.x + inward[0] * 1.2, 0.01, door.z + inward[1] * 1.2] as [number, number, number],
      size: (door.along === "x" ? [door.width - 0.6, 1.6] : [1.6, door.width - 0.6]) as [number, number],
    },
  };
}

const Building = () => {
  const wallBoxes = useMemo(() => walls.map(wallBox), []);
  const doorFrames = useMemo(
    () =>
      placedRooms.map(({ def, door, rect }) => {
        // Direction from the doorway into the room, for the welcome mat.
        const inward: [number, number] =
          door.along === "x" ? [0, Math.sign((rect.minZ + rect.maxZ) / 2 - door.z)] : [Math.sign((rect.minX + rect.maxX) / 2 - door.x), 0];
        return { id: def.id, accent: def.accent, ...doorFrameParts(door, inward) };
      }),
    [],
  );

  const ground = {
    half: [(bounds.maxX - bounds.minX) / 2 + 2, 0.25, (bounds.maxZ - bounds.minZ) / 2 + 2] as [number, number, number],
    position: [(bounds.minX + bounds.maxX) / 2, -0.25, (bounds.minZ + bounds.maxZ) / 2] as [number, number, number],
  };

  return (
    <group>
      {/* All static collision in one fixed body: the ground, every wall and every door post. */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={ground.half} position={ground.position} />
        {wallBoxes.map(({ position, size }, i) => (
          <CuboidCollider key={i} args={[size[0] / 2, size[1] / 2, size[2] / 2]} position={position} />
        ))}
        {doorFrames.flatMap(({ id, posts }) =>
          posts.map((position, i) => (
            <CuboidCollider
              key={`${id}-${i}`}
              args={[DOOR_FRAME.post / 2, DOOR_FRAME.height / 2, DOOR_FRAME.post / 2]}
              position={position}
            />
          )),
        )}
      </RigidBody>

      {/* Floors. */}
      <Floor rect={hallRect} colour={zones.mainHall.floor} />
      {placedRooms.map(({ def, rect }) => (
        <Floor key={def.id} rect={rect} colour={def.floor} />
      ))}

      {/* Walls. */}
      {wallBoxes.map(({ position, size }, i) => (
        <mesh key={i} position={position} castShadow receiveShadow>
          <boxGeometry args={size} />
          <meshStandardMaterial color={WALL_COLOUR} />
          <Outlines thickness={0.05} color={INK} />
        </mesh>
      ))}

      {/* Door frames and welcome mats in each room's accent colour. */}
      {doorFrames.map(({ id, accent, posts, lintel, mat }) => (
        <group key={id}>
          {posts.map((position, i) => (
            <mesh key={i} position={position} castShadow>
              <boxGeometry args={[DOOR_FRAME.post, DOOR_FRAME.height, DOOR_FRAME.post]} />
              <meshStandardMaterial color={accent} />
              <Outlines thickness={0.05} color={INK} />
            </mesh>
          ))}
          <mesh position={lintel.position} castShadow>
            <boxGeometry args={lintel.size} />
            <meshStandardMaterial color={accent} />
            <Outlines thickness={0.05} color={INK} />
          </mesh>
          <mesh position={mat.position} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={mat.size} />
            <meshStandardMaterial color={accent} />
          </mesh>
        </group>
      ))}

      {/* Start pad in the Lobby. */}
      <mesh position={[START_POSITION[0], 0.01, START_POSITION[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[1.5, 1.8, 48]} />
        <meshStandardMaterial color={zones.lobby.accent} />
      </mesh>
      <mesh
        position={[0, 0.011, (lobbyRect.minZ + lobbyRect.maxZ) / 2 - 3.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[hallRect.maxX - hallRect.minX - 3, 0.25]} />
        <meshStandardMaterial color={zones.lobby.accent} />
      </mesh>
    </group>
  );
};

export default Building;
