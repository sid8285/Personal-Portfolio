import { Vector3 } from "three";

// Per-frame player data shared between the rover and the camera.
// Kept outside React state on purpose: it changes every frame and must not trigger re-renders.
export const playerState = {
  position: new Vector3(),
  /** Heading in radians around the Y axis (0 = facing -Z). */
  yaw: 0,
  /** Signed forward speed in m/s. */
  speed: 0,
  /** When each bark of the latest outburst starts (performance.now() seconds), for the head bob. */
  barkTimes: [] as number[],
  /** Tail chase in progress from chaseStart until chaseEnd (performance.now() seconds). */
  chaseStart: 0,
  chaseEnd: 0,
};

export const CHASE_SECONDS = 2.6;

/** 0–1 through a tail chase, or null when not chasing. */
export function chaseProgress(now = performance.now() / 1000): number | null {
  return now >= playerState.chaseStart && now < playerState.chaseEnd ? (now - playerState.chaseStart) / (playerState.chaseEnd - playerState.chaseStart) : null;
}
