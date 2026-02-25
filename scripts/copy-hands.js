const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "node_modules", "@mediapipe", "hands");
const DEST = path.join(__dirname, "..", "hands");

if (!fs.existsSync(DEST)) fs.mkdirSync(DEST);

const files = [
  "hands.js",
  "hands.binarypb",
  "hand_landmark_full.tflite",
  "hands_solution_packed_assets.data",
  "hands_solution_packed_assets_loader.js",
  "hands_solution_simd_wasm_bin.js",
  "hands_solution_simd_wasm_bin.wasm",
];

files.forEach((file) => {
  const src = path.join(SRC, file);
  const dest = path.join(DEST, file);
  fs.copyFileSync(src, dest);
  console.log("✔ copied:", file);
});

console.log("\n✨ MediaPipe Hands assets ready.");
