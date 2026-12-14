import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DirectionalLight, Object3D } from "three";
import { playerState } from "./player/playerState";
import { isTouchDevice } from "./player/touchInput";

// The building is far bigger than one shadow map can cover sharply, so the sun follows the rover
// and only casts shadows in the area around it (which is all the chase camera can see).
const OFFSET = { x: 8, y: 14, z: 6 };
// Phones: drawing shadows was most of the work in each frame (every object within 30 m drawn a
// second time), so phones get a smaller shadow area, still wider than their tall, narrow view,
// and a smaller shadow map to match.
const TOUCH = isTouchDevice();
const SHADOW_HALF = TOUCH ? 15 : 30;
const SHADOW_MAP = TOUCH ? 1024 : 2048;
const SHADOW_AHEAD = 5;

const FollowLight = () => {
  const light = useRef<DirectionalLight>(null);
  const target = useMemo(() => new Object3D(), []);

  useFrame(() => {
    // Centre the shadows a little ahead of the puppy, where most of the view is (on phones, whose
    // shadow area is small). Snap to whole metres so shadow edges don't shimmer as it moves.
    const ahead = TOUCH ? SHADOW_AHEAD : 0;
    const x = playerState.position.x - Math.sin(playerState.yaw) * ahead;
    const z = playerState.position.z - Math.cos(playerState.yaw) * ahead;
    const sx = Math.round(x);
    const sz = Math.round(z);
    target.position.set(sx, 0, sz);
    light.current?.position.set(sx + OFFSET.x, OFFSET.y, sz + OFFSET.z);
  });

  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        target={target}
        position={[OFFSET.x, OFFSET.y, OFFSET.z]}
        intensity={1.8}
        castShadow
        shadow-mapSize={[SHADOW_MAP, SHADOW_MAP]}
        shadow-camera-left={-SHADOW_HALF}
        shadow-camera-right={SHADOW_HALF}
        shadow-camera-top={SHADOW_HALF}
        shadow-camera-bottom={-SHADOW_HALF}
        shadow-camera-far={60}
        shadow-bias={-0.0005}
      />
    </>
  );
};

export default FollowLight;
