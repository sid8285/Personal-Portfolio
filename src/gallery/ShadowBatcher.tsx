import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Vector3, type Material, type Object3D, type Side } from "three";

// Phones: the shadow pass drew every object near the puppy one by one, about 500 draws a frame,
// four times as many as the picture itself. Almost all of them are walls, furniture and props that
// never move. This combines the still ones in each patch of floor into one shape that only the
// shadow pass sees, so their shadows cost a few draws instead of hundreds. What's on
// screen is unchanged: the objects themselves still draw normally, and their shadows are the same
// shapes in the same places.
//
// Anything that moves (the puppy, the dogs, things it pushes) keeps casting its own shadow. Every
// combined object is watched each frame: if it moves, hides or goes away, it goes back to casting
// its own shadow and its patch is rebuilt. New or moved objects are combined once they've stayed
// still for a moment.

const PROXY_LAYER = 1;
const CELL = 10; // metres: the size of each patch of floor
const SCAN_EVERY = 0.5; // seconds between looks for newly still objects

interface Tracked {
  mesh: Mesh;
  cell: string;
  key: string; // which proxy within the cell (by which faces cast shadows)
  matrix: Float32Array;
}

const sameMatrix = (m: Matrix4, saved: Float32Array) => {
  const e = m.elements;
  for (let i = 0; i < 16; i++) if (Math.abs(e[i] - saved[i]) > 1e-5) return false;
  return true;
};

/** Meshes whose shadow is just their shape: no cut-outs, bending or special shadow material. */
function combinable(object: Object3D): object is Mesh {
  if (!(object as Mesh).isMesh || (object as { isSkinnedMesh?: boolean }).isSkinnedMesh || (object as { isInstancedMesh?: boolean }).isInstancedMesh) return false;
  const mesh = object as Mesh;
  const material = mesh.material as Material & { alphaMap?: unknown; displacementMap?: unknown; map?: unknown };
  if (!material || Array.isArray(mesh.material)) return false;
  if (mesh.customDepthMaterial || material.alphaTest > 0 || material.alphaMap || material.displacementMap) return false;
  if (material.transparent && material.map) return false;
  if (material.clippingPlanes?.length) return false;
  const geometry = mesh.geometry;
  if (!geometry?.attributes.position || geometry.morphAttributes.position) return false;
  if (geometry.drawRange.start !== 0 || Number.isFinite(geometry.drawRange.count)) return false;
  return mesh.layers.isEnabled(0);
}

/** Still in the scene and shown: every parent visible, up to the scene itself. */
function attached(object: Object3D, scene: Object3D) {
  for (let o: Object3D | null = object; o; o = o.parent) {
    if (!o.visible) return false;
    if (o === scene) return true;
  }
  return false;
}

const centre = new Vector3();
function cellOf(mesh: Mesh) {
  const geometry = mesh.geometry;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  centre.copy(geometry.boundingSphere!.center).applyMatrix4(mesh.matrixWorld);
  return `${Math.floor(centre.x / CELL)},${Math.floor(centre.z / CELL)}`;
}

const keyOf = (mesh: Mesh) => {
  const material = mesh.material as Material;
  return `${material.side}|${material.shadowSide ?? "-"}`;
};

/** One shape from many meshes, in world space, position only (all a shadow needs). */
function merge(meshes: Mesh[]): BufferGeometry {
  let vertices = 0;
  let indices = 0;
  for (const { geometry } of meshes) {
    const count = geometry.attributes.position.count;
    vertices += count;
    indices += geometry.index ? geometry.index.count : count;
  }
  const positions = new Float32Array(vertices * 3);
  const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  const v = new Vector3();
  let vo = 0;
  let io = 0;
  for (const mesh of meshes) {
    const { geometry } = mesh;
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      positions[(vo + i) * 3] = v.x;
      positions[(vo + i) * 3 + 1] = v.y;
      positions[(vo + i) * 3 + 2] = v.z;
    }
    if (geometry.index) for (let i = 0; i < geometry.index.count; i++) index[io++] = geometry.index.getX(i) + vo;
    else for (let i = 0; i < position.count; i++) index[io++] = vo + i;
    vo += position.count;
  }
  const merged = new BufferGeometry();
  merged.setAttribute("position", new BufferAttribute(positions, 3));
  merged.setIndex(new BufferAttribute(index, 1));
  merged.computeBoundingSphere();
  return merged;
}

