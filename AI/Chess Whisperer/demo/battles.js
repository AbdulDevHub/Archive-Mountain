// How each kind of piece attacks. Every attack is a story measured in seconds: step(s) puts everything where it
// belongs at that moment. `pace` lists [real seconds, speed of the story], so the story can slow down at the hit.
// scene.js runs the story, moves the camera and tidies up.
import * as THREE from "three";
import * as sound from "./sound.js";
import { TAU, V, add, ease, easeOut, mix, part } from "./tools.js";

const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const LIGHT = { w: "#ffc35a", b: "#b06bff" };

/** Turns the piece from the way it faces now to the way it attacks */
function turner(man, dir) {
  const from = man.rotation.y;
  let turn = Math.atan2(-dir.x, -dir.z) - from;
  turn -= Math.round(turn / TAU) * TAU;
  return (t) => (man.rotation.y = from + turn * ease(t));
}
const squeeze = (man, tall) => man.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
/** Makes the target glow hotter. Its materials are its own copies, thrown away at the end. */
function heater(lost, color) {
  const hot = lost.children.map((m) => (m.material = m.material.clone()));
  return { set: (t) => hot.forEach((m) => { m.emissive.set(color); m.emissiveIntensity = t; }), end: () => hot.forEach((m) => m.dispose()) };
}

