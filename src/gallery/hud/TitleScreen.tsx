import type { CSSProperties, ReactNode } from "react";
import { music } from "@/data/music";
import { isTouchDevice } from "../player/touchInput";

// The title page: a crumpled sketchbook page with a cutout of me saying hello, and two ways in:
// the simple (classic) site or the interactive 3D gallery.

interface TitleScreenProps {
  /** True once the 3D world's code has downloaded. */
  ready: boolean;
  /** The 3D part couldn't be downloaded. */
  failed?: boolean;
  onStart: () => void;
  onClassic: () => void;
}

const INK = "#2B2A33";
const PAPER = "#F6F0E2";

/** Hand-drawn looking border: uneven corner radii. */
const sketchyBorder: CSSProperties = { borderRadius: "255px 18px 225px 18px / 18px 225px 18px 255px" };

/** Paper creases: fractal noise lit from the side, laid over the page. */
const Crumple = () => (
  <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.7] mix-blend-multiply" aria-hidden="true">
    <filter id="crumple">
      <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="5" seed="7" />
      <feDiffuseLighting lightingColor="#FFFFFF" surfaceScale="5">
        <feDistantLight azimuth="45" elevation="42" />
      </feDiffuseLighting>
    </filter>
    <rect width="100%" height="100%" filter="url(#crumple)" />
  </svg>
);

/** Spiral binding along the top edge of the sketchbook. */
const Spiral = () => (
  <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center gap-[2.2vw] overflow-hidden px-6" aria-hidden="true">
    {Array.from({ length: 34 }, (_, i) => (
      <div key={i} className="flex flex-col items-center">
        <div className="h-5 w-2.5 rounded-b-full border-2 border-t-0 border-[#6B6A73] bg-transparent" />
        <div className="-mt-1 h-2.5 w-2.5 rounded-full bg-[#3A3942]" />
      </div>
    ))}
  </div>
);

const SpeechBubble = ({ children }: { children: ReactNode }) => (
  <div className="relative w-[min(60vw,340px)] -rotate-2">
    <svg viewBox="0 0 340 150" className="w-full" aria-hidden="true">
      <path
        d="M24 18 C 90 8, 250 6, 318 20 C 334 40, 334 92, 318 108 C 250 118, 170 116, 132 114 L 96 146 L 102 112 C 70 112, 34 112, 22 104 C 8 84, 8 38, 24 18 Z"
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M30 24 C 100 16, 240 14, 310 26" fill="none" stroke={INK} strokeWidth="1.2" opacity="0.35" />
    </svg>
    {/* Centred in the bubble's body (y 18–114 of the 150-unit drawing), not counting the tail. */}
    <p className="absolute inset-x-[7%] top-[12%] flex h-[64%] items-center justify-center text-center font-sketch text-[clamp(22px,3.4vw,44px)] font-bold leading-none text-[#2B2A33]">
      {children}
    </p>
  </div>
);

/** A strip of masking tape. */
const Tape = ({ className }: { className: string }) => (
  <div className={`absolute h-7 w-24 bg-[#F3E3A6]/80 shadow-sm ${className}`} style={{ clipPath: "polygon(3% 8%, 100% 0, 97% 92%, 0 100%)" }} aria-hidden="true" />
);

// The bubble floats up and to the right of the head, its tail (28% along it) pointing down at
// the head (45% across the photo). The white sticker edge runs right round, waist cut included.

const Cutout = () => (
  <div className="relative mt-[min(16vh,120px)] inline-block lg:mt-[min(20vh,170px)]">
    <div className="absolute bottom-[calc(100%+0.4rem)] z-10" style={{ left: "calc(62% - min(16.8vw, 95px))" }}>
      <SpeechBubble>Welcome to my portfolio!</SpeechBubble>
    </div>
    <img
      src="/photos/sid-cutout.png"
      alt="Siddhant in a suit, smiling"
      className="relative block h-[min(28vh,440px)] w-auto -rotate-2 lg:h-[min(50vh,440px)]"
      style={{
        filter:
          "drop-shadow(4px 0 0 #fff) drop-shadow(-4px 0 0 #fff) drop-shadow(0 4px 0 #fff) drop-shadow(0 -4px 0 #fff) drop-shadow(5px 8px 6px rgba(40,30,20,0.22))",
      }}
    />
  </div>
);

const PageDoodle = () => (
  <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
    <path d="M14 6 L42 6 L52 16 L52 58 L14 58 Z" fill="#FFFFFF" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M42 6 L42 16 L52 16" fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    {[26, 34, 42, 50].map((y) => (
      <path key={y} d={`M21 ${y} C 28 ${y - 1}, 36 ${y + 1}, 45 ${y}`} stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    ))}
  </svg>
);

