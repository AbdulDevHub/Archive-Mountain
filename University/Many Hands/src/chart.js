// The speed-up chart: how many times faster each number of workers was.

const INK = "#56546f";
const SERIES = ["#f47230", "#6a4ce2"];
const LEFT = 36;
const RIGHT = 68;
const TOP = 14;
const BOTTOM = 48;

/** Draws the chart into `box`. Without results it shows only the perfect line. */
export function drawChart(box, series) {
  const W = Math.max(300, Math.min(640, box.clientWidth)); // drawn at its real size, so text stays readable
  const H = Math.round(180 + W * 0.31);
  const x = (workers) => LEFT + ((workers - 1) / 7) * (W - LEFT - RIGHT);
  const y = (faster) => H - BOTTOM - (faster / 8) * (H - TOP - BOTTOM);
  let art = "";
  for (const n of [0, 2, 4, 6, 8]) {
    art += `<line x1="${LEFT}" x2="${W - RIGHT}" y1="${y(n)}" y2="${y(n)}" stroke="#dedbe9"/>`;
    art += `<text x="${LEFT - 10}" y="${y(n) + 5}" text-anchor="end">${n}×</text>`;
  }
  for (let n = 1; n <= 8; n++) art += `<text x="${x(n)}" y="${H - BOTTOM + 24}" text-anchor="middle">${n}</text>`;
  art += `<text x="${(LEFT + W - RIGHT) / 2}" y="${H - 2}" text-anchor="middle">Workers</text>`;
  art += `<line x1="${x(1)}" y1="${y(1)}" x2="${x(8)}" y2="${y(8)}" stroke="${INK}" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  art += `<text x="${x(8) + 12}" y="${y(8) + 5}">Perfect</text>`;

  const ends = series?.map((s) => y(s.faster[7]) + 5) ?? [];
  if (ends.length && Math.abs(ends[0] - ends[1]) < 18) {
    const low = ends[0] > ends[1] ? 0 : 1;
    const middle = (ends[0] + ends[1]) / 2;
    ends[low] = middle + 9;
    ends[1 - low] = middle - 9;
  }
  series?.forEach((s, k) => {
    const points = s.faster.map((f, i) => `${x(i + 1)},${y(f)}`).join(" ");
    art += `<polyline points="${points}" fill="none" stroke="${SERIES[k]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.faster.forEach((f, i) => {
      art += `<circle cx="${x(i + 1)}" cy="${y(f)}" r="5" fill="${SERIES[k]}" stroke="#fff" stroke-width="2"/>`;
    });
    art += `<text class="value" x="${x(8) + 12}" y="${ends[k]}">${s.faster[7].toFixed(1)}×</text>`;
  });
  art += `<g id="cross" visibility="hidden"><line y1="${TOP}" y2="${H - BOTTOM}" stroke="${INK}"/></g>`;

  const legend = series
    ? `<ul class="legend">${series.map((s, k) => `<li style="--series:${SERIES[k]}"><i></i>${s.name}</li>`).join("")}<li class="ideal"><i></i>Perfect Sharing</li></ul>`
    : "";
  const table = series
    ? `<details><summary>Show The Numbers</summary><table><thead><tr><th scope="col">Workers</th>${series.map((s) => `<th scope="col">${s.name}</th>`).join("")}</tr></thead><tbody>${series[0].times
        .map((_, i) => `<tr><th scope="row">${i + 1}</th>${series.map((s) => `<td>${(s.times[i] / 1000).toFixed(2)} s, ${s.faster[i].toFixed(1)}×</td>`).join("")}</tr>`)
        .join("")}</tbody></table></details>`
    : "";
  const label = series
    ? `Times faster than one worker. With 8 workers: ${series.map((s) => `${s.name} ${s.faster[7].toFixed(1)}`).join(", ")}.`
    : "Empty chart. A dashed line shows perfect sharing, where 8 workers are 8 times faster.";
  box.innerHTML = `${legend}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${art}</svg><p id="chart-tip" class="chart-tip" hidden></p>${table}`;
  if (!series) return;

  const svg = box.querySelector("svg");
  const cross = box.querySelector("#cross");
  const tip = box.querySelector("#chart-tip");
  svg.addEventListener("pointermove", (event) => {
    const size = svg.getBoundingClientRect();
    const at = ((event.clientX - size.left) / size.width) * W;
    const n = Math.max(1, Math.min(8, Math.round(((at - LEFT) / (W - LEFT - RIGHT)) * 7 + 1)));
    cross.setAttribute("visibility", "visible");
    cross.setAttribute("transform", `translate(${x(n)} 0)`);
    tip.hidden = false;
    tip.innerHTML = `<b>${n} ${n === 1 ? "Worker" : "Workers"}</b>${series.map((s) => `<span>${s.name} ${s.faster[n - 1].toFixed(1)}×</span>`).join("")}`;
    const left = (x(n) / W) * size.width;
    tip.style.left = `${left + (n > 4 ? -12 : 12)}px`;
    tip.style.transform = n > 4 ? "translateX(-100%)" : "";
    tip.style.top = `${size.top - box.getBoundingClientRect().top + 8}px`;
  });
  svg.addEventListener("pointerleave", () => {
    cross.setAttribute("visibility", "hidden");
    tip.hidden = true;
  });
}
