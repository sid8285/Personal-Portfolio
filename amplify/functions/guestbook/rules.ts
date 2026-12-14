import { englishDataset, englishRecommendedTransformers, RegExpMatcher } from "obscenity";

// What counts as a guestbook name. Shared by the site (instant feedback) and the server (the check
// that actually counts), so both always agree. It runs in both the browser and Lambda.
//
// A name gets one of three answers:
//   - rejected: clearly rude (swearing, slurs, hate codes, harassment, potty words), hidden or
//     garbled characters, or a link. The visitor is asked for another name.
//   - review: could be rude, could be a real name (Butt, Fu, Dikshit, Cumming, Dick Van Dyke...),
//     or claims to be the site's owner or staff. It's saved but kept off the public list until
//     approved with `npm run guestbook:admin`. A short wait is better than telling a real person
//     their name isn't friendly.
//   - public: shown straight away.
// Anything that slips through can be hidden afterwards with the same admin script.
//
// Matching sees through the usual tricks: letters from other alphabets that look Latin (Cyrillic
// "р", Greek "κ", small caps "ᴜ"), number and symbol swaps (sh1t, 8utt), stretched letters
// (fuuuck), spacing and dots (f.u.c.k), letters that draw as punctuation (fʼuck), and reversed
// words (kcuf). A word that mixes Latin with another alphabet, or uses an unusual Latin letter
// (ƙ, ɯ), is held for review even when it matches nothing. The lists are tested in
// tests/guestbook-rules.test.ts: when something new gets through, add it there and here.

export const NAME_MAX = 24;

export type NameCheck = { ok: true; name: string; review: boolean } | { ok: false; message: string };

const FRIENDLY = "Let's keep the park friendly. Try another name.";

// --- Characters --------------------------------------------------------------------------------

// Invisible characters: zero-width spaces and joiners, soft hyphens, tag characters, variation
// selectors (Unicode's "default ignorable" and format characters), and the Hangul fillers, which
// count as letters but draw as nothing.
const INVISIBLE = /[\p{Default_Ignorable_Code_Point}\p{Cf}\p{Cc}ᅟᅠㅤﾠ]/u;
// Zero-width (non-)joiners are needed to spell some Persian and Indic names. Allowed only between
// two letters of a script that needs them.
const JOINER_OK = /(?<=[\p{L}\p{M}])[‌‍](?=\p{L})/gu;
const JOINER_SCRIPTS = /[\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}]/u;
const LATIN_LIKE = /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u;
/** More accent marks than this on one letter is "Zalgo" text, which spills over its neighbours. */
const MAX_MARKS = 3;

// Letters from other alphabets that pass for Latin ones, mapped to the letter they imitate. Only
// used for matching: Cyrillic and Greek names are welcome as they are.
const LOOKALIKES: Record<string, string> = {
  // Cyrillic
  а: "a", в: "b", е: "e", ё: "e", ѕ: "s", і: "i", ї: "i", ј: "j", к: "k", м: "m", н: "h", о: "o", р: "p",
  с: "c", т: "t", у: "y", х: "x", и: "u", ь: "b", г: "r", п: "n", ԁ: "d", ӏ: "l", ү: "y", һ: "h", ԛ: "q",
  ԝ: "w", ғ: "f", я: "r", л: "n", ц: "u", ш: "w", щ: "w",
  // Greek
  α: "a", β: "b", γ: "y", δ: "d", ε: "e", η: "n", ι: "i", κ: "k", μ: "u", ν: "v", ο: "o", ρ: "p", σ: "o",
  ς: "s", τ: "t", υ: "u", χ: "x", ω: "w",
  // Small capitals and other Latin look-alikes
  ᴀ: "a", ʙ: "b", ᴄ: "c", ᴅ: "d", ᴇ: "e", ꜰ: "f", ɢ: "g", ʜ: "h", ɪ: "i", ᴊ: "j", ᴋ: "k", ʟ: "l", ᴍ: "m",
  ɴ: "n", ᴏ: "o", ᴘ: "p", ʀ: "r", ꜱ: "s", ᴛ: "t", ᴜ: "u", ᴠ: "v", ᴡ: "w", ʏ: "y", ᴢ: "z", ƒ: "f", ſ: "s",
  ɡ: "g", ı: "i", ȷ: "j", ꓑ: "p", ꓐ: "b", ꓚ: "c", ꓓ: "d", ꓰ: "e", ꓝ: "f", ꓖ: "g", ꓧ: "h", ꓲ: "i", ꓗ: "k",
  ꓡ: "l", ꓟ: "m", ꓠ: "n", ꓳ: "o", ꓣ: "r", ꓢ: "s", ꓔ: "t", ꓴ: "u", ꓦ: "v", ꓪ: "w", ꓫ: "x", ꓬ: "y", ꓜ: "z",
  "ߋ": "o", "߀": "o",
  // Unusual Latin letters, Armenian and Canadian syllabics that pass for plain letters
  "ƙ": "k", "ɯ": "w", "ꝑ": "p", "ɑ": "a", "ɩ": "i", "ʋ": "u", "ɦ": "h", "ɱ": "m", "ɲ": "n", "ʂ": "s", "ʈ": "t",
  "ɗ": "d", "ɓ": "b", "ƈ": "c", "ɠ": "g", "ƥ": "p", "ʠ": "q", "ɽ": "r", "ȥ": "z", "ɛ": "e", "ɔ": "o",
  "օ": "o", "ս": "u", "ո": "n", "ց": "g", "հ": "h", "ᑭ": "p", "ᑯ": "d", "ᕼ": "h", "ᑕ": "c", "ᗪ": "d",
  "ᒪ": "l", "ᗰ": "m", "ᑎ": "n", "ᔕ": "s", "ᗷ": "b", "ᖴ": "f", "ᑌ": "u", "ᐯ": "v", "ᗯ": "w",
  // Number swaps
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "6": "b", "7": "t", "8": "b", "9": "g",
};

