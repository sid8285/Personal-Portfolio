import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { KeyboardControls } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import { keyboardMap } from "./controls";
import { START_POSITION } from "./layout";
import Rover, { GRAVITY } from "./player/Rover";
import ChaseCamera from "./player/ChaseCamera";
import FollowLight from "./FollowLight";
import Building from "./rooms/Building";
import Exhibits from "./exhibits/Exhibits";
import RoomThemes from "./props/RoomThemes";
import HallDecor from "./props/HallDecor";
import LooseTech from "./props/LooseTech";
import ContactLinks from "./props/ContactLinks";
import RoomTracker from "./rooms/RoomTracker";
import Hud from "./hud/Hud";
import SoundDriver from "./SoundDriver";

const World = () => (
  <>
    <KeyboardControls map={keyboardMap}>
      <Canvas shadows flat dpr={[1, 1.5]} style={{ touchAction: "none" }} camera={{ fov: 40, near: 0.1, far: 200, position: [0, 8, 16] }}>
        <color attach="background" args={["#232842"]} />
        <fog attach="fog" args={["#232842", 45, 110]} />

        <hemisphereLight args={["#FFFFFF", "#C9BFA9", 0.9]} />
        <FollowLight />

        <Suspense fallback={null}>
          <Physics gravity={[0, -GRAVITY, 0]}>
            <Building />
            <Exhibits />
            <RoomThemes />
            <HallDecor />
            <LooseTech />
            <ContactLinks />
            <Rover position={START_POSITION} />
          </Physics>
        </Suspense>
        <ChaseCamera />
        <RoomTracker />
        <SoundDriver />
      </Canvas>
    </KeyboardControls>
    <Hud />
  </>
);

export default World;
