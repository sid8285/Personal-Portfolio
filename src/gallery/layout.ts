import { rooms, zones, type RoomDef } from "@/data/rooms";

// Turns rooms.ts into world positions. Everything that needs to know where things are (walls,
// floors, colliders, the room tracker and both maps) reads from here, so they always agree.
//
// World axes: x runs west (-) to east (+); z runs north (-) to south (+). The Lobby is at the
// south end of the Main Hall and the rover starts there facing north (-z).

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Door {
  x: number;
  z: number;
  width: number;
  /** The axis the wall containing the door runs along. */
  along: "x" | "z";
}

export interface PlacedRoom {
  def: RoomDef;
  /** 1-based, in visiting order. */
  number: number;
  rect: Rect;
  door: Door;
}

/** An axis-aligned wall centre line from (x1, z1) to (x2, z2). */
export interface WallSegment {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

export const WALL = { height: 2.4, thickness: 0.5 };
export const DOOR_FRAME = { post: 0.6, height: 3 };

const HALL_HALF_WIDTH = 6;
const LOBBY_DEPTH = 10;
const SIDE_ROOM = { width: 16, depth: 16, door: 4.5 };
const END_ROOM = { depth: 24, door: 6 };

const sideDefs = rooms.filter((room) => room.placement !== "end");
const endDef = rooms.find((room) => room.placement === "end");
const rows = Math.ceil(sideDefs.length / 2);
const hallNorth = -rows * SIDE_ROOM.depth;
const outerX = HALL_HALF_WIDTH + SIDE_ROOM.width;

export const hallRect: Rect = { minX: -HALL_HALF_WIDTH, maxX: HALL_HALF_WIDTH, minZ: hallNorth, maxZ: LOBBY_DEPTH };
export const lobbyRect: Rect = { ...hallRect, minZ: 0 };
export const START_POSITION: [number, number, number] = [0, 0.3, LOBBY_DEPTH - 4];

const centre = (a: number, b: number) => (a + b) / 2;

export const placedRooms: PlacedRoom[] = rooms.map((def, index) => {
  const number = index + 1;
  if (def === endDef) {
    const rect = { minX: -outerX, maxX: outerX, minZ: hallNorth - END_ROOM.depth, maxZ: hallNorth };
    return { def, number, rect, door: { x: 0, z: hallNorth, width: END_ROOM.door, along: "x" } };
  }
  const i = sideDefs.indexOf(def);
  const row = Math.floor(i / 2);
  const west = i % 2 === 0;
  const minZ = -(row + 1) * SIDE_ROOM.depth;
  const maxZ = -row * SIDE_ROOM.depth;
  const rect = west
    ? { minX: -outerX, maxX: -HALL_HALF_WIDTH, minZ, maxZ }
    : { minX: HALL_HALF_WIDTH, maxX: outerX, minZ, maxZ };
  const door: Door = { x: west ? -HALL_HALF_WIDTH : HALL_HALF_WIDTH, z: centre(minZ, maxZ), width: SIDE_ROOM.door, along: "z" };
  return { def, number, rect, door };
});

export const bounds: Rect = placedRooms.reduce(
  (acc, { rect }) => ({
    minX: Math.min(acc.minX, rect.minX),
    maxX: Math.max(acc.maxX, rect.maxX),
    minZ: Math.min(acc.minZ, rect.minZ),
    maxZ: Math.max(acc.maxZ, rect.maxZ),
  }),
  hallRect,
);

/** Adds a straight wall from `from` to `to`, leaving gaps for the given door openings. */
function addWall(
  out: WallSegment[],
  along: "x" | "z",
  fixed: number,
  from: number,
  to: number,
  openings: { centre: number; width: number }[] = [],
) {
  const push = (a: number, b: number) => {
    if (b - a < 0.01) return;
    out.push(along === "x" ? { x1: a, z1: fixed, x2: b, z2: fixed } : { x1: fixed, z1: a, x2: fixed, z2: b });
  };
  let cursor = from;
  [...openings]
    .sort((a, b) => a.centre - b.centre)
    .forEach(({ centre: c, width }) => {
      push(cursor, c - width / 2);
      cursor = c + width / 2;
    });
  push(cursor, to);
}

function buildWalls(): WallSegment[] {
  const walls: WallSegment[] = [];
  const sideRooms = placedRooms.filter((room) => room.def !== endDef);
  const doorsOn = (x: number) =>
    sideRooms.filter((room) => room.door.x === x).map((room) => ({ centre: room.door.z, width: room.door.width }));

  // Main Hall: side walls with a doorway per room, the Lobby's back wall, and the far end.
  addWall(walls, "z", -HALL_HALF_WIDTH, hallNorth, LOBBY_DEPTH, doorsOn(-HALL_HALF_WIDTH));
  addWall(walls, "z", HALL_HALF_WIDTH, hallNorth, LOBBY_DEPTH, doorsOn(HALL_HALF_WIDTH));
  addWall(walls, "x", LOBBY_DEPTH, -HALL_HALF_WIDTH, HALL_HALF_WIDTH);
  const endRoom = placedRooms.find((room) => room.def === endDef);
  addWall(walls, "x", hallNorth, -HALL_HALF_WIDTH, HALL_HALF_WIDTH, endRoom ? [{ centre: 0, width: endRoom.door.width }] : []);

  // Side rooms: outer wall and north wall; the first row also closes its south side.
  // (Each row's south wall is the previous row's north wall.)
  sideRooms.forEach(({ rect }, i) => {
    const west = rect.maxX <= 0;
    addWall(walls, "z", west ? rect.minX : rect.maxX, rect.minZ, rect.maxZ);
    addWall(walls, "x", rect.minZ, rect.minX, rect.maxX);
    if (i < 2) addWall(walls, "x", rect.maxZ, rect.minX, rect.maxX);
  });

  if (endRoom) {
    const { rect } = endRoom;
    addWall(walls, "z", rect.minX, rect.minZ, rect.maxZ);
    addWall(walls, "z", rect.maxX, rect.minZ, rect.maxZ);
    addWall(walls, "x", rect.minZ, rect.minX, rect.maxX);
    // Close the end room's south side wherever no side room's north wall already does.
    const topRow = sideRooms.filter((room) => room.rect.minZ === hallNorth);
    if (!topRow.some((room) => room.rect.maxX <= 0)) addWall(walls, "x", hallNorth, rect.minX, -HALL_HALF_WIDTH);
    if (!topRow.some((room) => room.rect.minX >= 0)) addWall(walls, "x", hallNorth, HALL_HALF_WIDTH, rect.maxX);
  }
  return walls;
}

export const walls = buildWalls();

const inside = (rect: Rect, x: number, z: number) =>
  x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ;

/** Which room or zone a point is in, or null if it's outside the building. */
export function roomAt(x: number, z: number): string | null {
  const room = placedRooms.find(({ rect }) => inside(rect, x, z));
  if (room) return room.def.id;
  if (inside(lobbyRect, x, z)) return zones.lobby.id;
  if (inside(hallRect, x, z)) return zones.mainHall.id;
  return null;
}
