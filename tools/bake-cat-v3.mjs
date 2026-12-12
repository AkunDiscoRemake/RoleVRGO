
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Exporta as peças do GLB original no espaço usado pelo avatar.
// Origem do tronco do Prisma3D: (-.006, 0, -.211). O focinho aponta para +X.
const raw = fs.readFileSync(new URL('../assets/cat-v3.glb', import.meta.url));
const document = await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), '');
const scene = document.scene;
scene.updateMatrixWorld(true);
const bounds = new THREE.Box3().setFromObject(scene);
const scale = 1.33 / (bounds.max.y - bounds.min.y);
const transform = new THREE.Matrix4().makeRotationY(Math.PI / 2)
  .multiply(new THREE.Matrix4().makeScale(scale, scale, scale))
  .multiply(new THREE.Matrix4().makeTranslation(.006, -bounds.min.y, .211));
const pieces = [];

scene.traverse((mesh) => {
  if (!mesh.isMesh) return;
  const g = mesh.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(transform, mesh.matrixWorld));
  const name = mesh.name;
  const part = name === 'prisma-m0' ? 3 : name === 'prisma-m1' ? 2 : name === 'prisma-m2' ? 0 :
    /^prisma-m(?:3_|15$|16$)/.test(name) ? 4 : 1;
  const accent = /^prisma-m(?:6|7|8|9|14)$/.test(name);
  const index = [...g.index.array];
  if (mesh.matrixWorld.determinant() < 0) {
    for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  }
  const rounded = (v) => +v.toFixed(5);
  pieces.push({
    part, accent, position: [...g.attributes.position.array].map(rounded),
    normal: [...g.attributes.normal.array].map(rounded), index
  });
  g.dispose();
});
if (pieces.length !== 22) throw new Error('O GLB não contém as 22 peças esperadas.');
fs.writeFileSync(new URL('../src/cat-v3.json', import.meta.url), JSON.stringify(pieces) + '\n');

