import type { KeyboardControlsEntry } from "@react-three/drei";

export enum Control {
  forward = "forward",
  back = "back",
  left = "left",
  right = "right",
}

export const keyboardMap: KeyboardControlsEntry<Control>[] = [
  { name: Control.forward, keys: ["ArrowUp", "KeyW"] },
  { name: Control.back, keys: ["ArrowDown", "KeyS"] },
  { name: Control.left, keys: ["ArrowLeft", "KeyA"] },
  { name: Control.right, keys: ["ArrowRight", "KeyD"] },
];
