// Auto-walk for the car-style puppy on phones (RoverCar): the live site's routes, which swing
// wide before side doors because a car can't turn on the spot. Computers use autopilot.ts.
import { rooms, zones } from "@/data/rooms";
import { exhibits } from "../exhibitLayout";
import { hallRect, placedRooms, roomAt, type PlacedRoom } from "../layout";
import { useGalleryStore } from "../store";

// Tab's auto-drive: follows waypoints along the Main Hall and through doorways to the next room
// the visitor hasn't seen, stopping in front of its first exhibit. Any drive key takes over.

interface Point {
  x: number;
  z: number;
}

const state = {
  path: [] as Point[],
  index: 0,
  active: false,
  stuckFor: 0,
  reverseFor: 0,
  /** Backing round in a three-point turn because the route is behind. */
  backing: false,
  /** After backing into something, drive forward a while before trying to back again. */
  noBackingFor: 0,
};

const CRUISE = 7;
const LOOKAHEAD = 2.6;
const TURNING = 3;
const INSIDE = 3; // waypoint this far into a room past its doorway
const DEEP = 6; // where to line up on a doorway's axis before leaving a room
const SWING = 3; // swing to this far across the hall before turning into a side door
const LEAD = 4.5; // start the turn this far before the door

/** Unit direction from a room's doorway into the room. */
function inward({ door, rect }: PlacedRoom): Point {
  if (door.along === "x") return { x: 0, z: Math.sign((rect.minZ + rect.maxZ) / 2 - door.z) };
  return { x: Math.sign((rect.minX + rect.maxX) / 2 - door.x), z: 0 };
}

const hallX = (hallRect.minX + hallRect.maxX) / 2;
const clampHallZ = (z: number) => Math.min(hallRect.maxZ - 2, Math.max(hallRect.minZ + 1.5, z));

/** Waypoints out of a room into the hall, heading `dir` (-1 north, 1 south). */
function exitPath(room: PlacedRoom, dir: number): Point[] {
  const into = inward(room);
  const along = (d: number) => ({ x: room.door.x + into.x * d, z: room.door.z + into.z * d });
  // Line up on the doorway's axis well inside the room (the rover is usually parked facing the
  // back wall, so this is where it turns round), then leave straight through the middle.
  const path = [along(DEEP), along(1), along(-2.5)];
  if (room.door.along === "z") path.push({ x: hallX - into.x * SWING, z: clampHallZ(room.door.z + dir * LEAD) });
  return path;
}

/** Waypoints from the hall into a room, arriving `dir` (-1 heading north, 1 heading south). */
function entryPath(room: PlacedRoom, dir: number): Point[] {
  const into = inward(room);
  const inside = { x: room.door.x + into.x * INSIDE, z: room.door.z + into.z * INSIDE };
  if (room.door.along === "x") return [{ x: hallX, z: clampHallZ(room.door.z + 3) }, inside];
  // Swing to the far side of the hall short of the door, line up on the doorway's axis, go through.
  return [
    { x: hallX - into.x * SWING, z: clampHallZ(room.door.z - dir * LEAD) },
    { x: room.door.x - into.x * 2.5, z: room.door.z },
    inside,
  ];
}

/** The next room after the current one that hasn't been visited (or simply the next room). */
function nextRoom(currentId: string, visited: string[]): PlacedRoom | null {
  const start = rooms.findIndex((room) => room.id === currentId);
  const order = placedRooms.map((_, i) => placedRooms[(start + 1 + i) % placedRooms.length]);
  return order.find((room) => !visited.includes(room.def.id) && room.def.id !== currentId) ?? order[0] ?? null;
}

export function startAutopilot(from: Point): string | null {
  const { roomId, visited } = useGalleryStore.getState();
  const target = nextRoom(roomId, visited);
  if (!target) return null;

  const here = roomAt(from.x, from.z);
  const current = placedRooms.find((room) => room.def.id === here);
  const startZ = current ? current.door.z : from.z;
  const dir = target.door.z < startZ ? -1 : 1;
  // Facing doorways across the hall line up, so drive straight from one room into the other.
  const across = current && current.door.along === "z" && target.door.along === "z" && current.door.z === target.door.z;
  const path: Point[] = across
    ? [exitPath(current, dir)[0], entryPath(target, dir).at(-1) as Point]
    : [...(current ? exitPath(current, dir) : []), ...entryPath(target, dir)];
  const exhibit = exhibits.find((e) => e.roomId === target.def.id);
  if (exhibit) path.push(exhibit.standPoint);

  state.path = [{ x: from.x, z: from.z }, ...path];
  state.index = 0;
  state.active = true;
  state.stuckFor = 0;
  state.reverseFor = 0;
  state.backing = false;
  state.noBackingFor = 0;
  useGalleryStore.getState().setAutopilotRoom(target.def.id);
  return target.def.id;
}

