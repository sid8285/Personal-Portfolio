import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Outlines, RoundedBox, useKeyboardControls } from "@react-three/drei";
import { CuboidCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { Euler, Group, Quaternion, Vector3 } from "three";
import { Control } from "../controls";
import { playerState } from "./playerState";
import {
  createBackTexture,
  createFrontTexture,
  createHubTexture,
  createSideTexture,
  createTopTexture,
  createTreadTexture,
} from "./roverTextures";

// Dimensions in metres. The rover's origin sits on the ground, so wheels of radius
// WHEEL_RADIUS centred at y = WHEEL_RADIUS touch the floor exactly (no clipping).
const WHEEL_RADIUS = 0.3;
const WHEEL_WIDTH = 0.22;
const BODY = { width: 1.2, height: 0.62, length: 1.5, y: 0.72 };
const WHEEL_X = BODY.width / 2 + WHEEL_WIDTH / 2 - 0.02;
const WHEEL_Z = 0.5;

// Arcade driving feel.
const MAX_SPEED = 7;
const MAX_REVERSE = 3.5;
const ACCELERATION = 2.8; // how quickly speed approaches the target (per second)
const BRAKING = 5;
const TURN_RATE = 2.4; // rad/s at full speed
const MAX_STEER_ANGLE = 0.45;

const INK = "#1B1F33";
const MINT = "#7FF3D4";

const forward = new Vector3();
const rotation = new Quaternion();
const euler = new Euler(0, 0, 0, "YXZ");

interface RoverProps {
  position?: [number, number, number];
}

const Wheel = ({ position, spinRef, steerRef, side }: {
  position: [number, number, number];
  spinRef: (mesh: Group | null) => void;
  steerRef?: (group: Group | null) => void;
  side: 1 | -1;
}) => {
  const tread = useMemo(createTreadTexture, []);
  const hub = useMemo(createHubTexture, []);
  return (
    <group position={position} ref={steerRef}>
      <group ref={spinRef}>
        {/* Cylinder axis is Y by default; rotate so the axle runs along X. */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, WHEEL_WIDTH, 28]} />
          <meshStandardMaterial attach="material-0" map={tread} roughness={0.9} />
          <meshStandardMaterial attach="material-1" map={hub} roughness={0.5} />
          <meshStandardMaterial attach="material-2" map={hub} roughness={0.5} />
          <Outlines thickness={0.035} color={INK} />
        </mesh>
        {/* Hub nut on the outside face. */}
        <mesh position={[side * (WHEEL_WIDTH / 2 + 0.02), 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.05, 12]} />
          <meshStandardMaterial color={INK} />
        </mesh>
      </group>
    </group>
  );
};

