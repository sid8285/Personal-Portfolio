import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { Ball, Block, type V3 } from "../props/parts";
import { playerState, trickProgress } from "./playerState";

// The player: a toy-style schnauzer puppy. It faces -z like the vehicle it rides on (the physics
// is still the ray-cast car underneath); its legs trot with the speed and its tail never stops.

const COAT = "#6F7378"; // salt-and-pepper grey
const DARK = "#43464C";
const SILVER = "#E4E2DC"; // beard, brows and legs
const NOSE = "#16171B";

const PUPPY_SCALE = 0.95;
const TONGUE = "#E8788A";

/** Hip positions: front right, front left, back right, back left. */
const HIPS: V3[] = [
  [0.26, 0.48, -0.42],
  [-0.26, 0.48, -0.42],
  [0.26, 0.48, 0.42],
  [-0.26, 0.48, 0.42],
];
/** Backflip: how high he jumps (m) and the height of his middle, which he flips around. */
const FLIP_HEIGHT = 1.3;
const FLIP_PIVOT = 0.75;

const smoothstep = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** One leg hung from its hip so it can swing. */
const Leg = ({ hip, legRef }: { hip: V3; legRef: (group: Group | null) => void }) => (
  <group position={hip} ref={legRef}>
    <Block size={[0.2, 0.42, 0.22]} position={[0, -0.2, 0]} color={SILVER} />
    <Ball radius={0.13} scale={[1, 0.6, 1.25]} position={[0, -0.42, -0.04]} color={SILVER} outline={false} />
  </group>
);

