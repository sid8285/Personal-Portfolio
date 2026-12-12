import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { playerState } from "./player/playerState";
import { pawStep, playCue, roomIndex, setAmbience } from "./sound";
import { useGalleryStore } from "./store";

// Turns what happens in the gallery into sound: room changes, prompts, panels opening and
// closing, and paw-steps at the puppy's pace. Renders nothing.

const SoundDriver = () => {
  const nextStep = useRef(0);
  const left = useRef(false);

  useEffect(
    () =>
      useGalleryStore.subscribe((state, previous) => {
        if (state.muted) return;
        if (state.muted !== previous.muted || state.roomId !== previous.roomId) setAmbience(state.roomId);
        if (state.roomId !== previous.roomId && roomIndex(state.roomId) >= 0) playCue("room", roomIndex(state.roomId));
        if (state.nearExhibit && state.nearExhibit !== previous.nearExhibit) playCue("prompt");
        const open = Boolean(state.openExhibit || state.openPhoto);
        const wasOpen = Boolean(previous.openExhibit || previous.openPhoto);
        if (open && !wasOpen) playCue("open");
        if (!open && wasOpen) playCue("close");
      }),
    [],
  );

  useFrame((state) => {
    if (useGalleryStore.getState().muted) return;
    const speed = Math.abs(playerState.speed);
    const time = state.clock.elapsedTime;
    if (speed < 0.6) {
      nextStep.current = time;
      return;
    }
    if (time >= nextStep.current) {
      left.current = !left.current;
      pawStep(left.current);
      nextStep.current = time + Math.min(0.42, Math.max(0.11, 0.9 / speed));
    }
  });

  return null;
};

export default SoundDriver;