// Letters that draw as an apostrophe, a dot or a dash rather than a letter: Unicode's "modifier
// letters" (ʼ ʹ ˈ ˑ ʻ, the Arabic stretcher ـ, Japanese 々 and ー) and a few dot-like ones (ᐧ ꞏ).
// They're fine in a name (Hawaiʻi, Ōno ー), but ignored when matching, or "fʼuck" would get through.
const SILENT_LETTERS = /[\p{Lm}ᐧᐨꞏ]/gu;

/** Lower case, no accents, look-alikes mapped to plain Latin letters. */
function skeleton(text: string): string {
  let out = "";
  for (const char of text.normalize("NFKD").replace(/\p{M}/gu, "").replace(SILENT_LETTERS, "").toLowerCase()) {
    const code = char.codePointAt(0) ?? 0;
    // Enclosed letters 🄰-🅉, 🅐-🅩, 🅰-🆉 (Unicode normalisation leaves these alone).
    if (code >= 0x1f130 && code <= 0x1f149) out += String.fromCharCode(97 + code - 0x1f130);
    else if (code >= 0x1f150 && code <= 0x1f169) out += String.fromCharCode(97 + code - 0x1f150);
    else if (code >= 0x1f170 && code <= 0x1f189) out += String.fromCharCode(97 + code - 0x1f170);
    else out += LOOKALIKES[char] ?? char;
  }
  return out;
}

// Latin letters beyond plain a–z (once accents are removed) that real names use. Any other Latin
// letter (ƙ, ɯ, ꝑ, small capitals...) is more likely a disguise, so the name is held for review.
const NAME_LATIN = new Set([..."ßøæœłđðþıŋħɛɔəɖƒʒ"]);

/** Held for review: a word mixing Latin with another alphabet, or an unusual Latin letter. */
function looksDisguised(name: string): boolean {
  for (const word of name.replace(SILENT_LETTERS, "").split(/[^\p{L}\p{M}]+/u)) {
    const latin = /\p{Script=Latin}/u.test(word);
    if (latin && /(?![\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}])\p{L}/u.test(word)) return true;
    for (const char of word.match(/\p{Script=Latin}/gu) ?? []) {
      const base = char.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
      if (!/^[a-z]+$/.test(base) && !NAME_LATIN.has(base)) return true;
    }
  }
  return false;
}

/** Digits from any script as plain 0–9 (Arabic-Indic "٨٨" is still 88). */
function asciiDigits(text: string): string {
  return text.replace(/\p{Nd}/gu, (digit) => {
    // Unicode digits come in runs of ten, 0 to 9: count back to the start of the run.
    let code = digit.codePointAt(0) ?? 48;
    let value = 0;
    while (value < 9 && /\p{Nd}/u.test(String.fromCodePoint(code - 1))) {
      code -= 1;
      value += 1;
    }
    return String(value);
  });
}

// --- Word lists --------------------------------------------------------------------------------
// ROOTS match anywhere in the name once spaces and punctuation are removed, so they must never
// occur inside a real name (that's why "porn" isn't one: Pornchai; nor "fuk": Fukuda).
// WORDS match whole words only, or the whole name squashed together ("w t f"), so they can be
// ones hiding inside real names (Hancock, Scunthorpe, Cassandra, Bitchu).

