import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import wasm from "vite-plugin-wasm";

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    port: 8080,
    hmr: {
      overlay: false
    }
  },
  plugins: [react(), wasm()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // Physics engine with its WebAssembly as a separate file; see src/gallery/rapier.ts.
      "@dimforge/rapier3d-compat": path.resolve(__dirname, "./src/gallery/rapier.ts"),
    },
  },
  // The physics engine's .wasm loads with a top-level await (supported by every browser that
  // has WebGL2, which the gallery needs anyway).
  build: {
    target: "es2022",
  },
  // In development Vite pre-bundles dependencies with esbuild, which can't follow the alias above
  // into the physics engine's exports. So the engine and the React wrapper around it are served
  // as they are, and only the wrapper's own helpers are pre-bundled.
  optimizeDeps: {
    include: ["react", "react-dom", "@react-three/rapier > suspend-react", "@react-three/rapier > three-stdlib"],
    exclude: ["@dimforge/rapier3d", "@react-three/rapier"],
  }
});
