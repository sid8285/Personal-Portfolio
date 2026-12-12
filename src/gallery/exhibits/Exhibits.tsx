import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Outlines, useTexture } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { Group, SRGBColorSpace } from "three";
import { BOARD, exhibits, PHOTO, photos, VIEWING_DISTANCE, type Exhibit, type PhotoStand } from "../exhibitLayout";
import { useGalleryStore } from "../store";
import { createBoardTexture, createCaptionTexture } from "./boardTexture";

// Display stands: a tilted board per exhibit (readable from the high chase camera) and a framed
// stand per photo. All static: the rover bumps into them but nothing moves.

const INK = "#1B1F33";
const FRAME_DEPTH = 0.14;

/** Two legs and a board tilted back so its face looks up toward the camera. */
const Board = ({ exhibit }: { exhibit: Exhibit }) => {
  const texture = useMemo(() => createBoardTexture(exhibit), [exhibit]);
  const glow = useRef<Group>(null);
  const { x, z, rotationY } = exhibit.placement;

  // A ring on the floor pulses under the stand you're parked at.
  useFrame((state) => {
    if (!glow.current) return;
    const near = useGalleryStore.getState().nearExhibit === exhibit.id;
    glow.current.visible = near;
    if (near) glow.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 4) * 0.04);
  });

  return (
    <>
    <group ref={glow} position={[exhibit.standPoint.x, 0.02, exhibit.standPoint.z]} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.0, 2.4, 64]} />
        <meshBasicMaterial color={exhibit.accent} transparent opacity={0.85} />
      </mesh>
    </group>
    <group position={[x, 0, z]} rotation={[0, rotationY, 0]}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (BOARD.width / 2 - 0.35), BOARD.lift / 2 + 0.3, -0.35]} castShadow>
          <boxGeometry args={[0.16, BOARD.lift + 0.6, 0.16]} />
          <meshStandardMaterial color={INK} />
        </mesh>
      ))}
      <group position={[0, BOARD.lift + BOARD.height / 2, 0]} rotation={[-BOARD.tilt, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[BOARD.width + 0.2, BOARD.height + 0.2, FRAME_DEPTH]} />
          <meshStandardMaterial color={exhibit.accent} />
          <Outlines thickness={0.05} color={INK} />
        </mesh>
        <mesh position={[0, 0, FRAME_DEPTH / 2 + 0.005]}>
          <planeGeometry args={[BOARD.width, BOARD.height]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      </group>
    </group>
    </>
  );
};

const Photo = ({ stand }: { stand: PhotoStand }) => {
  const image = useTexture(stand.photo.src);
  image.colorSpace = SRGBColorSpace;
  image.anisotropy = 8;
  const caption = useMemo(() => createCaptionTexture(stand.photo.caption, stand.accent), [stand]);
  const width = PHOTO.height * stand.photo.aspect;
  const { x, z, rotationY } = stand.placement;
  const centreY = 0.5 + PHOTO.height / 2;

  return (
    <group position={[x, 0, z]} rotation={[0, rotationY, 0]}>
      {/* Easel legs. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (width / 2 - 0.2), centreY / 2, -0.3]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[0.12, centreY + 0.4, 0.12]} />
          <meshStandardMaterial color="#8A5A2B" />
        </mesh>
      ))}
      <group position={[0, centreY, 0]} rotation={[-0.25, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[width + 0.3, PHOTO.height + 0.3, FRAME_DEPTH]} />
          <meshStandardMaterial color="#C9A227" metalness={0.3} roughness={0.5} />
          <Outlines thickness={0.05} color={INK} />
        </mesh>
        <mesh position={[0, 0, FRAME_DEPTH / 2 + 0.005]}>
          <planeGeometry args={[width, PHOTO.height]} />
          <meshBasicMaterial map={image} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 0.32, 0.45]} rotation={[-0.9, 0, 0]}>
        <planeGeometry args={[Math.max(2.4, width + 0.6), 0.45]} />
        <meshBasicMaterial map={caption} toneMapped={false} />
      </mesh>
    </group>
  );
};

const Exhibits = () => (
  <>
    <RigidBody type="fixed" colliders={false}>
      {exhibits.map(({ id, placement }) => (
        <CuboidCollider
          key={id}
          args={[BOARD.width / 2 + 0.1, 1, 0.55]}
          position={[placement.x, 1, placement.z]}
          rotation={[0, placement.rotationY, 0]}
        />
      ))}
      {photos.map(({ id, placement, photo }) => (
        <CuboidCollider
          key={id}
          args={[(PHOTO.height * photo.aspect) / 2 + 0.15, 1, 0.5]}
          position={[placement.x, 1, placement.z]}
          rotation={[0, placement.rotationY, 0]}
        />
      ))}
    </RigidBody>
    {exhibits.map((exhibit) => (
      <Board key={exhibit.id} exhibit={exhibit} />
    ))}
    {photos.map((stand) => (
      <Photo key={stand.id} stand={stand} />
    ))}
  </>
);

export default Exhibits;
