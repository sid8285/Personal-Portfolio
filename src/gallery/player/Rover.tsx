import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import { CuboidCollider, RigidBody, RoundCuboidCollider, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import { Euler, Quaternion, Vector3 } from "three";
import { Control } from "../controls";
import { ROVER_GROUPS } from "../physicsGroups";
import { trickProgress, playerState } from "./playerState";
import { autopilotInput, stopAutopilot } from "./autopilot";
import { useGalleryStore } from "../store";
import Puppy from "./Puppy";
import { isTouchDevice, touchInput } from "./touchInput";

// ---------------------------------------------------------------------------------------------
// Movement: the puppy walks, it doesn't drive. Turning is a turn on the spot at any speed, backing
// up starts straight away, and turning always swings the nose the way you press (left is left,
// even while backing up). Velocities are set directly each physics step, so walls and props still
// stop it but nothing about it behaves like a car.
// ---------------------------------------------------------------------------------------------

/** Downward gravity (m/s²); World passes this to <Physics>. */
export const GRAVITY = 20;
const MASS = 60; // heavy enough to nudge loose props, not be nudged by them

// On phones and tablets everything is calmer: a small screen held close makes the same speed
// feel much faster, and a thumb on a joystick is less precise than a key.
const TOUCH = isTouchDevice();
const MAX_SPEED = TOUCH ? 5.5 : 7.5; // m/s, a happy trot
const MAX_REVERSE = TOUCH ? 2.2 : 3; // backing up: slower, but no wind-up
const ACCELERATION = TOUCH ? 14 : 20; // m/s²: up to speed in about a third of a second (half a second on touch)
const DECELERATION = TOUCH ? 22 : 28; // stops (or switches direction) quicker than it starts
const TURN_AT_REST = 3.4; // rad/s: a full about-turn in under a second
const TURN_AT_SPEED = TOUCH ? 2.2 : 2.4; // a little gentler at a full trot, so the camera doesn't whip
const TURN_RESPONSE = 14; // how fast turning starts and stops

// Body shape: a rounded box from the floor up to the shoulders (rounded so it slides over
// seams between floor pieces), and a smaller one for the head and snout.
const BODY = { halfWidth: 0.42, halfHeight: 0.33, halfLength: 0.6, round: 0.1 };
const BODY_Y = BODY.halfHeight + BODY.round;

// Scratch objects, reused every frame.
const forward = new Vector3();
const rotation = new Quaternion();
const euler = new Euler(0, 0, 0, "YXZ");

interface RoverProps {
  position?: [number, number, number];
}

const Rover = ({ position = [0, 0, 0] }: RoverProps) => {
  const body = useRef<RapierRigidBody>(null);
  const turning = useRef(0);
  const [, getKeys] = useKeyboardControls<Control>();

  // Inputs → walking velocity and turn rate, at the fixed physics rate.
  useBeforePhysicsStep((physicsWorld) => {
    const chassis = body.current;
    if (!chassis) return;
    const dt = physicsWorld.timestep;

    const r = chassis.rotation();
    rotation.set(r.x, r.y, r.z, r.w);
    forward.set(0, 0, -1).applyQuaternion(rotation);
    forward.y = 0;
    forward.normalize();
    const v = chassis.linvel();
    const speed = v.x * forward.x + v.z * forward.z; // + forward, - backing up

    // Inputs in [-1, 1]. Keys win over auto-walk: touching any move key takes back control.
    const keys = getKeys();
    let throttle = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0);
    let turnInput = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    if (touchInput.active) {
      throttle = touchInput.throttle;
      turnInput = touchInput.steer;
    }
    if (throttle !== 0 || turnInput !== 0) stopAutopilot();
    let targetSpeed = throttle >= 0 ? throttle * MAX_SPEED : throttle * MAX_REVERSE;
    const t = chassis.translation();
    const pilot = autopilotInput(dt, { x: t.x, z: t.z }, euler.setFromQuaternion(rotation).y, speed);
    if (pilot) {
      targetSpeed = pilot.targetSpeed;
      turnInput = pilot.steer;
    }
    const { openExhibit, openPhoto } = useGalleryStore.getState();
    if (openExhibit !== null || openPhoto !== null || trickProgress() !== null) {
      targetSpeed = 0;
      turnInput = 0;
    }

    // Ease the walking speed toward the target along the way the puppy faces; sideways drift
    // (from a bump) dies away just as quickly, so it never skids like a car.
    const vx = v.x;
    const vz = v.z;
    const wantX = forward.x * targetSpeed;
    const wantZ = forward.z * targetSpeed;
    const dx = wantX - vx;
    const dz = wantZ - vz;
    const gap = Math.hypot(dx, dz);
    const speeding = Math.abs(targetSpeed) > Math.abs(speed) && Math.sign(targetSpeed) === Math.sign(speed || targetSpeed);
    const step = (speeding ? ACCELERATION : DECELERATION) * dt;
    const k = gap > step ? step / gap : 1;
    chassis.setLinvel({ x: vx + dx * k, y: v.y, z: vz + dz * k }, true);

    // Turn on the spot or while walking, eased in and out.
    const speedRatio = Math.min(1, Math.abs(speed) / MAX_SPEED);
    const maxTurn = TURN_AT_REST + (TURN_AT_SPEED - TURN_AT_REST) * speedRatio;
    turning.current += (turnInput * maxTurn - turning.current) * Math.min(1, TURN_RESPONSE * dt);
    chassis.setAngvel({ x: 0, y: turning.current, z: 0 }, true);
  });

  // Visuals and shared state, every rendered frame.
  useFrame(() => {
    const chassis = body.current;
    if (!chassis) return;

    const t = chassis.translation();
    const r = chassis.rotation();
    rotation.set(r.x, r.y, r.z, r.w);
    forward.set(0, 0, -1).applyQuaternion(rotation);
    const v = chassis.linvel();
    playerState.position.set(t.x, t.y, t.z);
    euler.setFromQuaternion(rotation);
    playerState.yaw = euler.y;
    playerState.speed = v.x * forward.x + v.y * forward.y + v.z * forward.z;
  });

  return (
    <RigidBody
      ref={body}
      position={position}
      colliders={false}
      enabledRotations={[false, true, false]}
      ccd
      canSleep={false}
    >
      <RoundCuboidCollider
        args={[BODY.halfWidth, BODY.halfHeight, BODY.halfLength, BODY.round]}
        position={[0, BODY_Y, 0]}
        friction={0}
        collisionGroups={ROVER_GROUPS}
        massProperties={{
          mass: MASS,
          centerOfMass: { x: 0, y: 0.3, z: 0 },
          principalAngularInertia: { x: 13, y: 18, z: 9 },
          angularInertiaLocalFrame: { x: 0, y: 0, z: 0, w: 1 },
        }}
      />

      {/* The puppy's head and snout stick out past the body box: give them their own collider
          so they stop at walls instead of poking through. */}
      <CuboidCollider
        args={[0.38, 0.45, 0.21]}
        position={[0, 1.05, -0.95]}
        friction={0}
        collisionGroups={ROVER_GROUPS}
        massProperties={{ mass: 0.5, centerOfMass: { x: 0, y: 0, z: 0 }, principalAngularInertia: { x: 0.01, y: 0.01, z: 0.01 }, angularInertiaLocalFrame: { x: 0, y: 0, z: 0, w: 1 } }}
      />

      {/* What you see: a schnauzer puppy. */}
      <Puppy />
    </RigidBody>
  );
};

export default Rover;
