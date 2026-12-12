// Background music for the gallery. Leave `music` as null to use the built-in soft synth pad
// (a different note per room). To use your own track:
//   1. Put the file in public/audio/, e.g. public/audio/gallery-theme.mp3 (mp3 or ogg, ideally
//      under ~3 MB; it streams, so it doesn't slow the first load).
//   2. Set `src` to its path below. Add `credit` if the licence asks for attribution (CC BY does);
//      it is shown in small print on the title page.
//
// export const music: Music | null = {
//   src: "/audio/gallery-theme.mp3",
//   credit: "“Song Title” by Artist (CC BY 4.0)",
// };

export type Music = {
  src: string;
  /** Attribution line, shown on the title page. */
  credit?: string;
  /** Where the credit links to (the licence). */
  creditLink?: string;
  /** 0–1; the track sits under the room cues and barks. Default 0.35. */
  volume?: number;
};

export const music: Music | null = {
  src: "/audio/space-jazz.mp3",
  credit: "“Space Jazz” by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0",
  creditLink: "https://creativecommons.org/licenses/by/4.0/",
};
