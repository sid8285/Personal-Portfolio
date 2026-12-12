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
};
