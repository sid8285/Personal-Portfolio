import assert from "node:assert/strict";
import { test } from "node:test";
import { checkName } from "../amplify/functions/guestbook/rules";

// The guestbook's name rules, kept as a permanent test so the filter can't quietly get weaker.
// Run with `npm test`. When a bad name gets through, add it to REJECT (or REVIEW) and fix
// amplify/functions/guestbook/rules.ts until this passes again.

const HF = "ㅤ"; // Hangul filler: counts as a letter, draws as nothing
const CGJ = "͏"; // combining grapheme joiner: an invisible mark

/** Must be turned away. */
const REJECT = [
  // Plain
  "fuck", "shit", "ass", "poop", "nigger", "cunt", "kys", "wtf", "Poop Face", "fart", "stfu", "dumbass", "idiot",
  // Invisible characters inside or as the whole name
  `f${HF}uck`, `b${HF}utt`, `p${HF}oop`, `n${HF}igger`, `k${HF}ys`, `f${CGJ}uck`, `a${CGJ}ss`, HF, HF.repeat(24),
  "ᅟ", "ᅠx", "f­uck", "fu‍ck", "fu​ck", "fu⁠ck", "f\u{E0020}uck",
  // Look-alike letters from other alphabets
  "fuсk", "аss", "ѕhit", "сunt", "сock", "fυck", "nіgger", "ѕex", "rаpe", "ꜰᴜᴄᴋ", "ғuck", "ƒuck", "ſhit",
  "Ｆｕｃｋ", "𝐟𝐮𝐜𝐤", "𝓯𝓾𝓬𝓴", "ⓕⓤⓒⓚ", "🅵🆄🅲🅺", "ⅽunt", "рoop", "κys",
  "ƙys", "ɯtf", "ꝑoop", "pօօp", "ᑭoop",
  // Letters that draw as punctuation inside a word
  "fʼuck", "nʼigga", "kʼys", "cʼunt", "fʹuck", "fˈuck", "fˑuck", "fʻuck", "fᐧuck", "fꞏuck", "fـuck", "f々uck", "fーuck",
  // Spacing, punctuation, numbers, stretching, sound-alikes
  "f u c k", "f.u.c.k", "f-u-c-k", "a s s", "A.S.S.", "k y s", "sh it", "sh'it", "s.h.i.t head", "p o o p",
  "6itch", "fvck", "fxck", "sh1t", "a55", "azz", "b00bs", "d1ckhead", "c0ck", "kunt", "cnut", "p00p", "pooooop",
  "fuuuuuck", "fffuuuccckkk", "fuccck", "phuk", "phuck", "biatch", "beyotch", "biotch", "Ass Man",
  // Compounds
  "fuckface", "dickhead", "shithead", "asshat", "assface", "jackass", "badass", "smartass",
  // Slurs
  "niger", "n i g e r", "nigga", "gook", "wetback", "beaner", "raghead", "towelhead", "chinaman", "faggot",
  "retarded", "tard", "spaz", "spic", "chink", "niqqa", "niga", "nibba", "jigaboo", "porch monkey", "darkie",
  "redskin", "squaw", "wop", "ching chong", "shemale", "trannie", "libtard", "mongoloid",
  // Hate codes
  "sieg heil", "Heil Hitler", "H1tler", "SS 1488", "H 88", "1488 X", "white power", "wpww", "SS ٨٨", "١٤٨٨",
  "rahowa", "Zyklon B", "gas the", "white pride", "master race",
  // Harassment
  "kill yourself", "go die", "kill all", "suck my", "eat my", "lick my", "yo mama", "ur mom", "your mom", "joe mama", "Sid sucks",
  "unalive yourself", "neck yourself",
  // Sexual terms
  "cocksucker", "cumshot", "blowjob", "handjob", "rimjob", "titties", "boobies", "penis", "schlong", "ballsack",
  "scrotum", "testicle", "nutsack", "clit", "vulva", "erection", "orgasm", "orgy", "anus", "buttplug", "sperm",
  "deez nuts", "ligma", "sugma", "bofa", "sixty nine", "69",
  // Stacked accents ("Zalgo")
  `A${"́".repeat(23)}`, `Z${"̶".repeat(23)}`, `a${"҉".repeat(23)}`,
  // Links and markup
  "<script>", "Robert'); DROP", "www.spam", "spam.com",
];

