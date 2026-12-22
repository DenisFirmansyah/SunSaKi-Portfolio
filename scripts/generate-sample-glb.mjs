import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const OUTPUT_DIR = path.resolve(process.cwd(), 'public', 'models');

function padTo4(byteLength) {
  return (byteLength + 3) & ~3;
}

function computeVec3MinMax(array) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < array.length; i += 3) {
    const x = array[i];
    const y = array[i + 1];
    const z = array[i + 2];
    if (x < min[0]) min[0] = x;
    if (y < min[1]) min[1] = y;
    if (z < min[2]) min[2] = z;
    if (x > max[0]) max[0] = x;
    if (y > max[1]) max[1] = y;
    if (z > max[2]) max[2] = z;
  }
  return { min, max };
}

function buildGlbFromParts(parts) {
  const binaryChunks = [];
  let totalBinLength = 0;

  const bufferViews = [];
  const accessors = [];
  const materials = [];
  const meshes = [];
  const nodes = [];

  const appendBytes = (typedArray, target) => {
    const rawBytes = new Uint8Array(
      typedArray.buffer,
      typedArray.byteOffset,
      typedArray.byteLength
    );
    const alignedOffset = totalBinLength;
    const paddedLen = padTo4(rawBytes.byteLength);
    const padded = new Uint8Array(paddedLen);
    padded.set(rawBytes);
    binaryChunks.push(padded);
    totalBinLength += paddedLen;

    const bvIndex = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset: alignedOffset,
      byteLength: rawBytes.byteLength,
      target,
    });
    return bvIndex;
  };

  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    const geom = part.geometry;
    if (!geom.getAttribute('normal')) {
      geom.computeVertexNormals();
    }

    const posAttr = geom.getAttribute('position');
    const normAttr = geom.getAttribute('normal');
    const indexAttr = geom.getIndex();

    const posArray = new Float32Array(posAttr.array);
    const normArray = new Float32Array(normAttr.array);

    const posBv = appendBytes(posArray, 34962); // ARRAY_BUFFER
    const normBv = appendBytes(normArray, 34962);

    const { min, max } = computeVec3MinMax(posArray);

    const posAcc = accessors.length;
    accessors.push({
      bufferView: posBv,
      componentType: 5126, // FLOAT
      count: posAttr.count,
      type: 'VEC3',
      min,
      max,
    });

    const normAcc = accessors.length;
    accessors.push({
      bufferView: normBv,
      componentType: 5126,
      count: normAttr.count,
      type: 'VEC3',
    });

    const primitive = {
      attributes: {
        POSITION: posAcc,
        NORMAL: normAcc,
      },
      material: i,
    };

    if (indexAttr) {
      const idxArray =
        posAttr.count > 65535
          ? new Uint32Array(indexAttr.array)
          : new Uint16Array(indexAttr.array);
      const idxBv = appendBytes(idxArray, 34963); // ELEMENT_ARRAY_BUFFER
      const idxAcc = accessors.length;
      accessors.push({
        bufferView: idxBv,
        componentType: posAttr.count > 65535 ? 5125 : 5123,
        count: indexAttr.count,
        type: 'SCALAR',
      });
      primitive.indices = idxAcc;
    }

    const matDef = {
      name: part.name || `Material_${i}`,
      pbrMetallicRoughness: {
        baseColorFactor: part.color || [0.8, 0.8, 0.8, 1.0],
        metallicFactor: part.metallic ?? 0.2,
        roughnessFactor: part.roughness ?? 0.5,
      },
    };
    if (part.emissive) {
      matDef.emissiveFactor = part.emissive;
    }
    if (part.doubleSided) {
      matDef.doubleSided = true;
    }
    materials.push(matDef);

    meshes.push({
      name: part.name || `Mesh_${i}`,
      primitives: [primitive],
    });

    const node = {
      name: part.name || `Node_${i}`,
      mesh: i,
    };
    if (part.translation) node.translation = part.translation;
    if (part.rotation) {
      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(part.rotation[0], part.rotation[1], part.rotation[2])
      );
      node.rotation = [q.x, q.y, q.z, q.w];
    }
    if (part.scale) node.scale = part.scale;

    nodes.push(node);
    geom.dispose();
  }

  const gltf = {
    asset: {
      version: '2.0',
      generator: 'SunSaKi GLB Procedural Builder',
    },
    scene: 0,
    scenes: [
      {
        name: 'Scene',
        nodes: nodes.map((_, idx) => idx),
      },
    ],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [
      {
        byteLength: totalBinLength,
      },
    ],
  };

  const jsonText = JSON.stringify(gltf);
  const rawJsonBytes = Buffer.from(jsonText, 'utf8');
  const paddedJsonLen = padTo4(rawJsonBytes.length);
  const jsonChunk = Buffer.alloc(paddedJsonLen, 0x20);
  rawJsonBytes.copy(jsonChunk);

  const binChunk = Buffer.concat(binaryChunks.map((c) => Buffer.from(c)));

  const totalLength = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
  const out = Buffer.alloc(totalLength);

  // Header
  out.writeUInt32LE(0x46546c67, 0); // 'glTF'
  out.writeUInt32LE(2, 4); // version 2
  out.writeUInt32LE(totalLength, 8);

  // JSON Chunk
  out.writeUInt32LE(jsonChunk.length, 12);
  out.writeUInt32LE(0x4e4f534a, 16); // 'JSON'
  jsonChunk.copy(out, 20);

  // BIN Chunk
  const binHeaderOffset = 20 + jsonChunk.length;
  out.writeUInt32LE(binChunk.length, binHeaderOffset);
  out.writeUInt32LE(0x004e4942, binHeaderOffset + 4); // 'BIN\0'
  binChunk.copy(out, binHeaderOffset + 8);

  return out;
}

