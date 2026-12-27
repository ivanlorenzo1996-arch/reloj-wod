{
const E = Engine, $ = id => document.getElementById(id), root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const copy = o => JSON.parse(JSON.stringify(o)), plural = (n, a, b) => `${n} ${n === 1 ? a : b || a + 's'}`;
const K = 'relojwod.';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(K + k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { v === null ? localStorage.removeItem(K + k) : localStorage.setItem(K + k, JSON.stringify(v)); } catch {} };

/* ---------- Iconos ---------- */
const P = {
  back: 'M15 5l-7 7 7 7', modes: 'M4 5h16M4 12h16M4 19h9', wods: 'M5 4h14v16H5zM9 9h6M9 13h6', hist: 'M12 7v5l3 2M4.5 9A8 8 0 1 1 4 13M4 5v4h4', set: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.500 9.700l5.900-.8z', minus: 'M5 12h14', plus: 'M5 12h14M12 5v14', pause: 'M8 5v14M16 5v14', undo: 'M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3',
  turn: 'M8 3h8v11H8zM4 9v9a3 3 0 0 0 3 3h12M16 18l3 3-3 3', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', snd: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11', mute: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
  txt: 'M4 5h16v14H4zM8 10h8M8 14h5', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', prev: 'M18 5l-9 7 9 7zM6 5v14', next: 'M6 5l9 7-9 7zM18 5v14', again: 'M4.500 9A8 8 0 1 1 4 13M4 4v5h5', stop: 'M6 6h12v12H6z', go: 'M8 5l11 7-11 7z', share: 'M12 15V4M8 7.500L12 3.500l4 4M6 11H5v9h14v-9h-1', up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', x: 'M6 6l12 12M18 6L6 18', del: 'M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4',
};
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

/* Dibujo de cada modo: azul trabajo (p), gris descanso (s), altura = esfuerzo. */
const R = (x, w, h, c = 'p') => `<rect class="${c}" x="${x}" y="${40 - h}" width="${w}" height="${h}"/>`;
const glyphs = {
  fortime: `<path class="p" d="M0 40V34L108 0V40z"/>` + R(112, 8, 40, 'w'),
  amrap: `<path class="p" d="M0 0L120 32V40H0z"/>`,
  emom: [0, 1, 2, 3, 4].map(i => R(i * 24.4, 15, 40) + R(i * 24.4 + 15, 7.400, 18, 's')).join(''),
  tabata: [0, 1, 2, 3, 4, 5, 6, 7].map(i => R(i * 15.200, 9, 40) + R(i * 15.200 + 9, 4.500, 14, 's')).join(''),
  intervals: [0, 1, 2].map(i => R(i * 41, 25, 40) + R(i * 41 + 25, 13, 14, 's')).join(''),
  ratio: R(0, 30, 40) + R(30, 30, 14, 's') + R(62, 18, 40) + R(80, 18, 14, 's') + R(100, 20, 40),
  countdown: `<path class="w" d="M0 0L120 32V40H0z"/>`,
  stopwatch: [...Array(21)].map((_, i) => R(i * 5.850, 2.400, i % 5 ? 16 : 40, 'w')).join(''),
  combo: `<path class="p" d="M0 0L42 28V40H0z"/>` + R(44, 14, 14, 's') + [0, 1, 2].map(i => R(60 + i * 10, 8, 40)).join('') + R(90, 10, 14, 's') + `<path class="p" d="M102 40V30L120 0V40z"/>`,
  clock: [...Array(13)].map((_, i) => R(i * 9.700, 3.400, i % 3 ? 14 : 40, 'w')).join(''),
  rest: R(0, 120, 14, 's'),
};
const glyph = m => `<svg class="g" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true">${glyphs[m]}</svg>`;

/* ---------- Modos ---------- */
const MODES = ['fortime', 'amrap', 'emom', 'tabata', 'intervals', 'ratio', 'combo', 'countdown', 'stopwatch', 'clock'];
const ABOUT = {
  fortime: 'Acaba la tarea cuanto antes', amrap: 'Máximas rondas en un tiempo', emom: 'Empieza cada minuto, o cada lo que elijas', tabata: '20 segundos a tope, 10 de pausa',
  intervals: 'Trabajo y descanso a tu medida',
  ratio: 'Descansas lo que has tardado', combo: 'Encadena los bloques que quieras', countdown: 'De un tiempo a cero', stopwatch: 'Libre, con vueltas', clock: 'La hora, en grande',
};
const DEF = {
  fortime: { cap: 0, rounds: 0, txt: '' }, amrap: { dur: 720, blocks: 1, rest: 120, txt: '' }, emom: { every: 60, rounds: 10, st: '' },
  tabata: { work: 20, rest: 10, rounds: 8, sets: 1, srest: 60, rot: 'set', st: '' }, intervals: { work: 120, rest: 60, rounds: 5, sets: 1, srest: 120, rot: 'round', st: '' },
  ratio: { rounds: 5, ratio: 100, txt: '' }, countdown: { dur: 300 }, stopwatch: {}, rest: { dur: 120 },
  combo: { times: 1, blocks: [{ m: 'amrap', dur: 480, blocks: 1, rest: 120, txt: '' }, { m: 'rest', dur: 120 }, { m: 'emom', every: 60, rounds: 8, st: '' }] },
};
const T = (k, l, o) => ({ t: 'time', k, l, min: 5, max: 5999, ...o }), I = (k, l, o) => ({ t: 'int', k, l, min: 1, max: 99, ...o }), C = (k, l, o) => ({ t: 'pick', k, l, ...o });
const ST = (l = 'Ejercicios', h = 'Uno por línea. Se van alternando.', p = 'Thruster\nBurpee') => ({ t: 'area', k: 'st', l, h, p });
const TX = { t: 'area', k: 'txt', l: 'Pizarra', h: 'Escribe el WOD para tenerlo delante mientras corre el reloj.', p: '5 pull-ups\n10 push-ups\n15 squats' };
const blockFields = (more) => [I('sets', 'Bloques', { q: [1, 2, 3, 4] }), T('srest', 'Descanso entre bloques', { zero: 'Igual', if: c => c.sets > 1 }),
  C('rot', 'El ejercicio cambia', { o: [['set', 'Cada bloque'], ['round', 'Cada intervalo']], if: c => c.sets > 1 }), ST('Ejercicios', more)];
const FIELDS = {
  fortime: [T('cap', 'Límite de tiempo', { zero: 'Sin límite', big: 1, q: [0, 600, 720, 900, 1200, 1800] }), I('rounds', 'Rondas', { min: 0, zero: 'Sin contar', h: c => c.rounds ? 'Un toque por ronda. Con la última se para solo.' : 'Un toque para parar el reloj al acabar.' }), TX],
  amrap: [T('dur', 'Duración', { big: 1, q: [300, 420, 600, 720, 900, 1200] }), I('blocks', 'Cuántos AMRAP', { max: 20 }), T('rest', 'Descanso entre AMRAP', { min: 0, zero: 'Sin descanso', if: c => c.blocks > 1 }), TX],
  emom: [T('every', 'Cada', { q: [30, 60, 90, 120, 180, 300] }), I('rounds', 'Rondas', { q: [8, 10, 12, 16, 20, 30] }), ST()],
  tabata: [T('work', 'Trabajo'), T('rest', 'Descanso', { min: 0, zero: 'Sin descanso' }), I('rounds', 'Intervalos'), ...blockFields()],
  intervals: [T('work', 'Trabajo'), T('rest', 'Descanso', { min: 0, zero: 'Sin descanso' }), I('rounds', 'Rondas'), ...blockFields()],
  ratio: [I('rounds', 'Rondas'), C('ratio', 'Descanso por cada minuto de trabajo', { o: [[50, '0:30'], [100, '1:00'], [150, '1:30'], [200, '2:00'], [300, '3:00']] }), TX],
  countdown: [T('dur', 'Tiempo', { q: [60, 120, 180, 300, 600, 900] })], stopwatch: [], rest: [T('dur', 'Tiempo', { q: [30, 60, 90, 120, 180, 300] })],
  combo: [I('times', 'Vueltas a todo'), { t: 'blocks' }],
};
const ADD = ['amrap', 'fortime', 'emom', 'tabata', 'intervals', 'countdown', 'rest'];

const f = E.fmt;
function desc(c) {
  const r = c.rest ? ` / ${f(c.rest)}` : '';
  switch (c.m) {
    case 'fortime': return [c.rounds ? plural(c.rounds, 'ronda') : '', c.cap ? `límite ${f(c.cap)}` : 'sin límite'].filter(Boolean).join(', ');
    case 'amrap': return c.blocks > 1 ? `${c.blocks} × ${f(c.dur)}${r}` : f(c.dur);
    case 'emom': return `${c.rounds} × ${f(c.every)}`;
    case 'tabata': case 'intervals': return `${c.sets > 1 ? c.sets + ' × ' : ''}${c.rounds} × ${f(c.work)}${r}`;
    case 'ratio': return `${plural(c.rounds, 'ronda')}, 1 : ${String(c.ratio / 100).replace('.', ',')}`;
    case 'countdown': case 'rest': return f(c.dur);
    case 'combo': return [c.times > 1 ? plural(c.times, 'vuelta') : '', plural(c.blocks.length, 'bloque')].filter(Boolean).join(', ');
  }
  return '';
}
function say(c) {
  switch (c.m) {
    case 'fortime': return c.cap ? `El reloj sube y se para solo en ${f(c.cap)}.` : 'El reloj sube hasta que tú lo pares.';
    case 'amrap': return c.blocks > 1 ? `${c.blocks} AMRAP de ${f(c.dur)}${c.rest ? ` con ${f(c.rest)} de descanso` : ' seguidos'}. Un toque por ronda.` : 'El reloj baja. Un toque por ronda y te dice a qué ritmo vas.';
    case 'emom': return `Una salida cada ${f(c.every)}, ${c.rounds} veces. Toca «Hecho» al acabar y verás cuánto descansas.`;
    case 'tabata': case 'intervals': return `${c.rounds} intervalos de ${f(c.work)}${c.rest ? ` con ${f(c.rest)} de descanso` : ''}${c.sets > 1 ? `, ${c.sets} bloques` : ''}. Tras el último no hay descanso.`;
    case 'ratio': return 'Toca «Descansar» al acabar la ronda y el descanso se calcula solo con lo que has tardado.';
    case 'combo': return 'Los bloques van uno detrás de otro sin que tengas que tocar nada.';
    case 'stopwatch': return 'Empieza sin cuenta previa. Cada toque marca una vuelta.';
  }
  return '';
}

/* ---------- WODs de referencia ---------- */
const kg = (a, b) => `${Math.round(a * .4536)}/${Math.round(b * .4536)} kg (${a}/${b} lb)`;
const W = (n, c, txt) => ({ n, cfg: { ...DEF[c.m], ...c, name: n, txt } });
const WODS = [
  W('Fran', { m: 'fortime' }, `21-15-9\nThrusters ${kg(95, 65)}\nPull-ups`),
  W('Cindy', { m: 'amrap', dur: 1200 }, '5 pull-ups\n10 push-ups\n15 squats'),
  W('Murph', { m: 'fortime' }, `Correr 1 milla\n100 pull-ups\n200 push-ups\n300 squats\nCorrer 1 milla\nCon chaleco ${kg(20, 14)}`),
  W('Grace', { m: 'fortime' }, `30 clean & jerks ${kg(135, 95)}`),
  W('Isabel', { m: 'fortime' }, `30 snatches ${kg(135, 95)}`),
  W('Helen', { m: 'fortime', rounds: 3 }, '400 m corriendo\n21 kettlebell swings 24/16 kg\n12 pull-ups'),
  W('Diane', { m: 'fortime' }, `21-15-9\nDeadlifts ${kg(225, 155)}\nHandstand push-ups`),
  W('Elizabeth', { m: 'fortime' }, `21-15-9\nCleans ${kg(135, 95)}\nRing dips`),
  W('Annie', { m: 'fortime' }, '50-40-30-20-10\nDouble-unders\nSit-ups'),
  W('Karen', { m: 'fortime' }, `150 wall balls ${kg(20, 14)}`),
  W('Jackie', { m: 'fortime' }, `1000 m remo\n50 thrusters ${kg(45, 35)}\n30 pull-ups`),
  W('Nancy', { m: 'fortime', rounds: 5 }, `400 m corriendo\n15 overhead squats ${kg(95, 65)}`),
  W('Angie', { m: 'fortime' }, '100 pull-ups\n100 push-ups\n100 sit-ups\n100 squats'),
  W('Barbara', { m: 'combo', times: 5, blocks: [{ m: 'fortime', ...DEF.fortime }, { m: 'rest', dur: 180 }] }, '20 pull-ups\n30 push-ups\n40 sit-ups\n50 squats'),
  W('Chelsea', { m: 'emom', every: 60, rounds: 30 }, '5 pull-ups\n10 push-ups\n15 squats'),
  W('DT', { m: 'fortime', rounds: 5 }, `12 deadlifts\n9 hang power cleans\n6 push jerks\n${kg(155, 105)}`),
  W('Fight Gone Bad', { m: 'intervals', work: 60, rest: 0, rounds: 5, sets: 3, srest: 60, rot: 'round', st: 'Wall ball\nSumo deadlift high pull\nBox jump\nPush press\nRemo (calorías)' }, `Wall ball ${kg(20, 14)}\nSumo deadlift high pull ${kg(75, 55)}\nBox jump 50 cm (20 in)\nPush press ${kg(75, 55)}\nRemo (calorías)`),
  W('Tabata Something Else', { m: 'tabata', sets: 4, srest: 0, rot: 'set', st: 'Pull-ups\nPush-ups\nSit-ups\nSquats' }, 'Suma las reps de los 32 intervalos'),
];

/* ---------- Modos retirados: lo que quedó guardado con ellos pasa a su equivalente ---------- */
const OLD = {
  fgb: c => ({ m: 'intervals', work: c.work, rest: 0, rounds: E.lines(c.st).length || c.n, sets: c.rounds, srest: c.rest, rot: 'round', st: c.st }),
  deathby: c => ({ m: 'emom', every: c.every, rounds: 20, st: c.st }),
  sets: c => ({ m: 'combo', times: c.rounds, blocks: [{ m: 'fortime', ...DEF.fortime }, { m: 'rest', dur: c.rest }], txt: c.txt }),
  ladder(c) {
    const lo = Math.min(c.from, c.to), hi = Math.max(c.from, c.to), up = [];
    for (let v = lo; v <= hi && up.length < 30; v += Math.max(5, c.step)) up.push(v);
    const all = c.shape === 'down' ? up.reverse() : c.shape === 'updown' ? up.concat(up.slice(0, -1).reverse()) : up;
    return { m: 'combo', times: 1, blocks: all.flatMap((dur, i) => [...(i && c.rest ? [{ m: 'rest', dur: c.rest }] : []), { m: 'countdown', dur }]) };
  },
  pairs: c => c.dur ? { m: 'amrap', ...DEF.amrap, dur: c.dur, txt: c.st } : { m: 'stopwatch' },
};
function modern(c) {
  if (OLD[c.m]) c = { name: c.name || '', ...OLD[c.m](c) };
  if (c.m === 'combo' && c.blocks.some(b => OLD[b.m])) c = { ...c, blocks: c.blocks.flatMap(b => { const n = modern(b); return n.m === 'combo' ? Array(n.times).fill(n.blocks).flat() : n; }).map(({ name, ...b }) => ({ ...b })) };
  return c;
}

/* ---------- Datos: ajustes en el móvil; WODs e historial también en la cuenta ---------- */
const set = { prep: 10, vol: 80, alerts: true, minute: false, voice: false, vib: true, loud: true, ...load('set', {}) };
const saveSet = () => store('set', set);
let items = load('items', []), gone = load('gone', []), col = null;
const busy = new Set();
const saveItems = () => { store('items', items); store('gone', gone); };
const hist = () => items.filter(x => x.t === 'h').sort((a, b) => b.at - a.at);
const mine = () => items.filter(x => x.t === 'w').sort((a, b) => b.at - a.at);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
async function push(x) {
  if (!col || busy.has(x.id)) return;
  busy.add(x.id);
  const u = x.u, { ok, ...body } = x;
  try { await col.doc(x.id).set(copy(body)); if (x.u === u) x.ok = 1; } catch {}
  busy.delete(x.id);
  if (!items.includes(x)) return;
  if (x.u !== u) push(x); else saveItems();
}
function put(x) { x.u = Date.now(); delete x.ok; if (!items.includes(x)) items.push(x); saveItems(); push(x); }
function del(x) { items = items.filter(y => y !== x); gone.push(x.id); saveItems(); drop(x.id); }
async function drop(id) { if (!col) return; try { await col.doc(id).delete(); gone = gone.filter(g => g !== id); saveItems(); } catch {} }
function undel(x) { gone = gone.filter(g => g !== x.id); put(x); }
async function sync() {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const id = db && user && await user.id();
    if (!id) return;
    const c = db.collection('data/users/' + id);
    c.onSnapshot(s => {
      if (s.metadata.fromCache) return;
      col = c;
      const far = new Map(s.docs.map(d => [d.id, d.data()]));
      gone.forEach(g => far.has(g) && drop(g));
      gone = gone.filter(g => far.has(g));
      items = items.filter(x => !x.ok || far.has(x.id));
      const have = new Map(items.map(x => [x.id, x]));
      far.forEach((d, k) => {
        if (gone.includes(k) || !d || !d.t) return;
        const x = have.get(k);
        if (!x) items.push({ ...copy(d), id: k, ok: 1 });
        else if ((d.u || 0) > (x.u || 0)) { Object.assign(x, copy(d)); x.ok = 1; }
      });
      items.forEach(x => x.ok || push(x));
      saveItems();
      if (!V.ed && !V.got && !S && !clk && !shown && (V.tab === 'wods' || V.tab === 'hist')) draw();
    }, () => { col = null; });
  } catch {}
}
const better = (a, b) => !a.hi !== !b.hi ? false : a.hi ? a.v > b.v : a.v < b.v;
const best = n => n ? hist().filter(h => h.n === n && !h.cap).reduce((a, h) => !a || better(h, a) ? h : a, null) : null;

