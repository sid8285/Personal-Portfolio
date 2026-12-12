import { profile } from "@/data/portfolio";
import { placedRooms } from "./layout";
import { roomFrame } from "./props/parts";

// Things you drive up to that do something straight away (open a link) instead of opening an
// exhibit panel. They share the "near" prompt and the E key with exhibits, and win when both are
// in range.

export type InteractableKind = "github" | "email" | "resume";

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

function build(): Interactable[] {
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

export const interactables = build();

export const interactableById = (id: string | null) => interactables.find((item) => item.id === id) ?? null;
