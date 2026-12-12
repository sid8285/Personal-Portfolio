import { useFrame } from "@react-three/fiber";
import { exhibits } from "../exhibitLayout";
import { INTERACT_DISTANCE, interactables } from "../interactables";
import { roomAt } from "../layout";
import { playerState } from "../player/playerState";
import { useGalleryStore } from "../store";

// How close counts as "at" an exhibit, measured from its viewing spot. In a room with a single
// exhibit the prompt shows from just inside the doorway; where several share a room (the Garage)
// each bay gets its own zone.
const SINGLE_EXHIBIT_REACH = 5.6;
const SHARED_ROOM_REACH = 4.6;

const exhibitsPerRoom = exhibits.reduce<Record<string, number>>((counts, e) => {
  counts[e.roomId] = (counts[e.roomId] ?? 0) + 1;
  return counts;
}, {});

/** Watches where the rover is: which room it's in and which exhibit or link (if any) it's at. */
const RoomTracker = () => {
  useFrame(() => {
    const { x, z } = playerState.position;
    const store = useGalleryStore.getState();

    const id = roomAt(x, z);
    if (id && id !== store.roomId) store.enterRoom(id);

    let nearest: string | null = null;
    // Links (GitHub, email, résumé) and photos win when you're right at one.
    let best = Infinity;
    for (const item of interactables) {
      const distance = Math.hypot(item.standPoint.x - x, item.standPoint.z - z);
      if (distance < (item.reach ?? INTERACT_DISTANCE) && distance < best) {
        best = distance;
        nearest = item.id;
      }
    }
    if (!nearest) {
      best = Infinity;
      for (const exhibit of exhibits) {
        if (exhibit.roomId !== id) continue;
        const reach = exhibitsPerRoom[exhibit.roomId] > 1 ? SHARED_ROOM_REACH : SINGLE_EXHIBIT_REACH;
        const distance = Math.hypot(exhibit.standPoint.x - x, exhibit.standPoint.z - z);
        if (distance < reach && distance < best) {
          best = distance;
          nearest = exhibit.id;
        }
      }
    }
    if (nearest !== store.nearExhibit) store.setNearExhibit(nearest);
  });
  return null;
};

export default RoomTracker;
