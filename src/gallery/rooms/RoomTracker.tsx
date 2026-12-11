import { useFrame } from "@react-three/fiber";
import { exhibits } from "../exhibitLayout";
import { roomAt } from "../layout";
import { playerState } from "../player/playerState";
import { useGalleryStore } from "../store";

const NEAR_DISTANCE = 2.6; // metres from an exhibit's viewing spot

/** Watches where the rover is: which room it's in and which exhibit (if any) it's parked at. */
const RoomTracker = () => {
  useFrame(() => {
    const { x, z } = playerState.position;
    const store = useGalleryStore.getState();

    const id = roomAt(x, z);
    if (id && id !== store.roomId) store.enterRoom(id);

    let nearest: string | null = null;
    let best = NEAR_DISTANCE;
    for (const exhibit of exhibits) {
      const distance = Math.hypot(exhibit.standPoint.x - x, exhibit.standPoint.z - z);
      if (distance < best) {
        best = distance;
        nearest = exhibit.id;
      }
    }
    if (nearest !== store.nearExhibit) store.setNearExhibit(nearest);
  });
  return null;
};

export default RoomTracker;
