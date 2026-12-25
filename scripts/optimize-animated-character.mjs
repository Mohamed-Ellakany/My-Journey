import fs from 'node:fs';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const IN_GLB = process.argv[2];
const OUT_GLB = process.argv[3] || 'public/models/character.glb';

if (!IN_GLB || !fs.existsSync(IN_GLB)) {
  throw new Error(`Input GLB not found: ${IN_GLB}`);
}

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder
  });

const doc = await io.read(IN_GLB);
const root = doc.getRoot();

console.log('=== BEFORE OPTIMIZE ===');
console.log('Animations:', root.listAnimations().map((a) => a.getName()));
console.log('Skins:', root.listSkins().map((s) => `${s.getName()} (${s.listJoints().length} joints)`));
console.log('Textures:', root.listTextures().map((t) => `${t.getName()} (${t.getMimeType()}, ${t.getSize()?.join('x')})`));

// Safe animation-preserving optimization (no center/weld/simplify that could break skinning)
await doc.transform(
  prune({ keepLeaves: true }),
  dedup(),
  textureCompress({
    encoder: sharp,
    targetFormat: 'webp',
    resize: [1024, 1024],
    quality: 85
  }),
  meshopt({
    encoder: MeshoptEncoder,
    level: 'medium'
  })
);

await io.write(OUT_GLB, doc);

const stats = fs.statSync(OUT_GLB);
console.log('=== AFTER OPTIMIZE ===');
console.log(`Wrote ${OUT_GLB}: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);
console.log('Animations:', root.listAnimations().map((a) => a.getName()));
console.log('Skins:', root.listSkins().map((s) => `${s.getName()} (${s.listJoints().length} joints)`));
console.log('Textures:', root.listTextures().map((t) => `${t.getName()} (${t.getMimeType()}, ${t.getSize()?.join('x')})`));
