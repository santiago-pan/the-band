// Draws the band at a given beat. The figures live in index.html; this file only moves them.
import { around, ring, reach, arm, ease, mix } from './motion.js';
import { PLAYERS } from './song.js';

const $ = (id) => document.getElementById(id);
const WHITE = [0, 2, 4, 5, 7, 9, 11], LOWEST = 48, KEYS = 36;
const isWhite = (m) => WHITE.includes(m % 12);

/** The pianist faces us, so low notes are on our right. */
function keyX(m) {
  const octave = Math.floor((m - LOWEST) / 12), white = WHITE.indexOf(m % 12);
  return white >= 0 ? 325 - (octave * 7 + white) * 12 : 333 - (octave * 7 + WHITE.indexOf((m % 12) - 1) + 1) * 12;
}

// Where each stick lands, and how far to the side the hand holding it sits.
// The right hand keeps time on the ride, or crosses over to the hi-hat. The left has the snare and the crash.
const RIGHT = { ride: { x: 598, y: 254, o: 42 }, tom: { x: 646, y: 374, o: 56 }, hat: { x: 876, y: 307, o: -64 }, tamb: { x: 876, y: 307, o: -64 }, tap: { x: 800, y: 356, o: -64 }, sticks: { x: 748, y: 226, o: -60 } };
const LEFT = { snare: { x: 822, y: 356, o: 36 }, crack: { x: 822, y: 356, o: 36 }, rim: { x: 846, y: 354, o: -34 }, crash: { x: 858, y: 204, o: -34 }, swish: { x: 838, y: 356, o: 22 }, sticks: { x: 732, y: 226, o: 60 } };
const SNAP = { x: 104, y: 196, o: 0 };                 // the pianist counts with a hand in the air
const BRUSH = { tap: 1, swish: 1 };
const BOW = { keys: 0.9, bass: 0.65, drums: 1.15, sax: 0.45 };     // seconds after the first clap

const FINGERS = [[1], [], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4], [0, 1, 2, 3], [0, 1, 2, 4], [0, 1, 2], [0, 1, 2], [0, 1], [0, 3], [0]];
/** Which of the six main keys a saxophonist holds down. A tenor sounds a ninth below what is written. */
const fingers = (m) => (m + 14 < 62 ? FINGERS[2] : FINGERS[(m + 14) % 12]);
const MOUTH = [1052, 166];
function onHorn(x, y, degrees) {
  const a = (degrees * Math.PI) / 180, dx = x - MOUTH[0], dy = y - MOUTH[1];
  return [MOUTH[0] + dx * Math.cos(a) - dy * Math.sin(a), MOUTH[1] + dx * Math.sin(a) + dy * Math.cos(a)];
}

/** Notes struck together become one movement of the hand. */
function gather(notes, place) {
  const out = [];
  for (let i = 0; i < notes.length;) {
    let j = i;
    while (j < notes.length && notes[j].t - notes[i].t < 1e-6) j++;
    out.push({ t: notes[i].t, ...place(notes.slice(i, j)) });
    i = j;
  }
  return out;
}
const mean = (list, f) => list.reduce((sum, n) => sum + f(n), 0) / list.length;