/* ---------- Sonido, voz, vibración y pantalla encendida ---------- */
const Au = {
  ctx: null, out: null, mute: false,
  unlock() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!this.ctx) {
      this.session();
      this.ctx = new A();
      const c = this.ctx.createDynamicsCompressor(); this.out = this.ctx.createGain();
      this.out.connect(c); c.connect(this.ctx.destination); this.level();
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  },
  session() { try { if (navigator.audioSession) navigator.audioSession.type = set.loud ? 'playback' : 'ambient'; } catch {} },
  level() { if (this.out) this.out.gain.value = this.mute ? 0 : Math.pow(set.vol / 100, 1.5) * 1.4; },
  note(t, hz, d, wave = 'square', v = .5) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = wave; o.frequency.value = hz; o.connect(g); g.connect(this.out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setValueAtTime(v, t + d - .03); g.gain.linearRampToValueAtTime(0, t + d);
    o.start(t); o.stop(t + d + .02);
    return o;
  },
  play(type, wait = 0) {
    if (!this.ctx || this.ctx.state !== 'running') return [];
    const t = this.ctx.currentTime + .005 + wait, n = (dt, ...a) => this.note(t + dt, ...a);
    switch (type) {
      case 'tick': return [n(0, 880, .13)];
      case 'go': return [n(0, 1320, .6)];
      case 'rest': return [n(0, 700, .2), n(.22, 466, .4)];
      case 'end': return [n(0, 1320, .35), n(.45, 1320, .35), n(.9, 1320, .9)];
      case 'half': return [n(0, 990, .12), n(.2, 990, .12)];
      case 'min1': return [n(0, 990, .12), n(.2, 990, .12), n(.4, 990, .12)];
      case 'ten': return [n(0, 740, .09), n(.13, 740, .09)];
      case 'minute': return [n(0, 660, .15)];
      case 'tap': return [n(0, 1760, .05, 'triangle', .45)];
    }
    return [];
  },
};
const VIB = { go: 450, rest: [180, 90, 180], end: [500, 150, 500, 150, 900], tick: 60, half: [120, 80, 120], min1: [120, 80, 120], ten: [80, 60, 80], tap: 25 };
const vib = t => { if (set.vib && VIB[t]) try { navigator.vibrate?.(VIB[t]); } catch {} };
const speaker = window.speechSynthesis;
const esVoice = () => speaker?.getVoices().find(v => /^es[-_]ES/i.test(v.lang)) || speaker?.getVoices().find(v => /^es/i.test(v.lang));
try { speaker?.getVoices(); } catch {}
function speak(txt) {
  if (!set.voice || Au.mute || !speaker || !txt) return;
  try { speaker.cancel(); const u = new SpeechSynthesisUtterance(txt), v = esVoice(); if (v) u.voice = v; u.lang = v?.lang || 'es-ES'; u.rate = 1.1; u.volume = Math.min(1, set.vol / 100 + .2); speaker.speak(u); } catch {}
}