const PuppyDoodle = () => (
  <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
    <path d="M14 14 L22 8 L24 20 Z" fill="#43464C" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M50 14 L42 8 L40 20 Z" fill="#43464C" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M14 16 C 24 12, 40 12, 50 16 L 50 38 C 40 40, 24 40, 14 38 Z" fill="#6F7378" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M19 22 L28 24 M45 22 L36 24" stroke="#E4E2DC" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="25" cy="28" r="2.4" fill={INK} />
    <circle cx="39" cy="28" r="2.4" fill={INK} />
    <path d="M18 36 C 22 52, 42 52, 46 36 C 40 40, 24 40, 18 36 Z" fill="#E4E2DC" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
    <ellipse cx="32" cy="35" rx="4" ry="3" fill={INK} />
  </svg>
);

const Choice = ({
  title,
  blurb,
  note,
  doodle,
  tilt,
  accent,
  disabled,
  onClick,
}: {
  title: string;
  blurb: string;
  note: string;
  doodle: ReactNode;
  tilt: string;
  accent: string;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`group relative flex w-full items-center gap-4 border-[3px] border-[#2B2A33] bg-white/90 px-5 py-4 text-left shadow-[4px_5px_0_rgba(43,42,51,0.85)] transition-transform ${tilt} enabled:hover:-translate-y-1 enabled:hover:rotate-0 disabled:cursor-wait disabled:opacity-70`}
    style={sketchyBorder}
  >
    <span className="shrink-0 rounded-full p-1" style={{ background: accent }}>
      {doodle}
    </span>
    <span className="flex flex-col">
      <span className="font-sketch text-[clamp(28px,2.6vw,36px)] font-bold leading-none text-[#2B2A33]">{title}</span>
      <span className="font-hand text-[clamp(17px,1.3vw,20px)] leading-snug text-[#4A4954]">{blurb}</span>
      <span className="font-hand text-[15px] text-[#8A6A3A]">{note}</span>
    </span>
    <span className="ml-auto font-sketch text-4xl text-[#2B2A33] transition-transform group-enabled:group-hover:translate-x-1" aria-hidden="true">
      →
    </span>
  </button>
);

const TitleScreen = ({ ready, failed, onStart, onClassic }: TitleScreenProps) => (
  <main className="relative flex min-h-screen flex-col overflow-hidden text-[#2B2A33]" style={{ background: PAPER }}>
    <Crumple />
    <Spiral />
    {/* Faint ruled lines and a margin, like a notebook page. */}
    <div
      className="pointer-events-none absolute inset-0 opacity-40"
      style={{
        backgroundImage:
          "linear-gradient(to right, transparent 7.5%, rgba(217,87,122,0.45) 7.5%, rgba(217,87,122,0.45) calc(7.5% + 2px), transparent calc(7.5% + 2px)), repeating-linear-gradient(to bottom, transparent 0 39px, rgba(61,123,217,0.22) 39px 40px)",
      }}
      aria-hidden="true"
    />

    <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-10 px-8 pb-10 pt-16 lg:flex-row lg:items-center lg:justify-between">
      <Cutout />

      <div className="flex w-full max-w-xl flex-col gap-6">
        {/* Centred under the cutout on narrow screens; left-aligned beside it on wide ones. */}
        <div className="flex flex-col gap-1 text-center lg:text-left">
          <h1 className="font-sketch text-[clamp(52px,6vw,84px)] font-bold leading-[0.9]">
            Hi, I&apos;m Sid
            <svg viewBox="0 0 260 18" className="mx-auto mt-1 block w-[min(60vw,260px)] lg:mx-0" aria-hidden="true">
              <path d="M4 12 C 60 4, 140 16, 256 6" fill="none" stroke="#FF8A3D" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </h1>
          <p className="font-hand text-[clamp(19px,1.6vw,24px)] leading-snug text-[#4A4954]">
            Software engineer, Georgia Tech CS. Pick how you&apos;d like to look around:
          </p>
        </div>

        <Choice
          title="The simple version"
          blurb="A clean one-page portfolio. Quick to skim."
          note="best on phones · 1 minute read"
          doodle={<PageDoodle />}
          tilt="-rotate-1"
          accent="#BFE3F2"
          onClick={onClassic}
        />
        <Choice
          title="The interactive version"
          blurb="Walk a schnauzer puppy through a gallery of rooms: jobs, projects and more."
          note={
            failed
              ? "couldn't load, try the simple one"
              : ready
                ? isTouchDevice()
                  ? "Joystick to walk · tap to look"
                  : "WASD to walk · E to look · Tab walks you there"
                : "sharpening the pencils… one sec"
          }
          doodle={<PuppyDoodle />}
          tilt="rotate-1"
          accent="#FFE0C2"
          disabled={!ready}
          onClick={onStart}
        />
        <p className="font-hand text-[15px] text-[#8A8894]" aria-live="polite">
          {failed
            ? "The 3D gallery didn't download (are you offline?). Reload to try again."
            : ready
              ? "Sound on (N or the speaker button mutes it). You can switch versions any time."
              : "Loading the 3D gallery in the background…"}
        </p>
        {music?.credit && (
          <p className="font-hand text-[13px] text-[#A3A1AC]">
            Music:{" "}
            {music.creditLink ? (
              <a href={music.creditLink} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2">
                {music.credit}
              </a>
            ) : (
              music.credit
            )}
          </p>
        )}
      </div>
    </div>
  </main>
);

export default TitleScreen;
