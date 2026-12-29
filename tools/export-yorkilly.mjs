import { Document, NodeIO } from '@gltf-transform/core'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as T from 'three'
import { strict as assert } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { figure } from '../src/yorkCast.js'

const out = process.argv[2] || 'build/Yorkilly'
const io = new NodeIO()
const names = ['Stevenlly', 'Vulto', 'Ferrao', 'Dummy-Violeta', 'Dummy-Ambar', 'Dummy-Jade']
await mkdir(out, { recursive: true })

// Validate the indexed, closed solids before splitting the game geometry into editable pieces.
function audit(g) {
  const v = g.attributes.position,
    edges = new Map(),
    faces = new Set()
  const vertex = (i) => new T.Vector3().fromBufferAttribute(v, i)
  assert(g.boundingBox.min.y > -0.04 && g.boundingBox.max.y < 3 && g.boundingBox.min.z > -1.5 && g.boundingBox.max.z < 1.5)
  for (const attr of Object.values(g.attributes)) assert(attr.array.every(Number.isFinite))
  for (let i = 0; i < g.index.count; i += 3) {
    const ids = g.index.array.slice(i, i + 3)
    assert(ids.every((x) => x < v.count))
    const [a, b, c] = Array.from(ids, vertex)
    assert(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-20, 'Face sem área ' + i)
    const key = ids.slice().sort().join(',')
    assert(!faces.has(key), 'Triângulo duplicado')
    faces.add(key)
    ids.forEach((x, j) => {
      const y = ids[(j + 1) % 3],
        k = Math.min(x, y) + ':' + Math.max(x, y)
      const pair = edges.get(k) || [0, 0]
      pair[x < y ? 0 : 1]++
      edges.set(k, pair)
    })
  }
  for (const [k, [a, b]] of edges) assert(a === 1 && b === 1, 'Contorno irregular ' + k)
}
for (const [i, name] of names.entries()) {
  const parts = [],
    g = figure(i, parts)
  audit(g)
  const doc = new Document(),
    scene = doc.createScene(name),
    buffer = doc.createBuffer()
  const mat = doc.createMaterial('Yorkilly').setMetallicFactor(0).setRoughnessFactor(0.85)
  const f = i === 0 ? 1.5 : i === 2 ? 1 : 0.78
  const root = doc.createNode(name).setScale([f, f, f])
  scene.addChild(root)
  const attr = (array, type = 'VEC3') => doc.createAccessor().setType(type).setBuffer(buffer).setArray(array)
  const col = new T.Color()
  for (const part of parts) {
    const { base, length, first, count, pivot } = part
    const xyz = g.attributes.position.array.slice(base * 3, (base + length) * 3)
    const norm = g.attributes.normal.array.slice(base * 3, (base + length) * 3)
    const rgb = new Float32Array(length * 3)
    for (let j = 0; j < length; j++) {
      for (let k = 0; k < 3; k++) xyz[j * 3 + k] -= pivot[k]
      col
        .fromBufferAttribute(g.attributes.color, j + base)
        .convertSRGBToLinear()
        .toArray(rgb, j * 3)
    }
    const indices = g.index.array.slice(first, first + count).map((v) => v - base)
    assert(indices.every((x) => x < length))
    const primitive = doc
      .createPrimitive()
      .setMaterial(mat)
      .setIndices(attr(indices, 'SCALAR'))
      .setAttribute('POSITION', attr(xyz))
      .setAttribute('NORMAL', attr(norm))
      .setAttribute('COLOR_0', attr(rgb))
    const mesh = doc.createMesh(part.name).addPrimitive(primitive)
    root.addChild(doc.createNode(part.name).setTranslation(pivot).setMesh(mesh))
  }
  const bytes = await io.writeBinary(doc)
  const { scene: loaded } = await new GLTFLoader().parseAsync(bytes.slice().buffer, '')
  const bounds = new T.Box3().setFromObject(loaded, true)
  assert(bounds.min.distanceTo(g.boundingBox.min.clone().multiplyScalar(f)) < 0.0001)
  assert(bounds.max.distanceTo(g.boundingBox.max.clone().multiplyScalar(f)) < 0.0001)
  let tris = 0,
    nodes = 0
  loaded.traverse((node) => {
    if (!node.isMesh) return
    assert(node.geometry.attributes.color)
    tris += node.geometry.index.count / 3
    nodes++
  })
  assert(nodes === parts.length && tris === g.index.count / 3)
  await writeFile(join(out, name + '.glb'), bytes)
  console.log(
    name,
    nodes,
    'partes',
    tris,
    'triângulos',
    g.attributes.position.count,
    'vértices',
    bounds
      .getSize(new T.Vector3())
      .toArray()
      .map((a) => a.toFixed(2))
      .join(' × ')
  )
}
