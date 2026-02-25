/* =====================================================
   HANDS (MediaPipe)
===================================================== */
let lastHands = [];
let handsReady = false;
let processingHands = false;

let lastShapePoint = null;
let smoothIndex = null;
let smoothThumb = null;
let smoothIndexMCP = null;
let shapeMode = false,
  shapePoints = [];
const ALPHA = 0.35;
const TARGET_HAND = "Left"; // 👈 camera sau
const previewInstructor = document.getElementById("shapePreviewInstructor");
const pctxIns = previewInstructor.getContext("2d");

const previewStudent = document.getElementById("shapePreviewStudent");
const pctxStu = previewStudent.getContext("2d");

const hands = new Hands({
  locateFile: (f) => `./hands/${f}`,
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.6,
  minTrackingConfidence: 0.6,
});

hands.onResults((r) => {
  console.log("hands:", r.multiHandLandmarks?.length);

  const handsArr = r.multiHandLandmarks || [];
  const handed = r.multiHandedness || [];

  let rightHandLandmarks = null;

  for (let i = 0; i < handsArr.length; i++) {
    if (handed[i]?.label === TARGET_HAND) {
      rightHandLandmarks = handsArr[i]; // 👈 GIỮ NGUYÊN 21 LANDMARK
      break;
    }
  }

  lastHands = rightHandLandmarks ? [rightHandLandmarks] : [];
  processingHands = false;
});

(async () => {
  await hands.initialize();
  handsReady = true;
})();

setInterval(async () => {
  if (!handsReady || processingHands) return;
  processingHands = true;
  try {
    await hands.send({ image: poseCanvas }); // phần này để xử lý mediapipe hand
  } catch {
    processingHands = false;
  }
}, 60);

/* =====================================================
   DRAW
===================================================== */
const HAND_CONNECTIONS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
];

function drawHands(w, h) {
  if (!lastHands.length) return;
  const hand = lastHands[0];

  ctx.strokeStyle = "#00aaff";
  ctx.lineWidth = 3;

  HAND_CONNECTIONS.forEach(([a, b]) => {
    ctx.beginPath();
    ctx.moveTo(hand[a].x * w, hand[a].y * h);
    ctx.lineTo(hand[b].x * w, hand[b].y * h);
    ctx.stroke();
  });

  hand.forEach((pt, i) => {
    ctx.fillStyle = i === 4 || i === 8 ? "yellow" : "red";
    ctx.beginPath();
    ctx.arc(pt.x * w, pt.y * h, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Vẽ và lưu toạ độ ngón trỏ và ngón cái
  smoothIndex = smoothPoint(smoothIndex, { x: hand[8].x, y: hand[8].y });
  smoothIndexMCP = smoothPoint(smoothIndexMCP, { x: hand[5].x, y: hand[5].y });
  smoothThumb = smoothPoint(smoothThumb, { x: hand[4].x, y: hand[4].y });
  if (shapeMode && smoothIndex && smoothThumb) {
    const pt = {
      index: { x: smoothIndex.x, y: smoothIndex.y },
      index_mcp: { x: smoothIndexMCP.x, y: smoothIndexMCP.y },
      thumb: { x: smoothThumb.x, y: smoothThumb.y },
      wrist: { x: hand[0].x, y: hand[0].y },
    };

    if (!lastShapePoint) {
      lastShapePoint = pt;
      shapePoints.push(pt);
    } else {
      const dx = pt.index.x - lastShapePoint.index.x;
      const dy = pt.index.y - lastShapePoint.index.y;

      if (Math.sqrt(dx * dx + dy * dy) < 0.15) {
        shapePoints.push(pt);
        lastShapePoint = pt;
      }
    }
  }
}

/* =====================================================
   SHAPE TRAINING (MediaPipe)
===================================================== */
function smoothPoint(prev, cur) {
  if (!prev) return { ...cur };
  return {
    x: ALPHA * cur.x + (1 - ALPHA) * prev.x,
    y: ALPHA * cur.y + (1 - ALPHA) * prev.y,
  };
}
function startShapeTraining() {
  shapeMode = true;
  shapePoints = [];
  lastShapePoint = null;
  smoothIndex = null;
  smoothThumb = null;
  document.getElementById("shapePanel").classList.remove("hidden");
}

async function finishShapeTraining() {
  const name = (document.getElementById("shapeName").value || "").trim();
  if (!name) return alert("Nhập tên chuyển động");
  shapeMode = false;
  document.getElementById("shapePanel").classList.add("hidden");

  const sample = {
    id: `shape_${Date.now()}`,
    name,
    createdAt: new Date().toISOString(),
    points: shapePoints,
  };
  await ipcRenderer.invoke("save-shape-sample", sample);

  await loadBaselineShapes();
  drawShapePreview(pctxIns, previewInstructor, shapePoints);
  alert("Đã lưu shape (baseline)");
  shapePoints = [];
  lastShapePoint = null;
}
