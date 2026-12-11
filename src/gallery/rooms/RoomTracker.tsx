import { useFrame } from "@react-three/fiber";
import { roomAt } from "../layout";
import { playerState } from "../player/playerState";
import { useGalleryStore } from "../store";

/** Watches where the rover is and tells the store when it enters a different room. */
const RoomTracker = () => {
  useFrame(() => {
    const id = roomAt(playerState.position.x, playerState.position.z);
    const { roomId, enterRoom } = useGalleryStore.getState();
    if (id && id !== roomId) enterRoom(id);
  });
  return null;
};

export default RoomTracker;