const Puppy = () => {
  const legs = useRef<(Group | null)[]>([]);
  const tail = useRef<Group>(null);
  const head = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const body = useRef<Group>(null);
  const flip = useRef<Group>(null);
  const phase = useRef(0);
  const nextBlink = useRef(2);

  useFrame((state, delta) => {
    // Trick: a backflip. Crouch, spring up, one full turn backwards with the legs tucked, then a
    // little squash on landing.
    const trick = trickProgress();
    const air = trick === null ? 0 : Math.min(1, Math.max(0, (trick - 0.2) / 0.62));
    const airborne = trick !== null && trick > 0.2 && trick < 0.82;
    const crouch = trick === null ? 0 : smoothstep(0, 0.14, trick) * (1 - smoothstep(0.16, 0.22, trick)) + smoothstep(0.8, 0.86, trick) * (1 - smoothstep(0.88, 1, trick));
    const tuck = airborne ? Math.sin(Math.PI * air) : 0;
    if (flip.current) {
      flip.current.position.y = FLIP_PIVOT + 4 * FLIP_HEIGHT * air * (1 - air) - crouch * 0.14;
      flip.current.rotation.x = airborne ? Math.PI * 2 * smoothstep(0.08, 0.92, air) : 0;
    }
    const speed = trick === null ? playerState.speed : 0;
    const moving = Math.min(Math.abs(speed) / 4, 1);
    phase.current += delta * (4 + Math.abs(speed) * 2.2) * Math.sign(speed || 1);
    const swing = Math.sin(phase.current) * 0.7 * moving;
    legs.current.forEach((leg, i) => {
      if (!leg) return;
      const trot = i === 0 || i === 3 ? swing : -swing; // diagonal pairs move together
      const tucked = (i < 2 ? -1.1 : 1.1) * tuck; // front paws fold back, hind legs forward
      leg.rotation.x = trot + tucked;
    });
    const time = state.clock.elapsedTime;
    if (body.current) {
      body.current.position.y = Math.abs(Math.sin(phase.current)) * 0.05 * moving;
    }
    // Each bark snaps the head up and lets it fall back.
    const now = performance.now() / 1000;
    const woof = playerState.barkTimes.reduce((most, start) => {
      const age = now - start;
      return age < 0 || age > 0.3 ? most : Math.max(most, age < 0.04 ? age / 0.04 : 1 - (age - 0.04) / 0.26);
    }, 0);
    if (head.current) {
      head.current.rotation.x = Math.sin(phase.current * 2) * 0.05 * moving + woof * 0.32 + tuck * 0.3;
      head.current.rotation.z = (1 - moving) * Math.sin(time * 0.9) * 0.12; // curious head tilt
    }
    if (tail.current) tail.current.rotation.z = Math.sin(time * (moving > 0.2 ? 14 : 9)) * 0.55;
    if (eyes.current) {
      if (time > nextBlink.current) nextBlink.current = time + 2.5 + Math.random() * 3;
      eyes.current.scale.y = time > nextBlink.current - 0.12 ? 0.1 : 1;
    }
  });

  const legRef = (i: number) => (group: Group | null) => {
    legs.current[i] = group;
  };

  return (
    // Shifted back a little so the body sits over the physics box and only the head pokes out
    // in front (Rover gives the head its own collider).
    <group ref={flip} position={[0, FLIP_PIVOT, 0]}>
      <group scale={PUPPY_SCALE} position={[0, -FLIP_PIVOT, 0.15]}>
        {HIPS.map((hip, i) => (
          <Leg key={i} hip={hip} legRef={legRef(i)} />
        ))}
  
        <group ref={body}>
          {/* Body: grey back, silver belly. */}
          <Block size={[0.78, 0.5, 1.25]} position={[0, 0.72, 0]} color={COAT} />
          <Block size={[0.7, 0.14, 1.0]} position={[0, 0.46, -0.05]} color={SILVER} outline={false} />
          {/* Darker saddle along the back, silver fur skirting the sides. */}
          <Block size={[0.6, 0.06, 0.9]} position={[0, 0.98, 0.05]} color={DARK} outline={false} />
          {[-1, 1].map((side) => (
            <Block key={side} size={[0.06, 0.16, 1.05]} position={[side * 0.4, 0.52, -0.02]} color={SILVER} outline={false} />
          ))}
  
          {/* Short tail pointing up. */}
          <group ref={tail} position={[0, 0.9, 0.6]}>
            <Block size={[0.12, 0.3, 0.12]} position={[0, 0.13, 0.03]} rotation={[0.35, 0, 0]} color={DARK} />
          </group>
  
          <group ref={head} position={[0, 1.12, -0.66]}>
            {/* Big puppy head and long muzzle; a lighter stripe down the forehead. */}
            <Block size={[0.72, 0.56, 0.6]} position={[0, 0.08, 0]} color={COAT} />
            <Block size={[0.2, 0.02, 0.5]} position={[0, 0.37, -0.04]} color="#9A9EA4" outline={false} />
            <Block size={[0.44, 0.3, 0.36]} position={[0, -0.06, -0.42]} color={COAT} />
            {/* Big silver beard and moustache: the schnauzer look. */}
            <Block size={[0.48, 0.3, 0.3]} position={[0, -0.22, -0.48]} color={SILVER} />
            <Ball radius={0.17} scale={[1.45, 0.9, 0.8]} position={[0, -0.36, -0.42]} color={SILVER} outline={false} />
            {/* Moustache tufts flaring out to the sides, so the beard reads from above. */}
            {[-1, 1].map((side) => (
              <Ball key={side} radius={0.13} scale={[1.2, 0.8, 1]} position={[side * 0.24, -0.16, -0.52]} color={SILVER} outline={false} />
            ))}
            <Block size={[0.1, 0.05, 0.04]} position={[0, -0.3, -0.63]} color={TONGUE} outline={false} />
            <Ball radius={0.075} scale={[1.3, 0.9, 1]} position={[0, 0.04, -0.62]} color={NOSE} outline={false} />
            {/* Eyes under bushy brows. */}
            <group ref={eyes} position={[0, 0.14, -0.285]}>
              {[-0.15, 0.15].map((x) => (
                <Ball key={x} radius={0.06} position={[x, 0, 0]} color={NOSE} outline={false} detail={2} />
              ))}
            </group>
            {[-1, 1].map((side) => (
              <Block key={side} size={[0.24, 0.08, 0.14]} position={[side * 0.15, 0.24, -0.3]} rotation={[0, 0, side * -0.25]} color={SILVER} outline={false} />
            ))}
            {/* Folded ears flopping forward over the forehead corners. */}
            {[-1, 1].map((side) => (
              <Block
                key={side}
                size={[0.26, 0.07, 0.3]}
                position={[side * 0.3, 0.38, -0.08]}
                rotation={[-0.35, 0, side * -0.55]}
                color={DARK}
              />
            ))}
            {/* Red collar with a tag. */}
            <Block size={[0.66, 0.08, 0.5]} position={[0, -0.22, 0.12]} color="#D94A3D" outline={false} />
            <Ball radius={0.05} position={[0, -0.3, -0.14]} color="#F2C230" outline={false} />
          </group>
        </group>
      </group>
    </group>
  );
};

export default Puppy;
