// Phones and tablets: the puppy as it is on the live site, riding a ray-cast car underneath
// (see Rover for the walking version computers get). Kept as it was because it runs and feels
// right on phones. Differences from live: the joystick steers by angle (TouchControls), it can
// turn on the spot, and it stops when the stick is let go.
import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import {
  CuboidCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierRigidBody,
} from "@react-three/rapier";
import { Euler, Quaternion, Vector3 } from "three";
import { Control } from "../controls";
import { ROVER_GROUPS } from "../physicsGroups";
import { trickProgress, playerState } from "./playerState";
import { autopilotInput, stopAutopilot } from "./autopilotCar";
import { useGalleryStore } from "../store";
import Puppy from "./Puppy";
import { touchInput } from "./touchInput";

// ---------------------------------------------------------------------------------------------
// Geometry (metres). The rigid body's origin is at ground level under the rover's centre.
// ---------------------------------------------------------------------------------------------
const WHEEL_RADIUS = 0.3;
const WHEEL_WIDTH = 0.22;
const BODY = { width: 1.2, height: 0.62, length: 1.5, y: 0.72 };
const WHEEL_X = BODY.width / 2 + WHEEL_WIDTH / 2 - 0.02;
const WHEEL_Z = 0.5;

// ---------------------------------------------------------------------------------------------
// Vehicle simulation (Rapier's ray-cast vehicle). Each wheel is a suspension spring that casts a
// ray down to the floor; tyre grip, engine and brakes act where the ray touches.
// ---------------------------------------------------------------------------------------------
type VehicleController = ReturnType<ReturnType<typeof useRapier>["world"]["createVehicleController"]>;

/** Downward gravity (m/s²); World passes this to <Physics> so the suspension maths matches. */
const GRAVITY = 20; // must match Rover.GRAVITY, which World gives the physics world
const CHASSIS_MASS = 60; // heavy enough that engine torque can't flip it
const SUSPENSION_REST = 0.35;
const SUSPENSION_STIFFNESS = 120; // scaled by mass: sag at rest = gravity / (4 × stiffness) ≈ 0.04 m
const SUSPENSION_COMPRESSION = 6; // damping while compressing
const SUSPENSION_RELAXATION = 8; // damping while extending
const SUSPENSION_TRAVEL = 0.25;
// Height of the suspension mount so the wheels touch the floor when the springs have settled.
const MOUNT_Y = WHEEL_RADIUS + SUSPENSION_REST - GRAVITY / (4 * SUSPENSION_STIFFNESS);
const TYRE_GRIP = 1.8; // friction slip: higher = more grip before sliding
const SIDE_GRIP = 1; // sideways friction stiffness

const ENGINE_FORCE = 140; // per wheel (all-wheel drive)
const REVERSE_FORCE = 90;
const MAX_SPEED = 6.5; // m/s; engine force fades out approaching this (live: 8)
const MAX_REVERSE = 3; // (live: 3.5)
const BRAKE = 2; // per wheel, active braking
const COAST_BRAKE = 0.25; // rolling resistance when no throttle
const STEER_AT_REST = 0.55; // max steering angle (rad) when slow…
const STEER_AT_SPEED = 0.22; // …and at top speed, so fast turns stay controllable
const STEER_RESPONSE = 8; // how fast the wheels turn toward the target angle
// Turning on the spot: pushed mostly sideways while slow, the puppy spins round where it stands
// instead of needing a three-point turn. The spin fades out as throttle or speed builds, so a
// diagonal push spins a little and then steers like normal.
const SPIN_RATE = 3; // rad/s at full sideways push: about-turn in about a second
const SPIN_BELOW = 2; // m/s: no spin at or above this speed
const SPIN_THROTTLE = 0.5; // no spin at or above this much throttle
const SPIN_RESPONSE = 10; // how fast the spin starts and stops
// Letting go of the stick stops the puppy, like the walking puppy on computers, instead of it
// rolling on like a car: brakes on, and its speed and any turning drop away quickly.
const STOP_DECEL = 28; // m/s²: from top speed to a stop in about a quarter of a second
const STOP_TURN = 12; // how quickly any leftover turning dies away

const WHEELS: { position: [number, number, number]; front: boolean }[] = [
  { position: [WHEEL_X, MOUNT_Y, -WHEEL_Z], front: true },
  { position: [-WHEEL_X, MOUNT_Y, -WHEEL_Z], front: true },
  { position: [WHEEL_X, MOUNT_Y, WHEEL_Z], front: false },
  { position: [-WHEEL_X, MOUNT_Y, WHEEL_Z], front: false },
];

// Scratch objects, reused every frame.
const forward = new Vector3();
const up = new Vector3();
const rotation = new Quaternion();
const euler = new Euler(0, 0, 0, "YXZ");

