import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import { playerState } from "./playerState";
import { isTouchDevice } from "./touchInput";
import { BOARD, exhibitById } from "../exhibitLayout";
import { useGalleryStore } from "../store";
import { rooms } from "@/data/rooms";

// High angled chase: about 55° above and behind the rover, far enough back to see most of a
// room, and steep enough that walls rarely come between the camera and the rover.
const DISTANCE_BEHIND = 10;
const HEIGHT = 14;
const LOOK_AHEAD = 3; // look slightly ahead of the rover so the road in front is visible
// Gentler on phones and tablets, where quick camera moves on a small screen are disorienting.
const TOUCH = isTouchDevice();
const FOLLOW = TOUCH ? 2.4 : 3.5; // higher = snappier position follow
const TURN_FOLLOW = TOUCH ? 1.4 : 2; // how quickly the camera swings around behind a turning rover
const ZOOM_FOLLOW = 1.2; // how quickly the camera pulls back or in when changing rooms

const zoomFor = (roomId: string) => rooms.find((room) => room.id === roomId)?.cameraZoom ?? 1;

const desired = new Vector3();
const lookTarget = new Vector3();

const ChaseCamera = () => {
  const camera = useThree((state) => state.camera);
  const yaw = useRef(playerState.yaw);
  const look = useRef(new Vector3());
  const initialised = useRef(false);
  const zoom = useRef(1);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 30);

    // Ease the camera's heading toward the rover's, taking the short way round.
    let diff = playerState.yaw - yaw.current;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    yaw.current += diff * Math.min(1, TURN_FOLLOW * delta);

    // Some rooms (the Garage) pull the camera back to show more; ease between levels.
    const targetZoom = zoomFor(useGalleryStore.getState().roomId);
    zoom.current += (targetZoom - zoom.current) * Math.min(1, ZOOM_FOLLOW * delta);
    const z = zoom.current;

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
