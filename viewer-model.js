import * as T from './vendor/three.module.min.js';

// The atlas is a self-contained, untextured glTF binary. Its typed arrays are
// shared with the renderer; no copies of the large vertex buffers are needed.
export async function loadAtlas(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Atlas HTTP ' + response.status);
  const binary = await response.arrayBuffer();
  const view = new DataView(binary);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2) {
    throw new Error('Invalid binary glTF');
  }
  const jsonLength = view.getUint32(12, true);
  const data = JSON.parse(new TextDecoder().decode(new Uint8Array(binary, 20, jsonLength)));
  const binaryStart = 28 + jsonLength;
  const constructors = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  function attribute(index) {
    const accessor = data.accessors[index];
    const buffer = data.bufferViews[accessor.bufferView];
    const Type = constructors[accessor.componentType];
    const size = components[accessor.type];
    const offset = binaryStart + (buffer.byteOffset || 0) + (accessor.byteOffset || 0);
    const stride = (buffer.byteStride || size * Type.BYTES_PER_ELEMENT) / Type.BYTES_PER_ELEMENT;
    if (stride === size) return new T.BufferAttribute(new Type(binary, offset, accessor.count * size), size, !!accessor.normalized);
    const src = new Type(binary, offset, (accessor.count - 1) * stride + size);
    const packed = new Type(accessor.count * size);
    for (let i = 0; i < accessor.count; i++) {
      for (let j = 0; j < size; j++) packed[i * size + j] = src[i * stride + j];
    }
    return new T.BufferAttribute(packed, size, !!accessor.normalized);
  }
  function build(index) {
    const def = data.nodes[index];
    const node = new T.Group();
    node.name = def.name || '';
    if (def.matrix) {
      node.matrix.fromArray(def.matrix);
      node.matrix.decompose(node.position, node.quaternion, node.scale);
    } else {
      if (def.translation) node.position.fromArray(def.translation);
      if (def.rotation) node.quaternion.fromArray(def.rotation);
      if (def.scale) node.scale.fromArray(def.scale);
    }
    if (def.mesh !== undefined) {
      const mesh = data.meshes[def.mesh];
      for (const primitive of mesh.primitives) {
        if (primitive.mode !== undefined && primitive.mode !== 4) continue;
        const geometry = new T.BufferGeometry();
        geometry.setAttribute('position', attribute(primitive.attributes.POSITION));
        if (primitive.indices !== undefined) geometry.setIndex(attribute(primitive.indices));
        if (primitive.attributes.NORMAL !== undefined) geometry.setAttribute('normal', attribute(primitive.attributes.NORMAL));
        else geometry.computeVertexNormals();
        const part = new T.Mesh(geometry);
        part.name = def.name || mesh.name || '';
        Object.assign(part.userData, mesh.extras, def.extras, primitive.extras);
        node.add(part);
      }
    }
    for (const child of def.children || []) node.add(build(child));
    return node;
  }
  const root = new T.Group();
  for (const node of data.scenes[data.scene || 0].nodes) root.add(build(node));
  root.updateMatrixWorld(true);
  return root;
}
