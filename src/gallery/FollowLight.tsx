import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DirectionalLight, Object3D } from "three";
import { playerState } from "./player/playerState";

// The building is far bigger than one shadow map can cover sharply, so the sun follows the rover
// and only casts shadows in the area around it (which is all the chase camera can see).
const OFFSET = { x: 8, y: 14, z: 6 };
const SHADOW_HALF = 16;

const FollowLight = () => {
  const light = useRef<DirectionalLight>(null);
  const target = useMemo(() => new Object3D(), []);

  useFrame(() => {
    const { x, z } = playerState.position;
    // Snap to whole metres so shadow edges don't shimmer as the light moves.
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
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-SHADOW_HALF}
        shadow-camera-right={SHADOW_HALF}
        shadow-camera-top={SHADOW_HALF}
        shadow-camera-bottom={-SHADOW_HALF}
        shadow-camera-far={50}
        shadow-bias={-0.0005}
      />
    </>
  );
};

export default FollowLight;
