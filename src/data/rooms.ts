// The gallery's rooms, in visiting order. Room numbers ("Room 3 of 7") follow this order.
//
// Rooms open off the sides of the Main Hall, alternating west and east from the Lobby outward;
// a room with `placement: "end"` sits across the far end of the hall instead. Add a job and it
// gets the next side room; layout.ts and both maps update from this list automatically.

export interface RoomDef {
  id: string;
  name: string;
  /** What the room exhibits, shown under its name on the room card and full map. */
  subtitle: string;
  placement?: "side" | "end";
  /** Floor colour (light) and accent colour (door frame, map highlight). */
  floor: string;
  accent: string;
}

export const rooms: RoomDef[] = [
  {
    id: "graduation-hall",
    name: "Graduation Hall",
    subtitle: "Education · Georgia Tech",
    floor: "#E2D8F5",
    accent: "#7B61C9",
  },
  {
    id: "vision-lab",
    name: "Vision Lab",
    subtitle: "Research Assistant · Georgia Tech",
    floor: "#CDEFE6",
    accent: "#22A58D",
  },
  {
    id: "checkout-floor",
    name: "Checkout Floor",
    subtitle: "Software Engineer Intern · NCR Voyix",
    floor: "#DCEFCF",
    accent: "#4C9F45",
  },
  {
    id: "document-vault",
    name: "Document Vault",
    subtitle: "Software Engineer Intern · Centene",
    floor: "#D3E2F6",
    accent: "#3D7BD9",
  },
  {
    id: "workshop",
    name: "Workshop",
    subtitle: "Skills",
    floor: "#F6E6BF",
    accent: "#D99A1E",
  },
  {
    id: "mailroom",
    name: "Mailroom",
    subtitle: "Contact",
    floor: "#F7D6DE",
    accent: "#D9577A",
  },
  {
    id: "garage",
    name: "The Garage",
    subtitle: "Projects",
    placement: "end",
    floor: "#DADCE3",
    accent: "#FF8A3D",
  },
];

/** Parts of the Main Hall that aren't rooms but still get a name on the room card. */
export const zones = {
  lobby: { id: "lobby", name: "Lobby", subtitle: "Main Hall · start here", floor: "#F3EBDD", accent: "#FF8A3D" },
  mainHall: { id: "main-hall", name: "Main Hall", subtitle: "Rooms open off both sides", floor: "#F3EBDD", accent: "#3A4060" },
} as const;