/* La API oficial mantiene la pantalla encendida; si el navegador la niega, lo hace un vídeo mudo de 16 px. */
const Wake = {
  want: false, lock: null, native: null, vid: null, state: 'off',
  video() {
    if (!this.vid) {
      const v = this.vid = document.createElement('video');
      v.setAttribute('playsinline', ''); v.title = '3-2-1 TIME';
      v.innerHTML = '<source type="video/webm" src="data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwEAAAAAABHREU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHYTbuMU6uEElTDZ1OsggGETbuMU6uEHFO7a1OsghG77AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsirXsYMPQkBNgI1MYXZmNjAuMTYuMTAxV0GNTGF2ZjYwLjE2LjEwMUSJiEC3eAAAAAAAFlSua0CmrgEAAAAAAAA414EBc8WIEfMo6wsKGlKcgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QdzWUA4ImwgRC6gRCagQKuAQAAAAAAAFzXgQJzxYibHHioufefVZyBACK1nIN1bmSIgQCGhkFfT1BVU1aqg2MuoFa7hATEtACDgQLhkZ+BAbWIQL9AAAAAAABiZIEQY6KTT3B1c0hlYWQBATgBQB8AAAAAABJUw2dA1nNzoGPAgGfImkWjh0VOQ09ERVJEh41MYXZmNjAuMTYuMTAxc3PWY8CLY8WIEfMo6wsKGlJnyKFFo4dFTkNPREVSRIeUTGF2YzYwLjMxLjEwMiBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjA2LjAwMDAwMDAwMABzc9djwItjxYibHHioufefVWfIokWjh0VOQ09ERVJEh5VMYXZjNjAuMzEuMTAyIGxpYm9wdXNnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjA2LjAwODAwMDAwMAAfQ7Z1TKTngQCji4IAAIAIC+Y7I6tgo6OBAACAEAIAnQEqEAAQAABHCIWFiIWEiAICAAwNYAD+/6tQgKOKggAVgAgIrLMOxqOKggApgAgIrLMOxqOKggA9gAgIrLMOxqOKggBRgAgIrLMOxqOKggBlgAgIrLMOxqOKggB5gAgIrLMOxqOKggCNgAgIrLMOxqOKggChgAgIrLMOxqOKggC1gAgIrLMOxqOKggDJgAgIrLMOxqOKggDdgAgIrLMOxqOKggDxgAgIrLMOxqOKggEFgAgIrLMOxqOKggEZgAgIrLMOxqOKggEtgAgIrLMOxqOKggFBgAgIrLMOxqOKggFVgAgIrLMOxqOKggFpgAgIrLMOxqOKggF9gAgIrLMOxqOKggGRgAgIrLMOxqOKggGlgAgIrLMOxqOKggG5gAgIrLMOxqOKggHNgAgIrLMOxqOKggHhgAgIrLMOxqOKggH1gAgIrLMOxqOVgQH0ALEBAAUQrAAYABhYL/QACAAAo4qCAgmACAissw7Go4qCAh2ACAissw7Go4qCAjGACAissw7Go4qCAkWACAissw7Go4qCAlmACAissw7Go4qCAm2ACAissw7Go4qCAoGACAissw7Go4qCApWACAissw7Go4qCAqmACAissw7Go4qCAr2ACAissw7Go4qCAtGACAissw7Go4qCAuWACAissw7Go4qCAvmACAissw7Go4qCAw2ACAissw7Go4qCAyGACAissw7Go4qCAzWACAissw7Go4qCA0mACAissw7Go4qCA12ACAissw7Go4qCA3GACAissw7Go4qCA4WACAissw7Go4qCA5mACAissw7Go4qCA62ACAissw7Go4qCA8GACAissw7Go4qCA9WACAissw7Go4qCA+mACAissw7Go5WBA+gAsQEABRCsABgAGFgv9AAIAACjioID/YAICKyzDsajioIEEYAICKyzDsajioIEJYAICKyzDsajioIEOYAICKyzDsajioIETYAICKyzDsajioIEYYAICKyzDsajioIEdYAICKyzDsajioIEiYAICKyzDsajioIEnYAICKyzDsajioIEsYAICKyzDsajioIExYAICKyzDsajioIE2YAICKyzDsajioIE7YAICKyzDsajioIFAYAICKyzDsajioIFFYAICKyzDsajioIFKYAICKyzDsajioIFPYAICKyzDsajioIFUYAICKyzDsajioIFZYAICKyzDsajioIFeYAICKyzDsajioIFjYAICKyzDsajioIFoYAICKyzDsajioIFtYAICKyzDsajioIFyYAICKyzDsajioIF3YAICKyzDsajlYEF3ACxAQAFEKwAGAAYWC/0AAgAAKOKggXxgAgIrLMOxqOKggYFgAgIrLMOxqOKggYZgAgIrLMOxqOKggYtgAgIrLMOxqOKggZBgAgIrLMOxqOKggZVgAgIrLMOxqOKggZpgAgIrLMOxqOKggZ9gAgIrLMOxqOKggaRgAgIrLMOxqOKggalgAgIrLMOxqOKgga5gAgIrLMOxqOKggbNgAgIrLMOxqOKggbhgAgIrLMOxqOKggb1gAgIrLMOxqOKggcJgAgIrLMOxqOKggcdgAgIrLMOxqOKggcxgAgIrLMOxqOKggdFgAgIrLMOxqOKggdZgAgIrLMOxqOKggdtgAgIrLMOxqOKggeBgAgIrLMOxqOKggeVgAgIrLMOxqOKggepgAgIrLMOxqOKgge9gAgIrLMOxqOKggfRgAgIrLMOxqOVgQfQALEBAAUQrAAYABhYL/QACAAAo4qCB+WACAissw7Go4qCB/mACAissw7Go4qCCA2ACAissw7Go4qCCCGACAissw7Go4qCCDWACAissw7Go4qCCEmACAissw7Go4qCCF2ACAissw7Go4qCCHGACAissw7Go4qCCIWACAissw7Go4qCCJmACAissw7Go4qCCK2ACAissw7Go4qCCMGACAissw7Go4qCCNWACAissw7Go4qCCOmACAissw7Go4qCCP2ACAissw7Go4qCCRGACAissw7Go4qCCSWACAissw7Go4qCCTmACAissw7Go4qCCU2ACAissw7Go4qCCWGACAissw7Go4qCCXWACAissw7Go4qCCYmACAissw7Go4qCCZ2ACAissw7Go4qCCbGACAissw7Go4qCCcWACAissw7Go5WBCcQAsQEABRCsABgAGFgv9AAIAACjioIJ2YAICKyzDsajioIJ7YAICKyzDsajioIKAYAICKyzDsajioIKFYAICKyzDsajioIKKYAICKyzDsajioIKPYAICKyzDsajioIKUYAICKyzDsajioIKZYAICKyzDsajioIKeYAICKyzDsajioIKjYAICKyzDsajioIKoYAICKyzDsajioIKtYAICKyzDsajioIKyYAICKyzDsajioIK3YAICKyzDsajioIK8YAICKyzDsajioILBYAICKyzDsajioILGYAICKyzDsajioILLYAICKyzDsajioILQYAICKyzDsajioILVYAICKyzDsajioILaYAICKyzDsajioILfYAICKyzDsajioILkYAICKyzDsajioILpYAICKyzDsajioILuYAICKyzDsajlYELuACxAQAFEKwAGAAYWC/0AAgAAKOKggvNgAgIrLMOxqOKggvhgAgIrLMOxqOKggv1gAgIrLMOxqOKggwJgAgIrLMOxqOKggwdgAgIrLMOxqOKggwxgAgIrLMOxqOKggxFgAgIrLMOxqOKggxZgAgIrLMOxqOKggxtgAgIrLMOxqOKggyBgAgIrLMOxqOKggyVgAgIrLMOxqOKggypgAgIrLMOxqOKggy9gAgIrLMOxqOKggzRgAgIrLMOxqOKggzlgAgIrLMOxqOKggz5gAgIrLMOxqOKgg0NgAgIrLMOxqOKgg0hgAgIrLMOxqOKgg01gAgIrLMOxqOKgg1JgAgIrLMOxqOKgg1dgAgIrLMOxqOKgg1xgAgIrLMOxqOKgg2FgAgIrLMOxqOKgg2ZgAgIrLMOxqOKgg2tgAgIrLMOxqOVgQ2sALEBAAUQEBRgAGFgv9AAIAAAo4qCDcGACAissw7Go4qCDdWACAissw7Go4qCDemACAissw7Go4qCDf2ACAissw7Go4qCDhGACAissw7Go4qCDiWACAissw7Go4qCDjmACAissw7Go4qCDk2ACAissw7Go4qCDmGACAissw7Go4qCDnWACAissw7Go4qCDomACAissw7Go4qCDp2ACAissw7Go4qCDrGACAissw7Go4qCDsWACAissw7Go4qCDtmACAissw7Go4qCDu2ACAissw7Go4qCDwGACAissw7Go4qCDxWACAissw7Go4qCDymACAissw7Go4qCDz2ACAissw7Go4qCD1GACAissw7Go4qCD2WACAissw7Go4qCD3mACAissw7Go4qCD42ACAissw7Go4qCD6GACAissw7Go5WBD6AAsQEABRCsABgAGFgv9AAIAACjioIPtYAICKyzDsajioIPyYAICKyzDsajioIP3YAICKyzDsajioIP8YAICKyzDsajioIQBYAICKyzDsajioIQGYAICKyzDsajioIQLYAICKyzDsajioIQQYAICKyzDsajioIQVYAICKyzDsajioIQaYAICKyzDsajioIQfYAICKyzDsajioIQkYAICKyzDsajioIQpYAICKyzDsajioIQuYAICKyzDsajioIQzYAICKyzDsajioIQ4YAICKyzDsajioIQ9YAICKyzDsajioIRCYAICKyzDsajioIRHYAICKyzDsajioIRMYAICKyzDsajioIRRYAICKyzDsajioIRWYAICKyzDsajioIRbYAICKyzDsajioIRgYAICKyzDsajioIRlYAICKyzDsajlYERlACxAQAFEKwAGAAYWC/0AAgAAKOKghGpgAgIrLMOxqOKghG9gAgIrLMOxqOKghHRgAgIrLMOxqOKghHlgAgIrLMOxqOKghH5gAgIrLMOxqOKghINgAgIrLMOxqOKghIhgAgIrLMOxqOKghI1gAgIrLMOxqOKghJJgAgIrLMOxqOKghJdgAgIrLMOxqOKghJxgAgIrLMOxqOKghKFgAgIrLMOxqOKghKZgAgIrLMOxqOKghKtgAgIrLMOxqOKghLBgAgIrLMOxqOKghLVgAgIrLMOxqOKghLpgAgIrLMOxqOKghL9gAgIrLMOxqOKghMRgAgIrLMOxqOKghMlgAgIrLMOxqOKghM5gAgIrLMOxqOKghNNgAgIrLMOxqOKghNhgAgIrLMOxh9DtnVCq+eCE3WjioIAAIAICKyzDsajioIAFIAICKyzDsajlYEAEwCxAQAFEKwAGAAYWC/0AAgAAKOKggAogAgIrLMOxqOKggA8gAgIrLMOxqOKggBQgAgIrLMOxqOKggBkgAgIrLMOxqOKggB4gAgIrLMOxqOKggCMgAgIrLMOxqOKggCggAgIrLMOxqOKggC0gAgIrLMOxqOKggDIgAgIrLMOxqOKggDcgAgIrLMOxqOKggDwgAgIrLMOxqOKggEEgAgIrLMOxqOKggEYgAgIrLMOxqOKggEsgAgIrLMOxqOKggFAgAgIrLMOxqOKggFUgAgIrLMOxqOKggFogAgIrLMOxqOKggF8gAgIrLMOxqOKggGQgAgIrLMOxqOKggGkgAgIrLMOxqOKggG4gAgIrLMOxqOKggHMgAgIrLMOxqOKggHggAgIrLMOxqOKggH0gAgIrLMOxqOKggIIgAgIrLMOxqOVgQIHALEBAAUQrAAYABhYL/QACAAAo4qCAhyACAissw7Go4qCAjCACAissw7Go4qCAkSACAissw7Go4qCAliACAissw7Go4qCAmyACAissw7Go4qCAoCACAissw7Go4qCApSACAissw7Go4qCAqiACAissw7Go4qCAryACAissw7Go4qCAtCACAissw7Go4qCAuSACAissw7Go4qCAviACAissw7Go4qCAwyACAissw7Go4qCAyCACAissw7Go4qCAzSACAissw7Go4qCA0iACAissw7Go4qCA1yACAissw7Go4qCA3CACAissw7Go4qCA4SACAissw7Go4qCA5iACAissw7Go4qCA6yACAissw7Go4qCA8CACAissw7Go4qCA9SACAissw7Go4qCA+iACAissw7GoJOhioID/AAICKyzDsZ1ooQAzf5gHFO7a5G7j7OBALeK94EB8YICYPCBEA=="><source type="video/mp4" src="data:video/mp4;base64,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">';
      v.addEventListener('timeupdate', () => { if (v.currentTime > 4) v.currentTime = .2; });
    }
    return this.vid.play().then(() => { if (!this.lock) this.state = 'video'; }).catch(() => { if (!this.lock) this.state = 'none'; });
  },
  async ask() {
    try {
      const l = await navigator.wakeLock.request('screen');
      this.native = true;
      if (!this.want) { l.release(); return; }
      this.lock = l; this.state = 'lock'; this.vid?.pause();
      l.addEventListener('release', () => { if (this.lock === l) this.lock = null; });
    } catch { this.native = false; }
  },
  /* Se llama desde un toque: por eso el vídeo arranca sin esperar respuesta. */
  on() {
    this.want = true;
    const v = this.native === true ? null : this.video();
    return Promise.all([navigator.wakeLock ? this.ask() : null, v]).then(() => {
      if (this.want && this.state === 'none' && !this.lock) toast('Este navegador no me deja mantener la pantalla encendida. Alarga el bloqueo automático en los ajustes del móvil.', null, 7000);
    });
  },
  off() { this.want = false; this.lock?.release().catch(() => {}); this.lock = null; this.vid?.pause(); this.state = 'off'; },
  again() { if (this.want && !this.lock && this.native !== false && navigator.wakeLock) this.ask(); if (this.want && this.state === 'video') this.vid.play().catch(() => {}); },
};

