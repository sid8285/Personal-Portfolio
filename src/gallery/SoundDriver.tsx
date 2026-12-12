import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { bark } from "./actions";
import { chaseProgress, playerState } from "./player/playerState";
import { pawStep, playCue, roomIndex, setAmbience } from "./sound";
import { useGalleryStore } from "./store";

// Turns what happens in the gallery into sound: room changes, prompts, panels opening and
// closing, paw-steps at the puppy's pace, and a bark of his own every so often. Renders nothing.

/** Seconds between unprompted barks: a random wait in this range. */
const AUTO_BARK_MIN = 25;
const AUTO_BARK_SPREAD = 30;

const SoundDriver = () => {
  const nextStep = useRef(0);
  const left = useRef(false);
  const nextBark = useRef(10 + Math.random() * 10);

  useEffect(() => {
    // Sound is usually already on by the time the world mounts, so start the ambience now.
    const { muted, roomId } = useGalleryStore.getState();
    if (!muted) setAmbience(roomId);
    return useGalleryStore.subscribe((state, previous) => {
      if (state.muted) return;
      if (state.muted !== previous.muted || state.roomId !== previous.roomId) setAmbience(state.roomId);
      if (state.roomId !== previous.roomId && roomIndex(state.roomId) >= 0) playCue("room", roomIndex(state.roomId));
      if (state.nearExhibit && state.nearExhibit !== previous.nearExhibit) playCue("prompt");
      const open = Boolean(state.openExhibit || state.openPhoto);
      const wasOpen = Boolean(previous.openExhibit || previous.openPhoto);
      if (open && !wasOpen) playCue("open");
      if (!open && wasOpen) playCue("close");
    });
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const store = useGalleryStore.getState();
    if (time >= nextBark.current) {
      nextBark.current = time + AUTO_BARK_MIN + Math.random() * AUTO_BARK_SPREAD;
      if (!store.openExhibit && !store.openPhoto) bark(); // not while you're reading
    }
    if (store.muted) return;
    const speed = chaseProgress() === null ? Math.abs(playerState.speed) : 5; // scrabbling paws mid-chase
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
