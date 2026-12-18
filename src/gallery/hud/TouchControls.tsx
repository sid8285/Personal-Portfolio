import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { doTrick, nextRoom, primaryAction } from "../actions";
import { stopAutopilot } from "../player/pilot";
import { touchInput } from "../player/touchInput";
import { useGalleryStore } from "../store";

// On-screen controls for phones and tablets: a joystick to walk (up = forward, left or right =
// walk round a turn, down-left or down-right = turn round on the spot, straight down = back up) and big buttons for
// what E, Tab, M and B do on a keyboard.

const DEAD_ZONE = 0.15;
/** Within this angle of straight up or down, the puppy goes straight. */
const STRAIGHT = (8 * Math.PI) / 180;
// Angles in the lower half, measured from straight down. Down-left / down-right turns round on
// the spot between TURN_ROUND_FROM and TURN_ROUND_TO (the diagonal is 45°); it blends into backing
// up below BACK_UP, and into walking round (as straight sideways does) above WALK_FROM.
const BACK_UP = (12 * Math.PI) / 180;
const TURN_ROUND_FROM = (28 * Math.PI) / 180;
const TURN_ROUND_TO = (58 * Math.PI) / 180;
const WALK_FROM = (75 * Math.PI) / 180;

/** Pushed straight left or right, it walks round at this much less than full speed. */
const SIDEWAYS_SLOWDOWN = 0.5;

const smooth = (t: number) => t * t * (3 - 2 * t);

const Joystick = () => {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const pointer = useRef<number | null>(null);

  const move = (event: PointerEvent) => {
    const rect = base.current?.getBoundingClientRect();
    if (!rect) return;
    const radius = rect.width / 2;
    let x = (event.clientX - (rect.left + radius)) / radius;
    let y = (event.clientY - (rect.top + radius)) / radius;
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    setKnob({ x, y });
    // How far the stick is pushed, growing from 0 at the dead zone rather than jumping.
    const reach = Math.min(1, Math.hypot(x, y));
    const push = reach < DEAD_ZONE ? 0 : (reach - DEAD_ZONE) / (1 - DEAD_ZONE);
    const side = -Math.sign(x); // 1 left … -1 right, as steering goes
    let throttle = 0;
    let steer = 0;
    let turnOnSpot = 0;
    if (y <= 0) {
      // Upper half: walk. Turning eases in with the angle from straight up: a few degrees off
      // still goes straight (a thumb is never exactly vertical), a slight tilt is a slight turn,
      // growing smoothly to the tightest walking turn at straight left or right. It keeps walking
      // all the way round (at half speed sideways), so it never stops to spin up here.
      const angle = reach > 0 ? Math.acos(Math.min(1, -y / reach)) : 0; // 0 up … π/2 sideways
      const tilt = Math.min(1, Math.max(0, (angle - STRAIGHT) / (Math.PI / 2 - STRAIGHT)));
      throttle = push * (1 - SIDEWAYS_SLOWDOWN * smooth(angle / (Math.PI / 2)));
      steer = side * push * (smooth(tilt) * 0.6 + tilt * 0.4); // smooth start, steady middle
    } else {
      // Lower half: down-left or down-right turns round on the spot that way. Near straight down
      // it backs up instead, and near sideways it still walks round like straight left or right
      // (a thumb pushing sideways often drifts a little low), blending between them.
      const fromDown = reach > 0 ? Math.acos(Math.min(1, y / reach)) : 0; // 0 down … π/2 sideways
      const fromBack = smooth(Math.min(1, Math.max(0, (fromDown - BACK_UP) / (TURN_ROUND_FROM - BACK_UP))));
      const toWalk = smooth(Math.min(1, Math.max(0, (fromDown - TURN_ROUND_TO) / (WALK_FROM - TURN_ROUND_TO))));
      const turn = fromBack * (1 - toWalk);
      throttle = -push * (1 - fromBack) + push * (1 - SIDEWAYS_SLOWDOWN) * toWalk;
      steer = side * push * fromBack;
      turnOnSpot = turn;
    }
    touchInput.active = true;
    touchInput.turnOnSpot = turnOnSpot;
    touchInput.throttle = Math.abs(throttle) < 0.02 ? 0 : throttle;
    touchInput.steer = steer;
    if (touchInput.throttle || touchInput.steer) stopAutopilot();
  };

  const release = () => {
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    touchInput.active = false;
    touchInput.throttle = 0;
    touchInput.steer = 0;
    touchInput.turnOnSpot = 0;
  };

  return (
    <div
      ref={base}
      className="pointer-events-auto absolute bottom-[1.6em] left-[1.6em] h-[9em] w-[9em] touch-none select-none rounded-full border-[3px] border-arcade-ink/70 bg-white/35 backdrop-blur-sm"
      onPointerDown={(event) => {
        pointer.current = event.pointerId;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Capture can fail for synthetic pointers; moves still arrive while over the stick.
        }
        move(event);
      }}
      onPointerMove={(event) => {
        if (pointer.current === event.pointerId) move(event);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      role="application"
      aria-label="Joystick: drag to walk"
    >
      <div
        className="absolute left-1/2 top-1/2 h-[3.8em] w-[3.8em] rounded-full border-[3px] border-arcade-ink bg-white shadow-[0_0.2em_0_#1B1F33]"
        style={{ transform: `translate(calc(-50% + ${knob.x * 2.6}em), calc(-50% + ${knob.y * 2.6}em))` }}
      />
    </div>
  );
};

const RoundButton = ({ label, onPress, accent = "#FFFFFF", big, children }: { label: string; onPress: () => void; accent?: string; big?: boolean; children: ReactNode }) => (
  <button
    type="button"
    aria-label={label}
    onPointerDown={(event) => {
      event.preventDefault();
      onPress();
    }}
    className={`pointer-events-auto flex touch-none select-none flex-col items-center justify-center rounded-full border-[3px] border-arcade-ink font-arcade font-bold text-arcade-ink shadow-[0_0.22em_0_#1B1F33] active:translate-y-[0.1em] ${big ? "h-[6em] w-[6em]" : "h-[3.8em] w-[3.8em]"}`}
    style={{ background: accent }}
  >
    <span className={big ? "text-[1.1em]" : "text-[0.85em]"}>{children}</span>
  </button>
);

// Hidden while a panel, photo or the map is up: those have their own close buttons.
const TouchControls = ({ actionLabel, actionAccent }: { actionLabel: string | null; actionAccent?: string }) => {
  const panelOpen = useGalleryStore((state) => state.openExhibit !== null || state.openPhoto !== null || state.mapOpen);
  if (panelOpen) return null;
  return (
    <>
      <Joystick />
      {/* Bottom right, level with the joystick. The minimap is the map button. */}
      <div className="absolute bottom-[1.6em] right-[1.6em] flex items-end gap-[0.8em]">
        <div className="flex flex-col gap-[0.7em]">
          <RoundButton label="Backflip" onPress={doTrick}>
            Trick
          </RoundButton>
          <RoundButton label="Walk to the next room" onPress={nextRoom}>
            Next
          </RoundButton>
        </div>
        {actionLabel && (
          <RoundButton label={actionLabel} onPress={primaryAction} accent={actionAccent} big>
            <span className="text-white">{actionLabel}</span>
          </RoundButton>
        )}
      </div>
    </>
  );
};

export default TouchControls;