/* ---------- Aviso breve ---------- */
let toastT;
function toast(msg, act, ms = 4000) {
  const t = $('toast');
  t.textContent = msg;
  if (act) { const b = document.createElement('button'); b.textContent = act[0]; b.onclick = ev => { ev.stopPropagation(); t.className = ''; act[1](); }; t.append(b); }
  t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, ms);
}

/* ---------- Pantallas de elegir y ajustar ---------- */
const V = { tab: 'modes', ed: null, got: null, sid: null };
let S = null, clk = false, shown = null, rot = false, locked = false, showTxt = false;

const lastCfg = () => { const c = load('last', null); return c && modern(c); };
const cfgOf = m => ({ m, ...copy(DEF[m] || {}), ...load('cfg.' + m, {}), name: '' });
const nameOf = c => c.name || E.names[c.m];
const TABS = [['modes', 'Modos', 'modes'], ['wods', 'WODs', 'wods'], ['hist', 'Historial', 'hist'], ['set', 'Ajustes', 'set']];

function draw() {
  const key = V.ed ? 'ed' : V.got ? 'got' : V.tab, keep = $('view').scrollTop, same = $('view').dataset.k === key;
  $('tabs').hidden = !!(V.ed || V.got);
  $('tabs').innerHTML = TABS.map(([k, l, i]) => `<button data-a="tab" data-v="${k}" ${V.tab === k ? 'aria-current="page"' : ''}>${ico(i)}${l}</button>`).join('');
  $('view').innerHTML = V.ed ? edView() : V.got ? gotView() : { modes: modesView, wods: wodsView, hist: histView, set: setView }[V.tab]();
  $('view').dataset.k = key;
  $('view').scrollTop = same ? keep : 0;
}

function modesView() {
  const c = lastCfg();
  return `<header class="hero"><h1>3-2-1 TIME</h1>${canInstall() ? `<button class="btn w sm" data-a="install">Instalar</button>` : ''}</header>
    ${c ? `<button class="again" data-a="again">${ico('again')}<span><small>Repetir el último</small><b>${esc([nameOf(c), desc(c)].filter(Boolean).join(', '))}</b></span>${ico('go')}</button>` : ''}
    <div class="modes">${MODES.map(m => `<button class="mode" data-a="mode" data-v="${m}">${glyph(m)}<div><b>${E.names[m]}</b><span>${ABOUT[m]}</span></div></button>`).join('')}</div>`;
}
function wodRow(a, v, n, c, b, sub) {
  return `<button class="li" data-a="${a}" data-v="${v}"><div><b>${esc(n)}</b><br><span>${esc(sub)}</span></div>${b ? `<div class="v">${esc(b.main)}<small>tu mejor</small></div>` : ''}</button>`;
}
function wodsView() {
  const my = mine();
  return `<div class="pad"><h1>Mis WODs</h1>${my.length ? `<div class="list">${my.map(x => { const c = modern(x.cfg); return wodRow('mine', x.id, x.n, c, best(x.n), `${E.names[c.m]}, ${desc(c) || 'libre'}`); }).join('')}</div>` : `<div class="empty"><b>Guarda los que repites</b>Ajusta un modo y toca la estrella. Aparecerá aquí, listo para empezar.</div>`}
    <h2>WODs de referencia</h2><div class="list">${WODS.map((w, i) => wodRow('wod', i, w.n, w.cfg, best(w.n), `${E.names[w.cfg.m]}, ${desc(w.cfg)}. ${w.cfg.txt.split('\n').join(', ')}`)).join('')}</div></div>`;
}
const day = t => new Date(t).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
function histView() {
  const h = hist();
  return `<div class="pad"><h1>Historial</h1>${h.length ? `<div class="list">${h.map(x => `<button class="li" data-a="open" data-v="${esc(x.id)}"><div><b>${esc(x.n || E.names[x.m])}</b><br><span>${day(x.at)}. ${esc(x.n ? E.names[x.m] + ', ' : '')}${esc(x.d || '')}${x.note ? '. ' + esc(x.note) : ''}</span></div><div class="v">${esc(x.main)}<small>${x.rx === 'rx' ? 'Rx' : x.rx === 'sc' ? 'Escalado' : ''}</small></div></button>`).join('')}</div>`
    : `<div class="empty"><b>Todavía no hay entrenos</b>Cuando acabes un WOD se guarda aquí con su marca y sus parciales.</div>`}</div>`;
}
const sw = (k, l, h) => `<div class="f"><span class="lb" id="l-${k}">${l}</span><button class="sw" role="switch" aria-checked="${!!set[k]}" aria-labelledby="l-${k}" data-a="sw" data-v="${k}"></button>${h ? `<small>${h}</small>` : ''}</div>`;
function setView() {
  const wl = { lock: 'Activa ahora mismo.', video: 'Activa ahora mismo.', none: 'Este navegador no lo permite. Alarga el bloqueo automático del móvil.' }[Wake.state] || 'La pantalla no se apaga mientras corre el reloj.';
  return `<div class="pad"><h1>Ajustes</h1><div class="list fields">
    <div class="f"><span class="lb">Cuenta previa</span><div class="chips n" style="--n:4">${[0, 5, 10, 15, 20, 30, 60].map(s => `<button data-a="prep" data-v="${s}" aria-pressed="${set.prep === s}">${s ? s + ' s' : 'No'}</button>`).join('')}</div></div>
    <div class="f"><label for="vol">Volumen</label><button class="btn sm" data-a="test">Probar</button><input type="range" id="vol" min="0" max="100" step="5" value="${set.vol}"></div>
    ${navigator.audioSession ? sw('loud', 'Sonar con el iPhone en silencio', 'Si pones la música desde este mismo móvil, desactívalo: puede pararla.') : ''}
    ${sw('alerts', 'Avisos durante el trabajo', 'Mitad, último minuto y últimos 10 segundos.')}
    ${sw('minute', 'Pitido cada minuto', 'En For Time, AMRAP y tramos largos.')}
    ${speaker ? sw('voice', 'Voz', 'Canta la ronda, el ejercicio y los descansos.') : ''}
    ${navigator.vibrate ? sw('vib', 'Vibración') : ''}
    <div class="f"><span class="lb">Pantalla encendida</span><small>${wl}</small></div></div></div>`;
}

