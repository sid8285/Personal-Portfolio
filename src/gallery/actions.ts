import { interactableById } from "./interactables";
import { startAutopilot, stopAutopilot } from "./player/autopilot";
import { playerState } from "./player/playerState";
import { playCue, rememberSound, setSoundOn } from "./sound";
import { useGalleryStore } from "./store";

// What the keys (and the touch buttons, which call the same functions) do.

/** E: close what's open, or use / view what you're next to. */
export function primaryAction() {
  const store = useGalleryStore.getState();
  if (store.openPhoto) return store.closePhoto();
  if (store.openExhibit) return store.closePanel();
  if (!store.nearExhibit) return;
  stopAutopilot();
  const target = interactableById(store.nearExhibit);
  if (!target) return store.openPanel(store.nearExhibit);
  if (target.kind !== "photo") playCue("link");
  target.run();
}

/** Tab: walk to the next room you haven't seen. */
export function nextRoom() {
  const store = useGalleryStore.getState();
  if (store.openExhibit || store.openPhoto) return;
  store.closeMap();
  startAutopilot({ x: playerState.position.x, z: playerState.position.z });
}

/** Esc: close whatever is on top. */
export function closeTop() {
  const store = useGalleryStore.getState();
  if (store.openPhoto) store.closePhoto();
  else if (store.openExhibit) store.closePanel();
  else store.closeMap();
}

export function toggleSound() {
  const store = useGalleryStore.getState();
  const on = store.muted;
  setSoundOn(on);
  rememberSound(on);
  store.setMuted(!on);
}

export const bark = () => playCue("bark");
