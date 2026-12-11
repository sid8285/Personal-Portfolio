import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { KeyboardControls } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import { keyboardMap } from "./controls";
import Rover, { GRAVITY } from "./player/Rover";
import ChaseCamera from "./player/ChaseCamera";
import TestRoom from "./world/TestRoom";

const World = () => (
  <KeyboardControls map={keyboardMap}>
    <Canvas shadows flat dpr={[1, 1.5]} camera={{ fov: 40, near: 0.1, far: 200, position: [0, 8, 10] }}>
      <color attach="background" args={["#232842"]} />
      <fog attach="fog" args={["#232842", 30, 60]} />

      <hemisphereLight args={["#FFFFFF", "#C9BFA9", 0.9]} />
      <directionalLight
        position={[8, 14, 6]}
        intensity={1.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0005}
      />

      <Suspense fallback={null}>
        <Physics gravity={[0, -GRAVITY, 0]}>
          <TestRoom />
          <Rover position={[0, 0.3, 6]} />
        </Physics>
      </Suspense>
      <ChaseCamera />
    </Canvas>
  </KeyboardControls>
);

export default World;