function createAetherPedestal() {
  return buildGlbFromParts([
    {
      name: 'BasePlinth',
      geometry: new THREE.CylinderGeometry(1.35, 1.5, 0.24, 8),
      color: [0.13, 0.16, 0.23, 1],
      metallic: 0.35,
      roughness: 0.65,
      translation: [0, -0.95, 0],
    },
    {
      name: 'MidPedestal',
      geometry: new THREE.CylinderGeometry(0.9, 1.15, 0.35, 8),
      color: [0.18, 0.22, 0.31, 1],
      metallic: 0.45,
      roughness: 0.5,
      translation: [0, -0.66, 0],
    },
    {
      name: 'GoldTrimRing',
      geometry: new THREE.TorusGeometry(0.95, 0.045, 12, 48),
      color: [0.96, 0.65, 0.14, 1],
      metallic: 0.9,
      roughness: 0.25,
      translation: [0, -0.48, 0],
      rotation: [Math.PI / 2, 0, 0],
    },
    {
      name: 'AetherCrystalCore',
      geometry: new THREE.OctahedronGeometry(0.62, 0),
      color: [0.22, 0.82, 0.95, 1],
      metallic: 0.15,
      roughness: 0.18,
      emissive: [0.06, 0.32, 0.45],
      translation: [0, 0.45, 0],
      scale: [0.85, 1.35, 0.85],
    },
    {
      name: 'OuterOrbitRing',
      geometry: new THREE.TorusGeometry(1.12, 0.035, 14, 56),
      color: [0.96, 0.68, 0.22, 1],
      metallic: 0.92,
      roughness: 0.22,
      translation: [0, 0.45, 0],
      rotation: [0.55, 0.35, 0.2],
    },
    {
      name: 'InnerOrbitRing',
      geometry: new THREE.TorusGeometry(0.86, 0.025, 12, 48),
      color: [0.52, 0.56, 0.98, 1],
      metallic: 0.85,
      roughness: 0.25,
      emissive: [0.12, 0.14, 0.38],
      translation: [0, 0.45, 0],
      rotation: [-0.65, -0.4, 0.4],
    },
    {
      name: 'FloatingShardNorth',
      geometry: new THREE.OctahedronGeometry(0.14, 0),
      color: [0.98, 0.72, 0.25, 1],
      metallic: 0.3,
      roughness: 0.2,
      emissive: [0.25, 0.14, 0.02],
      translation: [0.95, 0.85, 0.3],
      scale: [0.8, 1.4, 0.8],
    },
    {
      name: 'FloatingShardSouth',
      geometry: new THREE.OctahedronGeometry(0.12, 0),
      color: [0.35, 0.88, 0.98, 1],
      metallic: 0.3,
      roughness: 0.2,
      emissive: [0.08, 0.24, 0.32],
      translation: [-0.9, 0.2, -0.35],
      scale: [0.8, 1.4, 0.8],
    },
  ]);
}

