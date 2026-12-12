// @react-three/rapier imports "@dimforge/rapier3d-compat", which inlines the physics engine's
// WebAssembly as a big base64 string. vite.config.ts points that import here instead: the plain
// "@dimforge/rapier3d" build, whose .wasm ships as its own file (smaller, compiled while it
// downloads, and cached separately from the app code). That build is ready as soon as it's
// imported, so the compat build's init() has nothing left to do.
// Imported for its side effect: it instantiates the .wasm and hands it to the bindings. The
// package flags this file as having side effects, but the production build still drops it
// unless it's imported directly.
import "@dimforge/rapier3d/rapier_wasm3d.js";

export * from "@dimforge/rapier3d";

export async function init(): Promise<void> {}
