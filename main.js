const net = require("net");
const { BrowserWindow, app, ipcMain } = require("electron");
const fs = require("fs");
const path = require("path");

/* STREAM */
let win;
const server = net.createServer((socket) => {
  console.log("📡 iPhone CONNECTED:", socket.remoteAddress);

  let buffer = Buffer.alloc(0);

  socket.on("data", (chunk) => {
    console.log("📥 Received raw TCP chunk:", chunk.length, "bytes");

    buffer = Buffer.concat([buffer, chunk]);

    while (buffer.length >= 6) {
      const type = buffer[0];
      const orientation = buffer[1];
      const len = buffer.readUInt32BE(2);

      if (buffer.length < 6 + len) break;

      const payload = buffer.slice(6, 6 + len);
      buffer = buffer.slice(6 + len);

      console.log("🎞 Extracted H264 payload:", len, "bytes");

      if (type === 0 && win) {
        win.webContents.send("h264", { data: payload, orientation });
      }
    }
  });

  socket.on("close", () => console.log("❌ iPhone DISCONNECTED"));
  socket.on("error", (e) => console.log("🔥 Socket error:", e.message));
});

server.listen(9000, "0.0.0.0", () => {
  console.log("🚀 TCP server listening on port 9000");
});

app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: { nodeIntegration: true, contextIsolation: false },
  });

  win.loadFile("index.html");
});

/* ZONES */
ipcMain.handle("save-zones-json", async (event, newCase) => {
  const base = path.join(app.getAppPath(), "dataZone");
  if (!fs.existsSync(base)) fs.mkdirSync(base, { recursive: true });

  const target = path.join(base, "zones.json");

  let existing = [];
  if (fs.existsSync(target)) {
    try {
      existing = JSON.parse(await fs.promises.readFile(target, "utf8"));
    } catch {
      existing = [];
    }
  }

  existing.push(newCase);
  await fs.promises.writeFile(target, JSON.stringify(existing, null, 2));
  return target;
});

ipcMain.handle("load-zones-json", async () => {
  const target = path.join(app.getAppPath(), "dataZone", "zones.json");
  if (!fs.existsSync(target)) return [];
  return JSON.parse(await fs.promises.readFile(target, "utf8"));
});

/* SHAPE — INSTRUCTOR */
ipcMain.handle("save-shape-sample", async (event, sample) => {
  const base = path.join(app.getAppPath(), "shapeData");
  if (!fs.existsSync(base)) fs.mkdirSync(base, { recursive: true });

  const target = path.join(base, "shapes.json");

  let existing = [];
  if (fs.existsSync(target)) {
    try {
      existing = JSON.parse(await fs.promises.readFile(target, "utf8"));
    } catch {
      existing = [];
    }
  }

  existing.push(sample);
  await fs.promises.writeFile(target, JSON.stringify(existing, null, 2));
  return target;
});

ipcMain.handle("load-shape-samples", async () => {
  const target = path.join(app.getAppPath(), "shapeData", "shapes.json");
  if (!fs.existsSync(target)) return [];
  return JSON.parse(await fs.promises.readFile(target, "utf8"));
});

/* SHAPE — STUDENT (mới) */
ipcMain.handle("save-student-shape", async (event, sample) => {
  const base = path.join(app.getAppPath(), "studentData");
  if (!fs.existsSync(base)) fs.mkdirSync(base, { recursive: true });

  const target = path.join(base, "student-shapes.json");

  let existing = [];
  if (fs.existsSync(target)) {
    try {
      existing = JSON.parse(await fs.promises.readFile(target, "utf8"));
    } catch {
      existing = [];
    }
  }

  existing.push(sample);
  await fs.promises.writeFile(target, JSON.stringify(existing, null, 2));
  return target;
});

/* MATCHING (giữ nguyên baseline) */
function resample(shape, n = 64) {
  if (!shape || !shape.length) return [];
  const pts = shape.map((p) => ({ x: p.index.x, y: p.index.y }));
  const result = [];

  for (let i = 0; i < n; i++) {
    const t = (i * (pts.length - 1)) / (n - 1);
    const k = Math.floor(t);
    const a = t - k;

    if (k + 1 < pts.length) {
      result.push({
        x: pts[k].x * (1 - a) + pts[k + 1].x * a,
        y: pts[k].y * (1 - a) + pts[k + 1].y * a,
      });
    } else result.push({ ...pts[k] });
  }
  return result;
}

