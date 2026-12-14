// The gallery's rooms, in visiting order. Room numbers ("Room 3 of 8") follow this order, and so
// does Tab's auto-drive to the next unvisited room.
//
// Rooms open off the sides of the Main Hall, alternating west and east from the Lobby outward;
// a room with `placement: "end"` sits across the far end of the hall instead. Add a job to
// portfolio.ts and a room here, and layout.ts, the exhibits and both maps update automatically.

/** What a room exhibits; the content itself comes from portfolio.ts. */
export type ExhibitRef =
  | { kind: "education" }
  | { kind: "experience"; company: string }
  | { kind: "skills" }
  | { kind: "contact" }
  /** The Dog Park's visitor board: sign the guestbook, see who's been. */
  | { kind: "guestbook" }
  /** One exhibit per project. */
  | { kind: "projects" };

/** One of your own photos, shown on its own stand next to the room's exhibits. */
export interface PhotoPiece {
  src: string;
  caption: string;
  /** Width / height of the image. */
  aspect: number;
}

export interface RoomDef {
  id: string;
  name: string;
  /** What the room exhibits, shown under its name on the room card and full map. */
  subtitle: string;
  placement?: "side" | "end";
  exhibit: ExhibitRef;
  photos?: PhotoPiece[];
  /** How far the chase camera pulls back in this room (1 = normal). Big rooms see more. */
  cameraZoom?: number;
  /** Floor colour (light) and accent colour (door frame, exhibit boards, map highlight). */
  floor: string;
  accent: string;
}

export const rooms: RoomDef[] = [
  {
    id: "graduation-hall",
    name: "Graduation Hall",
    subtitle: "Education · Georgia Tech",
    exhibit: { kind: "education" },
    photos: [{ src: "/photos/grad-gown.jpg", caption: "Georgia Tech · B.S. Computer Science", aspect: 2 / 3 }],
    floor: "#E2D8F5",
    accent: "#7B61C9",
  },
  {
    id: "checkout-floor",
    name: "Checkout Floor",
    subtitle: "Software Engineer Intern · NCR Voyix",
    exhibit: { kind: "experience", company: "NCR Voyix" },
    photos: [{ src: "/photos/ncr-expo.jpg", caption: "NCR Voyix intern expo · Edge Agent", aspect: 4 / 3 }],
    floor: "#DCEFCF",
    accent: "#4C9F45",
  },
  {
    id: "vision-lab",
    name: "Vision Lab",
    subtitle: "Research Assistant · Georgia Tech",
    exhibit: { kind: "experience", company: "Georgia Institute of Technology" },
    floor: "#CDEFE6",
    accent: "#22A58D",
  },
  {
    id: "document-vault",
    name: "Document Vault",
    subtitle: "Software Engineer Intern · Centene",
    exhibit: { kind: "experience", company: "Centene Corporation" },
    floor: "#D3E2F6",
    accent: "#3D7BD9",
  },
  {
    id: "cleanup-depot",
    name: "Cleanup Depot",
    subtitle: "Software Engineer Intern · World Wide Technology",
    exhibit: { kind: "experience", company: "World Wide Technology" },
    floor: "#EEDFCB",
    accent: "#B8732F",
  },
  {
    id: "workshop",
    name: "Workshop",
    subtitle: "Skills",
    exhibit: { kind: "skills" },
    floor: "#F6E6BF",
    accent: "#D99A1E",
  },
  {
    id: "mailroom",
    name: "Mailroom",
    subtitle: "Contact",
    exhibit: { kind: "contact" },
    floor: "#F7D6DE",
    accent: "#D9577A",
  },
  {
    id: "dog-park",
    name: "Dog Park",
    subtitle: "Guestbook · leave your paw print",
    exhibit: { kind: "guestbook" },
    floor: "#BFE3A0",
    accent: "#2E9BD6",
  },
  {
    id: "garage",
    name: "The Garage",
    subtitle: "Projects",
    placement: "end",
    exhibit: { kind: "projects" },
    cameraZoom: 1.6,
    floor: "#DADCE3",
    accent: "#FF8A3D",
  },
];

/** Parts of the Main Hall that aren't rooms but still get a name on the room card. */
export const zones = {
  lobby: { id: "lobby", name: "Lobby", subtitle: "Main Hall · start here", floor: "#F3EBDD", accent: "#FF8A3D" },
  mainHall: { id: "main-hall", name: "Main Hall", subtitle: "Rooms open off both sides", floor: "#F3EBDD", accent: "#3A4060" },
} as const;

/**
 * Your photos on framed posters in the Main Hall. Drop the image in public/photos/ and set `src`
 * (and `aspect`, width / height). Until then the frame shows a "photo coming soon" placeholder.
 */
export const hallPhotos: { src?: string; aspect?: number; caption: string }[] = [
  { src: "/photos/hall-ski.jpg", aspect: 3 / 4, caption: "On the slopes" },
  { src: "/photos/hall-cliff.jpg", aspect: 3 / 4, caption: "Out on the coast" },
  { src: "/photos/hall-summit.jpg", aspect: 3 / 4, caption: "Top of the trail" },
];