const REJECT_ROOTS = [
  // Swearing and sexual terms
  "fuck", "phuck", "fvck", "fxck", "fcuk", "motherf", "cocksuck", "shithead", "shitface", "dickhead", "dickface",
  "asshat", "assface", "asshole", "jackass", "dumbass", "smartass", "fatass", "badass", "pussy", "whore", "jizz",
  "dildo", "blowjob", "handjob", "rimjob", "cumshot", "buttplug", "ballsack", "nutsack", "titties", "boobies",
  "molest", "pedophil", "schlong", "biatch", "biotch", "beyotch", "bastard", "deeznuts", "ligma", "sugma", "bofa",
  "poop", "booty", "shemale",
  // Slurs ("nigg" and "fagg" alone would catch Niggli and Faggin: those are held for review below)
  "nigger", "niggah", "nigguh", "niggur", "nigga", "niqqa", "niqqer", "faggot", "faggit", "fagget", "retard",
  "wetback", "raghead", "towelhead", "chinaman", "beaner", "jigaboo", "porchmonkey", "chingchong", "libtard",
  "mongoloid",
  // Hate
  "hitler", "siegheil", "whitepower", "whitepride", "masterrace", "wpww", "kkk", "rahowa", "zyklon", "gasthe",
  // Harassment
  "killyourself", "killurself", "unaliveyourself", "unaliveurself", "neckyourself", "neckurself", "gokill", "killall", "suckmy", "eatmy", "lickmy", "joemama", "yomama", "yourmom",
  "urmom", "yourmother",
];

const REJECT_WORDS = [
  // Swearing
  "shit", "shits", "shitty", "shite", "cunt", "kunt", "cnut", "cock", "ass", "azz", "arse", "fag",
  "bitch", "bitchy", "bitches", "slut", "sluts", "slutty", "fuk", "fuq", "phuk", "damn", "dammit", "goddamn",
  "crap", "crappy", "bollocks", "bugger", "prick", "twat", "wank", "wanker", "douche", "douchebag", "skank", "thot",
  // Sexual terms
  "porn", "porno", "cum", "sex", "sexy", "nude", "nudes", "xxx", "tits", "titty", "boob", "boobs", "penis", "vagina",
  "clit", "vulva", "scrotum", "testicle", "testicles", "erection", "orgasm", "orgy", "anus", "sperm",
  "horny", "boner", "milf", "dilf", "rape", "rapist", "pedo", "sixtynine",
  // Slurs
  "spic", "chink", "tranny", "trannie", "trannies", "gook", "tard", "spaz", "niger", "niga", "nigas", "nibba",
  "darkie", "darkies", "redskin", "redskins", "squaw", "wop", "wops",
  // Hate
  "nazis",
  // Harassment
  "kys", "kms", "godie",
  // Potty words and playground insults
  "poos", "poopy", "pooper", "peepee", "pees", "weewee", "butthole", "butthead", "buttface",
  "fart", "farts", "farty", "turd", "turds", "booger", "boogers", "snot", "barf", "puke", "vomit", "diarrhea",
  "diarrhoea", "toilet", "potty", "stinky", "smelly", "idiot", "stupid", "dumb", "loser", "ugly",
  "fatso", "fatty", "sucks", "sucker", "weirdo",
  // Chat abbreviations
  "wtf", "stfu", "gtfo", "fck", "fml", "lmfao", "omfg", "mofo", "smd", "gfy", "ffs", "wth",
  "nsfw", "dafuq",
];

/** Anywhere in the name, held for review: sound-alike joke names, and digs at the site's owner. */
const REVIEW_ROOTS = [
  "mikehunt", "hughjass", "bendover", "hugginkiss", "seymourbutz", "mikeoxlong", "mikelitoris", "philmccracken",
  "hughgrection", "anitabath", "alcoholic", "moelester", "ivanatinkle", "waynekerr", "harrybalz", "harryballs",
  "jackmehoff", "dixnormous", "godie", "diesid", "suck", "fraud", "scam", "fake",
  // Inside real surnames (Niggli, Faggin, Faggioli), but rude everywhere else
  "nigg", "fagg", "onlyfans",
];

/** Whole words held for review: rude in English but also real names, or the owner's name and titles. */
const REVIEW_WORDS = [
  // Real names that are also rude words
  "butt", "fu", "dick", "dicks", "dyke", "hoe", "hoes", "wee", "pee", "anal", "hell", "piss", "pissed", "tit",
  "homo", "gypsy", "negro", "coon", "cripple", "jerk", "adolf", "isis", "sob", "pos", "af", "die",
  "butts", "cocks", "heil", "moron", "nazi", "kike", "semen", "poo", "paki", "nikka", "sambo", "dago",
  // Initials that are also abbreviations (BJ Novak, MF Doom)
  "bj", "mf", "fk", "pp",
  // Ordinary words or names that are sometimes used to hurt
  "reich", "osama", "stalin", "queer", "jew", "jews", "monkey", "cocaine",
  // The site's owner and staff titles
  "sid", "siddhant", "srivastava", "admin", "administrator", "moderator", "mod", "mods", "owner", "official",
  "staff", "support", "webmaster", "root",
];