export function stopAutopilot() {
  if (!state.active) return;
  state.active = false;
  useGalleryStore.getState().setAutopilotRoom(null);
}

export const autopilotActive = () => state.active;

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Desired speed (m/s, negative = reverse) and steering (-1 right … 1 left) for this step. */
export function autopilotInput(
  dt: number,
  position: Point,
  yaw: number,
  speed: number,
): { targetSpeed: number; steer: number } | null {
  if (!state.active) return null;

  const path = state.path;
  // Follow the route as a line: find the closest point on the current segment (moving on once
  // it's passed), then steer for a point LOOKAHEAD metres further along. This keeps the rover on
  // the doorway axis instead of cutting corners into door posts.
  let along = 0;
  while (state.index < path.length - 1) {
    const a = path[state.index];
    const b = path[state.index + 1];
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6;
    along = ((position.x - a.x) * (b.x - a.x) + (position.z - a.z) * (b.z - a.z)) / length;
    if (along < length || state.index === path.length - 2) break;
    state.index += 1;
  }
  const end = path[path.length - 1];
  const toEnd = Math.hypot(end.x - position.x, end.z - position.z);
  if (toEnd < 0.9) {
    stopAutopilot();
    return { targetSpeed: 0, steer: 0 };
  }

  // Walk LOOKAHEAD metres along the route from the closest point.
  let remaining = LOOKAHEAD + Math.max(0, along);
  let target = end;
  for (let i = state.index; i < path.length - 1; i += 1) {
    const a = path[i];
    const b = path[i + 1];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (remaining <= length) {
      const t = remaining / (length || 1e-6);
      target = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      break;
    }
    remaining -= length;
  }

  const dx = target.x - position.x;
  const dz = target.z - position.z;
  // The rover faces -z at yaw 0 and turning left increases yaw.
  const error = wrap(Math.atan2(-dx, -dz) - yaw);
  let steer = Math.max(-1, Math.min(1, error * 2.2));
  let targetSpeed = Math.abs(error) > 0.5 ? TURNING : CRUISE;
  targetSpeed = Math.min(targetSpeed, Math.max(0.8, toEnd * 1.2));

  // Route behind us (parked facing the back wall, door behind): rather than a wide forward U-turn
  // that clips props, back up while turning until it's in front, then carry on. Reversing with
  // the wheels turned right swings the nose left, hence the flipped sign.
  state.noBackingFor = Math.max(0, state.noBackingFor - dt);
  if (Math.abs(error) > 2.1 && state.noBackingFor === 0) state.backing = true;
  else if (Math.abs(error) < 1.1) state.backing = false;
  if (state.backing) {
    state.stuckFor = Math.abs(speed) < 0.3 ? state.stuckFor + dt : 0;
    if (state.stuckFor > 1.2) {
      // Backed into something: give up on backing and turn forward instead.
      state.stuckFor = 0;
      state.backing = false;
      state.noBackingFor = 2.5;
    } else {
      return { targetSpeed: -2.2, steer: -Math.sign(error) };
    }
  }

  // If it's pushing but not moving (nosed into a wall), back up for a moment while steering away.
  if (state.reverseFor > 0) {
    state.reverseFor -= dt;
    return { targetSpeed: -2.5, steer: -steer };
  }
  state.stuckFor = Math.abs(speed) < 0.4 ? state.stuckFor + dt : 0;
  if (state.stuckFor > 1.2) {
    state.stuckFor = 0;
    state.reverseFor = 0.9;
    steer = -steer;
  }
  return { targetSpeed, steer };
}

/** Names for the HUD. */
export const autopilotRoomName = (id: string | null) =>
  placedRooms.find((room) => room.def.id === id)?.def.name ?? (id === zones.lobby.id ? zones.lobby.name : "");