export function createStage() {
  const el = {}, last = {};
  for (const node of document.querySelectorAll('#stage [id]')) el[node.id] = node;
  const set = (id, name, value) => { const key = id + name; if (last[key] !== value) { last[key] = value; el[id].setAttribute(name, value); } };
  const move = (id, value) => set(id, 'transform', value);

  const keyboard = [];
  for (const white of [true, false]) for (let m = LOWEST; m < LOWEST + KEYS; m++) if (isWhite(m) === white) {
    const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    for (const [k, v] of Object.entries({ x: keyX(m), y: white ? 356 : 354, width: white ? 11 : 7, height: white ? 42 : 25, rx: white ? 2 : 0, fill: white ? '#F6EBD6' : '#1B1714' })) r.setAttribute(k, v);
    $('keyboard').append(r);
    keyboard.push({ m, r, down: false });
  }

  const pads = [...$('pads').children];
  let line, parts, hands, bass, sax, kit, solos;
  /** Learn a song: give each hand its own list of things to reach for. */
  function load(song) {
    line = song; ({ solos } = line);
    parts = Object.fromEntries(PLAYERS.map((who) => [who, [...line.before.filter((n) => n.who === who), ...line.parts[who]].sort((a, b) => a.t - b.t)]));
    const drum = (...kinds) => parts.drums.filter((e) => kinds.includes(e.k));
    hands = {
      keysA: gather(parts.keys.filter((n) => n.hand === 'right' || n.k), (g) => (g[0].k ? { ...SNAP, hold: Math.max(0, g[0].wait - 1.1) } : { x: mean(g, (n) => keyX(n.m)) + 5, y: 366, o: 0, hold: Math.max(0, g[0].dur - 0.2) })),
      keysB: gather(parts.keys.filter((n) => n.hand === 'left'), (g) => ({ x: mean(g, (n) => keyX(n.m)) + 5, y: 366, o: 0, hold: Math.max(0, g[0].dur - 0.2) })),
      drumsA: gather(drum(...Object.keys(RIGHT)), ([e]) => ({ ...RIGHT[e.k], brush: BRUSH[e.k] })),
      drumsB: gather(drum(...Object.keys(LEFT)), ([e]) => ({ ...LEFT[e.k], brush: BRUSH[e.k], sweep: e.k === 'swish' })),
    };
    bass = parts.bass.map((n) => ({ t: n.t, dur: n.dur, y: 296 - ((n.m - 28) % 12) * 13 }));
    sax = parts.sax;
    kit = Object.fromEntries(Object.entries({ kick: ['kick', 'stomp'], snare: ['snare', 'crack'], hat: ['hat', 'tamb'], foot: ['foot'], crash: ['crash'], tom: ['tom'], ride: ['ride'] }).map(([k, sounds]) => [k, drum(...sounds)]));
  }
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  const limb = (name, sx, sy, x, y, upper, lower, bend) => {
    set(`${name[0]}-arm${name[1]}`, 'd', arm(sx, sy, x, y, upper, lower, bend));
    set(`${name[0]}-hand${name[1]}`, 'cx', x.toFixed(1)); set(`${name[0]}-hand${name[1]}`, 'cy', y.toFixed(1));
  };
  const wobble = (amount, t) => amount * Math.sin(t * 55);

  function draw(beat, { playing, muted }) {
    // With Reduce Motion the bodies hold still; pressed keys still light up.
    const calm = still.matches, open = playing && !calm && beat < 0, groove = open ? ease((beat - Math.min(line.count, -2)) / 2) : playing && !calm ? 1 : 0;     // nobody sways before the count
    const bow = (late) => { const s = (beat - line.applause[0].t) * line.spb - late; return open ? ease(s / 0.5) * ease((1.8 - s) / 0.7) : 0; };
    const time = (who) => (calm || muted[who] ? -1e6 : beat);
    const ringing = (list, t, speed) => (playing ? ring(list, t, speed) : 0);
    const lead = !playing || beat < 0 ? null : solos.some((t) => beat >= t && beat < t + line.beats) ? 'drums' : line.sections.find((s) => beat < s.end)?.lead;

    for (const who of PLAYERS) {
      const t = time(who), bob = groove * (muted[who] ? 0 : 1);
      const energy = who === 'drums' ? ringing(kit.kick, t, 5) * 1.5 : ringing(parts[who], t, 5);
      set(`disc-${who}`, 'r', ({ keys: 128, bass: 136, drums: 172, sax: 140 }[who] + energy * 16).toFixed(1));
      el[`disc-${who}`].classList.toggle('lead', lead === who && !muted[who]);
      el[who].classList.toggle('muted', !!muted[who]);
      const thanks = muted[who] ? 0 : bow(BOW[who]), depth = { keys: 6, bass: 5, drums: 5, sax: 6 }[who];
      move(`${who}-body`, `translate(0 ${(bob * depth * (1 - Math.abs(Math.cos(Math.PI * beat))) + thanks * 7).toFixed(1)})`);
      const [hx, hy] = { keys: [205, 180], bass: [425, 180], drums: [740, 184], sax: [1052, 178] }[who];
      move(`${who}-head`, `translate(0 ${(thanks * 13).toFixed(1)}) rotate(${(bob * (lead === who ? 7 : 4) * Math.sin(Math.PI * beat / 2 + hx)).toFixed(1)} ${hx} ${hy})`);
    }

    // Keys
    for (const k of keyboard) k.next = false;
    if (playing && !muted.keys) {
      for (let i = around(parts.keys, beat).index, n; (n = parts.keys[i]) && beat - n.t < 5; i--) if (n.m && beat < n.t + n.dur) keyboard.find((k) => k.m === n.m).next = true;
    }
    for (const k of keyboard) if (k.next !== k.down) {
      k.down = k.next; k.r.classList.toggle('down', k.down); k.r.setAttribute('y', (isWhite(k.m) ? 356 : 354) + (k.down ? 4 : 0));
    }
    const a = reach(hands.keysA, time('keys'), 24, { x: 168, y: 330, o: 0 }), b = reach(hands.keysB, time('keys'), 16, { x: 246, y: 330, o: 0 });
    limb(['keys', 'A'], 160, 232, a.x, a.y - a.lift, 74, 74, mix(-1, 1, ease((a.y - 230) / 80))); limb(['keys', 'B'], 250, 232, b.x, b.y - b.lift, 74, 74, -1);

    // Bass: one hand stops the string on the neck, the other plucks it.
    const tb = time('bass'), q = around(bass, tb), stop = mix(q.prev?.y ?? 230, q.next?.y ?? 230, q.next ? ease(1 - q.until / 0.25) : 0);
    const buzz = q.prev && playing && q.since < q.prev.dur + 0.3 ? Math.exp(-q.since * 1.6) : 0, away = ease(Math.min(q.since, q.until) / 0.18);
    move('bass-fiddle', `rotate(${(groove * (muted.bass ? 0 : 1) * Math.sin(Math.PI * beat / 2) * 1.5).toFixed(2)} 502 490)`);
    set('bass-string', 'd', `M505 100V${stop.toFixed(1)}Q${(505 + wobble(buzz * 14, tb)).toFixed(1)} ${((stop + 404) / 2).toFixed(1)} 505 404V440`);
    limb(['bass', 'A'], 388, 236, 494 + 14 * away, 352, 76, 78, 1); limb(['bass', 'B'], 462, 236, 502, stop, 62, 62, 1);

    // Drums
    const td = time('drums'), struck = (k, speed) => ringing(kit[k], td, speed);
    const stick = (side, sx, h, over, under) => {
      const q = around(hands[`drums${side}`], td), brush = (q.prev ?? q.next)?.brush, sweep = q.prev?.sweep && playing ? ease(1 - Math.max(0, q.since - 0.75) / 0.25) * ease(q.since / 0.2) : 0;
      // A brush never leaves the drum: it goes round and round.
      if (q.prev?.sweep && q.next?.sweep) h.lift = 0;
      h = { ...h, x: h.x - sweep * 22 * Math.sin(Math.PI * Math.min(1, q.since)) ** 2, y: h.y + sweep * 5 * Math.sin(2 * Math.PI * Math.min(1, q.since)) };
      const x = h.x + h.o, y = h.y - 12 - h.lift * 0.5;
      limb(['drums', side], sx, 236, x, y, 70, 66, mix(over, under, ease((y - 216) / 40)));
      const tx = h.x, ty = h.y - h.lift, mx = x + (tx - x) * 0.35, my = y + (ty - y) * 0.35, far = Math.hypot(tx - x, ty - y) || 1, nx = -(ty - y) / far, ny = (tx - x) / far;
      set(`stick${side}`, 'd', `M${x.toFixed(1)} ${y.toFixed(1)}L${(brush ? mx : tx).toFixed(1)} ${(brush ? my : ty).toFixed(1)}`);
      set(`brush${side}`, 'd', brush ? [-9, -4.5, 0, 4.5, 9].map((w) => `M${mx.toFixed(1)} ${my.toFixed(1)}L${(tx + nx * w).toFixed(1)} ${(ty + ny * w).toFixed(1)}`).join('') : '');
    };
    stick('A', 700, reach(hands.drumsA, td, 50, { x: 606, y: 238, o: 40 }), -1, -1);
    stick('B', 782, reach(hands.drumsB, td, 32, { x: 826, y: 340, o: 34 }), 1, -1);
    move('kick', `translate(740 416) scale(${(1 + struck('kick', 7) * 0.06).toFixed(3)}) translate(-740 -416)`);
    set('snare', 'y', (358 + struck('snare', 9) * 6).toFixed(1)); set('tom', 'y', (376 + struck('tom', 9) * 6).toFixed(1));
    move('hat', `translate(0 ${(-5 + Math.max(struck('hat', 9), struck('foot', 3)) * 7).toFixed(1)})`);
    move('crash', `rotate(${(7 + struck('crash', 0.9) * 13 * Math.sin(td * 11)).toFixed(1)} 876 208)`);
    move('ride', `rotate(${(-7 + struck('ride', 2.2) * 5 * Math.sin(td * 14)).toFixed(1)} 600 262)`);

    // Sax: the horn lifts with the line, the cheeks fill, and the fingers are the real ones.
    const ts = time('sax'), n = around(sax, ts), on = playing && n.prev && n.since < n.prev.dur, blow = n.prev && playing ? ease(1 - (n.since - n.prev.dur) / 0.4) : 0;
    const rise = mix(n.prev?.m ?? 62, n.next?.m ?? 62, n.next ? ease(1 - n.until / 0.2) : 0) - 62, up = n.next ? ease(1 - n.until / 1.5) : 0, near = Math.max(blow, up);
    const angle = 3 + near * (2.5 + rise * 0.55) + groove * (muted.sax ? 0 : 1) * near * 1.6 * Math.sin(Math.PI * beat / 2);
    const low = muted.sax ? 0 : bow(BOW.sax) * 20;          // the horn bows with the player
    move('horn', `translate(0 ${low.toFixed(1)}) rotate(${angle.toFixed(2)} ${MOUTH[0]} ${MOUTH[1]})`);
    const down = on ? fingers(n.prev.m) : [];
    pads.forEach((pad, i) => { const want = down.includes(i) ? '#1B1714' : '#F6EBD6'; if (pad.getAttribute('fill') !== want) pad.setAttribute('fill', want); });
    for (const id of ['cheekA', 'cheekB']) set(id, 'r', (12 + (on ? 5 : 0) * Math.min(1, n.since * 8)).toFixed(1));
    const press = on ? 2 * Math.exp(-n.since * 5) : 0;
    const [ax, ay] = onHorn(1006 + press, 334, angle), [bx, by] = onHorn(1044 - press, 248, angle);
    limb(['sax', 'A'], 1012, 236, ax, ay + low, 66, 62, 1); limb(['sax', 'B'], 1092, 236, bx, by + low, 58, 54, -1);
  }
  return { load, draw };
}
