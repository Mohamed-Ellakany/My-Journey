import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export class AssetLoader {
  constructor() {
    this.gltfLoader = new GLTFLoader();
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
  }

  async loadGLTF(url, onProgress) {
    await MeshoptDecoder.ready;
    this.gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    return new Promise((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => resolve(gltf),
        (xhr) => {
          if (onProgress && xhr.total > 0) {
            onProgress(Math.min(1, xhr.loaded / xhr.total));
          }
        },
        (err) => reject(err)
      );
    });
  }
}
