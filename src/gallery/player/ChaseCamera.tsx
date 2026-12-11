import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import { playerState } from "./playerState";

// High angled chase: about 55° above and behind the rover, far enough back to see most of a
// room, and steep enough that walls rarely come between the camera and the rover.
const DISTANCE_BEHIND = 10;
const HEIGHT = 14;
const LOOK_AHEAD = 3; // look slightly ahead of the rover so the road in front is visible
const FOLLOW = 3.5; // higher = snappier position follow
const TURN_FOLLOW = 2; // how quickly the camera swings around behind a turning rover

const desired = new Vector3();
const lookTarget = new Vector3();

const ChaseCamera = () => {
  const camera = useThree((state) => state.camera);
  const yaw = useRef(playerState.yaw);
  const look = useRef(new Vector3());
  const initialised = useRef(false);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 30);

    // Ease the camera's heading toward the rover's, taking the short way round.
    let diff = playerState.yaw - yaw.current;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    yaw.current += diff * Math.min(1, TURN_FOLLOW * delta);

    // Rover faces -Z at yaw 0, so "behind" is +Z rotated by the heading.
    const sin = Math.sin(yaw.current);
    const cos = Math.cos(yaw.current);
    desired.set(
      playerState.position.x + sin * DISTANCE_BEHIND,
      playerState.position.y + HEIGHT,
      playerState.position.z + cos * DISTANCE_BEHIND,
    );
    lookTarget.set(
      playerState.position.x - sin * LOOK_AHEAD,
      playerState.position.y + 0.6,
      playerState.position.z - cos * LOOK_AHEAD,
    );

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