/* ---------- Editor ---------- */
const steps = (m, v) => v.t === 'area' ? 'col span' : v.t === 'blocks' ? 'col span' : '';
function fieldHTML(c, x) {
  if (x.if && !x.if(c)) return '';
  const v = c[x.k], id = 'f-' + x.k, h = typeof x.h === 'function' ? x.h(c) : x.h;
  if (x.t === 'area') return `<div class="f col span"><label for="${id}">${x.l}</label>${h ? `<small>${h}</small>` : ''}<textarea id="${id}" data-k="${x.k}" rows="3" placeholder="${esc(x.p)}">${esc(v)}</textarea></div>`;
  if (x.t === 'pick') return `<div class="f"><span class="lb">${x.l}</span><div class="chips">${x.o.map(([k, l]) => `<button data-a="pick" data-k="${x.k}" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div></div>`;
  if (x.t === 'blocks') return `<div class="f col span"><span class="lb">Bloques</span></div>${c.blocks.map((b, i) => `<div class="blk span"><button class="o" data-a="blk" data-v="${i}"><b>${E.names[b.m]}</b><span>${desc(b)}</span></button><div class="a">
      <button class="ic" data-a="blkup" data-v="${i}" aria-label="Subir" ${i ? '' : 'disabled'}>${ico('up')}</button><button class="ic" data-a="blkdn" data-v="${i}" aria-label="Bajar" ${i < c.blocks.length - 1 ? '' : 'disabled'}>${ico('down')}</button><button class="ic" data-a="blkx" data-v="${i}" aria-label="Quitar">${ico('x')}</button></div></div>`).join('')}
    <div class="f col span"><span class="lb">Añadir</span><div class="chips">${ADD.map(m => `<button data-a="blkadd" data-v="${m}">${E.names[m]}</button>`).join('')}</div></div>`;
  const zero = v === 0 && x.zero, tx = zero ? x.zero : x.t === 'time' ? f(v) : v;
  return `<div class="f"><span class="lb" id="l-${id}">${x.l}</span><div class="stp" role="group" aria-labelledby="l-${id}"><button id="${id}-a" data-a="step" data-k="${x.k}" data-v="-1" aria-label="Menos">${ico('minus')}</button><button id="${id}" class="val ${zero ? 'tx' : ''}" data-a="keys" data-k="${x.k}">${tx}</button><button id="${id}-b" data-a="step" data-k="${x.k}" data-v="1" aria-label="Más">${ico('plus')}</button></div>
    ${x.q ? `<div class="chips n" style="--n:${x.q.length > 5 ? 3 : x.q.length}">${x.q.map(q => `<button data-a="quick" data-k="${x.k}" data-v="${q}" aria-pressed="${q === v}">${q === 0 && x.zero ? 'Sin' : x.t === 'time' ? f(q) : q}</button>`).join('')}</div>` : ''}${h ? `<small>${h}</small>` : ''}</div>`;
}
function sumHTML(c) {
  const g = E.compile(c), t = E.total(g);
  const bars = g.slice(0, 240).map(s => `<i class="${s.k === 'rest' ? 'rest' : s.d == null ? 'open' : ''}" style="flex-grow:${s.d ?? 60}"></i>`).join('');
  const label = c.m === 'fortime' && c.cap ? f(c.cap) : c.m === 'fortime' || t == null ? 'Libre' : f(t);
  return g.length ? `<b aria-label="Duración total">${label}</b><div class="tl ${g.length > 60 ? 'many' : ''}" aria-hidden="true">${bars}</div>` : '';
}
const edCfg = () => V.ed.b == null ? V.ed.cfg : V.ed.cfg.blocks[V.ed.b];
function edView() {
  const c = edCfg(), blk = V.ed.b != null, sv = !blk && V.ed.sid && items.some(x => x.id === V.ed.sid);
  return `<div class="ed solo"><div class="head"><button class="ic" data-a="back" aria-label="Volver">${ico('back')}</button><h1>${esc(blk ? E.names[c.m] : nameOf(c))}</h1>${blk ? '' : `<button class="ic" data-a="share" aria-label="Compartir este WOD">${ico('share')}</button><button class="ic ${sv ? 'on' : ''}" data-a="star" aria-pressed="${!!sv}" aria-label="${sv ? 'Quitar de Mis WODs' : 'Guardar en Mis WODs'}">${ico('star')}</button>`}</div>
    <div class="body"><p class="say" id="say">${esc(say(c))}</p><div class="fields" id="fields">${fieldsHTML()}</div></div>
    <div class="foot"><div class="in"><div class="sum" id="sum">${sumHTML(c)}</div>${blk ? `<button class="btn w" data-a="back">Listo</button>` : `<button class="btn p" data-a="start">Ir al reloj</button>`}</div></div></div>`;
}
function fieldsHTML() {
  const c = edCfg(), blk = V.ed.b != null;
  return FIELDS[c.m].map(x => fieldHTML(c, x)).join('') + (c.txt && !FIELDS[c.m].includes(TX) ? fieldHTML(c, TX) : '')
    + (blk ? '' : `<div class="f col span"><label for="f-name">Nombre</label><small>Con nombre, el historial te guarda la mejor marca.</small><input type="text" id="f-name" data-k="name" maxlength="60" autocomplete="off" value="${esc(c.name)}" placeholder="${E.names[c.m]}"></div>`);
}
function redo(all = true) {
  const c = edCfg(), a = document.activeElement?.id;
  if (all) { $('fields').innerHTML = fieldsHTML(); if (a) $(a)?.focus({ preventScroll: true }); }
  $('sum').innerHTML = sumHTML(c); $('say').textContent = say(c);
}
function edit(cfg, sid) { V.ed = { cfg: copy(modern(cfg)), sid: sid || null, b: null }; draw(); }
const fieldOf = k => FIELDS[edCfg().m].find(x => x.k === k);
function fix(x, v) { v = Math.round(v) || 0; return v <= 0 && x.zero ? 0 : Math.min(x.max, Math.max(x.min || (x.t === 'time' ? 5 : 1), v)); }
function setVal(x, v) { edCfg()[x.k] = x.t === 'time' || x.t === 'int' ? fix(x, v) : v; redo(); }
function stepVal(k, dir) {
  const x = fieldOf(k), v = edCfg()[k];
  if (x.t === 'int') return setVal(x, v + dir);
  const at = (n) => v < n || (v === n && dir < 0), st = at(60) ? 5 : at(300) ? (x.big ? 60 : 15) : x.big || v >= 300 ? 60 : 15;
  let n = dir > 0 ? Math.floor(v / st) * st + st : Math.ceil(v / st) * st - st;
  if (dir < 0 && x.zero && n < 5) n = 0;
  setVal(x, n);
}

/* Teclado: los tiempos se escriben como en un microondas, 1230 es 12:30. */
let kb = null;
function keypad(k) {
  const x = fieldOf(k); kb = { x, s: '' }; $('sheet').hidden = false;
  const key = v => `<button data-a="key" data-v="${v}">${v === '<' ? ico('del') : v}</button>`;
  $('sheet').innerHTML = `<div class="pn" role="dialog" aria-label="${esc(x.l)}"><div class="hd"><span>${x.l}</span><button class="ic" data-a="kbx" aria-label="Cerrar">${ico('x')}</button></div><div class="out" id="kbout"></div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(key).join('')}${key('00')}${key(0)}${key('<')}</div><button class="btn w ok" data-a="kbok">Aceptar</button></div>`;
  kbShow();
}
const kbVal = () => { const s = kb.s; if (kb.x.t === 'int') return +s; const p = s.padStart(6, '0'); return +p.slice(0, 2) * 3600 + +p.slice(2, 4) * 60 + +p.slice(4); };
function kbShow() {
  const v = edCfg()[kb.x.k], o = $('kbout'), s = kb.s;
  o.className = 'out' + (s ? '' : ' z');
  o.textContent = !s ? (kb.x.t === 'time' ? f(v) : v) : kb.x.t === 'int' ? +s : s.length > 4 ? `${s.slice(0, -4)}:${s.slice(-4, -2)}:${s.slice(-2)}` : `${+s.slice(0, -2) || 0}:${s.slice(-2).padStart(2, '0')}`;
}
function kbClose(ok) { if (ok && kb.s) { const x = kb.x, v = kbVal(); kb = null; $('sheet').hidden = true; setVal(x, v); } kb = null; $('sheet').hidden = true; }
function key(v) { if (v === '<') kb.s = kb.s.slice(0, -1); else if ((kb.s + v).length <= (kb.x.t === 'int' ? 2 : 5)) kb.s = (kb.s + v).replace(/^0+/, ''); kbShow(); }

/* ---------- Compartir un WOD: viaja entero dentro del enlace, detrás de la almohadilla, así que no pasa por ningún servidor ---------- */
const MAXT = 3000;
const slim = c => {
  const o = { m: c.m }, d = DEF[c.m] || {};
  for (const k in c) if (k !== 'm' && k !== 'blocks' && c[k] !== '' && c[k] != null && c[k] !== d[k]) o[k] = c[k];
  if (c.m === 'combo') o.blocks = c.blocks.map(slim);
  return o;
};
const pack = c => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(slim(c))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/* Lo que llega en un enlace puede venir manipulado: solo pasan modos y campos conocidos, con sus límites. */
function safe(r, deep) {
  if (!r || typeof r !== 'object' || !(deep ? ADD : MODES).includes(r.m) || !FIELDS[r.m]) return null;
  const c = { m: r.m, ...copy(DEF[r.m]) }, has = k => Object.hasOwn(r, k), str = (k, n) => has(k) && typeof r[k] === 'string' ? r[k].slice(0, n) : '';
  for (const x of FIELDS[r.m]) {
    if (x.t === 'area') c[x.k] = str(x.k, MAXT);
    else if (!x.k || !has(x.k)) continue;
    else if (x.t === 'pick') { if (x.o.some(o => o[0] === r[x.k])) c[x.k] = r[x.k]; }
    else if (Number.isFinite(r[x.k])) c[x.k] = fix(x, r[x.k]);
  }
  if (str('txt', MAXT)) c.txt = str('txt', MAXT);
  if (r.m === 'combo') {
    if (!Array.isArray(r.blocks) || !r.blocks.length || r.blocks.length > 60) return null;
    c.blocks = r.blocks.map(b => safe(b, true));
    if (c.blocks.includes(null)) return null;
  }
  if (!deep) { c.name = str('name', 60).trim(); if (pieces(c) > 3000) return null; }
  return c;
}
const pieces = c => c.m === 'combo' ? c.times * c.blocks.reduce((a, b) => a + pieces(b), 0) : (c.rounds || 1) * (c.sets || 1) * (c.blocks || 1) * 2;
function unpack(s) {
  try { return safe(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0))))); } catch { return null; }
}
const head = c => [E.names[c.m], desc(c)].filter(Boolean).join(', ');
function share(c) {
  if ([c, ...(c.m === 'combo' ? c.blocks : [])].some(x => (x.txt || '').length > MAXT || (x.st || '').length > MAXT)) return toast('La pizarra es demasiado larga para un enlace.');
  if (!E.compile(c).length) return toast('Añade al menos un bloque.');
  const url = location.origin + location.pathname + '#wod=' + pack(c);
  const text = [c.name ? `${c.name} (${head(c)})` : head(c), c.txt || c.st || ''].filter(Boolean).join('\n');
  const cp = () => Promise.resolve(navigator.clipboard?.writeText(`${text}\n\n${url}`) ?? Promise.reject()).then(() => toast('Enlace copiado. Pégalo donde quieras.'), () => {
    $('sheet').hidden = false;
    $('sheet').innerHTML = `<div class="pn one" role="dialog" aria-label="Enlace del WOD"><div class="hd"><span>Copia este enlace</span><button class="ic" data-a="kbx" aria-label="Cerrar">${ico('x')}</button></div><textarea id="lnk" rows="5" readonly>${esc(url)}</textarea><button class="btn w ok" data-a="kbx">Listo</button></div>`;
    $('lnk').select();
  });
  if (!navigator.share) return cp();
  navigator.share({ title: c.name || E.names[c.m], text, url }).catch(e => { if (e?.name !== 'AbortError') cp(); });
}
/* Llega un enlace: al abrir la app o con ella ya abierta. Nunca interrumpe un reloj en marcha. */
function arrive() {
  const h = /^#wod=([\w-]+)/.exec(location.hash); if (!h) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  const c = unpack(h[1]);
  if (!c) return toast('Este enlace no trae un WOD que se pueda abrir.', null, 5000);
  if (V.ed) leaveEd();
  kbClose(); V.ed = null; V.got = c; draw();
  if (!$('run').hidden) toast('Te han pasado un WOD. Lo verás al cerrar esta pantalla.', null, 5000);
}
addEventListener('hashchange', arrive);
function gotView() {
  const c = V.got, tx = c.txt || c.st || '', sv = V.sid && items.some(x => x.id === V.sid);
  return `<div class="ed solo"><div class="head"><button class="ic" data-a="gotx" aria-label="Volver">${ico('back')}</button><span class="lb">Te han pasado un WOD</span></div>
    <div class="body got"><h1>${esc(nameOf(c))}</h1><p class="say">${esc(c.name ? head(c) : desc(c))}</p>${tx ? `<pre>${esc(tx)}</pre>` : ''}${c.m === 'combo' ? `<div class="list">${c.blocks.map(b => `<div class="li"><div><b>${E.names[b.m]}</b><br><span>${esc([desc(b), b.txt || b.st].filter(Boolean).join('. ').replace(/\n/g, ', '))}</span></div></div>`).join('')}</div>` : ''}
      <div class="two"><button class="btn sm" data-a="gotsave" aria-pressed="${!!sv}">${sv ? 'Guardado' : 'Guardar'}</button><button class="btn sm" data-a="goted">Ajustar</button></div></div>
    <div class="foot"><div class="in"><div class="sum">${sumHTML(c)}</div><button class="btn p" data-a="gotgo">Ir al reloj</button></div></div></div>`;
}

/* ---------- Instalar: en Android lo ofrece el navegador; en iPhone solo se puede explicar ---------- */
let offer = null, got = false;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), droid = /Android/.test(navigator.userAgent);
const canInstall = () => !matchMedia('(display-mode: standalone)').matches && !navigator.standalone && !got && !!(offer || iOS || droid);
const home = () => { if (!V.ed && !V.got && V.tab === 'modes' && $('run').hidden) draw(); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; home(); });
addEventListener('appinstalled', () => { offer = null; got = true; home(); toast('Instalada. Ábrela desde el icono de tu móvil.'); });
function install() {
  if (offer) { const o = offer; offer = null; o.prompt(); return; }
  const li = iOS ? ['Toca Compartir, el cuadrado con una flecha hacia arriba. Si no lo ves, está en el menú de los tres puntos.', 'Elige «Añadir a pantalla de inicio».', 'Toca «Añadir».']
    : ['Abre el menú de los tres puntos del navegador.', 'Toca «Añadir a pantalla de inicio».', 'Elige «Instalar».'];
  $('sheet').hidden = false;
  $('sheet').innerHTML = `<div class="pn one" role="dialog" aria-label="Instalar en el móvil"><div class="hd"><span>Instalar en el móvil</span><button class="ic" data-a="kbx" aria-label="Cerrar">${ico('x')}</button></div><ol>${li.map(x => `<li>${x}</li>`).join('')}</ol><p>Si has abierto el enlace dentro de otra app, como Instagram, copia la dirección y ábrela antes en ${iOS ? 'Safari' : 'Chrome'}.</p><button class="btn w ok" data-a="kbx">Entendido</button></div>`;
}

/* ---------- Reloj en marcha ---------- */
let fired = new Map(), hid = null, rx = '', reps = 0, tapAt = 0, now0 = '';
const now = () => Date.now();
const saveRun = () => store('run', S && !S.w ? { S, rot, hid, reps, rx } : null);

/* Primero el reloj parado, para colocar el móvil. No corre nada hasta tocar «Listo». */
let from = null;
function start(cfg) {
  if (cfg.m === 'clock') return openClock();
  if (!E.compile(cfg).length) return toast('Añade al menos un bloque.');
  Au.unlock(); Wake.on(); cancelCues(true);
  const t = now();
  S = { ...E.create(copy(cfg), 0, t), p: t, w: true };
  hid = null; rx = ''; reps = 0; locked = false; showTxt = false; clk = false; shown = null; tapAt = t;
  openRun(); saveRun();
}
const prepOf = c => c.m === 'stopwatch' ? 0 : set.prep;
function go() {
  const t = now(), c = S.cfg, { name, ...rest } = c;
  if (t - tapAt < 450) return;
  Au.unlock(); Wake.again();
  store('last', c); if (!name) store('cfg.' + c.m, rest);
  if (from && V.got === from) V.got = V.sid = null;
  from = null; cancelCues(true);
  S = E.create(copy(c), prepOf(c), t); tapAt = t;
  if (!prepOf(c)) { Au.play('go'); vib('go'); }
  saveRun(); paint();
}
function openRun() {
  $('run').hidden = false; $('app').inert = true; $('run').append($('toast'));
  size(); paint(); loop();
}
function openClock() { clk = true; S = null; shown = null; locked = false; Au.unlock(); Wake.on(); openRun(); }
function closeRun() {
  cancelCues(true); S = null; clk = false; shown = null; hid = null; $('run').hidden = true; $('run').className = ''; $('res')?.remove(); $('app').inert = false; document.body.append($('toast'));
  Wake.off(); try { speaker?.cancel(); } catch {} saveRun(); draw();
}

function size() {
  const r = $('run'), w = innerWidth, h = innerHeight;
  if (w > h) rot = false;
  r.classList.toggle('rot', rot);
  r.style.width = rot ? h + 'px' : ''; r.style.height = rot ? w + 'px' : '';
  r.classList.toggle('land', rot || w > h);
  if (r.hidden) return;
  if ($('res')) fitBig(); else { paint(); frame(); }
}

/* Calla lo que estaba por sonar. Lo ya sonado se recuerda para no repetirlo al reanudar, salvo que se vuelva atrás. */
function cancelCues(all) {
  const t = now();
  fired.forEach((c, id) => { if (c.at > t) { c.nodes.forEach(n => { try { n.stop(); n.disconnect(); } catch {} }); clearTimeout(c.tm); fired.delete(id); } });
  if (all) fired.clear();
}
function voiceFor(c) {
  const n = S?.segs[S.i + 1];
  if (c.type === 'go' && n) return n.st || (n.R > 1 && n.r === n.R ? 'Última ronda' : n.r ? 'Ronda ' + n.r : '¡Vamos!');
  return { rest: 'Descanso', half: 'Mitad', min1: 'Último minuto', ten: 'Diez segundos', end: 'Tiempo' }[c.type];
}
function runCues(t) {
  if (!S || S.p != null || S.end != null) return;
  const look = document.hidden ? 1500 : 300;
  for (const c of E.cues(S, set, t)) {
    const dt = c.at - t;
    if (dt > look || fired.has(c.id)) continue;
    const rec = { at: c.at, nodes: [], tm: 0 };
    fired.set(c.id, rec);
    if (dt < (/go|rest|end/.test(c.type) ? -1200 : -200)) continue;
    rec.nodes = Au.play(c.type, Math.max(0, dt) / 1000);
    const words = c.type === 'tick' ? '' : voiceFor(c);
    rec.tm = setTimeout(() => {
      vib(c.type); if (words) speak(words);
      if (c.type === 'half') toast('Mitad del tiempo', null, 2500); else if (c.type === 'min1') toast('Último minuto', null, 2500);
    }, Math.max(0, dt));
  }
}

const MAIN = { round: '+1 ronda', finish: 'Terminé', done: 'Hecho', next: 'Descansar', lap: 'Vuelta' };
/* Todo lo que solo cambia con un evento (tramo, toque, pausa). */
function paint() {
  const r = $('run');
  if (clk) return paintClock();
  if (!S) return;
  if (S.end != null) return paintEnd();
  const g = E.seg(S), n = E.count(S), did = g.tap === 'done' && n > 0, nx = S.segs[S.i + 1], wt = !!S.w, pz = S.p != null && !wt, c = S.cfg;
  for (const k of ['prep', 'work', 'rest']) r.classList.toggle(k, g.k === k);
  r.classList.toggle('did', did); r.classList.toggle('paused', pz); r.classList.toggle('wait', wt); r.classList.remove('end', 'clock');
  const txt = g.txt || c.txt || '';
  r.classList.toggle('txt', !!txt && showTxt);
  const firstW = S.segs.find(s => s.k !== 'prep');
  let ph = g.st || g.lab, sub = g.st ? g.lab : '', rd = g.r && g.R ? `ronda ${g.r} de ${g.R}` : '';
  if (g.k === 'prep') { sub = [nameOf(c), firstW.st].filter(Boolean).join(': '); }
  if (g.S > 1 && g.set) sub = [sub, `bloque ${g.set} de ${g.S}`].filter(Boolean).join(', ');
  if (g.tap === 'round') rd = g.R ? `ronda ${Math.min(n + 1, g.R)} de ${g.R}` : plural(n, 'ronda');
  if (g.tap === 'lap') rd = n ? plural(n, 'vuelta') : '';
  if (did) { ph = 'Descansa'; sub = `Hecho en ${f(Math.floor(S.log.find(l => l.i === S.i).e / 1000))}`; }
  if (g.b != null && c.blocks.length > 1) sub = [`Bloque ${g.b + 1} de ${c.blocks.length}`, sub].filter(Boolean).join('. ');
  sub = [sub, rd].filter(Boolean).join(', ').replace(/^./, x => x.toUpperCase());
  if (wt) { ph = nameOf(c); sub = c.name ? head(c) : desc(c); }
  $('phase').textContent = pz ? 'En pausa' : ph; $('sub').textContent = pz ? [ph, sub].filter(Boolean).join('. ') : sub;
  $('tools').innerHTML = (txt ? tool('txt', 'txt', 'Ver la pizarra', showTxt, 'ltxt') : '') + tool('mute', Au.mute ? 'mute' : 'snd', Au.mute ? 'Activar sonido' : 'Silenciar', Au.mute) + (innerWidth < innerHeight ? tool('rot', 'turn', 'Girar la pantalla', rot) : '')
    + (document.fullscreenEnabled ? tool('full', 'full', 'Pantalla completa', !!document.fullscreenElement) : '') + (wt ? '' : tool('lock', 'lock', locked ? 'Mantén pulsado para desbloquear' : 'Bloquear los toques', locked));
  /* La pausa va siempre a la derecha. Lo que cierra el WOD o se salta algo nunca es el botón azul. */
  const ends = g.tap === 'finish' || g.tap === 'next' && !nx || g.tap === 'round' && g.R && n + 1 >= g.R && !nx;
  const doit = did ? '' : g.k === 'prep' ? 'Empezar ya' : ends ? 'Terminé' : MAIN[g.tap] || '', big = doit && !ends && g.k !== 'prep';
  $('ctl').className = 'ctl' + (pz ? ' pz' : '');
  strip(g);
  $('ctl').innerHTML = wt ? `<button data-a="leave" aria-label="Volver">${ico('back')}</button><button class="main" data-a="main">Listo</button>` : pz ? `<button class="main" data-a="main">Seguir</button><button data-a="prev">${ico('prev')}Atrás</button><button data-a="skip"${nx ? '' : ' disabled'}>${ico('next')}Saltar</button><button data-a="redo">${ico('again')}Reiniciar</button><button data-a="stop">${ico('stop')}Terminar</button>`
    : (n && g.tap ? `<button data-a="undo" aria-label="Deshacer el último toque">${ico('undo')}</button>` : '') + (doit ? `<button class="${big ? 'main' : 'alt'}" data-a="main">${doit}</button>` : '') + `<button class="${big ? 'alt' : 'main'}" data-a="pause">Pausa</button>`;
  board(txt);
  const pe = $('phase');
  for (const k of [1, .84, .7, .58, .48]) { pe.style.fontSize = ''; if (k < 1) pe.style.fontSize = parseFloat(getComputedStyle(pe).fontSize) * k + 'px'; if (pe.scrollHeight <= pe.clientHeight + parseFloat(getComputedStyle(pe).fontSize) * .3) break; }
  now0 = ''; frame();
}
const tool = (a, i, l, on, c = '') => `<button data-a="${a}" class="${on ? 'on' : ''} ${c}" aria-label="${l}" aria-pressed="${!!on}">${ico(i)}</button>`;
function strip(g) {
  const s = S.segs, el = $('strip'), a = s.map((x, i) => ({ x, i })).filter(o => o.x.k !== 'prep' && (g.b == null || o.x.b === g.b && o.x.v === g.v));
  const only = a.length === 1;
  el.hidden = only && a[0].x.d == null;
  if (el.hidden) return;
  el.className = 'strip' + (a.length > 45 ? ' many' : '');
  el.innerHTML = a.map(o => `<i class="${o.x.k === 'rest' ? 'rest' : ''} ${o.i < S.i ? 'past' : o.i === S.i ? 'now' : ''}" style="flex-grow:${o.x.d || 60}"></i>`).join('')
    + (only && g.d && g.k !== 'prep' ? S.log.filter(l => l.i === S.i).map(l => `<u style="left:${l.e / g.d / 10}%"></u>`).join('') : '');
}
function board(txt) {
  const b = $('board'); b.hidden = !txt; if (!txt) { b.textContent = ''; return; }
  const ls = txt.split('\n'), long = Math.max(...ls.map(x => x.length), 8), h = $('run').classList.contains('land') ? b.clientHeight : $('run').clientHeight * .3;
  b.innerHTML = `<pre>${esc(txt)}</pre>`;
  let f = Math.max(17, Math.min(40, b.clientWidth / Math.min(long, 24) / .54, h / ls.length / 1.4));
  for (;; f = Math.max(15, f - 2)) { b.firstChild.style.fontSize = f + 'px'; if (f <= 15 || b.scrollHeight <= b.clientHeight + 1) break; }
}
function info(t) {
  const g = E.seg(S), nx = S.segs[S.i + 1], e = E.el(S, t) / 1000, rem = E.remaining(S, t), sp = g.tap === 'round' || g.tap === 'lap' ? E.splits(S, S.i) : [];
  let l = '';
  if (S.w) l = prepOf(S.cfg) ? `Cuenta previa de ${prepOf(S.cfg)} s` : '';
  else if (sp.length) {
    l = `Última ${f(sp[sp.length - 1])}`;
    if (g.tap === 'round' && !g.R && g.d && sp.length > 1) l += `, vas para ${Math.floor(sp.length * g.d / (S.log.filter(x => x.i === S.i).at(-1).e / 1000))}`;
    else if (sp.length > 1) l += `, media ${f(sp.reduce((a, b) => a + b, 0) / sp.length)}`;
  } else if (nx) l = `Luego, ${nx.st || (/^(For|AMR|EMO)/.test(nx.lab) ? nx.lab : nx.lab.toLowerCase())}${nx.d ? ' ' + f(nx.d) : ''}`;
  else if (!nx && S.segs.length > 2 && g.k === 'work') l = 'Es el último';
  const multi = S.segs.filter(s => s.k !== 'prep').length > 1;
  const tot = g.k === 'prep' ? E.total(S.segs.slice(1)) : null;
  const r = S.w ? (g.up && g.d && !multi ? `Límite ${f(g.d)}` : multi && rem != null ? `Total ${f(rem)}` : '') : g.k === 'prep' ? (tot && multi ? `Total ${f(tot)}` : '') : g.up && g.d && !multi ? `Límite ${f(g.d)}` : multi && rem != null ? `Quedan ${f(rem)}` : multi || g.d && !g.up ? `Llevas ${f(Math.floor(E.elapsed(S, t) / 1000))}` : '';
  return `<span>${esc(l)}</span><span>${r}</span>`;
}
function paintClock() {
  const r = $('run'); r.className = 'clock' + (r.classList.contains('land') ? ' land' : '') + (rot ? ' rot' : '');
  $('phase').textContent = new Date().toLocaleDateString('es-ES', { weekday: 'long' }).replace(/^./, c => c.toUpperCase()); $('sub').textContent = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
  $('next').textContent = ''; $('strip').hidden = true; board('');
  $('tools').innerHTML = (innerWidth < innerHeight ? tool('rot', 'turn', 'Girar la pantalla', rot) : '') + (document.fullscreenEnabled ? tool('full', 'full', 'Pantalla completa', !!document.fullscreenElement) : '');
  $('ctl').className = 'ctl'; $('ctl').innerHTML = `<button class="main" data-a="close">Salir</button>`;
  now0 = ''; frame();
}

/* Cifras de siete segmentos, como las del reloj de un box: los apagados se adivinan y los encendidos brillan.
   Dos azules para la ronda (o UP y dn, según suba o baje) y el tiempo en rojo. */
const SEG = (() => {
  const h = (y) => `M12 ${y}l10-10H78l10 10l-10 10H22z`, v = (x, y) => `M${x} ${y}l10 10V${y + 66}l-10 10l-10-10V${y + 10}z`;
  return { a: h(10), b: v(90, 12), c: v(90, 92), d: h(170), e: v(10, 92), f: v(10, 12), g: h(90) };
})();
const LIT = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', U: 'bcdef', P: 'abefg', d: 'bcdeg', n: 'ceg', ' ': '' };
const lit = k => [...k].map(x => SEG[x]).join('');
function leds(str) {
  let x = 0, o = '';
  for (const ch of str) {
    if (ch === ':') { o += `<circle class="on" cx="${x + 1}" cy="58" r="12"/><circle class="on" cx="${x + 1}" cy="122" r="12"/>`; x += 28; continue; }
    o += `<g transform="translate(${x} 0)"><path class="off" d="${lit('abcdefg')}"/><path class="on" d="${lit(LIT[ch])}"/></g>`; x += 126;
  }
  return { o, w: x - 26 };
}
/* En una fila o en dos, lo que dé cifras más grandes en el hueco que haya. */
function led(blue, time) {
  const w = $('mid').clientWidth, h = $('mid').clientHeight, T = leds(time), B = blue == null ? null : leds(blue), sl = 16;
  const row = (B ? B.w + 66 : 0) + T.w + sl, col = Math.max(T.w, B ? B.w : 0) + sl, k1 = Math.min(w / row, h / 180), k2 = B ? Math.min(w / col, h / 416) : 0, two = k2 > k1;
  const W = two ? col : row, H = two ? 416 : 180, k = Math.max(k1, k2) * .985, at = (c, g, x, y) => `<g class="${c}" transform="translate(${x + sl} ${y}) skewX(-5)">${g.o}</g>`;
  $('digits').innerHTML = `<span class="vh">${time}</span><svg viewBox="0 0 ${W} ${H}" width="${Math.floor(W * k)}" height="${Math.floor(H * k)}" aria-hidden="true">${B ? at('bl', B, two ? (col - sl - B.w) / 2 : 0, 0) : ''}${at('tm', T, two || !B ? 0 : B.w + 66, two ? 236 : 0)}</svg>`;
}
const two = n => String(Math.min(99, n)).padStart(2, '0'), mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${two(s % 60)}`;
function blue(g, n) {
  if (g.k === 'prep') return '  ';
  if (g.tap === 'round') return two(g.R ? Math.min(n + 1, g.R) : n);
  if (g.tap === 'lap' && n) return two(n);
  return g.r ? two(g.r) : g.up || g.d == null ? 'UP' : 'dn';
}
let info0 = '';
function frame() {
  if ($('run').hidden) return;
  const t = now();
  if (clk) {
    const d = new Date(t), s = [d.getHours(), d.getMinutes(), d.getSeconds()].map(two).join(':');
    if (s !== now0) { now0 = s; led(null, s); }
    return;
  }
  if (!S || S.end != null) return;
  runCues(t);
  if (E.tick(S, t)) { saveRun(); if (S.end != null) return ended(); return paint(); }
  const g = E.seg(S), e = E.el(S, t), s = mmss(E.shown(S, t)), bl = blue(g, E.count(S));
  if (bl + s !== now0) { now0 = bl + s; led(bl, s); }
  const left = g.d != null ? Math.max(0, 1 - e / (g.d * 1000)) : 1 - (e % 60000) / 60000;
  $('strip').style.setProperty('--left', left.toFixed(4));
  $('run').classList.toggle('last', g.d != null && S.p == null && left > 0 && g.d * 1000 - e <= 3000);
  const inf = info(t); if (inf !== info0 || !$('next').innerHTML) { info0 = inf; $('next').innerHTML = inf; }
}
let raf = 0;
function loop() { cancelAnimationFrame(raf); const go = () => { if ($('run').hidden) return; frame(); raf = requestAnimationFrame(go); }; go(); }
/* Con la pestaña tapada no hay fotogramas: un worker sigue marcando el paso para los pitidos. */
try {
  const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'], { type: 'text/javascript' })));
  w.onmessage = () => { if (document.hidden) frame(); };
} catch { setInterval(() => { if (document.hidden) frame(); }, 250); }

