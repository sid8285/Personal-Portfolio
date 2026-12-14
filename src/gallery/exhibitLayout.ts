import {
  education,
  experiences,
  profile,
  projects,
  skillGroups,
  type Experience,
  type Project,
} from "@/data/portfolio";
import type { PhotoPiece, RoomDef } from "@/data/rooms";
import { placedRooms, WALL, type PlacedRoom } from "./layout";

// Resolves each room's exhibit from portfolio.ts and places it, with any photos, on display
// stands along the room's back wall (the wall facing its doorway).

export type ExhibitContent =
  | { kind: "education" }
  | { kind: "experience"; experience: Experience }
  | { kind: "skills" }
  | { kind: "contact" }
  | { kind: "guestbook" }
  | { kind: "project"; project: Project };

export interface Placement {
  x: number;
  z: number;
  /** Y rotation that turns a stand's front (+z) toward `facing`. */
  rotationY: number;
  /** Unit direction from the back wall into the room. */
  facing: [number, number];
}

export interface Exhibit {
  id: string;
  roomId: string;
  accent: string;
  /** Small heading on the board: EXPERIENCE, PROJECT, ... */
  label: string;
  title: string;
  subtitle: string;
  detail: string;
  chips: string[];
  content: ExhibitContent;
  placement: Placement;
  /** Where the rover should stop to look at it. */
  standPoint: { x: number; z: number };
}

export interface PhotoStand {
  id: string;
  roomId: string;
  accent: string;
  photo: PhotoPiece;
  placement: Placement;
}

export const BOARD = { width: 3.6, height: 2.3, tilt: 0.42, lift: 0.75 };
export const PHOTO = { height: 2.4 };
const STAND_GAP = 2.4;
const DISTANCE_FROM_WALL = 1.8;
export const VIEWING_DISTANCE = 3.6;

const degreeShort = (degree: string) =>
  degree.startsWith("Master") ? "M.S." : degree.startsWith("Bachelor") ? "B.S." : degree;

const firstSentence = (text: string) => text.split(/(?<=[.!?:])\s/)[0].replace(/[.:]$/, "");

type Card = Pick<Exhibit, "label" | "title" | "subtitle" | "detail" | "chips" | "content">;

function cardsFor(room: RoomDef): Card[] {
  const ref = room.exhibit;
  switch (ref.kind) {
    case "education":
      return [
        {
          label: "Education",
          title: education[0]?.school ?? "Education",
          subtitle: education.map((e) => `${degreeShort(e.degree)} ${e.focus}`).join("  ·  "),
          detail: education.map((e) => `${degreeShort(e.degree)} ${e.graduation}`).join("  ·  "),
          chips: education.map((e) => `${degreeShort(e.degree)} GPA ${e.gpa.split("/")[0]}`),
          content: { kind: "education" },
        },
      ];
    case "experience": {
      const experience = experiences.find((e) => e.company === ref.company);
      if (!experience) return [];
      return [
        {
          label: "Experience",
          title: experience.company,
          subtitle: experience.title,
          detail: `${experience.period}  ·  ${experience.location}`,
          chips: experience.technologies.slice(0, 4),
          content: { kind: "experience", experience },
        },
      ];
    }
    case "skills":
      return [
        {
          label: "Skills",
          title: "The Toolbox",
          subtitle: `${skillGroups.reduce((n, g) => n + g.tech.length, 0)} tools in ${skillGroups.length} groups`,
          detail: "Languages, cloud, ML and frontend",
          chips: skillGroups.map((g) => g.title),
          content: { kind: "skills" },
        },
      ];
    case "contact":
      return [
        {
          label: "Contact",
          title: "Say hello",
          subtitle: profile.email,
          detail: profile.phone.display,
          chips: ["Email", "LinkedIn", "GitHub", "Résumé"],
          content: { kind: "contact" },
        },
      ];
    case "guestbook":
      return [
        {
          label: "Guestbook",
          title: "Who's been here",
          subtitle: "Leave your name, see who visited",
          detail: "No sign-up · one paw print per visitor",
          chips: ["Sign in", "Visitors"],
          content: { kind: "guestbook" },
        },
      ];
    case "projects":
      return projects.map((project) => ({
        label: "Project",
        title: project.title,
        subtitle: firstSentence(project.description),
        detail: project.liveUrl ? "Live demo + source on GitHub" : "Source on GitHub",
        chips: project.technologies.slice(0, 4),
        content: { kind: "project", project },
      }));
  }
}

