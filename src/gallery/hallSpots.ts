import { hallRect } from "./layout";

// Where things stand along the hall walls. Shared by the hall decor and the photo interactables.

export type HallSide = "west" | "east";

/** Distance from the hall's centre line to the face of its side walls. */
export const HALL_WALL_X = hallRect.maxX - 0.25;

/** Centre of the wall stretch between two rows of side rooms. */
export const between = (rowAbove: number) => -(rowAbove + 1) * 16;

/** One spot per hall photo, in the order of hallPhotos. */
export const hallPhotoSpots: { side: HallSide; z: number }[] = [
  { side: "west", z: between(1) },
  { side: "east", z: between(1) },
  { side: "west", z: between(2) },
];