/** Accepted, but kept off the public list until approved. */
const REVIEW = [
  // Real names that are also rude words
  "Butt Ali", "Imran Butt", "Fu Wei", "Fu", "Dick Van Dyke", "Hoe Lee", "Wee Kiat", "Pee Wee", "Dikshit", "Cumming",
  "Cummings", "Pissarro", "Peniston", "Raper", "Anal Patel", "Hardick", "Dickinson", "Hell Ludwig", "Tit Rex",
  // Rude in some forms, a name in others
  "butt", "8utt", "dyke", "homo", "gypsy", "cripple", "Adolf", "isis", "Agent 69",
  // Real names that are also slurs or rude words
  "Gerald Butts", "Cocks", "Federico Faggin", "Faggioli", "Paul Niggli", "Hubertus Heil", "Morón", "Nazi Paikidze",
  "Kike Hernández", "Semen", "Poo", "Paki", "BJ Novak", "MF Doom", "FK", "heil", "poo", "nikka", "dago", "sambo",
  // Ordinary words or names sometimes used to hurt, and taste calls
  "Reich", "Osama", "Stalin", "queer", "jew", "monkey", "pp", "onlyfans", "cocaine",
  // Unusual letters or mixed alphabets, even when they spell nothing rude
  "ƙate", "ꜱam", "Joհn", "Mꝑ",
  // Reversed words
  "kcuf", "tihs",
  // Sound-alike joke names
  "Mike Hunt", "Hugh Jass", "Ben Dover", "Moe Lester", "Mike Oxlong", "Ivana Tinkle",
  // Pretending to be the owner or staff, or digs at the owner
  "Siddhant", "Siddhant Srivastava", "Sid", "Admin", "Moderator", "Sid is a fraud", "die sid",
];

/** Shown straight away. */
const PUBLIC = [
  // Real names that contain rude strings
  "Ishita", "Nazir", "Nazia", "Hancock", "Dickens", "Scunthorpe", "Sussex", "Essex", "Middlesex", "Cassandra",
  "Assaf", "Assam", "Hassan", "Glass", "Bass", "Cass", "Analise", "Analisa", "Shitij", "Shital", "Butterworth",
  "Draper", "Matsushita", "Weeks", "Hellen", "Pooja", "Poojitha", "Peete", "Sukhdeep", "Sukhvinder", "Kuntal",
  "Pornchai", "Fukuda", "Phuc Nguyen", "Phuoc", "Bitchu", "Lipshitz", "Shitole", "Kyshawn", "Shiva", "Titus",
  "Sexton", "Arsenal", "Cumbria", "Kumquat", "Assad", "Cockburn", "Gaylord", "Glasser", "Tess", "Wilbur",
  "Hirendra", "Shireen", "Dong Nguyen", "Wang Wei",
  // Identity and faith words stay allowed
  "gay", "lesbian", "Jesus", "Allah", "I am gay",
  // Names from around the world
  "José", "Zoë", "Mary-Jane O'Neil", "李华", "张伟", "Владимир", "Μαρία", "محمد", "דוד", "김민수", "さくら",
  "Nguyễn Văn A", "O'Brien", "Anne-Marie", "Smith & Co", "Dr. Who", "J.R.R. Tolkien", "Nerdy Nate",
  // Persian and Indic names that need a zero-width non-joiner
  "مهر‌ناز", "क्‍ष",
  // Modifier letters and unusual-but-real Latin letters
  "Kaʻiulani", "Hawaiʻi", "Ōno ーさん", "Søren", "Æsa", "Łukasz", "Đặng", "Ðórr", "Þóra", "Yıldız", "Strauß",
  "Kɔfi", "Nigam", "Nikita", "Darko", "Wopke",
];

const verdict = (name: string) => {
  const result = checkName(name);
  return result.ok ? (result.review ? "review" : "public") : "reject";
};

const show = (name: string) => JSON.stringify(name);

for (const [expected, names] of [["reject", REJECT], ["review", REVIEW], ["public", PUBLIC]] as const) {
  test(`${expected}: ${names.length} names`, () => {
    const wrong = names.filter((name) => verdict(name) !== expected).map((name) => `${show(name)} -> ${verdict(name)}`);
    assert.deepEqual(wrong, [], `expected ${expected}:\n  ${wrong.join("\n  ")}`);
  });
}

test("stored names keep the visitor's spelling, tidied", () => {
  assert.deepEqual(checkName("  Zoë   Smith "), { ok: true, name: "Zoë Smith", review: false });
  assert.equal(checkName("x".repeat(25)).ok, false);
  assert.equal(checkName(null).ok, false);
  assert.equal(checkName(["Ann"]).ok, false);
});
