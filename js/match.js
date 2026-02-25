async function loadBaselineShapes() {
  baselineShapes = (await ipcRenderer.invoke("load-shape-samples")) || [];
}

async function checkStudent() {
  if (MODE !== "student") return;

  if (!baselineShapes.length) {
    await loadBaselineShapes();
    if (!baselineShapes.length) return alert("Chưa có shape chuẩn.");
  }

  if (shapePoints.length < 5)
    return alert("Học viên chưa có đủ dữ liệu chuyển động.");

  const result = await ipcRenderer.invoke("match-shape", {
    baseline: baselineShapes[baselineShapes.length - 1].points,
    sample: shapePoints,
  });

  drawNormalizedPreview(
    pctxIns,
    previewInstructor,
    result.normalizedBaseline,
    "lime"
  );
  drawNormalizedPreview(
    pctxStu,
    previewStudent,
    result.normalizedSample,
    "orange"
  );

  if (result.reason) {
    document.getElementById("scoreBox").innerHTML = `Score: 0
  <br/>${result.reason}`;
  } else {
    document.getElementById(
      "scoreBox"
    ).innerHTML = `Score: ${result.score.toFixed(
      1
    )}<br/>Sai số: ${result.rmse.toFixed(3)}`;
  }

  shapePoints = [];
  lastShapePoint = null;
}

loadBaselineShapes();
