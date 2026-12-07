// Source IDs refer to the named BodyParts3D components in anatomy.glb.
// The descending part is the upper division of trapezius. Keep the middle
// and lower divisions on the ordinary body so selecting a shoulder stays local.
import { BufferAttribute, BufferGeometry } from './vendor/three.module.min.js';

const effortIds = new Map([
  ['FMA46304', 'jawOpen'], ['FMA46305', 'jawOpen'],
  ['FMA33586', 'shoulder'], ['FMA33587', 'shoulder'],
  ['FMA13408', 'neck'], ['FMA13409', 'neck'],
  ['FMA49001', 'jaw'], ['FMA49002', 'jaw'],
  ['FMA49004', 'jaw'], ['FMA49005', 'jaw']
]);

// Match the support structures already used in the posture lesson.
const posturalMuscles = /gluteus|soleus|iliocostalis|longissimus|spinalis|multifidus|rectus femoris|vastus/;

function appendComponent(bucket, original, component) {
  const [id, name, first, count] = component;
  bucket.components.push([id, name, bucket.indices.length / 3, count]);
  const end = (first + count) * 3;
  for (let index = first * 3; index < end; index++) bucket.indices.push(original[index]);
}

// The software renderer transforms every position in a mesh. Give each
// extracted subset just its own vertices and preserve its original normals.
function compactGeometry(source, bucket) {
  const remap = new Map();
  const vertices = [];
  const localIndices = new Array(bucket.indices.length);
  for (let i = 0; i < bucket.indices.length; i++) {
    const sourceIndex = bucket.indices[i];
    let localIndex = remap.get(sourceIndex);
    if (localIndex === undefined) {
      localIndex = vertices.length;
      vertices.push(sourceIndex);
      remap.set(sourceIndex, localIndex);
    }
    localIndices[i] = localIndex;
  }
  const geometry = new BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const size = attribute.itemSize;
    const packed = new attribute.array.constructor(vertices.length * size);
    for (let i = 0; i < vertices.length; i++) {
      const from = vertices[i] * size;
      for (let k = 0; k < size; k++) packed[i * size + k] = attribute.array[from + k];
    }
    geometry.setAttribute(name, new BufferAttribute(packed, size, attribute.normalized));
  }
  geometry.setIndex(localIndices);
  geometry.userData.components = bucket.components;
  return geometry;
}

// Separate the actual named structures from the bundled anatomy for the cutaway.
export function splitPracticeParts(part) {
  if (!['larynx','abdomen'].includes(part.name)) return [];
  const components=part.userData.components,source=part.geometry,index=source.index?.array;
  if (!components||!index) return [];
  const buckets=new Map(),rest={indices:[],components:[]};
  for(const component of components){
    const name=component[1];
    const key=name==='thyroid cartilage'?'thyroid':name==='cricoid cartilage'?'cricoid':
      name.includes('part of cricothyroid')?'cricothyroid':name.endsWith('external oblique')?'external-oblique':null;
    if(key&&!buckets.has(key))buckets.set(key,{indices:[],components:[]});
    appendComponent(key?buckets.get(key):rest,index,component);
  }
  if(!buckets.size)return [];
  source.setIndex(rest.indices);part.userData.components=rest.components;
  return [...buckets].map(([name,bucket])=>({name,geometry:compactGeometry(source,bucket)}));
}

/** Split once per source mesh, after applying any world normalization.
 *  Returns independent three.js geometries. The unselected triangles and
 *  their updated component ranges stay on part. Further calls are harmless.
 */
export function splitEffortMuscles(part) {
  if (part.name !== 'muscle' && part.name !== 'jaw') return [];
  const geometry = part.geometry;
  const original = geometry?.index?.array;
  const components = part.userData?.components;
  if (!original || !components?.length) return [];

  const buckets = new Map();
  const remaining = { indices: [], components: [] };
  let nextTriangle = 0;
  for (const component of components) {
    const [id, name, first, count] = component;
    if (first !== nextTriangle || !Number.isInteger(count) || count < 0) return [];
    nextTriangle += count;
    if (nextTriangle * 3 > original.length) return [];
    const anchor = effortIds.get(id) ||
      (part.name === 'muscle' && posturalMuscles.test(name) ? 'posture' : null);
    if (!anchor) {
      appendComponent(remaining, original, component);
      continue;
    }
    if (!buckets.has(anchor)) buckets.set(anchor, { indices: [], components: [] });
    appendComponent(buckets.get(anchor), original, component);
  }
  if (!buckets.size || nextTriangle * 3 !== original.length) return [];
  const result = Array.from(buckets, ([anchor, bucket]) => ({
    anchor, geometry: compactGeometry(geometry, bucket)
  }));
  geometry.setIndex(remaining.indices);
  part.userData.components = remaining.components;
  return result;
}
