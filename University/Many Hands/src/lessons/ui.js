// The parts every lesson is made of: a runner, choices, bars and timelines.

import { alone, canShare } from "../lab.js";
import { painting } from "../painting.js";

export const $ = (id) => document.getElementById(id);
export const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const whole = (n) => Math.round(n).toLocaleString("en");
export const ms = (t) => `${t < 1 ? t.toFixed(2) : t < 10 ? t.toFixed(1) : whole(t)} ms`;
export const times = (n) => `${n < 10 ? n.toFixed(1) : whole(n)} times`;

/** Runs an experiment when its section first comes into view, and again on its button. */
export function lesson(id, experiment, { shares = false } = {}) {
  const section = $(id);
  const button = section.querySelector("[data-run]");
  const note = section.querySelector("[data-note]");
  if (shares && !canShare) {
    note.textContent = "This experiment needs memory that workers can share, and this browser or server has it switched off. Try a current version of Chrome, Edge, Firefox or Safari.";
    section.classList.add("off");
    return () => {};
  }
  let busy = false;
  let again = false;
  async function go() {
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    section.setAttribute("aria-busy", "true");
    try {
      do {
        again = false;
        const image = await painting();
        await alone(() => experiment(image));
      } while (again);
    } catch (error) {
      console.warn(error);
      note.textContent = "This experiment stopped before it was done. Press the button to try again.";
    }
    busy = false;
    section.removeAttribute("aria-busy");
  }
  button.addEventListener("click", go);
  new IntersectionObserver((seen, watcher) => {
    if (!seen.some((s) => s.isIntersecting)) return;
    watcher.disconnect();
    go();
  }).observe(section);
  return go;
}

/** A row of choices. Returns a function that says which one is picked. */
export function choose(box, name, options, onPick) {
  const keys = Object.keys(options);
  box.classList.add("sizes");
  box.style.setProperty("--many", keys.length);
  box.innerHTML = keys.map((key, i) => `<label><input type="radio" name="${name}" value="${key}"${i ? "" : " checked"}><span>${options[key]}</span></label>`).join("");
  let picked = keys[0];
  box.addEventListener("change", ({ target }) => {
    picked = target.value;
    onPick(picked);
  });
  return () => picked;
}

/** Bars to compare. With `onPick` each row can be chosen. `set` takes { key: { parts, text } }. */
export function bars(box, rows, onPick) {
  const keys = Object.keys(rows);
  box.classList.add("bars");
  box.innerHTML = keys
    .map((key, i) => {
      const { name, note = "" } = rows[key];
      const inside = `<b>${name}</b><output>…</output><i class="track"></i>${note && `<small>${note}</small>`}`;
      return onPick
        ? `<label data-key="${key}"><input type="radio" name="${box.id}" value="${key}"${i ? "" : " checked"}>${inside}</label>`
        : `<div data-key="${key}">${inside}</div>`;
    })
    .join("");
  if (onPick) box.addEventListener("change", ({ target }) => onPick(target.value));
  return (values) => {
    const longest = Math.max(...Object.values(values).map((v) => v.parts.reduce((a, b) => a + b)));
    for (const [key, { parts, text }] of Object.entries(values)) {
      const row = box.querySelector(`[data-key="${key}"]`);
      row.querySelector("output").textContent = text;
      row.querySelector(".track").innerHTML = parts.map((p) => `<i style="width:${(p / longest) * 100}%"></i>`).join("");
    }
  };
}

/** Who did what, and when. `lanes` is [{ name, blocks: [{ kind, start, end }] }], in milliseconds. */
export function timeline(box, kinds, lanes) {
  const all = lanes.flatMap((lane) => lane.blocks);
  const zero = Math.min(...all.map((b) => b.start));
  const total = Math.max(...all.map((b) => b.end)) - zero;
  const at = (t) => ((t - zero) / total) * 100;
  const legend = Object.entries(kinds).map(([kind, name]) => `<li><i class="${kind}"></i>${name}</li>`).join("");
  const rows = lanes.map(({ name, blocks }) => {
    const sums = Object.keys(kinds)
      .map((kind) => [kind, blocks.filter((b) => b.kind === kind)])
      .filter(([, found]) => found.length)
      .map(([kind, found]) => `${kinds[kind]} ${ms(found.reduce((a, b) => a + b.end - b.start, 0))}`);
    const art = blocks
      .filter((b) => b.end > b.start)
      .map((b) => `<i class="${b.kind}" title="${kinds[b.kind]}, ${ms(b.end - b.start)}" style="left:${at(b.start)}%;width:${at(b.end) - at(b.start)}%"></i>`)
      .join("");
    return `<li><b>${name}</b><div role="img" aria-label="${sums.join(", ")}">${art}</div></li>`;
  });
  box.innerHTML = `<ul class="kinds">${legend}</ul><ol class="timeline">${rows.join("")}</ol><p class="span"><span>0</span><span>${ms(total)}</span></p>`;
  return total;
}
