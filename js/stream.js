(() => {
  const { ipcRenderer } = require("electron");

  window.addEventListener("DOMContentLoaded", () => {
    console.log("stream.js ready");

    const canvas = document.getElementById("view");

    if (!canvas) {
      console.error("canvas not found");
      return;
    }
    window.poseCanvas = canvas;
    const ctxLocal = canvas.getContext("2d");

    // dùng ctx global nếu đã có
    if (!window.ctx) window.ctx = ctxLocal;

    let decoder;
    let configured = false;
    let timestamp = 0;
    let orientation = 0;

    let videoWidth = 1280;
    let videoHeight = 720;

    // ======================
    // INIT DECODER
    // ======================

    function initDecoder() {
      decoder = new VideoDecoder({
        output: onFrame,

        error: (e) => console.error(e),
      });

      decoder.configure({
        codec: "avc1.64001f",

        optimizeForLatency: true,

        hardwareAcceleration: "prefer-hardware",
      });

      configured = true;
    }

    // ======================
    // KEYFRAME
    // ======================

    function isKeyFrame(data) {
      for (let i = 0; i < data.length - 4; i++) {
        if (
          data[i] == 0 &&
          data[i + 1] == 0 &&
          data[i + 2] == 0 &&
          data[i + 3] == 1
        ) {
          if ((data[i + 4] & 0x1f) == 5) return true;
        }
      }

      return false;
    }

    // ======================
    // RECEIVE STREAM
    // ======================

    ipcRenderer.on("h264", (event, payload) => {
      if (!configured) initDecoder();

      orientation = payload.orientation || 0;

      let chunk;

      if (payload.data.type == "Buffer")
        chunk = new Uint8Array(payload.data.data);
      else chunk = new Uint8Array(payload.data);

      decoder.decode(
        new EncodedVideoChunk({
          type: isKeyFrame(chunk) ? "key" : "delta",
          timestamp,
          data: chunk,
        }),
      );

      timestamp += 33333;
    });

    // ======================
    // FRAME RENDER
    // ======================

    function onFrame(frame) {
      videoWidth = frame.displayWidth;
      videoHeight = frame.displayHeight;

      if (canvas.width != videoWidth || canvas.height != videoHeight) {
        canvas.width = videoWidth;
        canvas.height = videoHeight;

        console.log("resolution:", videoWidth, videoHeight);
      }

      ctxLocal.save();

      ctxLocal.setTransform(1, 0, 0, 1, 0, 0);

      ctxLocal.clearRect(0, 0, canvas.width, canvas.height);

      switch (orientation) {
        case 90:
          ctxLocal.translate(canvas.width, 0);
          ctxLocal.rotate(Math.PI / 2);
          ctxLocal.drawImage(frame, 0, 0);
          break;

        case 180:
          ctxLocal.translate(canvas.width, canvas.height);
          ctxLocal.rotate(Math.PI);
          ctxLocal.drawImage(frame, 0, 0);
          break;

        case 270:
          ctxLocal.translate(0, canvas.height);
          ctxLocal.rotate(-Math.PI / 2);
          ctxLocal.drawImage(frame, 0, 0);
          break;

        default:
          ctxLocal.drawImage(frame, 0, 0);
      }

      ctxLocal.restore();

      frame.close();

      // redraw overlays

      if (window.drawGrid) window.drawGrid(canvas.width, canvas.height);

      if (window.drawHands) window.drawHands(canvas.width, canvas.height);

      // trigger MediaPipe

      if (window.hands && window.handsReady && !window.processingHands) {
        window.processingHands = true;

        window.hands.send({ image: canvas }).finally(() => {
          window.processingHands = false;
        });
      }
    }
  });
})();