function normalize(shape) {
  const cx = shape.reduce((s, p) => s + p.x, 0) / shape.length;
  const cy = shape.reduce((s, p) => s + p.y, 0) / shape.length;
  let maxd = 1;
  for (const p of shape) {
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d > maxd) maxd = d;
  }
  return shape.map((p) => ({ x: (p.x - cx) / maxd, y: (p.y - cy) / maxd }));
}
function rmse(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++)
    s += (a[i].x - b[i].x) ** 2 + (a[i].y - b[i].y) ** 2;
  return Math.sqrt(s / a.length);
}

//Xử lý góc ngón trỏ
function extractIndexAngles(shape) {
  return shape.map((p) => {
    const dx = p.index.x - p.index_mcp.x;
    const dy = p.index.y - p.index_mcp.y;
    return Math.atan2(dy, dx);
  });
}
function resampleAngles(angles, n = 64) {
  if (!angles || !angles.length) return [];

  const result = [];
  for (let i = 0; i < n; i++) {
    const t = (i * (angles.length - 1)) / (n - 1);
    const k = Math.floor(t);
    const a = t - k;

    if (k + 1 < angles.length) {
      // unwrap để tránh nhảy -π → +π
      const diff = Math.atan2(
        Math.sin(angles[k + 1] - angles[k]),
        Math.cos(angles[k + 1] - angles[k]),
      );
      result.push(angles[k] + diff * a);
    } else {
      result.push(angles[k]);
    }
  }
  return result;
}
function angleRMSE(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.atan2(Math.sin(a[i] - b[i]), Math.cos(a[i] - b[i]));
    s += d * d;
  }
  return Math.sqrt(s / a.length);
}
// Xử lý điểm số ở cả ngón cái
function extractThumbDistances(shape) {
  return shape.map((p) => {
    const dx = p.thumb.x - p.index.x;
    const dy = p.thumb.y - p.index.y;

    const palmDx = p.index_mcp.x - p.wrist.x;
    const palmDy = p.index_mcp.y - p.wrist.y;
    const palmSize = Math.hypot(palmDx, palmDy) || 1;

    return Math.hypot(dx, dy) / palmSize;
  });
}

function resampleScalar(arr, n = 64) {
  if (!arr || arr.length < 2) return [];

  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i * (arr.length - 1)) / (n - 1);
    const k = Math.floor(t);
    const a = t - k;

    out.push(k + 1 < arr.length ? arr[k] * (1 - a) + arr[k + 1] * a : arr[k]);
  }
  return out;
}
function scalarRMSE(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s / a.length);
}

function smoothAngles(angles, alpha = 0.25) {
  if (!angles || !angles.length) return [];
  const out = [angles[0]];
  for (let i = 1; i < angles.length; i++) {
    const d = Math.atan2(
      Math.sin(angles[i] - out[i - 1]),
      Math.cos(angles[i] - out[i - 1]),
    );
    out.push(out[i - 1] + alpha * d);
  }
  return out;
}

// Hàm match-shape xử lý cả 3 yếu tố: vị trí, góc ngón trỏ, khoảng cách ngón cái
ipcMain.handle("match-shape", async (event, payload) => {
  const baseline = resample(payload.baseline);
  const sample = resample(payload.sample);

  const nb = normalize(baseline);
  const ns = normalize(sample);

  const e = rmse(nb, ns);
  // ===== ANGLE (mới) =====
  const baseAnglesRaw = extractIndexAngles(payload.baseline);
  const sampAnglesRaw = extractIndexAngles(payload.sample);

  const baseAngles = smoothAngles(baseAnglesRaw);
  const sampAngles = smoothAngles(sampAnglesRaw);

  const rb = resampleAngles(baseAngles);
  const rs = resampleAngles(sampAngles);

  const angleError = angleRMSE(rb, rs);

  // ===== THUMB DISTANCE (mới) =====
  const baseDist = extractThumbDistances(payload.baseline);
  const sampDist = extractThumbDistances(payload.sample);

  const rbDist = resampleScalar(baseDist);
  const rsDist = resampleScalar(sampDist);

  const thumbDistError = scalarRMSE(rbDist, rsDist);

  /* ===== HARD REJECT (rất quan trọng) ===== */
  if (angleError > 0.35 || thumbDistError > 0.3) {
    return {
      e,
      angleError,
      thumbDistError,
      score: 0,
      reason: "Sai cấu trúc chuyển động trỏ–cái",
    };
  }

  /* ===== SCORE COMBINE ===== */
  const posScore = Math.exp(-e * 1.2);
  const angleScore = Math.exp(-angleError * 1.2);
  const thumbScore = Math.exp(-thumbDistError * 1.5);

  const score = Math.round(
    (0.3 * posScore + 0.3 * angleScore + 0.4 * thumbScore) * 100,
  );

  return {
    rmse: e,
    angleError,
    score,
    normalizedBaseline: nb,
    normalizedSample: ns,
  };
});
