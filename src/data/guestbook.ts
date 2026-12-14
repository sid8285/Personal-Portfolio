import { create } from "zustand";
import { checkName, NAME_MAX } from "../../amplify/functions/guestbook/rules";

// The Dog Park guestbook: visitors leave their name (no accounts, no messages, no photos) and can
// see who else has been. The server (amplify/functions/guestbook) does the real spam checks; this
// side just remembers that this browser has signed, so the form turns into "you're in the book".
//
// Where the server lives: VITE_GUESTBOOK_URL if set (e.g. a local test server), otherwise the
// address Amplify writes to amplify_outputs.json when it deploys the backend. With neither, the
// guestbook shows as "opening soon".

export { NAME_MAX };

export interface GuestbookEntry {
  name: string;
  /** ISO date-time it was signed. */
  at: string;
  /** Only on this browser's own entry: saved, but waiting for a look before it's shown to everyone. */
  pending?: boolean;
}

interface Outputs {
  custom?: { guestbookUrl?: string };
}

const outputs = Object.values(import.meta.glob<Outputs>("../../amplify_outputs.json", { eager: true, import: "default" }))[0];
export const GUESTBOOK_URL: string | null = import.meta.env.VITE_GUESTBOOK_URL || outputs?.custom?.guestbookUrl || null;

const VISITOR_KEY = "sid-portfolio:visitor-id";
const SIGNED_KEY = "sid-portfolio:guestbook-signed";

/** 32 random hex characters. (crypto.randomUUID only exists on https pages; this works on any.) */
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

/** A random id for this browser. Not a fingerprint: clearing site data gives a new one. */
function visitorId(): string {
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = randomId();
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return randomId();
  }
}

function readSigned(): GuestbookEntry | null {
  try {
    const raw = window.localStorage.getItem(SIGNED_KEY);
    return raw ? (JSON.parse(raw) as GuestbookEntry) : null;
  } catch {
    return null;
  }
}

function rememberSigned(entry: GuestbookEntry) {
  try {
    window.localStorage.setItem(SIGNED_KEY, JSON.stringify(entry));
  } catch {
    // Not remembered locally; the server still knows this browser's id.
  }
}

type Status = "idle" | "loading" | "ready" | "offline";

interface GuestbookState {
  status: Status;
  entries: GuestbookEntry[];
  /** This browser's own entry, once signed. */
  mine: GuestbookEntry | null;
  load: () => Promise<void>;
  /** Resolves to an error message, or null when signed. */
  sign: (name: string, extras: { trap: string; openedAt: number }) => Promise<string | null>;
}

export const useGuestbook = create<GuestbookState>((set, get) => ({
  status: GUESTBOOK_URL ? "idle" : "offline",
  entries: [],
  mine: readSigned(),

  load: async () => {
    if (!GUESTBOOK_URL || get().status === "loading") return;
    set({ status: "loading" });
    try {
      const response = await fetch(GUESTBOOK_URL, { headers: { accept: "application/json" } });
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as { entries: GuestbookEntry[] };
      const entries = data.entries ?? [];
      // This browser's held entry has been approved if it's on the public list now.
      const { mine } = get();
      if (mine?.pending && entries.some((e) => e.name === mine.name && e.at === mine.at)) {
        const approved = { name: mine.name, at: mine.at };
        rememberSigned(approved);
        set({ mine: approved });
      }
      set({ status: "ready", entries });
    } catch {
      set({ status: "offline" });
    }
  },

  sign: async (raw, { trap, openedAt }) => {
    if (!GUESTBOOK_URL) return "The guestbook isn't open yet.";
    const checked = checkName(raw);
    if ("message" in checked) return checked.message;
    try {
      const response = await fetch(GUESTBOOK_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: checked.name, visitorId: visitorId(), trap, elapsedMs: Date.now() - openedAt }),
      });
      const data = (await response.json().catch(() => ({}))) as { entry?: GuestbookEntry; message?: string };
      if (response.status === 409 && data.entry) {
        // Already signed from this browser (maybe before site data was kept): show that entry.
        rememberSigned(data.entry);
        set({ mine: data.entry });
        return null;
      }
      if (!response.ok || !data.entry) return data.message ?? "Couldn't sign just now. Try again in a bit.";
      const entry = data.entry;
      rememberSigned(entry);
      set((state) => ({
        mine: entry,
        // Held entries stay off the list, even this browser's own.
        entries: entry.pending ? state.entries : [entry, ...state.entries.filter((e) => e.at !== entry.at || e.name !== entry.name)],
      }));
      return null;
    } catch {
      return "Couldn't reach the guestbook. Check your connection and try again.";
    }
  },
}));