/* Tocar el reloj, en cualquier modo: pausa o sigue. Nunca termina ni cuenta nada. */
function toggle() {
  const t = now(); if (S.w || t - tapAt < 450) return;
  tapAt = t; S.p == null ? pauseNow() : resumeNow();
}
function pauseNow() { E.pause(S, now()); cancelCues(); vib('tap'); saveRun(); S.end != null ? ended() : paint(); }
function resumeNow() { Au.unlock(); Wake.again(); E.resume(S, now()); vib('tap'); saveRun(); paint(); }
function mainTap() {
  if (S.w) return go();
  const t = now();
  if (t - tapAt < 450) return;
  tapAt = t;
  if (S.p != null) return resumeNow();
  const g = E.seg(S);
  if (g.k === 'prep') { cancelCues(); E.skip(S, t); Au.play('go'); vib('go'); saveRun(); return paint(); }
  if (!g.tap || g.tap === 'done' && E.count(S)) return;
  if (g.tap === 'finish' && E.el(S, t) < 10000) return toast('Acabas de empezar. Si quieres salir, usa la pausa.', null, 2500);
  const did = E.tap(S, t);
  if (did === 'next') { cancelCues(); if (S.end != null) { Au.play('end'); vib('end'); saveRun(); return ended(); } const k = E.seg(S).k === 'rest' ? 'rest' : 'go'; Au.play(k); vib(k); }
  else if (did) { Au.play('tap'); vib('tap'); const r = $('run'); r.classList.remove('pop'); void r.offsetWidth; r.classList.add('pop'); }
  saveRun(); paint();
}