const Rover = ({ position = [0, 0, 0] }: RoverProps) => {
  const body = useRef<RapierRigidBody>(null);
  const chassis = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const wheelSpins = useRef<(Group | null)[]>([]);
  const frontSteers = useRef<(Group | null)[]>([]);
  const speed = useRef(0);
  const wheelAngle = useRef(0);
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

  useFrame((state, rawDelta) => {
    const rb = body.current;
    if (!rb) return;
    const delta = Math.min(rawDelta, 1 / 30); // avoid jumps after a tab switch

    const { forward: up, back: down, left, right } = getKeys();
    const throttle = (up ? 1 : 0) - (down ? 1 : 0);
    const steer = (left ? 1 : 0) - (right ? 1 : 0);

    // Ease speed toward the target; brake harder when reversing direction or coasting.
    const target = throttle > 0 ? MAX_SPEED : throttle < 0 ? -MAX_REVERSE : 0;
    const rate = throttle === 0 || Math.sign(target) !== Math.sign(speed.current) ? BRAKING : ACCELERATION;
    speed.current += (target - speed.current) * Math.min(1, rate * delta);
    if (Math.abs(speed.current) < 0.01) speed.current = 0;

    // Like a car: turning needs movement, and reversing flips the steering.
    const speedFactor = speed.current / MAX_SPEED;
    const yawRate = steer * TURN_RATE * Math.sign(speedFactor) * Math.min(1, Math.abs(speedFactor) * 2.5);

    const r = rb.rotation();
    rotation.set(r.x, r.y, r.z, r.w);
    forward.set(0, 0, -1).applyQuaternion(rotation);
    const current = rb.linvel();
    rb.setLinvel({ x: forward.x * speed.current, y: current.y, z: forward.z * speed.current }, true);
    rb.setAngvel({ x: 0, y: yawRate, z: 0 }, true);

    // If a wall stops the rover, drop the remembered speed so it doesn't "push" forever.
    const actual = current.x * forward.x + current.z * forward.z;
    if (Math.abs(actual) < Math.abs(speed.current) * 0.3 && Math.abs(speed.current) > 1) {
      speed.current *= 0.9;
    }

    // Share position and heading with the camera.
    const t = rb.translation();
    playerState.position.set(t.x, t.y, t.z);
    euler.setFromQuaternion(rotation);
    playerState.yaw = euler.y;
    playerState.speed = speed.current;

    // Visuals: spin wheels by distance travelled, steer the front pair, lean the chassis.
    wheelAngle.current -= (speed.current / WHEEL_RADIUS) * delta;
    for (const wheel of wheelSpins.current) if (wheel) wheel.rotation.x = wheelAngle.current;
    for (const steerGroup of frontSteers.current) if (steerGroup) steerGroup.rotation.y = steer * MAX_STEER_ANGLE;
    if (chassis.current) {
      const lean = (target - speed.current) / MAX_SPEED;
      chassis.current.rotation.x += (-lean * 0.08 - chassis.current.rotation.x) * Math.min(1, 8 * delta);
      chassis.current.rotation.z += (steer * speedFactor * 0.05 - chassis.current.rotation.z) * Math.min(1, 8 * delta);
      chassis.current.position.y = Math.sin(state.clock.elapsedTime * 18) * 0.008 * Math.abs(speedFactor);
    }

    // Blink every few seconds.
    if (eyes.current) {
      const time = state.clock.elapsedTime;
      if (time > nextBlink.current) nextBlink.current = time + 2.5 + Math.random() * 3;
      const blinking = nextBlink.current - time > 0 && time > nextBlink.current - 0.12;
      eyes.current.scale.y = blinking ? 0.1 : 1;
    }
  });

  const wheelPositions: [number, number, number][] = [
    [WHEEL_X, WHEEL_RADIUS, -WHEEL_Z],
    [-WHEEL_X, WHEEL_RADIUS, -WHEEL_Z],
    [WHEEL_X, WHEEL_RADIUS, WHEEL_Z],
    [-WHEEL_X, WHEEL_RADIUS, WHEEL_Z],
  ];

  return (
    <RigidBody
      ref={body}
      position={position}
      colliders={false}
      enabledRotations={[false, true, false]}
      linearDamping={0}
      angularDamping={4}
      ccd
      canSleep={false}
    >
      {/* Collider spans from the ground to the roof so the rover rests with wheels on the floor. */}
      <CuboidCollider args={[WHEEL_X + WHEEL_WIDTH / 2, 0.52, BODY.length / 2]} position={[0, 0.52, 0]} friction={0} />

      <group ref={chassis}>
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
      </group>

      {wheelPositions.map((wheelPosition, i) => (
        <Wheel
          key={i}
          position={wheelPosition}
          side={wheelPosition[0] > 0 ? 1 : -1}
          spinRef={(group) => {
            wheelSpins.current[i] = group;
          }}
          steerRef={
            i < 2
              ? (group) => {
                  frontSteers.current[i] = group;
                }
              : undefined
          }
        />
      ))}
    </RigidBody>
  );
};

export default Rover;
