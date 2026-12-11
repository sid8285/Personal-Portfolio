import { useMemo } from "react";
import { Outlines } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

// Milestone 2 test room: a closed square room for tuning driving and the camera.
// Milestone 3 replaces it with the Main Hall and themed rooms built from data.

const SIZE = 24;
const WALL_HEIGHT = 3;
const WALL_THICKNESS = 0.5;
const INK = "#1B1F33";

function createFloorTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#F3EBDD";
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "#ECE2D0";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillRect(64, 64, 64, 64);
    ctx.strokeStyle = "#E0D4BE";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 128, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(SIZE / 2, SIZE / 2);
  texture.anisotropy = 8;
  return texture;
}

const Wall = ({ position, size, color }: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
}) => (
  <RigidBody type="fixed" colliders="cuboid" position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
      <Outlines thickness={0.05} color={INK} />
    </mesh>
  </RigidBody>
);

/** A plinth the rover has to steer around (static: nothing gets knocked over). */
const Plinth = ({ position, color }: { position: [number, number, number]; color: string }) => (
  <RigidBody type="fixed" colliders="cuboid" position={position}>
    <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.4, 1, 1.4]} />
      <meshStandardMaterial color={color} />
      <Outlines thickness={0.05} color={INK} />
    </mesh>
  </RigidBody>
);

/** A test exhibit frame on the north wall to judge scale from the chase camera. */
const TestFrame = () => (
  <group position={[0, 1.7, -SIZE / 2 + WALL_THICKNESS / 2 + 0.06]}>
    <mesh castShadow>
      <boxGeometry args={[3.2, 2.2, 0.12]} />
      <meshStandardMaterial color="#FFFFFF" />
      <Outlines thickness={0.05} color={INK} />
    </mesh>
    <mesh position={[0, 0, 0.07]}>
      <planeGeometry args={[2.8, 1.8]} />
      <meshStandardMaterial color="#1E4A3A" />
    </mesh>
    <mesh position={[-0.4, 0.3, 0.08]}>
      <planeGeometry args={[1.4, 0.3]} />
      <meshStandardMaterial color="#A8E6A1" />
    </mesh>
    <mesh position={[0.7, -0.4, 0.08]}>
      <circleGeometry args={[0.35, 32]} />
      <meshStandardMaterial color="#FF8A3D" />
    </mesh>
  </group>
);

const TestRoom = () => {
  const floorTexture = useMemo(createFloorTexture, []);
  const half = SIZE / 2;
  const wallY = WALL_HEIGHT / 2;

  return (
    <group>
      {/* Floor: a thin static slab so the rover has something solid to rest on. */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[half, 0.25, half]} position={[0, -0.25, 0]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[SIZE, SIZE]} />
          <meshStandardMaterial map={floorTexture} />
        </mesh>
      </RigidBody>

      <Wall position={[0, wallY, -half]} size={[SIZE, WALL_HEIGHT, WALL_THICKNESS]} color="#E6E1D4" />
      <Wall position={[0, wallY, half]} size={[SIZE, WALL_HEIGHT, WALL_THICKNESS]} color="#E6E1D4" />
      <Wall position={[-half, wallY, 0]} size={[WALL_THICKNESS, WALL_HEIGHT, SIZE]} color="#F4F1E8" />
      <Wall position={[half, wallY, 0]} size={[WALL_THICKNESS, WALL_HEIGHT, SIZE]} color="#F4F1E8" />

      <TestFrame />
      <Plinth position={[-5, 0, -3]} color="#9AD1D4" />
      <Plinth position={[5, 0, -3]} color="#F4D35E" />
      <Plinth position={[-5, 0, 5]} color="#C3B1E1" />
      <Plinth position={[5, 0, 5]} color="#F2A7C3" />
    </group>
  );
};

export default TestRoom;