function createMechaSentinel() {
  return buildGlbFromParts([
    {
      name: 'MainChassis',
      geometry: new THREE.BoxGeometry(1.2, 0.95, 1.25),
      color: [0.2, 0.24, 0.33, 1],
      metallic: 0.72,
      roughness: 0.34,
      translation: [0, 0.1, 0],
    },
    {
      name: 'TopArmorCrown',
      geometry: new THREE.BoxGeometry(1.05, 0.28, 1.32),
      color: [0.92, 0.62, 0.16, 1],
      metallic: 0.65,
      roughness: 0.32,
      translation: [0, 0.65, 0.04],
    },
    {
      name: 'VisorFrame',
      geometry: new THREE.BoxGeometry(1.02, 0.34, 0.18),
      color: [0.08, 0.1, 0.14, 1],
      metallic: 0.8,
      roughness: 0.25,
      translation: [0, 0.22, 0.62],
    },
    {
      name: 'GlowingOpticStrip',
      geometry: new THREE.BoxGeometry(0.84, 0.14, 0.08),
      color: [0.2, 0.9, 0.98, 1],
      metallic: 0.1,
      roughness: 0.15,
      emissive: [0.15, 0.75, 0.9],
      translation: [0, 0.22, 0.7],
    },
    {
      name: 'LeftEarPod',
      geometry: new THREE.CylinderGeometry(0.26, 0.26, 0.22, 16),
      color: [0.3, 0.35, 0.45, 1],
      metallic: 0.85,
      roughness: 0.28,
      translation: [-0.71, 0.15, 0],
      rotation: [0, 0, Math.PI / 2],
    },
    {
      name: 'RightEarPod',
      geometry: new THREE.CylinderGeometry(0.26, 0.26, 0.22, 16),
      color: [0.3, 0.35, 0.45, 1],
      metallic: 0.85,
      roughness: 0.28,
      translation: [0.71, 0.15, 0],
      rotation: [0, 0, Math.PI / 2],
    },
    {
      name: 'LeftAntenna',
      geometry: new THREE.CylinderGeometry(0.03, 0.055, 0.82, 10),
      color: [0.85, 0.88, 0.94, 1],
      metallic: 0.9,
      roughness: 0.2,
      translation: [-0.73, 0.62, -0.15],
      rotation: [-0.22, 0, 0.1],
    },
    {
      name: 'NeckCollar',
      geometry: new THREE.CylinderGeometry(0.42, 0.56, 0.38, 12),
      color: [0.12, 0.14, 0.2, 1],
      metallic: 0.75,
      roughness: 0.45,
      translation: [0, -0.56, 0],
    },
    {
      name: 'ThrusterRing',
      geometry: new THREE.TorusGeometry(0.55, 0.06, 12, 32),
      color: [0.52, 0.56, 0.95, 1],
      metallic: 0.8,
      roughness: 0.3,
      emissive: [0.1, 0.12, 0.35],
      translation: [0, -0.78, 0],
      rotation: [Math.PI / 2, 0, 0],
    },
  ]);
}

function createShrineLantern() {
  return buildGlbFromParts([
    {
      name: 'MossyBaseStone',
      geometry: new THREE.CylinderGeometry(1.1, 1.25, 0.24, 6),
      color: [0.24, 0.28, 0.26, 1],
      metallic: 0.05,
      roughness: 0.9,
      translation: [0, -1.05, 0],
    },
    {
      name: 'StonePillar',
      geometry: new THREE.CylinderGeometry(0.24, 0.3, 1.05, 8),
      color: [0.42, 0.45, 0.48, 1],
      metallic: 0.05,
      roughness: 0.85,
      translation: [0, -0.4, 0],
    },
    {
      name: 'LanternPlatform',
      geometry: new THREE.BoxGeometry(0.92, 0.16, 0.92),
      color: [0.46, 0.48, 0.52, 1],
      metallic: 0.08,
      roughness: 0.82,
      translation: [0, 0.2, 0],
    },
    {
      name: 'WarmFlameCore',
      geometry: new THREE.SphereGeometry(0.24, 16, 16),
      color: [1.0, 0.72, 0.22, 1],
      metallic: 0.0,
      roughness: 0.2,
      emissive: [0.95, 0.52, 0.08],
      translation: [0, 0.54, 0],
    },
    {
      name: 'CornerPostFL',
      geometry: new THREE.BoxGeometry(0.1, 0.52, 0.1),
      color: [0.35, 0.37, 0.4, 1],
      metallic: 0.1,
      roughness: 0.85,
      translation: [-0.32, 0.54, 0.32],
    },
    {
      name: 'CornerPostFR',
      geometry: new THREE.BoxGeometry(0.1, 0.52, 0.1),
      color: [0.35, 0.37, 0.4, 1],
      metallic: 0.1,
      roughness: 0.85,
      translation: [0.32, 0.54, 0.32],
    },
    {
      name: 'CornerPostBL',
      geometry: new THREE.BoxGeometry(0.1, 0.52, 0.1),
      color: [0.35, 0.37, 0.4, 1],
      metallic: 0.1,
      roughness: 0.85,
      translation: [-0.32, 0.54, -0.32],
    },
    {
      name: 'CornerPostBR',
      geometry: new THREE.BoxGeometry(0.1, 0.52, 0.1),
      color: [0.35, 0.37, 0.4, 1],
      metallic: 0.1,
      roughness: 0.85,
      translation: [0.32, 0.54, -0.32],
    },
    {
      name: 'PagodaRoof',
      geometry: new THREE.ConeGeometry(0.95, 0.48, 4),
      color: [0.76, 0.25, 0.2, 1],
      metallic: 0.15,
      roughness: 0.65,
      translation: [0, 1.02, 0],
      rotation: [0, Math.PI / 4, 0],
    },
    {
      name: 'RoofFinial',
      geometry: new THREE.SphereGeometry(0.13, 14, 14),
      color: [0.95, 0.7, 0.24, 1],
      metallic: 0.85,
      roughness: 0.25,
      translation: [0, 1.32, 0],
    },
  ]);
}

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const files = [
  ['aether-pedestal.glb', createAetherPedestal()],
  ['mecha-sentinel.glb', createMechaSentinel()],
  ['shrine-lantern.glb', createShrineLantern()],
];

for (const [filename, buffer] of files) {
  const fullPath = path.join(OUTPUT_DIR, filename);
  fs.writeFileSync(fullPath, buffer);
  console.log(`Generated ${fullPath} (${buffer.length} bytes)`);
}