const ShadowBatcher = () => {
  const scene = useThree((state) => state.scene);
  const gl = useThree((state) => state.gl);
  const proxies = useMemo(() => new Group(), []);
  const state = useMemo(
    () => ({
      tracked: new Map<Mesh, Tracked>(),
      /** Casters seen still once: combined if they're still in the same place next look. */
      pending: new Map<Mesh, Float32Array>(),
      cells: new Map<string, Mesh[]>(), // cell+key → its proxy meshes
      dirty: new Set<string>(),
      sinceScan: SCAN_EVERY,
    }),
    [],
  );

  useEffect(() => {
    proxies.name = "shadow-proxies";
    scene.add(proxies);
    // The combined shapes live on layer 1, which the camera doesn't show. three.js picks what the
    // shadow pass draws by the *camera's* layers, so let the camera see layer 1 just while shadows
    // are drawn. (What's on screen was already decided before the shadow pass runs.)
    const shadowMap = gl.shadowMap;
    const render = shadowMap.render;
    shadowMap.render = function (lights, renderScene, camera) {
      const had = camera.layers.isEnabled(PROXY_LAYER);
      camera.layers.enable(PROXY_LAYER);
      try {
        render.call(this, lights, renderScene, camera);
      } finally {
        if (!had) camera.layers.disable(PROXY_LAYER);
      }
    };
    const { tracked } = state;
    return () => {
      shadowMap.render = render;
      for (const { mesh } of tracked.values()) mesh.castShadow = true;
      tracked.clear();
      scene.remove(proxies);
      proxies.children.forEach((child) => (child as Mesh).geometry.dispose());
      proxies.clear();
    };
  }, [scene, gl, proxies, state]);

  useFrame((_, delta) => {
    const { tracked, pending, dirty } = state;

    // Every frame: anything combined that has moved, hidden or gone casts its own shadow again.
    for (const entry of tracked.values()) {
      if (attached(entry.mesh, scene) && sameMatrix(entry.mesh.matrixWorld, entry.matrix)) continue;
      entry.mesh.castShadow = true;
      delete entry.mesh.userData.shadowBatched;
      tracked.delete(entry.mesh);
      dirty.add(`${entry.cell}#${entry.key}`);
    }

    // Now and then: combine casters that have stayed still since the last look.
    state.sinceScan += delta;
    if (state.sinceScan >= SCAN_EVERY) {
      state.sinceScan = 0;
      const seen = new Set<Mesh>();
      scene.traverseVisible((o) => {
        if (o === proxies || !(o as Mesh).castShadow || tracked.has(o as Mesh) || !combinable(o)) return;
        const mesh = o as Mesh;
        seen.add(mesh);
        const before = pending.get(mesh);
        if (before && sameMatrix(mesh.matrixWorld, before)) {
          pending.delete(mesh);
          const entry: Tracked = { mesh, cell: cellOf(mesh), key: keyOf(mesh), matrix: Float32Array.from(mesh.matrixWorld.elements) };
          tracked.set(mesh, entry);
          mesh.castShadow = false;
          mesh.userData.shadowBatched = true; // for checking: the shadow its proxy now casts
          dirty.add(`${entry.cell}#${entry.key}`);
        } else {
          pending.set(mesh, Float32Array.from(mesh.matrixWorld.elements));
        }
      });
      for (const mesh of pending.keys()) if (!seen.has(mesh)) pending.delete(mesh);
    }

    // Rebuild the patches that changed.
    if (dirty.size === 0) return;
    const members = new Map<string, Mesh[]>();
    for (const entry of tracked.values()) {
      const id = `${entry.cell}#${entry.key}`;
      if (!dirty.has(id)) continue;
      const list = members.get(id) ?? [];
      list.push(entry.mesh);
      members.set(id, list);
    }
    for (const id of dirty) {
      for (const old of state.cells.get(id) ?? []) {
        proxies.remove(old);
        old.geometry.dispose();
        (old.material as Material).dispose();
      }
      state.cells.delete(id);
      const list = members.get(id);
      if (!list?.length) continue;
      const material = list[0].material as Material;
      const proxy = new Mesh(merge(list), new MeshBasicMaterial({ side: material.side as Side, colorWrite: false }));
      (proxy.material as Material).shadowSide = material.shadowSide;
      proxy.castShadow = true;
      proxy.layers.set(PROXY_LAYER);
      proxy.matrixAutoUpdate = false;
      proxy.updateMatrixWorld(true);
      proxies.add(proxy);
      state.cells.set(id, [proxy]);
    }
    dirty.clear();
  });

  return null;
};

export default ShadowBatcher;