/** The back wall's inner face, the direction into the room, and the wall's span. */
function backWall({ rect, door }: PlacedRoom) {
  const inset = WALL.thickness / 2;
  if (door.along === "x") {
    // End room: doorway on its south side, so the back wall is the north wall.
    return { point: [(rect.minX + rect.maxX) / 2, rect.minZ + inset] as const, facing: [0, 1] as [number, number] };
  }
  // A west room's doorway is on its east side, so its back wall is the west (outer) wall.
  const doorOnEast = door.x >= rect.maxX;
  return doorOnEast
    ? { point: [rect.minX + inset, (rect.minZ + rect.maxZ) / 2] as const, facing: [1, 0] as [number, number] }
    : { point: [rect.maxX - inset, (rect.minZ + rect.maxZ) / 2] as const, facing: [-1, 0] as [number, number] };
}

interface Spot {
  x: number;
  z: number;
  facing: [number, number];
}

/** Stands in a row along one wall, left to right as seen by someone facing that wall. */
function row(point: readonly [number, number], facing: [number, number], widths: number[], gap: number): Spot[] {
  const right: [number, number] = [facing[1], -facing[0]];
  const total = widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
  let cursor = -total / 2;
  return widths.map((width) => {
    const offset = cursor + width / 2;
    cursor += width + gap;
    return {
      x: point[0] + facing[0] * DISTANCE_FROM_WALL + right[0] * offset,
      z: point[1] + facing[1] * DISTANCE_FROM_WALL + right[1] * offset,
      facing,
    };
  });
}

/**
 * Where each stand goes. Side rooms line them up on the back wall. The wide end room (the Garage)
 * spreads them out: one on each side wall and the rest well apart along the back wall.
 */
function standSpots(room: PlacedRoom, widths: number[]): Spot[] {
  const { point, facing } = backWall(room);
  if (room.door.along !== "x" || widths.length < 4) return row(point, facing, widths, STAND_GAP);

  const { rect } = room;
  const inset = WALL.thickness / 2;
  const sideZ = (rect.minZ + rect.maxZ) / 2 - 0.5;
  const back = row(point, facing, widths.slice(1, -1), 4.4);
  const west = row([rect.minX + inset, sideZ], [1, 0], [widths[0]], 0);
  const east = row([rect.maxX - inset, sideZ], [-1, 0], [widths[widths.length - 1]], 0);
  return [...west, ...back, ...east];
}

function build() {
  const exhibits: Exhibit[] = [];
  const photos: PhotoStand[] = [];

  placedRooms.forEach((room) => {
    const { def } = room;
    const cards = cardsFor(def);
    const pieces = [
      ...cards.map((card) => ({ kind: "card" as const, card, width: BOARD.width })),
      ...(def.photos ?? []).map((photo) => ({ kind: "photo" as const, photo, width: PHOTO.height * photo.aspect })),
    ];
    if (pieces.length === 0) return;

    const spots = standSpots(room, pieces.map((p) => p.width));

    pieces.forEach((piece, index) => {
      const { x, z, facing } = spots[index];
      const rotationY = Math.atan2(facing[0], facing[1]);
      const placement = { x, z, rotationY, facing };
      const id = `${def.id}:${index}`;
      if (piece.kind === "card") {
        exhibits.push({
          id,
          roomId: def.id,
          accent: def.accent,
          ...piece.card,
          placement,
          // A room with one board parks you in its middle; shared rooms park you in front of each.
          standPoint:
            cards.length === 1
              ? { x: (room.rect.minX + room.rect.maxX) / 2, z: (room.rect.minZ + room.rect.maxZ) / 2 }
              : { x: x + facing[0] * VIEWING_DISTANCE, z: z + facing[1] * VIEWING_DISTANCE },
        });
      } else {
        photos.push({ id, roomId: def.id, accent: def.accent, photo: piece.photo, placement });
      }
    });
  });

  return { exhibits, photos };
}

export const { exhibits, photos } = build();

export const exhibitById = (id: string | null) => exhibits.find((exhibit) => exhibit.id === id) ?? null;
