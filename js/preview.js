function drawShapePreview(
  ctxCanvas,
  canvasNode,
  points,
  colorIndex = "cyan",
  colorThumb = "magenta"
) {
  ctxCanvas.clearRect(0, 0, canvasNode.width, canvasNode.height);
  console.log(!points?.length);
  if (!points?.length) return;
  const xs = [],
    ys = [];
  points.forEach((p) => {
    xs.push(p.index.x, p.thumb.x);
    ys.push(p.index.y, p.thumb.y);
  });
  const minX = Math.min(...xs),
    maxX = Math.max(...xs);
  const minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const w = maxX - minX || 1,
    h = maxY - minY || 1,
    pad = 20;

  function map(x, y) {
    return {
      x: ((x - minX) / w) * (canvasNode.width - pad * 2) + pad,
      y: ((y - minY) / h) * (canvasNode.height - pad * 2) + pad,
    };
  }

  ctxCanvas.strokeStyle = colorIndex;
  ctxCanvas.beginPath();
  points.forEach((p, i) => {
    const m = map(p.index.x, p.index.y);
    if (i === 0) ctxCanvas.moveTo(m.x, m.y);
    else ctxCanvas.lineTo(m.x, m.y);
  });
  ctxCanvas.stroke();

  ctxCanvas.strokeStyle = colorThumb;
  ctxCanvas.beginPath();
  points.forEach((p, i) => {
    const m = map(p.thumb.x, p.thumb.y);
    if (i === 0) ctxCanvas.moveTo(m.x, m.y);
    else ctxCanvas.lineTo(m.x, m.y);
  });
  ctxCanvas.stroke();
}
function drawNormalizedPreview(ctxCanvas, canvasNode, points, color = "lime") {
  ctxCanvas.clearRect(0, 0, canvasNode.width, canvasNode.height);
  if (!points || !points.length) return;

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs);
  const minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const w = maxX - minX || 1,
    h = maxY - minY || 1;
  const pad = 20;

  ctxCanvas.strokeStyle = color;
  ctxCanvas.beginPath();
  points.forEach((p, i) => {
    const x = ((p.x - minX) / w) * (canvasNode.width - pad * 2) + pad;
    const y = ((p.y - minY) / h) * (canvasNode.height - pad * 2) + pad;
    if (i === 0) ctxCanvas.moveTo(x, y);
    else ctxCanvas.lineTo(x, y);
  });
  ctxCanvas.stroke();
}
