import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { doTrick, nextRoom, primaryAction } from "../actions";
import { stopAutopilot } from "../player/autopilot";
import { touchInput } from "../player/touchInput";
import { useGalleryStore } from "../store";

// On-screen controls for phones and tablets: a joystick to walk (up = forward, sideways = turn)
// and big buttons for what E, Tab, M and B do on a keyboard.

const DEAD_ZONE = 0.15;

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
    // Past the dead zone, input grows from 0 rather than jumping to 0.15. Speed follows a curve:
    // half-way out is about a quarter speed, so a small push is a gentle walk and only the edge is
    // a full trot. Turning stays straight-line, so it's as quick as before.
    const dead = (v: number) => (Math.abs(v) < DEAD_ZONE ? 0 : (Math.sign(v) * (Math.abs(v) - DEAD_ZONE)) / (1 - DEAD_ZONE));
    const throttle = dead(-y);
    touchInput.active = true;
    touchInput.throttle = Math.sign(throttle) * throttle * throttle;
    touchInput.steer = dead(-x);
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
