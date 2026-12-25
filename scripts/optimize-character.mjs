import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  center,
  dedup,
  meshopt,
  prune,
  simplify,
  textureCompress,
  weld
} from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const INPUT_PATH =
  process.argv[2] || 'c:\\Users\\Mohamed Essam\\Desktop\\my char\\Untitled.glb';
const OUTPUT_PATH =
  process.argv[3] || path.resolve('public/models/character.glb');

async function run() {
  if (!fs.existsSync(INPUT_PATH)) {
    throw new Error(`Input GLB not found: ${INPUT_PATH}`);
  }

  await Promise.all([
    MeshoptSimplifier.ready,
    MeshoptEncoder.ready,
    MeshoptDecoder.ready
  ]);

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder
    });
  console.log(`Reading ${INPUT_PATH}...`);
  const document = await io.read(INPUT_PATH);
  const root = document.getRoot();

  // Keep only Character_Merged if both Character_Merged and duplicate Mesh_0 exist
  const nodes = root.listNodes();
  const hasMerged = nodes.some((n) => n.getName() === 'Character_Merged');
  if (hasMerged) {
    for (const node of nodes) {
      if (node.getName() === 'Mesh_0') {
        console.log('Removing overlapping duplicate node: Mesh_0');
        node.dispose();
      }
    }
  }

  await document.transform(
    prune(),
    dedup(),
    weld(),
    simplify({
      simplifier: MeshoptSimplifier,
      ratio: 0.035,
      error: 0.008,
      lockBorder: true
    }),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [1024, 1024],
      quality: 84
    }),
    center({ pivot: 'below' })
  );

  // Normalize character height to 1.75m
  const scene = root.getDefaultScene() || root.listScenes()[0];
  const bounds = getBounds(scene);
  const currentHeight = bounds.max[1] - bounds.min[1];
  if (currentHeight > 0.001) {
    const scaleFactor = 1.75 / currentHeight;
    for (const child of scene.listChildren()) {
      const s = child.getScale();
      child.setScale([
        s[0] * scaleFactor,
        s[1] * scaleFactor,
        s[2] * scaleFactor
      ]);
      const t = child.getTranslation();
      child.setTranslation([
        t[0] * scaleFactor,
        t[1] * scaleFactor,
        t[2] * scaleFactor
      ]);
    }
    await document.transform(center({ pivot: 'below' }));
  }

  await document.transform(
    prune(),
    meshopt({
      encoder: MeshoptEncoder,
      level: 'medium'
    })
  );

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  await io.write(OUTPUT_PATH, document);

  const outStats = fs.statSync(OUTPUT_PATH);
  const finalBounds = getBounds(scene);
  let totalVerts = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (pos) totalVerts += pos.getCount();
    }
  }

  console.log('-------------------------------------------');
  console.log(`Optimized character written to: ${OUTPUT_PATH}`);
  console.log(`Size: ${(outStats.size / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Vertices: ${totalVerts.toLocaleString()}`);
  console.log('Final Bounds:', finalBounds);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