// Hate-code numbers, checked on the name as typed (the number swaps above would turn 88 into "bb").
const HATE_NUMBERS = /1\s*4\s*8\s*8|(^|[^\p{N}])(h|ss)?\s*8\s*8([^\p{N}]|$)/iu;

// The obscenity library (MIT, github.com/jo3-l/obscenity): a maintained English profanity list.
// It also matches inside real surnames (Cumming, Pissarro, Peniston, Dikshit), so its hits are
// held for review rather than rejected.
const dataset = englishDataset.build();
const matcher = new RegExpMatcher({
  ...dataset,
  ...englishRecommendedTransformers,
  whitelistedTerms: [...(dataset.whitelistedTerms ?? []), "analise", "analisa", "shitij", "shital", "shitanshu", "kuntal", "pornchai", "fukuda", "fukushima", "fukui", "bitchu", "shitole"],
});

/** Spellings to try: as typed, stretched letters squeezed ("fuuuck"), sound-alike swaps ("phuck"). */
function variants(text: string): string[] {
  const out = new Set<string>();
  for (const base of [text, text.replace(/(\p{L})\1{2,}/gu, "$1$1"), text.replace(/(\p{L})\1+/gu, "$1")]) {
    out.add(base);
    out.add(base.replace(/ph/g, "f").replace(/ck/g, "k").replace(/z/g, "s").replace(/v/g, "u"));
  }
  return [...out];
}

function judge(name: string): "reject" | "review" | "public" {
  const digits = asciiDigits(name);
  if (HATE_NUMBERS.test(digits)) return "reject";
  let review = /(^|[^\p{N}])69([^\p{N}]|$)/u.test(digits) || matcher.hasMatch(name) || looksDisguised(name);
  for (const form of variants(skeleton(name))) {
    const words = form.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const squashed = words.join("");
    const reversed = [...squashed].reverse().join("");
    const hasWord = (list: string[]) => words.some((word) => list.includes(word)) || list.includes(squashed);
    if (REJECT_ROOTS.some((root) => squashed.includes(root)) || hasWord(REJECT_WORDS)) return "reject";
    if (
      REJECT_ROOTS.some((root) => reversed.includes(root)) ||
      REJECT_WORDS.some((word) => word.length >= 4 && reversed === word) ||
      REVIEW_ROOTS.some((root) => squashed.includes(root)) ||
      hasWord(REVIEW_WORDS) ||
      matcher.hasMatch(form)
    ) {
      review = true;
    }
  }
  return review ? "review" : "public";
}

function hasHiddenCharacters(name: string): boolean {
  const joinersOk = JOINER_SCRIPTS.test(name) && !LATIN_LIKE.test(name);
  return INVISIBLE.test(joinersOk ? name.replace(JOINER_OK, "") : name);
}

/** Tidies a name and checks it. */
export function checkName(raw: unknown): NameCheck {
  if (typeof raw !== "string") return { ok: false, message: "Type your name first." };
  const name = raw.normalize("NFKC").replace(/[ \t\r\n]+/g, " ").trim();
  if (!name) return { ok: false, message: "Type your name first." };
  if (hasHiddenCharacters(name)) return { ok: false, message: "That name has hidden characters in it. Try typing it again." };
  if ([...name].length > NAME_MAX) return { ok: false, message: `Keep it to ${NAME_MAX} characters.` };
  if (!/^[\p{L}\p{M}\p{N} .'’\-&‌‍]+$/u.test(name)) return { ok: false, message: "Letters, numbers, spaces and . ' - & only." };
  if (!/\p{L}/u.test(name)) return { ok: false, message: "Include at least one letter." };
  if (new RegExp(`\\p{M}{${MAX_MARKS + 1},}`, "u").test(name.normalize("NFD"))) {
    return { ok: false, message: "Too many accents stacked on one letter." };
  }
  if (/(https?|www)|\.\s*(com|net|org|io|co|dev|app|xyz|ru|ly|gg)\b/i.test(name)) return { ok: false, message: "No links, just a name." };

  const verdict = judge(name);
  if (verdict === "reject") return { ok: false, message: FRIENDLY };
  return { ok: true, name, review: verdict === "review" };
}
