// Decides whether this device should get the 3D gallery or go straight to the classic site.

export type UnsupportedReason = "no-webgl" | "reduced-motion" | "low-power" | "touch-only";

export interface GallerySupport {
  supported: boolean;
  reason?: UnsupportedReason;
}

function hasWebGL2(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!canvas.getContext("webgl2");
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function isLowPower(): boolean {
  const cores = navigator.hardwareConcurrency ?? 4;
  // deviceMemory is Chromium-only; undefined elsewhere.
  const memoryGb = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  return cores <= 2 || memoryGb <= 2;
}

function isTouchOnly(): boolean {
  // No fine pointer (mouse/trackpad) at all: a phone or tablet.
  return !(window.matchMedia?.("(any-pointer: fine)").matches ?? true);
}

export function checkGallerySupport(): GallerySupport {
  if (!hasWebGL2()) return { supported: false, reason: "no-webgl" };
  if (prefersReducedMotion()) return { supported: false, reason: "reduced-motion" };
  if (isLowPower()) return { supported: false, reason: "low-power" };
  // Touch controls arrive in a later milestone; until then, touch-only devices get the classic site.
  if (isTouchOnly()) return { supported: false, reason: "touch-only" };
  return { supported: true };
}

/** Whether the visitor can still choose to try the gallery despite the reason (shown on the classic site). */
export function canOverride(reason: UnsupportedReason): boolean {
  return reason === "reduced-motion" || reason === "low-power";
}
