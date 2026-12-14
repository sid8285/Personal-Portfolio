import { profile } from "@/data/portfolio";
import { hallPhotos, zones } from "@/data/rooms";
import { exhibits, photos } from "./exhibitLayout";
import { HALL_WALL_X, hallPhotoSpots } from "./hallSpots";
import { placedRooms } from "./layout";
import { useGalleryStore } from "./store";
import { roomFrame } from "./props/parts";

// Things you drive up to that do something straight away (open a link) instead of opening an
// exhibit panel. They share the "near" prompt and the E key with exhibits, and win when both are
// in range.

export type InteractableKind = "github" | "email" | "resume" | "photo" | "guestbook";

export interface Interactable {
  id: string;
  roomId: string;
  kind: InteractableKind;
  /** Prompt text: "<verb> <title>". */
  verb: string;
  title: string;
  hint: string;
  accent: string;
  position: { x: number; z: number };
  rotationY: number;
  /** Where the rover stops to use it, and how close counts. */
  standPoint: { x: number; z: number };
  /** How close counts, if not INTERACT_DISTANCE. */
  reach?: number;
  run: () => void;
}

export const INTERACT_DISTANCE = 2.3;

const openTab = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

const MAILROOM: { kind: InteractableKind; local: [number, number]; verb: string; title: string; hint: string; accent: string; run: () => void }[] = [
  { kind: "github", local: [-5.4, -3.6], verb: "Open", title: "GitHub", hint: "github.com/sid8285 · new tab", accent: "#2B2F3F", run: () => openTab(profile.github) },
  { kind: "resume", local: [-5.4, 1.4], verb: "Open", title: "Résumé", hint: "PDF · new tab", accent: "#22A58D", run: () => openTab(profile.resume) },
  {
    kind: "email",
    local: [5.4, -3.6],
    verb: "Write an",
    title: "Email",
    hint: profile.email,
    accent: "#D9577A",
    run: () => {
      window.location.href = `mailto:${profile.email}`;
    },
  },
];

const HALL_ACCENT = "#C9A227";
/** How far in front of a photo you park to look at it. */
const PHOTO_VIEW_DISTANCE = 2.8;

const photoItem = (id: string, roomId: string, src: string, caption: string, accent: string, x: number, z: number, facing: [number, number]): Interactable => ({
  id: `photo:${id}`,
  roomId,
  kind: "photo",
  verb: "View",
  title: caption,
  hint: "see the photo up close",
  accent,
  position: { x, z },
  rotationY: Math.atan2(facing[0], facing[1]),
  standPoint: { x: x + facing[0] * PHOTO_VIEW_DISTANCE, z: z + facing[1] * PHOTO_VIEW_DISTANCE },
  // Wide enough that driving down the hall carpet past a photo is enough.
  reach: 3.4,
  run: () => useGalleryStore.getState().showPhoto({ src, caption, accent }),
});

/** Every photo on display, in the rooms and along the hall. */
function photoItems(): Interactable[] {
  const inRooms = photos.map((stand) =>
    photoItem(stand.id, stand.roomId, stand.photo.src, stand.photo.caption, stand.accent, stand.placement.x, stand.placement.z, stand.placement.facing),
  );
  const inHall = hallPhotoSpots.flatMap((spot, i) => {
    const photo = hallPhotos[i];
    if (!photo?.src) return [];
    const sign = spot.side === "west" ? -1 : 1;
    return [photoItem(`hall-${i}`, zones.mainHall.id, photo.src, photo.caption, HALL_ACCENT, sign * HALL_WALL_X, spot.z, [-sign, 0])];
  });
  return [...inRooms, ...inHall];
}

function mailroomItems(): Interactable[] {
  const room = placedRooms.find((r) => r.def.id === "mailroom");
  if (!room) return [];
  const frame = roomFrame(room);
  const cos = Math.cos(frame.rotationY);
  const sin = Math.sin(frame.rotationY);
  const toWorld = (x: number, z: number) => ({ x: frame.position[0] + x * cos + z * sin, z: frame.position[2] - x * sin + z * cos });
  return MAILROOM.map(({ local: [x, z], ...item }) => ({
    ...item,
    id: `link:${item.kind}`,
    roomId: room.def.id,
    position: toWorld(x, z),
    // Faces the doorway (and so the chase camera); the stand point is just in front of it.
    rotationY: frame.rotationY,
    standPoint: toWorld(x, z + 2.3),
  }));
}

/** Where the doghouse sits in the Dog Park's local frame (see props/DogPark.tsx). */
export const DOGHOUSE_LOCAL: [number, number] = [-5.2, -2.4];

/** The doghouse with the sign-in book: opens the guestbook panel. */
function dogParkItems(): Interactable[] {
  const room = placedRooms.find((r) => r.def.id === "dog-park");
  const board = exhibits.find((exhibit) => exhibit.roomId === "dog-park");
  if (!room || !board) return [];
  const frame = roomFrame(room);
  const cos = Math.cos(frame.rotationY);
  const sin = Math.sin(frame.rotationY);
  const toWorld = (x: number, z: number) => ({ x: frame.position[0] + x * cos + z * sin, z: frame.position[2] - x * sin + z * cos });
  const [x, z] = DOGHOUSE_LOCAL;
  return [
    {
      id: "guestbook:doghouse",
      roomId: room.def.id,
      kind: "guestbook",
      verb: "Sign",
      title: "the guestbook",
      hint: "leave your name",
      accent: room.def.accent,
      position: toWorld(x, z),
      rotationY: frame.rotationY,
      standPoint: toWorld(x, z + 2.4),
      run: () => useGalleryStore.getState().openPanel(board.id),
    },
  ];
}

export const interactables = [...mailroomItems(), ...dogParkItems(), ...photoItems()];

export const interactableById = (id: string | null) => interactables.find((item) => item.id === id) ?? null;
