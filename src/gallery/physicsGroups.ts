import { interactionGroups } from "@react-three/rapier";

// Collision groups. Everything uses Rapier's defaults (in every group, hits everything) except:
// - Room fences: invisible walls across a doorway that only stop loose props, so bumpable
//   things stay in their room while the rover drives straight through.
// - Loose props: in their own group so fences can pick them out.
// - The rover: hits everything except fences (its body and its wheel rays).

const FENCE = 5;
const LOOSE = 6;
const ALL_BUT_FENCE = Array.from({ length: 16 }, (_, i) => i).filter((g) => g !== FENCE);

export const FENCE_GROUPS = interactionGroups(FENCE, [LOOSE]);
export const LOOSE_GROUPS = interactionGroups(LOOSE);
export const ROVER_GROUPS = interactionGroups(ALL_BUT_FENCE, ALL_BUT_FENCE);
