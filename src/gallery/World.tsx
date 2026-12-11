import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, RoundedBox } from "@react-three/drei";
import type { Group } from "three";

// Milestone 1 placeholder: proves the 3D pipeline (lazy chunk, canvas, lighting) works.
// Milestone 2 replaces this with the drivable rover in a test room.

const PlaceholderRover = () => {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.6;
  });

  return (
    <group ref={ref} position={[0, 0.55, 0]}>
      <RoundedBox args={[1.4, 0.8, 1.2]} radius={0.12} castShadow>
        <meshStandardMaterial color="#FF8A3D" />
      </RoundedBox>
      <mesh position={[0.71, 0.05, 0]}>
        <boxGeometry args={[0.02, 0.45, 0.8]} />
        <meshStandardMaterial color="#1B1F33" />
      </mesh>
      {[
        [0.45, -0.4, 0.65],
        [-0.45, -0.4, 0.65],
        [0.45, -0.4, -0.65],
        [-0.45, -0.4, -0.65],
      ].map((position, i) => (
        <mesh key={i} position={position as [number, number, number]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 0.18, 20]} />
          <meshStandardMaterial color="#1B1F33" />
        </mesh>
      ))}
    </group>
  );
};

const World = () => (
  <Canvas shadows dpr={[1, 1.5]} camera={{ position: [6, 6, 6], fov: 40 }}>
    <color attach="background" args={["#232842"]} />
    <ambientLight intensity={0.6} />
    <directionalLight position={[5, 8, 3]} intensity={1.6} castShadow />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[8, 8]} />
      <meshStandardMaterial color="#F3EBDD" />
    </mesh>
    <ContactShadows position={[0, 0.01, 0]} opacity={0.4} blur={2} />
    <PlaceholderRover />
  </Canvas>
);

export default World;