interface RoverProps {
  position?: [number, number, number];
}

const RoverCar = ({ position = [0, 0, 0] }: RoverProps) => {
  const { world } = useRapier();
  const body = useRef<RapierRigidBody>(null);
  const vehicle = useRef<VehicleController | null>(null);
  const steering = useRef(0);
  const spin = useRef(0);
  const upsideDownFor = useRef(0);
  const [, getKeys] = useKeyboardControls<Control>();

  // Build the vehicle once the chassis body exists.
  useEffect(() => {
    const chassis = body.current;
    if (!chassis) return;
    const controller = world.createVehicleController(chassis);
    controller.indexUpAxis = 1;
    // Rapier names this setter oddly; it sets the chassis' local forward axis (2 = z).
    controller.setIndexForwardAxis = 2;
    WHEELS.forEach(({ position: [x, y, z] }, i) => {
      // Axle along +X makes the wheels roll toward -Z, the rover's nose.
      controller.addWheel({ x, y, z }, { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }, SUSPENSION_REST, WHEEL_RADIUS);
      controller.setWheelSuspensionStiffness(i, SUSPENSION_STIFFNESS);
      controller.setWheelSuspensionCompression(i, SUSPENSION_COMPRESSION);
      controller.setWheelSuspensionRelaxation(i, SUSPENSION_RELAXATION);
      controller.setWheelMaxSuspensionTravel(i, SUSPENSION_TRAVEL);
      controller.setWheelFrictionSlip(i, TYRE_GRIP);
      controller.setWheelSideFrictionStiffness(i, SIDE_GRIP);
    });
    vehicle.current = controller;
    return () => {
      vehicle.current = null;
      world.removeVehicleController(controller);
    };
  }, [world]);

  // Inputs → engine, brakes and steering, applied at the fixed physics rate.
  useBeforePhysicsStep((physicsWorld) => {
    const controller = vehicle.current;
    const chassis = body.current;
    if (!controller || !chassis) return;
    const dt = physicsWorld.timestep;

    const r = chassis.rotation();
    rotation.set(r.x, r.y, r.z, r.w);
    forward.set(0, 0, -1).applyQuaternion(rotation);
    const v = chassis.linvel();
    const speed = v.x * forward.x + v.y * forward.y + v.z * forward.z; // + forward, - reverse

    // Inputs in [-1, 1]. Keys win over auto-drive: touching any drive key takes back control.
    const keys = getKeys();
    let throttle = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0);
    let steerInput = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    if (touchInput.active) {
      throttle = touchInput.throttle;
      steerInput = touchInput.steer;
    }
    if (throttle !== 0 || steerInput !== 0) stopAutopilot();
    const t = chassis.translation();
    const pilot = autopilotInput(dt, { x: t.x, z: t.z }, euler.setFromQuaternion(rotation).y, speed);
    // Auto-walk asking to turn round on the spot: no speed, full steering.
    const pilotTurning = pilot !== null && pilot.targetSpeed === 0 && pilot.steer !== 0;
    if (pilot) {
      throttle = pilotTurning ? 0 : Math.max(-1, Math.min(1, (pilot.targetSpeed - speed) * 0.8));
      steerInput = pilot.steer;
    }
    const { openExhibit, openPhoto } = useGalleryStore.getState();
    const parked = openExhibit !== null || openPhoto !== null || trickProgress() !== null;
    if (parked) {
      throttle = 0;
      steerInput = 0;
    }
    if (Math.abs(throttle) < 0.05) throttle = 0;

    // Throttle against the direction of travel brakes first, then drives the other way.
    const opposing = throttle !== 0 && Math.sign(throttle) !== Math.sign(speed) && Math.abs(speed) > 0.5;
    const amount = Math.abs(throttle);
    let engine = 0;
    let brake = parked ? BRAKE : COAST_BRAKE;
    if (opposing) {
      brake = BRAKE * Math.min(1, amount * 1.5);
    } else if (throttle > 0) {
      engine = ENGINE_FORCE * amount * Math.max(0, 1 - speed / MAX_SPEED);
      brake = 0;
    } else if (throttle < 0) {
      engine = -REVERSE_FORCE * amount * Math.max(0, 1 - -speed / MAX_REVERSE);
      brake = 0;
    }

    // Less steering lock at speed, eased so the wheels turn rather than snap.
    const speedRatio = Math.min(1, Math.abs(speed) / MAX_SPEED);
    const maxSteer = STEER_AT_REST + (STEER_AT_SPEED - STEER_AT_REST) * speedRatio;
    steering.current += (steerInput * maxSteer - steering.current) * Math.min(1, STEER_RESPONSE * dt);

    WHEELS.forEach(({ front }, i) => {
      controller.setWheelEngineForce(i, engine);
      controller.setWheelBrake(i, brake);
      controller.setWheelSteering(i, front ? steering.current : 0);
    });
    controller.updateVehicle(dt, undefined, ROVER_GROUPS);

    // Spin on the spot (after the vehicle's own tyre forces, so they don't cancel it): with the
    // joystick only where it asks for it (down-left or down-right); with keys or the auto-walk,
    // when steering slowly with little throttle. With no throttle at all, hold the brakes so it
    // turns in place rather than rolling.
    const slow = Math.max(0, 1 - Math.abs(speed) / SPIN_BELOW);
    const spinWeight =
      pilot && !pilotTurning
        ? 0
        : !pilot && touchInput.active
          ? touchInput.turnOnSpot * slow
          : Math.max(0, 1 - Math.abs(throttle) / SPIN_THROTTLE) * slow;
    spin.current += (steerInput * SPIN_RATE * spinWeight - spin.current) * Math.min(1, SPIN_RESPONSE * dt);
    if (Math.abs(spin.current) > 0.01) {
      const w = chassis.angvel();
      // Never slow a turn the wheels are already making.
      const y = Math.abs(spin.current) > Math.abs(w.y) || Math.sign(spin.current) !== Math.sign(w.y) ? spin.current : w.y;
      chassis.setAngvel({ x: w.x, y, z: w.z }, true);
      if (throttle === 0) WHEELS.forEach((_, i) => controller.setWheelBrake(i, BRAKE));
    }

    // No push forward or back (stick let go, or only turning) and not walking itself to a room:
    // stop where it is, so a turn round happens on the spot. Let go entirely, the turning stops too.
    if ((!pilot || pilotTurning) && !parked && throttle === 0) {
      WHEELS.forEach((_, i) => controller.setWheelBrake(i, BRAKE));
      const v = chassis.linvel();
      const flat = Math.hypot(v.x, v.z);
      const keep = flat > 1e-3 ? Math.max(0, flat - STOP_DECEL * dt) / flat : 0;
      chassis.setLinvel({ x: v.x * keep, y: v.y, z: v.z * keep }, true);
      if (steerInput === 0) {
        const w = chassis.angvel();
        chassis.setAngvel({ x: w.x, y: w.y * Math.exp(-STOP_TURN * dt), z: w.z }, true);
      }
    }

    // If the rover ends up on its side or roof for a moment, set it back on its wheels.
    up.set(0, 1, 0).applyQuaternion(rotation);
    upsideDownFor.current = up.y < 0.3 ? upsideDownFor.current + dt : 0;
    if (upsideDownFor.current > 1.2) {
      euler.setFromQuaternion(rotation);
      rotation.setFromEuler(euler.set(0, euler.y, 0));
      const t = chassis.translation();
      chassis.setTranslation({ x: t.x, y: t.y + 0.6, z: t.z }, true);
      chassis.setRotation(rotation, true);
      chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
      chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
      upsideDownFor.current = 0;
    }
  });

  // Visuals and shared state, every rendered frame.
  useFrame(() => {
    const controller = vehicle.current;
    const chassis = body.current;
    if (!controller || !chassis) return;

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
      angularDamping={1.5}
      linearDamping={0.15}
      ccd
      canSleep={false}
    >
      {/* Only the body collides; the wheels are suspension rays. */}
      <CuboidCollider
        args={[BODY.width / 2, BODY.height / 2, BODY.length / 2]}
        position={[0, BODY.y, 0]}
        friction={0.2}
        collisionGroups={ROVER_GROUPS}
        massProperties={{
          mass: CHASSIS_MASS,
          centerOfMass: { x: 0, y: 0.2, z: 0 }, // low, near the axles, so it corners flat
          principalAngularInertia: { x: 13, y: 18, z: 9 },
          angularInertiaLocalFrame: { x: 0, y: 0, z: 0, w: 1 },
        }}
      />

      {/* The puppy's head and snout stick out past the body box: give them their own collider
          so they stop at walls instead of poking through. */}
      <CuboidCollider
        args={[0.38, 0.45, 0.21]}
        position={[0, 1.05, -0.95]}
        friction={0.2}
        collisionGroups={ROVER_GROUPS}
        massProperties={{ mass: 0.5, centerOfMass: { x: 0, y: 0, z: 0 }, principalAngularInertia: { x: 0.01, y: 0.01, z: 0.01 }, angularInertiaLocalFrame: { x: 0, y: 0, z: 0, w: 1 } }}
      />

      {/* What you see: a schnauzer puppy. The wheels are invisible suspension rays. */}
      <Puppy />
    </RigidBody>
  );
};

export default RoverCar;
