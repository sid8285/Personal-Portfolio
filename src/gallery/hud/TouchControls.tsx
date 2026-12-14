import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { doTrick, nextRoom, primaryAction } from "../actions";
import { stopAutopilot } from "../player/autopilot";
import { touchInput } from "../player/touchInput";
import { useGalleryStore } from "../store";

// On-screen controls for phones and tablets: a joystick to walk (up = forward, sideways = turn)
// and big buttons for what E, Tab, M and B do on a keyboard.

const DEAD_ZONE = 0.15;
/** Within this angle of straight up or down, the puppy walks straight (about 25°). */
const STRAIGHT = (25 * Math.PI) / 180;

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
    // Speed: past the dead zone it grows from 0 rather than jumping, along a gentle curve, so
    // half-way out is about a third of full speed and the edge is a full trot.
    const length2 = Math.min(1, Math.hypot(x, y));
    const push = length2 < DEAD_ZONE ? 0 : (length2 - DEAD_ZONE) / (1 - DEAD_ZONE);
    const forwardPart = length2 > 0 ? -y / length2 : 0; // 1 straight up, -1 straight down
    const throttle = push * forwardPart;
    // Turning goes by the stick's angle, not how far sideways the thumb is: anywhere within
    // STRAIGHT of straight up (or down) walks dead straight, since a thumb is never exactly
    // vertical; past that, turning grows to full at straight sideways (a turn on the spot).
    const angle = length2 > 0 ? Math.acos(Math.min(1, Math.abs(forwardPart))) : 0; // 0 up/down … π/2 sideways
    const bend = Math.max(0, (angle - STRAIGHT) / (Math.PI / 2 - STRAIGHT));
    touchInput.active = true;
    touchInput.throttle = Math.sign(throttle) * Math.abs(throttle) ** 1.5;
    touchInput.steer = push > 0 ? -Math.sign(x) * push * bend : 0;
    if (touchInput.throttle || touchInput.steer) stopAutopilot();
  };

  const release = () => {
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    touchInput.active = false;
    touchInput.throttle = 0;
    touchInput.steer = 0;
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
