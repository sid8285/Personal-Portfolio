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
  optimizeDeps: {
    include: ['react', 'react-dom'],
    exclude: ["@dimforge/rapier3d"],
  }
});
