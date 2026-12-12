import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Outlines, RoundedBox, useKeyboardControls } from "@react-three/drei";
import {
  CuboidCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierRigidBody,
} from "@react-three/rapier";
import { Euler, Group, Quaternion, Vector3 } from "three";
import { Control } from "../controls";
import { ROVER_GROUPS } from "../physicsGroups";
import { playerState } from "./playerState";
import { autopilotInput, stopAutopilot } from "./autopilot";
import { useGalleryStore } from "../store";
import {
  createBackTexture,
  createFrontTexture,
  createHubTexture,
  createSideTexture,
  createTopTexture,
  createTreadTexture,
} from "./roverTextures";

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
export const GRAVITY = 20;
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
const MAX_SPEED = 8; // m/s; engine force fades out approaching this
const MAX_REVERSE = 3.5;
const BRAKE = 2; // per wheel, active braking
const COAST_BRAKE = 0.25; // rolling resistance when no throttle
const STEER_AT_REST = 0.55; // max steering angle (rad) when slow…
const STEER_AT_SPEED = 0.22; // …and at top speed, so fast turns stay controllable
const STEER_RESPONSE = 8; // how fast the wheels turn toward the target angle

const INK = "#1B1F33";
const MINT = "#7FF3D4";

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

const Wheel = ({ side, mountRef, spinRef }: {
  side: 1 | -1;
  mountRef: (group: Group | null) => void;
  spinRef: (group: Group | null) => void;
}) => {
  const tread = useMemo(createTreadTexture, []);
  const hub = useMemo(createHubTexture, []);
  return (
    <group ref={mountRef}>
      <group ref={spinRef}>
        {/* Cylinder axis is Y by default; rotate so the axle runs along X. */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, WHEEL_WIDTH, 28]} />
          <meshStandardMaterial attach="material-0" map={tread} roughness={0.9} />
          <meshStandardMaterial attach="material-1" map={hub} roughness={0.5} />
          <meshStandardMaterial attach="material-2" map={hub} roughness={0.5} />
          <Outlines thickness={0.035} color={INK} />
        </mesh>
        <mesh position={[side * (WHEEL_WIDTH / 2 + 0.02), 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.05, 12]} />
          <meshStandardMaterial color={INK} />
        </mesh>
      </group>
    </group>
  );
};

