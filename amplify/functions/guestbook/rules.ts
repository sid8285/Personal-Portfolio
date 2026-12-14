// What counts as a guestbook name. Shared by the site (instant feedback) and the server (the check
// that actually counts), so both always agree. No dependencies: it runs in the browser and Lambda.

export const NAME_MAX = 24;

export type NameCheck = { ok: true; name: string; key: string } | { ok: false; message: string };

/**
 * Words a name can't contain, matched after folding case, accents and common letter swaps
 * (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s). The first list is matched anywhere in the name with
 * spaces and punctuation removed (so "f u c k" doesn't slip through).
 */
const BLOCKED_ANYWHERE = [
  "fuck", "bitch", "pussy", "whore", "slut", "bastard", "nigg", "fagg", "retard", "hitler", "porn",
  "penis", "vagina", "jizz", "dildo", "molest", "motherf",
];
// Whole words only: as substrings these would block real names (Ishita, Nazir, Hancock, Draper,
// Dickens, Analise, Scunthorpe...).
const BLOCKED_WORDS = [
  "shit", "shits", "shitty", "cunt", "dick", "dicks", "cock", "cocks", "ass", "arse", "asshole", "cum", "fag",
  "sex", "sexy", "nude", "nudes", "kkk", "hoe", "xxx", "anal", "spic", "chink", "tits", "boobs", "rape",
  "rapist", "nazi", "nazis", "wank", "wanker", "twat", "tranny", "kike", "pedo", "pedophile",
];

const SWAPS: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

const fold = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[013457@$!]/g, (c) => SWAPS[c] ?? c);

/** Tidies a name and checks it. `key` is a folded form used to spot the same name twice. */
export function checkName(raw: unknown): NameCheck {
  if (typeof raw !== "string") return { ok: false, message: "Type your name first." };
  const name = raw.normalize("NFKC").replace(/\s+/g, " ").trim();
  if (!name) return { ok: false, message: "Type your name first." };
  if ([...name].length > NAME_MAX) return { ok: false, message: `Keep it to ${NAME_MAX} characters.` };
  if (!/^[\p{L}\p{M}\p{N} .'’\-&]+$/u.test(name)) return { ok: false, message: "Letters, numbers, spaces and . ' - & only." };
  if (!/\p{L}/u.test(name)) return { ok: false, message: "Include at least one letter." };
  if (/(https?|www)|\.\s*(com|net|org|io|co|dev|app|xyz|ru|ly|gg)\b/i.test(name)) return { ok: false, message: "No links, just a name." };

  const folded = fold(name);
  const squashed = folded.replace(/[^\p{L}\p{N}]/gu, "");
  const words = folded.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const rude =
    BLOCKED_ANYWHERE.some((word) => squashed.includes(word)) || words.some((word) => BLOCKED_WORDS.includes(word));
  if (rude) return { ok: false, message: "Let's keep the park friendly. Try another name." };

  return { ok: true, name, key: squashed };
}
