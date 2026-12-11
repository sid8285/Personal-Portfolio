import { create } from "zustand";
import { zones } from "@/data/rooms";

// Game state that the HUD renders. Changes rarely (room changes, map toggles), unlike
// playerState, which changes every frame and lives outside React.
interface GalleryState {
  roomId: string;
  /** Room ids the rover has entered, in the order first visited. */
  visited: string[];
  mapOpen: boolean;
  enterRoom: (id: string) => void;
  toggleMap: () => void;
  closeMap: () => void;
}

export const useGalleryStore = create<GalleryState>((set) => ({
  roomId: zones.lobby.id,
  visited: [],
  mapOpen: false,
  enterRoom: (id) =>
    set((state) => ({
      roomId: id,
      visited: state.visited.includes(id) ? state.visited : [...state.visited, id],
    })),
  toggleMap: () => set((state) => ({ mapOpen: !state.mapOpen })),
  closeMap: () => set({ mapOpen: false }),
}));