/* ---------- Resultado ---------- */
function record() {
  const r = E.result(S, reps), c = S.cfg;
  return { n: c.name || '', m: c.m, d: desc(c), main: r.main, lab: r.lab, v: r.v, hi: r.hi, cap: r.cap, rows: r.rows.slice(0, 120), rx };
}
function ended() {
  cancelCues(); Wake.off();
  if (!hid && E.elapsed(S, S.end) < 15000 && S.how === 'stop') return closeRun();
  if (!hid) { const x = { id: uid(), t: 'h', at: S.end, note: '', cfg: S.cfg, ...record() }; hid = x.id; put(x); }
  saveRun(); paintEnd();
}
const itemOf = id => items.find(x => x.id === id);
function paintEnd() {
  const x = itemOf(shown || hid), live = !shown && S; if (!x) return closeRun();
  const run = $('run'), top = run.scrollTop, keep = document.activeElement?.id;
  run.classList.remove('prep', 'work', 'rest', 'did', 'paused', 'wait', 'last', 'clock', 'txt', 'pop'); run.classList.add('end');
  document.querySelector('.face').hidden = true;
  let el = $('res'); if (!el) { el = document.createElement('div'); el.id = 'res'; run.prepend(el); }
  const rows = Array.isArray(x.rows) ? x.rows : [], max = Math.max(...rows.map(r => +r.v || 0), .001), ask = live && E.result(S).ask;
  const times = rows.length > 1 && rows.every(r => !r.t) ? Math.min(...rows.map(r => r.v)) : null;
  const rec = x.n && !x.cap ? hist().filter(h => h.n === x.n && !h.cap && h.id !== x.id) : [];
  const pb = rec.length && rec.every(h => better(x, h)), b = rec.length && !pb ? best(x.n) : null;
  el.className = 'res';
  el.innerHTML = `<div class="c"><div class="h"><h1>${esc(x.n || E.names[x.m])}</h1><div class="big ${String(x.main).length > 5 ? 'long' : ''}">${esc(x.main)}</div><p>${esc(x.lab)}${pb ? '. Mejor marca.' : b ? `. Tu mejor: ${esc(b.main)}.` : ''}</p></div>
    ${ask ? `<div class="rp"><span>Reps de más</span><div class="stp"><button data-a="reps" data-v="-1" aria-label="Menos">${ico('minus')}</button><span class="val" style="text-align:center">${reps}</span><button data-a="reps" data-v="1" aria-label="Más">${ico('plus')}</button></div></div>` : ''}
    <div class="bt"><button class="btn sm ${x.rx === 'rx' ? 'k' : ''}" data-a="rx" data-v="rx" aria-pressed="${x.rx === 'rx'}">Rx</button><button class="btn sm ${x.rx === 'sc' ? 'k' : ''}" data-a="rx" data-v="sc" aria-pressed="${x.rx === 'sc'}">Escalado</button></div>
    <label for="note" style="font-weight:600">Nota<input type="text" id="note" maxlength="300" autocomplete="off" value="${esc(x.note)}" placeholder="Peso, sensaciones" style="margin-top:6px"></label></div>
    <div class="c"><div class="bt">${live && E.canReopen(S) ? `<button class="btn full" data-a="reopen">No he acabado, seguir</button>` : ''}<button class="btn" data-a="repeat">Repetir</button><button class="btn" data-a="copy">Copiar</button><button class="btn" data-a="delh">Borrar</button><button class="btn k" data-a="close">Cerrar</button></div>
    ${rows.length ? `<h2>${x.m === 'combo' ? 'Por bloques' : 'Parciales'}</h2><div class="bars">${rows.map(r => `<div class="${r.v === times ? 'best' : ''}"><span>${esc(r.l)}</span><i style="width:${Math.max(2, (+r.v || 0) / max * 100)}%">${esc(r.t || f(+r.v || 0))}</i></div>`).join('')}</div>` : ''}</div>`;
  fitBig(); run.scrollTop = top; if (keep) $(keep)?.focus?.({ preventScroll: true });
}
/* La marca nunca pasa del ancho de su columna, sea 9:58 o 1:04:38. */
function fitBig() {
  const b = document.querySelector('#res .big'); if (!b) return;
  b.style.fontSize = '';
  const r = b.clientWidth / b.scrollWidth;
  if (r < 1) b.style.fontSize = Math.floor(parseFloat(getComputedStyle(b).fontSize) * r) + 'px';
}
function leaveEnd() { $('res')?.remove(); document.querySelector('.face').hidden = false; $('run').classList.remove('end'); }
function updateRec() { const x = itemOf(hid); if (x && S) { Object.assign(x, record()); put(x); saveRun(); } paintEnd(); }

