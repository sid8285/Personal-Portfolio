import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, Vector3 } from "three";
import { playerState } from "./playerState";
import { BOARD, exhibitById } from "../exhibitLayout";
import { useGalleryStore } from "../store";
import { rooms } from "@/data/rooms";

// High angled chase: about 55° above and behind the rover, far enough back to see most of a
// room, and steep enough that walls rarely come between the camera and the rover.
const DISTANCE_BEHIND = 10;
const HEIGHT = 14;
const LOOK_AHEAD = 3; // look slightly ahead of the rover so the road in front is visible
const FOLLOW = 3.5; // higher = snappier position follow
const TURN_FOLLOW = 2; // how quickly the camera swings around behind a turning rover
const ZOOM_FOLLOW = 1.2; // how quickly the camera pulls back or in when changing rooms

// Phones held upright: the lens's 40° is measured top to bottom, so a tall, narrow screen sees
// only about 19° across (little more than the hall's rug). The narrower the screen, the wider the
// lens and the further back the camera, so neighbouring rooms' doorways stay in view while the
// puppy and the props are still big enough to read. Screens at least square are unchanged.
const BASE_FOV = 40;
const NARROW_FOV = 54; // at a phone's 9:19.5 or narrower
const NARROW_PULL_BACK = 1.3;
/** 0 for square or wider screens, rising to 1 at a phone held upright. */
const narrowness = (aspect: number) => Math.min(1, Math.max(0, (1 - aspect) / 0.54));

const zoomFor = (roomId: string) => rooms.find((room) => room.id === roomId)?.cameraZoom ?? 1;

const desired = new Vector3();
const lookTarget = new Vector3();

const ChaseCamera = () => {
  const camera = useThree((state) => state.camera);
  const yaw = useRef(playerState.yaw);
  const look = useRef(new Vector3());
  const initialised = useRef(false);
  const zoom = useRef(1);

  useFrame(({ size }, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 30);

    const narrow = narrowness(size.width / size.height);
    const fov = BASE_FOV + (NARROW_FOV - BASE_FOV) * narrow;
    if (camera instanceof PerspectiveCamera && Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    // Ease the camera's heading toward the rover's, taking the short way round.
    let diff = playerState.yaw - yaw.current;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    yaw.current += diff * Math.min(1, TURN_FOLLOW * delta);

    // Some rooms (the Garage) pull the camera back to show more; ease between levels.
    const targetZoom = zoomFor(useGalleryStore.getState().roomId);
    zoom.current += (targetZoom - zoom.current) * Math.min(1, ZOOM_FOLLOW * delta);
    const z = zoom.current * (1 + (NARROW_PULL_BACK - 1) * narrow);

    // Rover faces -Z at yaw 0, so "behind" is +Z rotated by the heading.
    const sin = Math.sin(yaw.current);
    const cos = Math.cos(yaw.current);
    desired.set(
      playerState.position.x + sin * DISTANCE_BEHIND * z,
      playerState.position.y + HEIGHT * z,
      playerState.position.z + cos * DISTANCE_BEHIND * z,
    );
    lookTarget.set(
      playerState.position.x - sin * LOOK_AHEAD,
      playerState.position.y + 0.6,
      playerState.position.z - cos * LOOK_AHEAD,
    );

    // With an exhibit's panel open, swoop round to look at its board instead.
    const open = exhibitById(useGalleryStore.getState().openExhibit);
    if (open) {
      const { x, z, facing } = open.placement;
      desired.set(x + facing[0] * 6.5, 5.5, z + facing[1] * 6.5);
      lookTarget.set(x + facing[0] * 0.6, BOARD.lift + BOARD.height / 2, z + facing[1] * 0.6);
      // Shift the view so the board sits left of the detail panel on the right.
      const right = [facing[1], -facing[0]];
      desired.x += right[0] * 2.2;
      desired.z += right[1] * 2.2;
      lookTarget.x += right[0] * 2.2;
      lookTarget.z += right[1] * 2.2;
      // Come back to the rover's heading smoothly afterwards.
      yaw.current = playerState.yaw;
    }

    if (!initialised.current) {
      camera.position.copy(desired);
      look.current.copy(lookTarget);
      initialised.current = true;
    } else {
      const t = 1 - Math.exp(-FOLLOW * delta);
      camera.position.lerp(desired, t);
      look.current.lerp(lookTarget, t);
    }
    camera.lookAt(look.current);
  });

  return null;
};

export default ChaseCamera;
