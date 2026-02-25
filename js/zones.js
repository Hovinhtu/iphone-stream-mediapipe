/* =====================================================
   ZONE SYSTEM
===================================================== */
const cellSize = 60;
let selectedCells = new Set();
let zones = [];
let zoneMode = false;
let loadedCase = null;

function toggleZoneMode() {
  zoneMode = !zoneMode;
  document.getElementById("btnZone").textContent = zoneMode
    ? "☑ Zone Mode"
    : "☐ Zone Mode";
}

const { ipcRenderer } = require("electron");
const canvas = document.getElementById("view");

function drawGrid(w, h) {
  const cols = Math.floor(w / cellSize);
  const rows = Math.floor(h / cellSize);
  /* =====================
     1. VẼ GRID NỀN
  ===================== */
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;

  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * cellSize, 0);
    ctx.lineTo(c * cellSize, rows * cellSize);
    ctx.stroke();
  }

  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * cellSize);
    ctx.lineTo(cols * cellSize, r * cellSize);
    ctx.stroke();
  }

  /* =====================
     2. VẼ Ô ĐANG CHỌN (selectedCells)
     - chỉ dùng khi đang chọn zone
  ===================== */
  if (selectedCells && selectedCells.size) {
    ctx.fillStyle = "rgba(0,255,255,0.35)";

    selectedCells.forEach((key) => {
      const [c, r] = key.split(",").map(Number);
      ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
    });
  }

  /* =====================
     3. VẼ ZONE ĐÃ LOAD (loadedCase)
  ===================== */
  if (loadedCase && loadedCase.zones) {
    ctx.fillStyle = "rgba(255,105,180,0.35)";
    ctx.font = "12px monospace";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#fff";

    loadedCase.zones.forEach((zone) => {
      // tô màu các ô trong zone
      zone.cells.forEach(({ c, r }) => {
        ctx.fillStyle = "rgba(255,105,180,0.35)";
        ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
      });

      // ghi tên zone ở ô đầu tiên
      if (zone.cells.length) {
        const { c, r } = zone.cells[0];
        ctx.fillStyle = "#fff";
        ctx.fillText(zone.name, c * cellSize + 4, r * cellSize + 4);
      }
    });
  }
}

canvas.addEventListener("mousedown", (e) => {
  if (!zoneMode) return;

  const rect = canvas.getBoundingClientRect();
  const scaleX = rect.width / canvas.width;
  const scaleY = rect.height / canvas.height;

  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  const c = Math.floor(x / (cellSize * scaleX));
  const r = Math.floor(y / (cellSize * scaleY));

  const key = `${c},${r}`;
  if (selectedCells.has(key)) selectedCells.delete(key);
  else selectedCells.add(key);
});

function nameCurrentZone() {
  if (!selectedCells.size) return alert("Chưa chọn ô");

  const name = document.getElementById("zoneInput").value.trim();
  if (!name) return alert("Nhập tên vùng");

  const cells = [...selectedCells].map((s) => {
    const [c, r] = s.split(",").map(Number);
    return { c, r };
  });

  zones.push({
    id: `zone_${Date.now()}`,
    name,
    cells,
  });

  selectedCells.clear();
  document.getElementById("zoneInput").value = "";
}

async function saveZones() {
  if (!zones.length) return alert("Chưa có vùng nào");

  const newCase = {
    id: `case_${Date.now()}`,
    createdAt: new Date().toISOString(),
    zones: zones.map((z, i) => ({
      id: `zone_${String(i + 1).padStart(3, "0")}`,
      name: z.name,
      cells: z.cells,
    })),
  };

  await ipcRenderer.invoke("save-zones-json", newCase);

  zones = [];
  selectedCells.clear();
  zoneMode = false;
  document.getElementById("btnZone").textContent = "☐ Zone Mode";

  loadCases();
}

async function loadCases() {
  const list = await ipcRenderer.invoke("load-zones-json");
  const sel = document.getElementById("caseSelect");
  sel.innerHTML = `<option value="">-- chọn CASE --</option>`;

  (list || []).forEach((c) => {
    const o = document.createElement("option");
    o.value = c.id;
    o.textContent = c.id;
    sel.appendChild(o);
  });

  loadedCase = null;
}

async function onSelectCase() {
  const id = document.getElementById("caseSelect").value;
  if (!id) return (loadedCase = null);

  const list = await ipcRenderer.invoke("load-zones-json");
  loadedCase = (list || []).find((c) => c.id === id) || null;
}

loadCases();
