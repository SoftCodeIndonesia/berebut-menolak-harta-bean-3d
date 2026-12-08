import * as THREE from 'three';

const outlineMaterialCache = new Map<number, THREE.MeshBasicMaterial>();

export function getOutlineMaterial(color = 0x111111): THREE.MeshBasicMaterial {
  let mat = outlineMaterialCache.get(color);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.BackSide,
    });
    outlineMaterialCache.set(color, mat);
  }
  return mat;
}

/**
 * Adds a crisp cartoon-3D inverted-hull black ink outline around a mesh.
 */
export function addInkOutline(
  mesh: THREE.Mesh,
  scaleFactor = 1.045,
  color = 0x111111
): THREE.Mesh {
  const outline = new THREE.Mesh(mesh.geometry, getOutlineMaterial(color));
  outline.scale.setScalar(scaleFactor);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}

/**
 * Adds crisp dark architectural edge lines (used on stone battlements, boxes, planks).
 */
export function addEdgeLines(
  mesh: THREE.Mesh,
  thresholdAngle = 25,
  color = 0x181412
): THREE.LineSegments {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color })
  );
  mesh.add(line);
  return line;
}
