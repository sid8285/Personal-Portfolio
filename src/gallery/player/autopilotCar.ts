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
  /** Turning round on the spot (1 left, -1 right) because the route is well off to one side or behind; 0 when not. */
  turning: 0,
  /** How far along the whole route (m) it last aimed. The aim never slides back from here: where
   * the route doubles back near the puppy, the aim would otherwise flip between the two legs and
   * it'd keep turning between them. */
  aimedAt: 0,
};

const CRUISE = 7;
const LOOKAHEAD = 2.6;
const MIN_AIM = 1.5; // never steer for a point closer than this
const TURNING = 3;
const TURN_ROUND = 1.2; // rad (about 70°): further off than this, turn round on the spot first…
const TURNED = 0.35; // …until it's within this (about 20°) of the route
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
  state.turning = 0;
  state.aimedAt = 0;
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

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.z - a.z) * abz) / (abx * abx + abz * abz || 1e-6)));
  return Math.hypot(p.x - (a.x + abx * t), p.z - (a.z + abz * t));
}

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
  // If it has ended up nearer a later leg (cut across where the route swings out and doubles back),
  // skip ahead to it, or it keeps turning back for the leg it's already passed.
  let best = state.index;
  let bestDistance = Infinity;
  for (let i = state.index; i < Math.min(state.index + 3, path.length - 1); i += 1) {
    const distance = distanceToSegment(position, path[i], path[i + 1]);
    if (distance < bestDistance - 0.3) {
      best = i;
      bestDistance = distance;
    }
  }
  state.index = best;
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

  // Walk LOOKAHEAD metres along the route from the closest point. Where the route doubles back
  // (swinging out to line up on a doorway), that point can land almost under the puppy, and
  // steering for it just spins it round; so keep looking further along until it's at least
  // MIN_AIM away. (The same as the walking puppy's autopilot.)
  const pointAlong = (distance: number): Point => {
    let remaining = distance;
    for (let i = state.index; i < path.length - 1; i += 1) {
      const a = path[i];
      const b = path[i + 1];
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (remaining <= length) {
        const t = remaining / (length || 1e-6);
        return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      }
      remaining -= length;
    }
    return end;
  };
  let before = 0; // route length before the current leg
  for (let i = 0; i < state.index; i += 1) before += Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z);
  let reach = Math.max(LOOKAHEAD + Math.max(0, along), state.aimedAt - before);
  let target = pointAlong(reach);
  while (target !== end && Math.hypot(target.x - position.x, target.z - position.z) < MIN_AIM) {
    reach += 0.5;
    target = pointAlong(reach);
  }
  state.aimedAt = before + reach;

  const dx = target.x - position.x;
  const dz = target.z - position.z;
  // The rover faces -z at yaw 0 and turning left increases yaw.
  const error = wrap(Math.atan2(-dx, -dz) - yaw);
  let steer = Math.max(-1, Math.min(1, error * 2.2));
  let targetSpeed = Math.abs(error) > 0.5 ? TURNING : CRUISE;
  targetSpeed = Math.min(targetSpeed, Math.max(0.8, toEnd * 1.2));

  // Route well off to the side or behind (parked facing the back wall, or turned round by hand):
  // stop and turn round on the spot until it's nearly ahead, then carry on (RoverCar spins when
  // asked for no speed and full steering).
  // The way round is picked once, so a route right behind (where the error's sign flips across
  // ±180°) doesn't make it wobble.
  if (Math.abs(error) > TURN_ROUND) state.turning ||= Math.sign(error) || 1;
  else if (Math.abs(error) < TURNED) state.turning = 0;
  if (state.turning) {
    state.stuckFor = 0;
    return { targetSpeed: 0, steer: state.turning };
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
