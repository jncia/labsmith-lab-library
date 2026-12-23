/**
 * The source bundle for the engine the published app carries. An app with a changed engine needs a
 * bundle of its own, published first: the app repository's publishing tool refuses it otherwise.
 */
export const ENGINE_SOURCE = {
  versions: "0.1.0b2 to 0.1.0b13",
  page: "https://github.com/jncia/full-mesh-labs-releases/releases/tag/engine-source-qemu-11.1.1",
  file: "https://github.com/jncia/full-mesh-labs-releases/releases/download/engine-source-qemu-11.1.1/FullMeshLabs-engine-source-qemu-11.1.1.zip",
  bytes: 224265514,
} as const;