const Rover = ({ position = [0, 0, 0] }: RoverProps) => {
  const { world } = useRapier();
  const body = useRef<RapierRigidBody>(null);
  const vehicle = useRef<VehicleController | null>(null);
  const wheelMounts = useRef<(Group | null)[]>([]);
  const wheelSpins = useRef<(Group | null)[]>([]);
  const eyes = useRef<Group>(null);
  const steering = useRef(0);
  const upsideDownFor = useRef(0);
  const nextBlink = useRef(2);
  const [, getKeys] = useKeyboardControls<Control>();

  const textures = useMemo(
    () => ({
      side: createSideTexture(),
      top: createTopTexture(),
      back: createBackTexture(),
      front: createFrontTexture(),
    }),
    [],
  );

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
    if (throttle !== 0 || steerInput !== 0) stopAutopilot();
    const t = chassis.translation();
    const pilot = autopilotInput(dt, { x: t.x, z: t.z }, euler.setFromQuaternion(rotation).y, speed);
    if (pilot) {
      throttle = Math.max(-1, Math.min(1, (pilot.targetSpeed - speed) * 0.8));
      steerInput = pilot.steer;
    }
    const { openExhibit, openPhoto } = useGalleryStore.getState();
    const parked = openExhibit !== null || openPhoto !== null;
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
  useFrame((state) => {
    const controller = vehicle.current;
    const chassis = body.current;
    if (!controller || !chassis) return;

    WHEELS.forEach(({ position: [x, y, z] }, i) => {
      const mount = wheelMounts.current[i];
      const spin = wheelSpins.current[i];
      // Wheel centre sits at the end of its (compressed) suspension.
      if (mount) {
        mount.position.set(x, y - (controller.wheelSuspensionLength(i) ?? SUSPENSION_REST), z);
        mount.rotation.y = controller.wheelSteering(i) ?? 0;
      }
      if (spin) spin.rotation.x = -(controller.wheelRotation(i) ?? 0);
    });

    const t = chassis.translation();
    const r = chassis.rotation();
    rotation.set(r.x, r.y, r.z, r.w);
    forward.set(0, 0, -1).applyQuaternion(rotation);
    const v = chassis.linvel();
    playerState.position.set(t.x, t.y, t.z);
    euler.setFromQuaternion(rotation);
    playerState.yaw = euler.y;
    playerState.speed = v.x * forward.x + v.y * forward.y + v.z * forward.z;

    // Blink every few seconds.
    if (eyes.current) {
      const time = state.clock.elapsedTime;
      if (time > nextBlink.current) nextBlink.current = time + 2.5 + Math.random() * 3;
      const blinking = time > nextBlink.current - 0.12;
      eyes.current.scale.y = blinking ? 0.1 : 1;
    }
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

      {/* Body: one material per face (+x, -x, +y, -y, +z back, -z front). */}
      <mesh position={[0, BODY.y, 0]} castShadow receiveShadow>
        <boxGeometry args={[BODY.width, BODY.height, BODY.length]} />
        <meshStandardMaterial attach="material-0" map={textures.side} roughness={0.55} />
        <meshStandardMaterial attach="material-1" map={textures.side} roughness={0.55} />
        <meshStandardMaterial attach="material-2" map={textures.top} roughness={0.5} />
        <meshStandardMaterial attach="material-3" color="#7A3A12" />
        <meshStandardMaterial attach="material-4" map={textures.back} roughness={0.55} />
        <meshStandardMaterial attach="material-5" map={textures.front} roughness={0.55} />
        <Outlines thickness={0.04} color={INK} />
      </mesh>

      {/* Face screen with glowing eyes and smile. */}
      <RoundedBox args={[0.8, 0.36, 0.06]} radius={0.04} position={[0, BODY.y + 0.04, -BODY.length / 2 - 0.02]}>
        <meshStandardMaterial color="#10132A" roughness={0.2} metalness={0.3} />
      </RoundedBox>
      <group ref={eyes} position={[0, BODY.y + 0.08, -BODY.length / 2 - 0.06]}>
        {[-0.17, 0.17].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <capsuleGeometry args={[0.045, 0.07, 4, 12]} />
            <meshStandardMaterial color={MINT} emissive={MINT} emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, BODY.y - 0.06, -BODY.length / 2 - 0.06]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.09, 0.018, 8, 16, Math.PI]} />
        <meshStandardMaterial color={MINT} emissive={MINT} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>

      {/* Headlights and tail lights. */}
      {[-0.42, 0.42].map((x) => (
        <group key={x}>
          <mesh position={[x, BODY.y - 0.2, -BODY.length / 2 - 0.02]}>
            <boxGeometry args={[0.16, 0.08, 0.04]} />
            <meshStandardMaterial color="#FFF4C2" emissive="#FFE9A0" emissiveIntensity={1.4} toneMapped={false} />
          </mesh>
          <mesh position={[x, BODY.y + 0.12, BODY.length / 2 + 0.02]}>
            <boxGeometry args={[0.16, 0.1, 0.04]} />
            <meshStandardMaterial color="#FF4D4D" emissive="#FF3030" emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Antenna. */}
      <mesh position={[0.36, BODY.y + BODY.height / 2 + 0.22, 0.45]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.44, 8]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <mesh position={[0.36, BODY.y + BODY.height / 2 + 0.47, 0.45]}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshStandardMaterial color={MINT} emissive={MINT} emissiveIntensity={1.2} toneMapped={false} />
      </mesh>

      {WHEELS.map(({ position: [x] }, i) => (
        <Wheel
          key={i}
          side={x > 0 ? 1 : -1}
          mountRef={(group) => {
            wheelMounts.current[i] = group;
          }}
          spinRef={(group) => {
            wheelSpins.current[i] = group;
          }}
        />
      ))}
    </RigidBody>
  );
};

export default Rover;