/* ---------- Toques ---------- */
const act = {
  tab(v) { V.tab = v; draw(); }, mode(v) { v === 'clock' ? openClock() : edit(cfgOf(v)); }, again() { start(lastCfg()); }, install() { install(); }, share() { share(V.ed.cfg); },
  gotx() { V.got = V.sid = null; draw(); }, goted() { const c = V.got, id = V.sid; V.got = V.sid = null; edit(c, id); }, gotgo() { from = V.got; start(from); },
  gotsave() { const x = V.sid && itemOf(V.sid); if (x) { del(x); V.sid = null; } else { const c = V.got, y = { id: uid(), t: 'w', at: now(), n: c.name || head(c), cfg: copy(c) }; c.name = y.cfg.name = y.n; put(y); V.sid = y.id; toast('Guardado en Mis WODs'); } draw(); },
  wod(i) { edit(WODS[i].cfg); }, mine(id) { const x = itemOf(id); if (x) edit({ ...x.cfg, name: x.n }, id); },
  open(id) { shown = id; clk = false; $('run').hidden = false; $('app').inert = true; $('run').append($('toast')); size(); paintEnd(); $('run').scrollTop = 0; },
  back() { if (V.ed.b != null) { V.ed.b = null; draw(); } else { leaveEd(); V.ed = null; draw(); } },
  start() { saveEdited(); const c = copy(V.ed.cfg); c.name = c.name?.trim() || ''; start(c); },
  star() {
    const c = V.ed.cfg, x = V.ed.sid && itemOf(V.ed.sid);
    if (x) { del(x); V.ed.sid = null; toast('Quitado de Mis WODs', ['Deshacer', () => { undel(x); if (V.ed) V.ed.sid = x.id; draw(); }]); }
    else { const n = c.name?.trim() || `${E.names[c.m]} ${desc(c)}`.trim(), y = { id: uid(), t: 'w', at: now(), n, cfg: copy(c) }; c.name = n; put(y); V.ed.sid = y.id; toast('Guardado en Mis WODs'); }
    draw();
  },
  step(v, k) { stepVal(k, +v); }, quick(v, k) { setVal(fieldOf(k), +v); }, keys(_, k) { keypad(k); }, key(v) { key(v); }, kbx() { kbClose(); }, kbok() { kbClose(true); },
  pick(v, k) { const o = fieldOf(k).o.find(x => String(x[0]) === v); edCfg()[k] = o[0]; redo(); },
  blk(i) { V.ed.b = +i; draw(); $('view').scrollTop = 0; }, blkadd(m) { const { name, ...c } = cfgOf(m); V.ed.cfg.blocks.push(copy({ m, ...DEF[m], ...c, txt: '', st: '' })); redo(); },
  blkx(i) { const c = V.ed.cfg, [b] = c.blocks.splice(i, 1); redo(); toast('Bloque quitado', ['Deshacer', () => { c.blocks.splice(i, 0, b); if (V.ed) redo(); }]); },
  blkup(i) { const b = V.ed.cfg.blocks; b.splice(+i - 1, 0, b.splice(i, 1)[0]); redo(); }, blkdn(i) { const b = V.ed.cfg.blocks; b.splice(+i + 1, 0, b.splice(i, 1)[0]); redo(); },
  prep(v) { set.prep = +v; saveSet(); draw(); }, sw(k) { set[k] = !set[k]; saveSet(); if (k === 'loud') Au.session(); draw(); if (k === 'voice' && set.voice) speak('Voz activada'); if (k === 'vib') vib('go'); },
  test() { Au.unlock(); setTimeout(() => { ['tick', 'tick', 'tick'].forEach((t, i) => Au.play(t, i * .5)); Au.play('go', 1.5); }, 60); },
  main() { mainTap(); }, leave() { closeRun(); }, pause() { toggle(); }, undo() { if (E.undo(S)) { tapAt = 0; saveRun(); paint(); } },
  skip() { if (!S.segs[S.i + 1]) return; cancelCues(); E.skip(S, now()); saveRun(); S.end != null ? ended() : paint(); }, prev() { cancelCues(true); E.back(S, now()); saveRun(); paint(); },
  redo() { const old = S; cancelCues(); start(old.cfg); toast('Reiniciado', ['Deshacer', () => { cancelCues(true); S = old; saveRun(); paint(); }], 6000); },
  stop() { if (S.t0 == null) return closeRun(); E.finish(S, now()); saveRun(); ended(); },
  mute() { Au.mute = !Au.mute; Au.level(); if (Au.mute) try { speaker?.cancel(); } catch {} paint(); },
  rot() { rot = !rot; size(); saveRun(); }, txt() { showTxt = !showTxt; paint(); },
  full() { (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {}); }, lock() { locked = true; paint(); toast('Bloqueado. Mantén pulsado el candado para soltarlo.', null, 2500); },
  close() { if (S) V.ed = null; leaveEnd(); closeRun(); },
  reps(v) { reps = Math.max(0, Math.min(999, reps + +v)); updateRec(); }, rx(v) { const x = itemOf(shown || hid); x.rx = x.rx === v ? '' : v; if (!shown) rx = x.rx; put(x); paintEnd(); },
  reopen() { const x = itemOf(hid); if (x) del(x); hid = null; reps = 0; leaveEnd(); E.reopen(S); tapAt = now(); Wake.on(); saveRun(); paint(); loop(); },
  repeat() { const c = copy(modern(itemOf(shown || hid).cfg)); leaveEnd(); start(c); },
  delh() { const x = itemOf(shown || hid); del(x); leaveEnd(); closeRun(); toast('Entreno borrado', ['Deshacer', () => { undel(x); draw(); }], 6000); },
  copy() {
    const x = itemOf(shown || hid), rowsT = (x.rows || []).map(r => `${r.l}: ${r.t || f(r.v)}`).join('\n');
    const t = [`${x.n || E.names[x.m]} (${[x.n && E.names[x.m], x.d].filter(Boolean).join(', ')})`, `${x.main}, ${x.lab}${x.rx === 'rx' ? ', Rx' : x.rx === 'sc' ? ', escalado' : ''}`, x.note, rowsT, day(x.at)].filter(Boolean).join('\n');
    navigator.clipboard?.writeText(t).then(() => toast('Resultado copiado'), () => toast('No he podido copiarlo'));
  },
};
function leaveEd() { const { name, ...r } = V.ed.cfg; if (!name) store('cfg.' + r.m, r); saveEdited(); }
function saveEdited() { const x = V.ed.sid && itemOf(V.ed.sid); if (!x) return; const c = copy(V.ed.cfg), n = c.name?.trim() || x.n; if (JSON.stringify(c) !== JSON.stringify(x.cfg) || n !== x.n) { x.cfg = c; x.n = n; put(x); } }

let held = false, holdT = 0;
document.addEventListener('click', e => {
  Au.unlock();
  if (held) { held = false; return; }
  if (e.target === $('sheet')) return kbClose();
  const b = e.target.closest('[data-a]');
  if ($('run').contains(e.target)) {
    if ($('toast').contains(e.target)) return;
    if (locked) { if (!b || b.dataset.a !== 'lock') toast('Bloqueado. Mantén pulsado el candado para soltarlo.', null, 2000); return; }
    if (!b) { if (S && S.end == null && !shown) toggle(); return; }
  }
  if (b && !b.disabled) act[b.dataset.a]?.(b.dataset.v, b.dataset.k);
});
/* Mantener pulsado: + y − corren solos; el candado se abre. */
document.addEventListener('pointerdown', e => {
  held = false; clearTimeout(holdT);
  const b = e.target.closest?.('[data-a="step"],[data-a="reps"],[data-a="lock"]');
  if (!b) return;
  const { a, v, k } = b.dataset;
  if (a === 'lock') { if (locked) holdT = setTimeout(() => { held = true; locked = false; vib('tap'); paint(); toast('Desbloqueado', null, 1500); }, 700); return; }
  const rep = n => { held = true; act[a](v, k); holdT = setTimeout(rep, n < 12 ? 110 : 45, n + 1); };
  holdT = setTimeout(rep, 420, 0);
});
for (const x of ['pointerup', 'pointercancel']) document.addEventListener(x, () => { clearTimeout(holdT); if (held) setTimeout(() => { held = false; }, 60); });
document.addEventListener('contextmenu', e => { if (e.target.closest?.('button')) e.preventDefault(); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'vol') { set.vol = +t.value; Au.level(); saveSet(); }
  else if (t.id === 'note') { const x = itemOf(shown || hid); if (x) x.note = t.value; }
  else if (t.dataset.k && V.ed) { edCfg()[t.dataset.k] = t.value; redo(false); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'note') { const x = itemOf(shown || hid); if (x) put(x); }
  else if (e.target.id === 'vol') Au.play('tick');
  else if (e.target.dataset.k === 'st' && V.ed) setTimeout(() => V.ed && $('fields') && !/TEXTAREA|INPUT/.test(document.activeElement?.tagName) && redo(), 250);
});
document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (!kb && !$('sheet').hidden) { if (e.key === 'Escape') kbClose(); return; }
  if (kb) { if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('<'); else if (e.key === 'Enter') { e.preventDefault(); kbClose(true); } else if (e.key === 'Escape') kbClose(); return; }
  if ($('run').hidden || !S || S.end != null || locked) { if (e.key === 'Escape' && (clk || shown || S?.end != null)) act.close(); return; }
  if (e.key === ' ' || e.key === 'Enter') { if (e.target.closest('button:not(.main)')) return; e.preventDefault(); if (!e.repeat) { Au.unlock(); e.key === ' ' && !S.w ? toggle() : mainTap(); } }
  else if (S.w) { if (e.key === 'Escape') act.leave(); else if (e.key === 'm') act.mute(); }
  else if (e.key === 'p' || e.key === 'Escape') toggle();
  else if (e.key === 'Backspace') act.undo(); else if (e.key === 'ArrowRight') act.skip(); else if (e.key === 'ArrowLeft') act.prev(); else if (e.key === 'm') act.mute();
});
addEventListener('resize', size);
document.addEventListener('fullscreenchange', () => { size(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveRun(); return; } if (Au.ctx && Au.ctx.state !== 'running') Au.ctx.resume().catch(() => {}); Wake.again(); frame(); });

/* ---------- Arranque: si había un reloj en marcha, sigue por donde toca ---------- */
function boot(d) {
  if (d?.tab) V.tab = d.tab;
  if (d?.ed?.cfg) V.ed = d.ed;
  draw();
  const r = load('run', null);
  if (r?.S && now() - (r.S.p ?? r.S.end ?? r.S.s) < 6 * 3600e3) {
    ({ S, rot, hid, reps, rx } = { reps: 0, rx: '', hid: null, ...r });
    const live = S.end == null; if (live) E.tick(S, now());
    if (S.end != null && live) { $('run').hidden = false; $('app').inert = true; $('run').append($('toast')); size(); ended(); }
    else { openRun(); if (live) toast('Tu reloj seguía en marcha. Toca «Vale» para recuperar el sonido.', ['Vale', () => { Au.unlock(); Wake.on(); }], 6000); }
  } else store('run', null);
  arrive(); sync();
}
const hot = window.claude?.hot;
try { hot?.snapshot?.(() => ({ tab: V.tab, ed: V.ed })); } catch {}
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
}
