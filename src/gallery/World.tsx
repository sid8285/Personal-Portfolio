import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { KeyboardControls } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import { keyboardMap } from "./controls";
import { START_POSITION } from "./layout";
import Rover, { GRAVITY } from "./player/Rover";
import RoverCar from "./player/RoverCar";
import ChaseCamera from "./player/ChaseCamera";
import FollowLight from "./FollowLight";
import ShadowBatcher from "./ShadowBatcher";
import Building from "./rooms/Building";
import Exhibits from "./exhibits/Exhibits";
import RoomThemes from "./props/RoomThemes";
import HallDecor from "./props/HallDecor";
import LooseTech from "./props/LooseTech";
import ContactLinks from "./props/ContactLinks";
import RoomTracker from "./rooms/RoomTracker";
import Hud from "./hud/Hud";
import SoundDriver from "./SoundDriver";
import FpsMeter, { showFps } from "./hud/FpsMeter";
import { isTouchDevice } from "./player/touchInput";
import { playerState } from "./player/playerState";

// Phones and tablets get the live site's car-style puppy; computers the walking one.
const PlayerRover = isTouchDevice() ? RoverCar : Rover;
const DPR: [number, number] = [1, 1.5];

// Performance test switches, read once (used with ?fps on a real phone): shadows=0 turns shadows
// off, dpr=<n> sets the drawing resolution, aa=0 turns off edge smoothing.
const params = new URLSearchParams(window.location.search);
// Phones combine still objects' shadows (see ShadowBatcher). batch=0 / batch=1 force it off / on.
const BATCH_SHADOWS = params.has("batch") ? params.get("batch") !== "0" : isTouchDevice();
const testDpr = Number(params.get("dpr"));
const DRAW = {
  shadows: params.get("shadows") !== "0",
  dpr: (testDpr > 0 ? testDpr : DPR) as number | [number, number],
  antialias: params.get("aa") !== "0",
};

const World = () => (
  <>
    <KeyboardControls map={keyboardMap}>
      {/* Tall enough to sit behind the phone browser's bars too, so the view has no empty strips. */}
      <div className="fixed left-0 top-0 h-[100lvh] w-full">
      <Canvas shadows={DRAW.shadows} flat dpr={DRAW.dpr} gl={{ antialias: DRAW.antialias }} onCreated={(state) => showFps() && Object.assign(window, { __gallery: state, __player: playerState })} style={{ touchAction: "none" }} camera={{ fov: 40, near: 0.1, far: 200, position: [0, 8, 16] }}>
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
            <PlayerRover position={START_POSITION} />
          </Physics>
        </Suspense>
        <ChaseCamera />
        {BATCH_SHADOWS && <ShadowBatcher />}
        <RoomTracker />
        <SoundDriver />
      </Canvas>
      </div>
    </KeyboardControls>
    <Hud />
    {showFps() && <FpsMeter />}
  </>
);

export default World;