/*
  Each attack gets:
    man, lost   the attacker and its target
    A, B        where the attack starts, and where the target stands
    goal        the square the attacker ends on (not B when a pawn takes in passing)
    dir         the direction from A to B
    full        false for the quick version
    say(name, f) runs f once
    fx          puff, tone, hit, shatter, shake, shine
*/
export const ATTACKS = {
  /** The knight crouches, leaps high and comes down on its target */
  n({ man, lost, A, B, dir, full, say, fx }) {
    const HIT = 1.4, face = turner(man, dir);
    return {
      pace: [[1.15, 1], [0.5, 0.42], [0.1, 0.4], [0.09, 0], [0.55, 0.35], [1.1, 1]], last: 2.75,
      step(s) {
        const crouch = part(s, 0.15, 0.6), up = part(s, 0.68, HIT), after = part(s, HIT, HIT + 0.5);
        face(part(s, 0, 0.35));
        if (s > 0.15) say("scrape", sound.scrape);
        if (s > 0.66) say("leap", () => { sound.leap(); fx.puff(A, 22, fx.tone.dust, { spread: 0.3, out: 1.5, up: 0.4, size: 0.4, life: 0.8 }); });
        if (s > 0.98) say("fall", () => sound.fall(full ? 0.95 : 0.2));
        if (s < HIT) {
          const k = up < 0.62 ? easeOut(up / 0.62) * 0.7 : 0.7 + ((up - 0.62) / 0.38) ** 2 * 0.3; // hangs in the air, then drops
          man.position.lerpVectors(A, B, k).addScaledVector(dir, -0.32 * ease(crouch) * (1 - up));
          man.position.y = up < 0.62 ? Math.sin((up / 0.62) * Math.PI * 0.5) * 2.5 : mix(2.5, 0.75, ((up - 0.62) / 0.38) ** 2);
          man.rotation.x = up ? (up < 0.55 ? mix(0.55, 0.35, up / 0.55) : mix(0.35, -0.5, ease((up - 0.55) / 0.45))) : -0.16 * Math.sin(crouch * Math.PI) + 0.4 * part(s, 0.45, 0.68);
          squeeze(man, up ? 1 + 0.16 * Math.sin(up * Math.PI) : 1 - 0.24 * Math.sin(crouch * Math.PI * 0.75));
        } else {
          say("hit", () => { fx.shatter(lost, dir, { power: full ? 1.15 : 0.9 }); fx.hit(B, full ? 1.3 : 0.7); sound.smash(full ? 1 : 0.6); });
          man.position.copy(B); man.position.y = 0.75 * (1 - part(s, HIT, HIT + 0.09)); man.rotation.x = -0.5 * (1 - easeOut(after));
          squeeze(man, 1 - 0.3 * Math.sin(after * Math.PI * 2.5) * (1 - after));
        }
      },
      look: () => man.position.clone().lerp(B, 0.45).setY(0.6 + man.position.y * 0.68),
    };
  },

  /** The bishop rises, gathers light and burns its target from a distance, then glides through the smoke */
  b({ board, man, lost, A, B, dir, full, facing, say, fx }) {
    const HIT = 1.95, color = LIGHT[man.userData.color], spark = man.userData.color === "w" ? fx.tone.spark : fx.tone.dark, heat = heater(lost, color);
    const orb = add(board, new THREE.IcosahedronGeometry(0.2, 0), glow("#ffffff", 0.95)), halo = add(board, new THREE.IcosahedronGeometry(0.4, 1), glow(color, 0.5));
    const rays = [[0.045, "#ffffff", 1], [0.12, color, 0.75], [0.24, color, 0.3]].map(([r, c, o]) => add(board, new THREE.CylinderGeometry(r, r, 1, 8, 1, true).rotateX(Math.PI / 2), glow(c, o)));
    const lights = [orb, halo, ...rays], tip = V(0, 0, 0), aim = B.clone().setY(0.5), q = V(0, 0, 0);
    lights.forEach((m) => { m.castShadow = m.receiveShadow = m.visible = false; m.renderOrder = 6; });
    return {
      pace: [[1.45, 1], [0.6, 0.8], [0.08, 0], [0.6, 0.35], [1.3, 1]], last: 3.45,
      step(s) {
        const lift = ease(part(s, 0.1, 0.8)), load = part(s, 0.5, 1.45), fire = part(s, 1.45, HIT), dash = ease(part(s, HIT + 0.3, HIT + 0.85));
        man.position.lerpVectors(A, B, dash).addScaledVector(dir, -0.45 * lift * (1 - dash));
        man.position.y = 1.15 * lift * (1 - ease(part(s, HIT + 0.45, HIT + 1))) + Math.sin(s * 5) * 0.03 * lift * (1 - dash);
        man.rotation.y = facing + lift * TAU * ease(part(s, 0.2, 1.4)); if (s > 1.4) man.rotation.y = facing;
        if (s > 0.12) say("lift", () => { sound.scrape(); fx.puff(A, 14, fx.tone.dust, { spread: 0.3, out: 0.9, up: 0.3, size: 0.35 }); });
        if (s > 0.5) say("charge", () => sound.charge(full ? 0.95 : 0.35));
        tip.copy(man.position).setY(man.position.y + 1.24);
        const size = load * (1 - part(s, HIT, HIT + 0.2));
        orb.visible = halo.visible = size > 0.01; orb.position.copy(tip); halo.position.copy(tip); orb.rotation.set(s * 5, s * 7, 0);
        orb.scale.setScalar(size * (1 + Math.sin(s * 40) * 0.1)); halo.scale.setScalar(size * (1.1 + Math.sin(s * 27) * 0.16));
        if (load > 0 && load < 1 && Math.random() < 0.7) { const a = Math.random() * TAU; q.copy(tip).add(V(Math.cos(a) * 0.9, (Math.random() - 0.5) * 1.2, Math.sin(a) * 0.9)); fx.puff(q, 1, spark, { spread: 0.05, size: 0.1, life: 0.4, toward: tip }); }
        rays.forEach((m, i) => {
          m.visible = s > 1.45 && s < HIT; const wobble = 1 + Math.sin(s * 70 + i) * 0.22;
          q.lerpVectors(tip, aim, easeOut(part(s, 1.45, 1.53))); m.position.copy(tip).lerp(q, 0.5); m.scale.set(wobble, wobble, Math.max(0.01, tip.distanceTo(q))); m.lookAt(board.localToWorld(q.clone()));
        });
        if (s > 1.45) say("beam", () => { sound.beam(full ? 0.62 : 0.25); fx.shake(full ? 0.05 : 0.02); });
        if (s < HIT) {
          heat.set(fire ** 2 * 1.8); lost.position.copy(B).add(V(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(fire * 0.09)); lost.scale.setScalar(1 + fire * 0.07);
          if (fire > 0) { fx.shine(B, 0.5 + fire * 0.5, color); if (Math.random() < 0.5) fx.puff(aim, 2, spark, { spread: 0.15, out: 2, up: 2.6, size: 0.09, life: 0.5, pull: 7 }); }
        } else say("hit", () => { lost.position.copy(B); fx.shatter(lost, dir, { power: full ? 1 : 0.8, burst: full ? 1.7 : 1.2 }); fx.hit(B, full ? 1.3 : 0.7, spark); sound.smash(full ? 0.95 : 0.55); });
        if (s > HIT + 1) say("land", () => { sound.tap(1.4); fx.puff(B, 14, fx.tone.dust, { spread: 0.3, out: 1, up: 0.3, size: 0.3, life: 0.7 }); });
      },
      look: () => man.position.clone().lerp(B, 0.55).setY(0.75 + man.position.y * 0.5),
      end() { heat.end(); lights.forEach((m) => { board.remove(m); m.geometry.dispose(); m.material.dispose(); }); },
    };
  },

  /** The rook leans back, then rams its target like a wall on the move */
  r({ man, lost, A, B, dir, full, say, fx }) {
    const HIT = 1, front = B.clone().addScaledVector(dir, -0.62), back = A.clone().addScaledVector(dir, -0.4), face = turner(man, dir);
    return {
      pace: [[0.86, 1], [0.35, 0.4], [0.1, 0], [0.5, 0.35], [1.15, 1]], last: 2.3,
      step(s) {
        const pull = ease(part(s, 0.05, 0.55)), run = part(s, 0.6, HIT) ** 2, after = part(s, HIT, HIT + 0.45);
        face(part(s, 0, 0.4));
        if (s > 0.05) say("scrape", sound.scrape);
        if (s > 0.6) say("run", () => { sound.rumble(full ? 0.75 : 0.3); fx.shake(full ? 0.05 : 0.02); });
        if (s < HIT) {
          if (run) man.position.lerpVectors(back, front, run); else man.position.lerpVectors(A, back, pull);
          man.rotation.x = run ? mix(0.3, -0.24, Math.min(1, run * 3)) : 0.3 * pull; man.position.y = run ? Math.abs(Math.sin(s * 46)) * 0.03 : 0;
          if (run && Math.random() < 0.8) fx.puff(man.position, 3, fx.tone.dust, { spread: 0.3, out: 0.7, up: 0.7, size: 0.4, life: 0.7 });
        } else {
          say("hit", () => { fx.shatter(lost, dir, { power: full ? 2 : 1.4, burst: 0.7 }); fx.hit(B, full ? 1.4 : 0.8); sound.smash(full ? 1.1 : 0.65); });
          man.position.lerpVectors(front, B, easeOut(after)); man.position.y = 0;
          man.rotation.x = -0.24 * (1 - after) + 0.12 * Math.sin(after * Math.PI * 2) * (1 - after);
        }
      },
      look: () => man.position.clone().lerp(B, 0.6).setY(0.6),
    };
  },

  /** The queen rises, circles her target once with a ring of jewels, and the ring closes */
  q({ board, man, lost, A, B, dir, full, facing, say, fx }) {
    const HIT = 1.65, R = 0.98, color = LIGHT[man.userData.color], spark = man.userData.color === "w" ? fx.tone.spark : fx.tone.dark, heat = heater(lost, color), start = Math.atan2(-dir.z, -dir.x);
    const gems = Array.from({ length: 8 }, () => add(board, new THREE.OctahedronGeometry(0.1), glow(color, 0.95)));
    gems.forEach((m) => { m.castShadow = m.receiveShadow = m.visible = false; m.renderOrder = 6; });
    const side = V(0, 0, 0);
    return {
      pace: [[1.5, 1], [0.36, 0.42], [0.09, 0], [0.6, 0.35], [1.15, 1]], last: 3,
      step(s) {
        const lift = ease(part(s, 0, 0.45)), near = ease(part(s, 0.2, 0.6)), lap = ease(part(s, 0.55, 1.5)), home = ease(part(s, HIT + 0.25, HIT + 0.75)), a = start + lap * TAU;
        side.set(B.x + Math.cos(a) * R, 0, B.z + Math.sin(a) * R);
        if (home) man.position.lerpVectors(side, B, home); else man.position.lerpVectors(A, side, near);
        man.position.y = 0.62 * lift * (1 - ease(part(s, HIT + 0.45, HIT + 0.95)));
        man.rotation.y = facing - lap * TAU * 2; man.rotation.z = Math.sin(lap * Math.PI) * 0.22;
        if (s > 0.05) say("rise", () => { sound.scrape(); fx.puff(A, 14, fx.tone.dust, { spread: 0.3, out: 0.9, up: 0.3, size: 0.35 }); });
        if (s > 0.55) say("sweep", () => sound.sweep(full ? 1 : 0.35));
        const ring = mix(0.95, 0.24, ease(part(s, 1.25, HIT))), seen = part(s, 0.55, 0.9);
        gems.forEach((m, i) => { const b = start + (i / 8) * TAU + s * 7; m.visible = s > 0.55 && s < HIT; m.position.set(B.x + Math.cos(b) * ring, 0.55 + Math.sin(s * 9 + i) * 0.08, B.z + Math.sin(b) * ring); m.scale.setScalar(seen * (1 + (1 - ring) * 0.5)); m.rotation.set(s * 6, s * 8 + i, 0); });
        if (lap > 0 && lap < 1) fx.puff(side.clone().setY(0.7), 2, spark, { spread: 0.12, out: 0.2, up: 0.3, high: 0.5, size: 0.12, life: 0.7 });
        if (s < HIT) { const t = part(s, 0.9, HIT); heat.set(t ** 2 * 1.6); if (t) fx.shine(B, t * 0.8, color); lost.rotation.y += t * 0.02; }
        else {
          say("hit", () => { fx.shatter(lost, dir, { power: full ? 1.1 : 0.9, burst: full ? 2 : 1.3 }); fx.hit(B, full ? 1.45 : 0.8, spark); sound.smash(full ? 1 : 0.6); });
          if (s > HIT + 0.95) say("land", () => { sound.tap(1.4); fx.puff(B, 14, fx.tone.dust, { spread: 0.3, out: 1, up: 0.3, size: 0.3, life: 0.7 }); });
        }
      },
      look: () => man.position.clone().lerp(B, 0.75).setY(0.7),
      end() { heat.end(); gems.forEach((m) => { board.remove(m); m.geometry.dispose(); m.material.dispose(); }); },
    };
  },

  /** The pawn spins like a top and drills through its target */
  p({ man, lost, A, B, goal, dir, facing, full, say, fx }) {
    const HIT = 1.15, front = B.clone().addScaledVector(dir, -0.5), heat = heater(lost, "#ff7a2f"), ahead = Math.atan2(-dir.x, -dir.z);
    return {
      pace: [[0.95, 1], [0.4, 0.5], [0.08, 0], [0.5, 0.35], [1.1, 1]], last: 2.4,
      step(s) {
        const wind = part(s, 0, 0.5), dash = ease(part(s, 0.45, 0.68)), grind = part(s, 0.68, HIT), after = part(s, HIT + 0.05, HIT + 0.55);
        if (s > 0.02) say("spin", () => sound.spin(full ? 1.15 : 0.4));
        if (s < HIT) {
          man.position.lerpVectors(A, front, dash); man.position.y = 0.1 * wind; man.rotation.y = ahead + s * s * 22; // the lean stays toward the target while it spins
          man.scale.setScalar(1 + 0.08 * wind); squeeze(man, 1 + 0.12 * grind);
          if (wind < 1 && Math.random() < 0.6) fx.puff(man.position, 2, fx.tone.dust, { spread: 0.3, out: 1.2, up: 0.2, size: 0.28, life: 0.6 });
          if (grind) { heat.set(grind ** 2 * 1.3); lost.position.copy(B).add(V(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(0.07)).addScaledVector(dir, grind * 0.12); fx.shine(B, 0.35, "#ffb25a"); fx.shake(0.02); fx.puff(front.clone().addScaledVector(dir, 0.22).setY(0.4), 3, fx.tone.spark, { spread: 0.05, out: 2.6, up: 2.8, size: 0.08, life: 0.45, pull: 9 }); }
        } else {
          say("hit", () => { fx.shatter(lost, dir, { power: full ? 1.05 : 0.8 }); fx.hit(B, full ? 1.1 : 0.6); sound.smash(full ? 0.85 : 0.5); });
          man.position.lerpVectors(front, goal, ease(after)); man.position.y = 0.1 * (1 - after) + Math.sin(after * Math.PI) * 0.35; man.scale.setScalar(1);
          man.rotation.y = facing + (1 - easeOut(part(s, HIT, HIT + 0.9))) * 14;
          if (after === 1) say("land", () => sound.tap());
        }
      },
      look: () => man.position.clone().lerp(B, 0.6).setY(0.5),
      end: () => heat.end(),
    };
  },

  /** The king doesn't hurry: one slow, heavy strike with his crown */
  k({ man, lost, A, B, dir, full, say, fx }) {
    const HIT = 1.2, front = B.clone().addScaledVector(dir, -0.72), face = turner(man, dir);
    return {
      pace: [[1.05, 1], [0.38, 0.4], [0.1, 0], [0.55, 0.35], [1.1, 1]], last: 2.5,
      step(s) {
        const walk = ease(part(s, 0.1, 0.6)), pull = ease(part(s, 0.55, 0.98)), swing = part(s, 0.98, HIT) ** 2, after = part(s, HIT + 0.15, HIT + 0.75);
        face(part(s, 0, 0.35));
        if (s > 0.1) say("walk", sound.scrape);
        if (s > 0.98) say("swing", () => sound.leap());
        if (s < HIT) { man.position.lerpVectors(A, front, walk); man.rotation.x = mix(0.45 * pull, -0.95, swing); man.position.y = 0.2 * pull * (1 - swing); }
        else {
          say("hit", () => { fx.shatter(lost, dir, { power: full ? 1.1 : 0.9 }); fx.hit(B, full ? 1.3 : 0.7); sound.smash(full ? 1.05 : 0.6); });
          man.rotation.x = -0.95 * (1 - ease(part(s, HIT, HIT + 0.55))); man.position.lerpVectors(front, B, ease(after)); man.position.y = Math.sin(after * Math.PI) * 0.15;
          if (after === 1) say("land", () => sound.tap(1.4));
        }
      },
      look: () => man.position.clone().lerp(B, 0.5).setY(0.65),
    };
  },
};

/** Checkmate: the losing king glows, trembles and falls */
export function checkmate({ king, away, say, fx }) {
  const HIT = 2.25, heat = heater(king, "#ff4a2a"), at = king.position.clone(), real = king.rotation.y;
  const spin = V(0, 0, 0).copy(away), lean = Math.atan2(spin.x, spin.z);
  return {
    pace: [[1.75, 1], [0.8, 0.5], [0.1, 1], [0.08, 0], [0.5, 0.35], [1.8, 1]], last: 4,
    step(s) {
      const fear = part(s, 0.5, 1.6), fall = part(s, 1.6, HIT), after = part(s, HIT, HIT + 0.5);
      if (s > 0.5) say("fear", () => sound.dread(1.1));
      if (s > 1.6) say("tip", () => sound.scrape());
      king.position.copy(at); king.rotation.y = lean; // so that tipping forward means falling away from the attacker
      const angle = (s < HIT ? fall ** 2.2 : 1 - 0.07 * Math.sin(after * Math.PI) * (1 - after)) * 1.42;
      king.rotation.x = angle; king.position.y = 0.32 * Math.sin(angle);
      if (s < HIT) { heat.set(fear ** 2 * (1 - fall * 0.4)); king.position.x += (Math.random() - 0.5) * 0.05 * fear * (1 - fall); if (fear) fx.shine(at, fear * 0.4, "#ff5a34"); }
      else { heat.set(0.6 * (1 - after)); say("hit", () => { fx.hit(at.clone().addScaledVector(away, 0.8), 1.5); sound.smash(1.1); sound.mate(); }); }
    },
    look: () => at.clone().setY(0.6),
    end: () => heat.end(),
    real,
  };
}
