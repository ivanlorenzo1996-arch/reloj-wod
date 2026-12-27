/* Motor del reloj: convierte una configuración en tramos y lleva la sesión.
   No toca la pantalla. Todo se calcula con la hora real (ms), nunca sumando ticks,
   así que no se desvía aunque el navegador se duerma. */
const Engine = (() => {
  const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const work = o => ({ k: 'work', d: null, up: false, tap: null, ...o });
  const rest = (d, o) => ({ k: 'rest', d, up: false, tap: null, lab: 'Descanso', ...o });

  const fmt = s => {
    s = Math.max(0, Math.round(s));
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
  };

  const build = {
    fortime: c => [work({ lab: 'For Time', d: c.cap || null, up: true, R: c.rounds || 0, tap: c.rounds ? 'round' : 'finish' })],
    amrap(c) {
      const o = [], B = c.blocks || 1;
      for (let b = 1; b <= B; b++) {
        o.push(work({ lab: B > 1 ? `AMRAP ${b}` : 'AMRAP', d: c.dur, tap: 'round', set: b, S: B }));
        if (b < B && c.rest) o.push(rest(c.rest, { set: b, S: B }));
      }
      return o;
    },
    emom(c) {
      const st = lines(c.st), o = [];
      for (let r = 1; r <= c.rounds; r++) o.push(work({ lab: 'EMOM', d: c.every, tap: 'done', r, R: c.rounds, st: st[(r - 1) % (st.length || 1)] }));
      return o;
    },
    tabata: c => intervals(c),
    intervals: c => intervals(c),
    ratio(c) {
      const o = [];
      for (let r = 1; r <= c.rounds; r++) {
        o.push(work({ lab: 'Trabajo', up: true, tap: 'next', r, R: c.rounds }));
        if (r < c.rounds) o.push(rest(null, { dyn: c.ratio / 100, r, R: c.rounds }));
      }
      return o;
    },
    countdown: c => [work({ lab: 'Cuenta atrás', d: c.dur })],
    stopwatch: () => [work({ lab: 'Cronómetro', up: true, tap: 'lap', dec: true })],
    rest: c => [rest(c.dur)],
    combo(c) {
      const o = [];
      for (let t = 0; t < (c.times || 1); t++) (c.blocks || []).forEach((b, i) => {
        for (const s of build[b.m](b)) o.push({ ...s, b: i, v: t, txt: b.txt || '' });
      });
      /* Al repetir los bloques, el descanso que cierra la última vuelta sobra. */
      while (c.times > 1 && o.length > 1 && o.at(-1).k === 'rest') o.pop();
      return o;
    },
  };

  function intervals(c) {
    const st = lines(c.st), o = [], S = c.sets || 1;
    for (let s = 1; s <= S; s++) for (let r = 1; r <= c.rounds; r++) {
      const i = S > 1 && c.rot === 'set' ? s - 1 : r - 1;
      const pos = { r, R: c.rounds, set: s, S };
      o.push(work({ lab: 'Trabajo', d: c.work, st: st[i % (st.length || 1)], ...pos }));
      if (r < c.rounds) { if (c.rest) o.push(rest(c.rest, pos)); }
      else if (s < S && (c.srest || c.rest)) o.push(rest(c.srest || c.rest, { ...pos, lab: c.srest ? 'Descanso largo' : 'Descanso' }));
    }
    return o;
  }

  const compile = c => build[c.m] ? build[c.m](c) : [];
  /* Duración total en segundos, o null si depende del atleta. */
  const total = segs => segs.some(s => s.d == null) ? null : segs.reduce((a, s) => a + s.d, 0);

  /* ---------- Sesión ---------- */
  function create(cfg, prep, now) {
    const segs = compile(cfg);
    if (prep) segs.unshift({ k: 'prep', d: prep, up: false, tap: null, lab: 'Prepárate' });
    const S = { cfg, segs, i: 0, s: now, p: null, t0: null, log: [], durs: [], end: null, how: null };
    enter(S, 0, now);
    return S;
  }
  const seg = S => S.segs[S.i];
  const at = (S, now) => S.p ?? now;
  const el = (S, now) => (S.end ?? at(S, now)) - S.s;
  const elapsed = (S, now) => S.t0 == null ? 0 : (S.end ?? at(S, now)) - S.t0;

  function enter(S, i, t) {
    S.i = i; S.s = t;
    const g = S.segs[i];
    if (g.dyn) g.d = Math.max(1, Math.round((S.durs[i - 1] || 0) / 1000 * g.dyn));
    if (S.t0 == null && g.k !== 'prep') S.t0 = t;
  }
  function complete(S, t, how) {
    S.durs[S.i] = t - S.s;
    if (S.i + 1 < S.segs.length) enter(S, S.i + 1, t);
    else { S.end = t; S.how = how; }
  }
  /* Pone la sesión al día. Devuelve cuántos tramos han cambiado. */
  function tick(S, now) {
    let n = 0;
    if (S.p != null) return 0;
    while (S.end == null && seg(S).d != null && now >= S.s + seg(S).d * 1000) { complete(S, S.s + seg(S).d * 1000, 'time'); n++; }
    return n;
  }
  function pause(S, now) { tick(S, now); if (S.end == null && S.p == null) S.p = now; }
  function resume(S, now) {
    if (S.p == null) return;
    const x = now - S.p;
    S.s += x; if (S.t0 != null) S.t0 += x;
    S.p = null;
  }
  const count = (S, i = S.i) => S.log.reduce((a, l) => a + (l.i === i), 0);

  /* Acción principal del tramo. Devuelve qué ha pasado, o null si nada. */
  function tap(S, now) {
    tick(S, now);
    if (S.p != null || S.end != null) return null;
    const g = seg(S), e = now - S.s;
    if (!g.tap) return null;
    if (g.tap === 'next' || g.tap === 'finish') { complete(S, now, 'tap'); return 'next'; }
    if (g.tap === 'done' && count(S)) return null;
    S.log.push({ i: S.i, e });
    if (g.tap === 'round' && g.R && count(S) >= g.R) { complete(S, now, 'tap'); return 'next'; }
    return g.tap;
  }
  function undo(S) {
    for (let j = S.log.length - 1; j >= 0; j--) if (S.log[j].i === S.i) { S.log.splice(j, 1); return true; }
    return false;
  }
  function skip(S, now) { tick(S, now); if (S.end == null) complete(S, at(S, now), 'skip'); }
  function back(S, now) {
    const t = at(S, now), i = t - S.s > 3000 || S.i === 0 ? S.i : S.i - 1;
    S.log = S.log.filter(l => l.i < i); S.durs.length = i;
    if (!S.segs.slice(0, i).some(g => g.k !== 'prep')) S.t0 = null;
    enter(S, i, t);
  }
  function finish(S, now) {
    tick(S, now);
    if (S.end != null) return;
    const t = at(S, now);
    S.durs[S.i] = t - S.s; S.end = t; S.how = 'stop';
  }
  /* Deshace un final marcado a mano: el reloj sigue como si nunca hubiera parado. */
  const canReopen = S => S.end != null && (S.how === 'stop' || S.how === 'tap');
  function reopen(S) {
    if (!canReopen(S)) return false;
    if (S.how === 'tap' && seg(S).tap === 'round') undo(S);
    S.durs.length = S.i; S.end = null; S.how = null;
    return true;
  }

  /* Segundos que se muestran: hacia abajo redondea arriba, hacia arriba redondea abajo. */
  function shown(S, now) {
    const g = seg(S), e = el(S, now);
    if (g.d == null) return Math.floor(e / 1000);
    return g.up ? Math.min(g.d, Math.floor(e / 1000)) : Math.max(0, Math.ceil((g.d * 1000 - e) / 1000));
  }
  function remaining(S, now) {
    const t = total(S.segs.slice(S.i));
    return t == null ? null : Math.max(0, Math.ceil((t * 1000 - el(S, now)) / 1000));
  }

  /* Avisos del tramo actual, con la hora exacta a la que tocan. */
  function cues(S, opt, now) {
    const g = seg(S), o = [], add = (id, sec, type) => o.push({ id: `${S.i}:${id}`, at: S.s + sec * 1000, type });
    if (S.end != null) return o;
    if (g.d != null) {
      const nx = S.segs[S.i + 1];
      for (const n of [3, 2, 1]) if (g.d > n) add(n, g.d - n, 'tick');
      add(0, g.d, !nx ? 'end' : nx.k === 'rest' ? 'rest' : 'go');
      if (opt.alerts && g.k !== 'prep') {
        if (g.d >= 30) add('ten', g.d - 10, 'ten');
        if (g.k === 'work' && g.d >= 240) add('half', g.d / 2, 'half');
        if (g.k === 'work' && g.d >= 300) add('min1', g.d - 60, 'min1');
      }
    }
    if (opt.minute && g.k === 'work' && (g.d == null || g.d >= 120)) {
      const m = Math.floor((now - S.s) / 60000) + 1;
      if ((g.d == null || m * 60 < g.d - 60) && !o.some(c => c.at === S.s + m * 60000)) add('m' + m, m * 60, 'minute');
    }
    return o;
  }

  /* Parciales de un tramo a partir de sus marcas. */
  const splits = (S, i) => { let p = 0; return S.log.filter(l => l.i === i).map(l => { const v = (l.e - p) / 1000; p = l.e; return v; }); };

  /* ---------- Resultado ---------- */
  function result(S, reps = 0) {
    const c = S.cfg, T = elapsed(S, S.end) / 1000, first = S.segs.findIndex(g => g.k !== 'prep');
    const works = S.segs.map((g, i) => ({ g, i })).filter(x => x.g.k === 'work');
    const reached = works.filter(x => x.i <= S.i && S.durs[x.i] != null);
    const r = { main: fmt(T), lab: 'Tiempo total', rows: [], ask: null, v: T, hi: false, cap: false };
    const rounds = i => splits(S, i).map((v, j) => ({ l: 'Ronda ' + (j + 1), v }));
    if (c.m === 'fortime') {
      r.lab = 'Tiempo'; r.rows = rounds(first);
      if (S.how === 'time') { r.cap = true; r.ask = 'reps'; r.main = 'Cap'; r.lab = `Límite de ${fmt(c.cap)}` + (r.rows.length ? `, ${many(r.rows.length, 'ronda')}` : '') + (reps ? ` + ${reps} reps` : ''); }
      else if (S.how === 'stop' && c.rounds) { r.cap = true; r.lab = `Parado en la ronda ${count(S, first) + 1} de ${c.rounds}`; }
    } else if (c.m === 'amrap') {
      const n = S.log.length; r.ask = 'reps'; r.hi = true; r.v = n + Math.min(reps, 999) / 1000;
      r.main = reps ? `${n}+${reps}` : `${n}`; r.lab = n === 1 && !reps ? 'Ronda' : reps ? 'Rondas + reps' : 'Rondas';
      if (c.blocks > 1) works.forEach(x => { if (S.durs[x.i] != null) r.rows.push({ l: x.g.lab, t: many(count(S, x.i), 'ronda'), v: count(S, x.i) }); });
      else r.rows = rounds(first);
    } else if (c.m === 'emom') {
      const full = reached.filter(x => S.durs[x.i] >= x.g.d * 1000 - 5 || count(S, x.i)).length;
      r.hi = true; r.v = full; r.main = `${full}/${c.rounds}`; r.lab = 'Rondas';
      r.rows = reached.filter(x => count(S, x.i)).map(x => ({ l: x.g.st ? `${x.g.r}. ${x.g.st}` : 'Ronda ' + x.g.r, v: splits(S, x.i)[0] }));
    } else if (c.m === 'ratio') {
      r.rows = reached.map(x => ({ l: 'Ronda ' + x.g.r, v: S.durs[x.i] / 1000 }));
    } else if (c.m === 'stopwatch') {
      r.lab = 'Tiempo'; r.rows = splits(S, first).map((v, j) => ({ l: 'Vuelta ' + (j + 1), v }));
    } else if (c.m === 'combo') {
      const by = {};
      S.segs.forEach((g, i) => {
        if (g.b == null || S.durs[i] == null) return;
        const k = g.v + ':' + g.b, m = c.blocks[g.b].m; if (m === 'rest') return;
        const x = by[k] = by[k] || { m, t: 0, n: 0, g };
        x.t += S.durs[i] / 1000; x.n += count(S, i);
      });
      r.rows = Object.values(by).map(x => ({ l: Engine.names[x.m] + (c.times > 1 ? `, vuelta ${x.g.v + 1}` : ''), v: x.t, t: x.m === 'amrap' ? many(x.n, 'ronda') : fmt(x.t) }));
    } else if (S.how === 'time') r.lab = 'Completado';
    return r;
  }

  /* Los cinco últimos ya no se pueden elegir: solo dan nombre a los entrenos antiguos del historial. */
  const names = { fortime: 'For Time', amrap: 'AMRAP', emom: 'EMOM', tabata: 'Tabata', intervals: 'Intervalos', ratio: 'Descanso espejo', countdown: 'Cuenta atrás', stopwatch: 'Cronómetro', combo: 'WOD combinado', clock: 'Hora', rest: 'Descanso',
    fgb: 'Fight Gone Bad', deathby: 'Death By', ladder: 'Escalera', sets: 'Series y descanso', pairs: 'Por parejas' };

  return { names, lines, fmt, compile, total, create, seg, el, elapsed, tick, pause, resume, tap, undo, skip, back, finish, reopen, canReopen, shown, remaining, cues, count, splits, result };
})();
if (typeof module !== 'undefined') module.exports = Engine;
