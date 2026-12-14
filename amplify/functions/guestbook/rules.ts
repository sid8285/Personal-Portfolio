// What counts as a guestbook name. Shared by the site (instant feedback) and the server (the check
// that actually counts), so both always agree. It runs in both the browser and Lambda.

export const NAME_MAX = 24;

export type NameCheck = { ok: true; name: string; key: string } | { ok: false; message: string };

import { englishDataset, englishRecommendedTransformers, RegExpMatcher } from "obscenity";

// Two layers:
//  1. `obscenity` (MIT, github.com/jo3-l/obscenity): a maintained English profanity list with
//     matching that sees through l33tspeak, repeated letters, spacing and look-alike characters,
//     and an allow-list so names that merely contain a rude string (Scunthorpe) get through.
//  2. Our own lists, checked after folding case, accents and common letter swaps: milder words a
//     game filter might allow but a portfolio shouldn't (poop, butt...), chat abbreviations
//     (wtf, stfu, kys...), and a few extra slurs and terms.
const dataset = englishDataset.build();
const matcher = new RegExpMatcher({
  ...dataset,
  ...englishRecommendedTransformers,
  // Real names the library would otherwise catch.
  whitelistedTerms: [...(dataset.whitelistedTerms ?? []), "analise", "analisa", "shitij", "shital", "shitanshu"],
});

/** Matched anywhere, even inside other words or with spaces between letters. */
const BLOCKED_ANYWHERE = [
  "fuck", "bitch", "pussy", "whore", "slut", "bastard", "nigg", "fagg", "retard", "hitler", "porn",
  "penis", "vagina", "jizz", "dildo", "molest", "motherf", "poop", "phuck", "booty",
];
// Whole words only (or the whole name): as substrings these would block real names (Ishita,
// Nazir, Hancock, Draper, Dickens, Analise, Butterworth...).
const BLOCKED_WORDS = [
  // Swearing and slurs.
  "shit", "shits", "shitty", "cunt", "dick", "dicks", "cock", "cocks", "ass", "arse", "asshole", "cum", "fag",
  "sex", "sexy", "nude", "nudes", "kkk", "hoe", "hoes", "xxx", "anal", "spic", "chink", "tits", "titty", "boob",
  "boobs", "rape", "rapist", "nazi", "nazis", "wank", "wanker", "twat", "tranny", "kike", "pedo", "pedophile",
  "damn", "dammit", "goddamn", "hell", "piss", "pissed", "crap", "crappy", "bollocks", "bugger", "prick", "douche",
  "douchebag", "skank", "thot", "milf", "dilf", "horny", "boner", "slutty",
  // Potty words and playground insults.
  "poo", "poos", "poopy", "pooper", "pee", "peepee", "pees", "wee", "weewee", "butt", "butts", "butthole",
  "butthead", "buttface", "fart", "farts", "farty", "turd", "turds", "booger", "boogers", "snot", "barf", "puke",
  "vomit", "diarrhea", "diarrhoea", "toilet", "potty", "stinky", "smelly", "idiot", "stupid", "dumb", "dumbass",
  "moron", "loser", "ugly", "fatso", "fatty", "sucks", "suck", "sucker", "noob", "nerd", "dork", "weirdo", "jerk",
  // Chat abbreviations.
  "wtf", "stfu", "gtfo", "kys", "fu", "fk", "fck", "fcuk", "fuk", "fuq", "fml", "lmfao", "omfg", "af", "mf", "mofo",
  "smd", "gfy", "ffs", "wth", "bj", "nsfw", "pos", "sob", "dafuq",
];

const SWAPS: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

const fold = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[013457@$!]/g, (c) => SWAPS[c] ?? c);

/** Stretched words ("pooooop", "fuuuck"): squeeze runs of 3+ letters to two and to one. */
const squeezes = (text: string) => [text, text.replace(/(\p{L})\1{2,}/gu, "$1$1"), text.replace(/(\p{L})\1{2,}/gu, "$1")];

function isRude(name: string): boolean {
  if (matcher.hasMatch(name)) return true;
  return squeezes(fold(name)).some((folded) => {
    const squashed = folded.replace(/[^\p{L}\p{N}]/gu, "");
    const words = folded.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    return (
      BLOCKED_ANYWHERE.some((word) => squashed.includes(word)) ||
      words.some((word) => BLOCKED_WORDS.includes(word)) ||
      // "w t f", "p.o.o", "S T F U": the whole name spelled out.
      BLOCKED_WORDS.includes(squashed)
    );
  });
}

/** Tidies a name and checks it. `key` is a folded form used to spot the same name twice. */
export function checkName(raw: unknown): NameCheck {
  if (typeof raw !== "string") return { ok: false, message: "Type your name first." };
  const name = raw.normalize("NFKC").replace(/\s+/g, " ").trim();
  if (!name) return { ok: false, message: "Type your name first." };
  if ([...name].length > NAME_MAX) return { ok: false, message: `Keep it to ${NAME_MAX} characters.` };
  if (!/^[\p{L}\p{M}\p{N} .'’\-&]+$/u.test(name)) return { ok: false, message: "Letters, numbers, spaces and . ' - & only." };
  if (!/\p{L}/u.test(name)) return { ok: false, message: "Include at least one letter." };
  if (/(https?|www)|\.\s*(com|net|org|io|co|dev|app|xyz|ru|ly|gg)\b/i.test(name)) return { ok: false, message: "No links, just a name." };

  if (isRude(name)) return { ok: false, message: "Let's keep the park friendly. Try another name." };

  return { ok: true, name, key: fold(name).replace(/[^\p{L}\p{N}]/gu, "") };
}
