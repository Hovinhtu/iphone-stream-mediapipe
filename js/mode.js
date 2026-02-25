function setMode(m) {
  MODE = m;

  document
    .getElementById("btnCheck")
    .classList.toggle("hidden", m !== "student");

  document.getElementById("btnZone").classList.toggle("hidden", m == "student");
  document
    .getElementById("zoneInput")
    .classList.toggle("hidden", m == "student");
  document
    .getElementById("btnNameZone")
    .classList.toggle("hidden", m == "student");
  document
    .getElementById("btnSaveZones")
    .classList.toggle("hidden", m == "student");
  document
    .getElementById("caseSelect")
    .classList.toggle("hidden", m == "student");
  document
    .getElementById("btnShapeTraining")
    .classList.toggle("hidden", m == "student");

  shapePoints = [];
  lastShapePoint = null;
  smoothIndex = null;
  smoothThumb = null;

  shapeMode = m === "student";
}

setMode("instructor");
