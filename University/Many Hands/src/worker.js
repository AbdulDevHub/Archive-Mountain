import { makeScene, renderPiece } from "./render.js";

const now = () => performance.timeOrigin + performance.now();

onmessage = ({ data }) => {
  if (data.type === "prepare") {
    // Learn the scene and warm up, so the clock only measures painting.
    makeScene(data.seed);
    renderPiece(data.seed, { x: 300, y: 230, w: 60, h: 90 });
    postMessage({ type: "ready" });
    return;
  }
  for (const piece of data.pieces) {
    const start = now();
    const pixels = renderPiece(data.seed, piece, data.width, data.height);
    postMessage({ type: "painted", id: piece.id, start, end: now(), pixels }, [pixels.buffer]);
  }
};
