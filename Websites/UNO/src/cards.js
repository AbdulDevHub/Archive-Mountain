// Draws the card faces and the back. The same pictures are used for the cards
// in your hand and as textures on the 3D cards.

export const PAINT = { red: "#ff5a47", yellow: "#ffc23d", green: "#4fd184", blue: "#55adff" };
export const NAMES = { red: "Red", yellow: "Yellow", green: "Green", blue: "Blue" };
const INK = "#22112f";
export const W = 250;
export const H = 370;
const cache = new Map();

/** Each colour has its own shape, so colour is never the only clue. */
export function shape(g, color, x, y, r) {
  g.beginPath();
  if (color === "yellow") g.arc(x, y, r * 0.92, 0, Math.PI * 2);
  else if (color === "green") g.rect(x - r * 0.82, y - r * 0.82, r * 1.64, r * 1.64);
  else {
    const points = color === "red" ? [[0, -1], [1, 0.8], [-1, 0.8]] : [[0, -1.12], [1.12, 0], [0, 1.12], [-1.12, 0]];
    points.forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](x + a * r, y + b * r));
    g.closePath();
  }
  g.fill();
}

export const SHAPES = {
  red: "M12 3 22 20H2Z",
  yellow: "M12 2.5a9.5 9.5 0 1 0 .01 0Z",
  green: "M3.5 3.5h17v17h-17Z",
  blue: "M12 1 23 12 12 23 1 12Z",
};

const poly = (g, fill, ...points) => {
  g.fillStyle = fill;
  g.beginPath();
  points.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y));
  g.fill();
};

function sign(g, value, x, y, size) {
  g.fillStyle = g.strokeStyle = INK;
  g.lineWidth = size * 0.15;
  g.lineCap = "round";
  g.lineJoin = "round";
  if (value === "skip") {
    const r = size * 0.36;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.moveTo(x - r * 0.68, y + r * 0.68);
    g.lineTo(x + r * 0.68, y - r * 0.68);
    g.stroke();
  } else if (value === "reverse") {
    for (const k of [1, -1]) {
      const [a, b] = [x - k * size * 0.17, y];
      g.beginPath();
      g.moveTo(a, b + k * size * 0.36);
      g.lineTo(a, b - k * size * 0.34);
      g.moveTo(a - size * 0.17, b - k * size * 0.17);
      g.lineTo(a, b - k * size * 0.36);
      g.lineTo(a + size * 0.17, b - k * size * 0.17);
      g.stroke();
    }
  } else {
    g.font = `${size}px "Lilita One", sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.fillText(value, x, y + size * 0.35);
    if ((value === "6" || value === "9") && size > 100) g.fillRect(x - size * 0.2, y + size * 0.42, size * 0.4, size * 0.07);
  }
}

/** A canvas with the card's face. Pass null for the back. */
export function picture(card) {
  const key = card ? `${card.color} ${card.value}` : "back";
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  g.beginPath();
  g.roundRect(0, 0, W, H, 26);
  g.clip();

  if (!card) {
    poly(g, "#3b2a5c", [0, 0], [W, 0], [W, H], [0, H]);
    poly(g, "#4c3874", [0, 0], [W, 0], [W, 70], [0, 190]);
    g.fillStyle = PAINT.yellow;
    g.beginPath();
    g.arc(178, 92, 26, 0, 7);
    g.fill();
    poly(g, "#8d74c4", [0, 330], [96, 150], [150, 250], [W, 330], [W, H], [0, H]);
    poly(g, "#6b549f", [96, 150], [190, 330], [110, 330]);
    poly(g, "#a78fdb", [110, H], [180, 208], [W, 320], [W, H]);
    poly(g, "#ffffff", [96, 150], [124, 206], [100, 194], [84, 210], [68, 202]);
    poly(g, "#ffffff", [180, 208], [206, 250], [182, 240], [162, 246]);
    g.strokeStyle = "#b9a4e6";
  } else if (card.color === "wild") {
    const [x, y] = [W / 2, H / 2];
    poly(g, PAINT.red, [0, 0], [W, 0], [x, y]);
    poly(g, PAINT.yellow, [W, 0], [W, H], [x, y]);
    poly(g, PAINT.green, [W, H], [0, H], [x, y]);
    poly(g, PAINT.blue, [0, H], [0, 0], [x, y]);
    poly(g, "#fff6e6", [x, 74], [W - 26, y], [x, H - 74], [26, y]);
    if (card.value === "+4") sign(g, "+4", x, y, 118);
    else {
      g.fillStyle = INK;
      ["red", "yellow", "green", "blue"].forEach((k, i) => {
        const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
        g.fillStyle = PAINT[k];
        shape(g, k, x + Math.cos(a) * 44, y + Math.sin(a) * 50, 21);
      });
    }
    g.strokeStyle = "#ffffff";
  } else {
    poly(g, PAINT[card.color], [0, 0], [W, 0], [W, H], [0, H]);
    poly(g, "rgba(255,255,255,.16)", [0, 120], [W, 28], [W, 262], [92, H], [0, H]);
    poly(g, "rgba(32,10,48,.16)", [W, 186], [W, H], [68, H]);
    sign(g, card.value, W * 0.54, H * 0.56, card.value === "+2" ? 150 : 200);
    g.fillStyle = INK;
    shape(g, card.color, 38, 40, 18);
    shape(g, card.color, W - 38, H - 38, 18);
    sign(g, card.value, 38, 88, card.value === "+2" ? 40 : 50); // still seen when cards overlap
    g.strokeStyle = "rgba(255,255,255,.55)";
  }
  g.lineWidth = 10;
  g.beginPath();
  g.roundRect(2, 2, W - 4, H - 4, 25);
  g.stroke();
  cache.set(key, c);
  return c;
}

const VALUE = { skip: "Skip", reverse: "Reverse", "+2": "Draw Two" };
export const label = (c) =>
  c.color === "wild" ? (c.value === "+4" ? "Wild Draw Four" : "Wild") : `${NAMES[c.color]} ${VALUE[c.value] ?? c.value}`;
