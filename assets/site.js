/* Плиточник UA: покроковий розрахунок, попапи, помічник, повзунок, форми. Без бібліотек. */
{
const C = window.PUA, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mk = st => ({ get(k){ try { return st().getItem(k) } catch { return null } }, set(k, v){ try { st().setItem(k, v) } catch {} } });
const store = mk(() => localStorage), sess = mk(() => sessionStorage), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0'), dec = n => (Math.round(n * 10) / 10).toLocaleString(document.documentElement.lang);
let S, W, started, offT, tipT;
const icon = n => ({ next: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>' })[n], svg = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${icon(n)}</svg>`;

/* ---------- розрахунок ---------- */
// Та сама формула в api/lead.php: ставки обидва беруть із rates.json.
function estimate(v) {
  const R = C.rates, work = v.area * R.m2 * R.format[v.format] * R.pattern[v.pattern], extra = v.cut * R.cut + v.holes * R.hole + v.rev * R.rev;
  const mat = v.mat ? v.area * (R.mat + (v.grout === 'epoxy' ? R.epoxy : 0)) : 0;
  return { work, extra, mat, total: work + extra + mat, stock: v.area * (['diagonal', 'herringbone'].includes(v.pattern) ? 1.15 : 1.1) };
}
const ROOM = {
  bath: { img: 'bath-marble', sz: [[1.7, 1.7], [2.5, 2], [3.5, 2.6]], f: [['L', 1, 6, .1, 2.5], ['Wd', 1, 6, .1, 2], ['H', 2, 3.6, .1, 2.6]], area: s => 2 * (s.L + s.Wd) * s.H - 1.6 + s.L * s.Wd, cut: 0, holes: 5, on: ['sock', 'cut'] },
  kitchen: { img: 'w-kitchen', sz: [[2.4], [3], [4.2]], f: [['L', 1, 8, .1, 3], ['H', .5, 2.8, .1, .6]], area: s => s.L * s.H, cut: 0, holes: 3, on: ['sock'] },
  floor: { img: 'w-pool', sz: [[4, 3], [5, 4], [7, 5]], f: [['L', 1, 20, .5, 5], ['Wd', 1, 20, .5, 4]], area: s => s.L * s.Wd, cut: 0, holes: 0 },
  stairs: { img: 'w-step', sz: [[8], [12], [16]], f: [['n', 3, 40, 1, 12], ['Wd', .6, 3, .1, 1]], area: s => s.n * s.Wd * .47, cut: s => Math.round(s.n * s.Wd), holes: 0 },
  outdoor: { img: 'stairs-koncha', sz: [[3, 2], [5, 3], [6.5, 4]], f: [['L', 1, 20, .5, 5], ['Wd', 1, 20, .5, 3]], area: s => s.L * s.Wd, cut: 4, holes: 0 },
  house: { img: 'w-lounge', sz: null, f: [['A', 20, 400, 5, 90]], area: s => s.A, cut: 12, holes: 24 },
};
const key1 = () => st.room === 'stairs' ? 'n' : 'L', near = () => { const z = ROOM[st.room].sz; let b = 0; z.forEach((q, i) => { if (Math.abs(q[0] - st[key1()]) < Math.abs(z[b][0] - st[key1()])) b = i }); return b };
// схеми замість картинок: розмір кімнати, формат, розкладка
const dia = n => {
  const [k, a, b] = n.split(':'), W0 = 240, H0 = 150; let o = '';
  const sq = (x, y, w, h) => `<path d="M${x} ${y}h${w}v${h}h${-w}z"/>`;
  if (k === 'sz') { const [w, h] = { std: [30, 30], f120: [30, 60], slab: [60, 120] }[a], top = 135 - Math.floor(120 / h) * h; for (let x = 30; x + w <= 210; x += w) for (let y = top; y + h <= 135; y += h) o += sq(x, y, w, h) }
  if (k === 'pat') {
    if (a === 'straight') for (let x = 0; x < W0; x += 48) for (let y = -9; y < H0; y += 24) o += sq(x, y, 48, 24);
    if (a === 'offset') for (let y = -9, i = 0; y < H0; y += 24, i++) for (let x = -(i % 3) * 16; x < W0; x += 48) o += sq(x, y, 48, 24);
    if (a === 'diagonal') { for (let x = -120; x < 360; x += 34) for (let y = -120; y < 270; y += 34) o += sq(x, y, 34, 34); o = `<g transform="rotate(45 120 75)">${o}</g>` }
    if (a === 'herringbone') { for (let i = -14; i < 22; i++) for (let m = -8; m < 10; m++) { const x = i * 16 + m * 32, y = i * 16 - m * 32; if (x > -110 && x < 330 && y > -110 && y < 250) o += sq(x, y, 48, 16) + sq(x, y + 16, 16, 48) } o = `<g transform="rotate(-45 120 75)">${o}</g>` }
  }
  if (k === 'plan') {
    const z = ROOM[a].sz[b];
    if (a === 'stairs') { const c = z[0], w = 170 / c, h = 100 / c; let d = 'M35 125'; for (let i = 0; i < c; i++) d += `v${-h}h${w}`; o = `<path d="${d}V125z"/>` }
    else { const m = Math.max(...ROOM[a].sz.map(q => q[0])), u = 180 / m, w = z[0] * u, h = (z[1] || .6 * m / 3) * u; o = sq((W0 - w) / 2, (H0 - h) / 2, w, h).replace('<path', '<path class="s"') }
  }
  return `<svg class="dia" viewBox="0 0 ${W0} ${H0}" aria-hidden="true">${o}</svg>`;
};
const pic = (n, w = 480, h = 300) => n.includes(':') ? dia(n) : n[0] === 'l' && !calm && !navigator.connection?.saveData ? `<video muted loop playsinline autoplay poster="${C.img}${n}-400.webp" src="${C.img.replace('img/', 'live/')}${n.slice(2)}.mp4" width="${w}" height="${h}" aria-hidden="true"></video>` : `<img src="${C.img}${n}-400.webp" alt="" width="${w}" height="${h}">`;
const FMT = [['std', 60, 60], ['f120', 60, 120], ['slab', 120, 240], ['mosaic', 6, 6]];
const PAT = ['straight', 'offset', 'diagonal', 'herringbone'], FIM = { std: 'sz:std', f120: 'sz:f120', slab: 'sz:slab', mosaic: 'bath-terrazzo' };
let st;
// що можна додати: ключ, фото, скільки додає запилу, отворів, відкосів
const EXT = { sock: ['w-kitchen', 0, 3, 0], inst: ['bath-marble', 0, 3, 0], niche: ['bath-terrazzo', 3, 0, 0], hatch: ['bath-irpin', 0, 1, 0], cut: ['o-step-corner', 3, 0, 0], ep: ['o-marble-grout', 0, 0, 0], rev: ['mitre-sill', 0, 0, 5], warm: ['o-pool-heat', 0, 0, 0], light: ['stairs-koncha', 0, 0, 0] };
const EXR = { bath: ['sock', 'cut', 'inst', 'niche', 'hatch', 'ep'], kitchen: ['sock', 'rev', 'ep'], floor: ['warm', 'cut', 'ep'], stairs: ['light', 'ep'], outdoor: ['light', 'ep'], house: ['inst', 'niche', 'warm', 'rev', 'ep'] };
const BAS = { new: 'o-screed', old: 'kitchen-before', raw: 'o-pool-raw', dk: 'o-pool-laser' };
function applyEx() { const c = ROOM[st.room], z = typeof c.cut === 'function' ? c.cut(st) : c.cut; st.cut = z + sum1(1); st.holes = c.holes + sum1(2); st.rev = sum1(3); st.ep = st.ex.includes('ep') }
const sum1 = i => st.ex.reduce((a, k) => a + EXT[k][i], 0);
const seed = () => ({ ex: [], base: '', step: 1, room: '', fmt: 'f120', pat: 'straight', ep: false, mt: true, rev: 0 });
function pickRoom(r) { const c = ROOM[r]; c.f.forEach(([k, , , , d]) => { if (!(k in st) || st._r !== r) st[k] = d }); st.room = r; if (st._r !== r) st.ex = [...(c.on || [])]; st._r = r; applyEx() }
const area = () => Math.max(.1, ROOM[st.room].area(st));
const val = (o = {}) => ({ area: Math.round(area() * 10) / 10, format: st.fmt, pattern: st.pat, grout: st.ep ? 'epoxy' : 'cement', cut: st.cut || 0, holes: st.holes || 0, rev: st.rev || 0, mat: st.mt, ...o });
function seq() { const a = [1, 2, 3]; if (st.fmt !== 'mosaic') a.push(4); return a.concat(5, 6, 7, 8) }
const paid = () => store.get('pua-lead') === '1';
function drawWiz(box, dir = 1) {
  const s = seq(), pos = s.indexOf(st.step), T = W, n6 = s.length - 1;
  const card = (k, on, inner, cls = '') => `<button type="button" class="opt ${cls}" data-v="${k}" aria-pressed="${on}">${inner}</button>`;
  let b = '';
  if (st.step === 1) b = `<div class="opts pics">${Object.keys(ROOM).map(k => card(k, st.room === k, pic(ROOM[k].img) + `<b>${T[k]}</b>`)).join('')}</div>`;
  if (st.step === 2) {
    const c = ROOM[st.room], u = st.room === 'stairs' ? ' ' + T.stp : ' ' + T.m;
    b = (c.sz ? `<div class="opts szp">${c.sz.map((z, i) => `<button type="button" class="opt" data-size="${z}" aria-pressed="${near() === i}">${pic(`plan:${st.room}:${i}`)}<b>${T['S' + (i + 1)]}</b><small>${z.map(dec).join(' × ')}${u}</small></button>`).join('')}</div>` : `<div class="hs1">${pic('w-lounge')}<p>${T.hsn}</p></div>`)
      + `<div class="own opn"><b>${T.own}</b><div class="szs">${c.f.map(([k, a, z, p]) => `<label class="sz" for="w-${k}"><span>${T[k]}<output id="wo-${k}"></output></span><input id="w-${k}" data-s="${k}" type="range" min="${a}" max="${z}" step="${p}" value="${st[k]}"></label>`).join('')}</div></div>`;
  }
  if (st.step === 3) b = `<div class="opts fm">${FMT.filter(f => f[0] !== 'mosaic' || ['bath', 'kitchen'].includes(st.room)).map(([k]) => card(k, st.fmt === k, `${pic(FIM[k])}<b>${S.fm[k]}</b><small>${T['f_' + k]}</small>`)).join('')}</div>`;
  if (st.step === 4) b = `<div class="opts fm">${(st.fmt === 'slab' ? PAT.slice(0, 2) : PAT).map(k => card(k, st.pat === k, `${pic('pat:' + k)}<b>${S.pt[k]}</b><small>${T['p_' + k]}</small>`)).join('')}</div>`;
  const tiny = () => area() < C.minArea && st.room !== 'kitchen' && st.room !== 'stairs' ? `<p class="sml">${T.small}</p>` : '';
  const chips = () => `<div class="wch"><span>${pic(ROOM[st.room].sz ? `plan:${st.room}:${near()}` : 'w-lounge')}${T[st.room]}, ${dec(area())} ${S.sqm}</span><span>${pic(FIM[st.fmt])}${S.fm[st.fmt]}</span>${st.fmt === 'mosaic' ? '' : `<span>${pic('pat:' + st.pat)}${S.pt[st.pat]}</span>`}</div>`;
  if (st.step === 5) b = `<div class="opts pics exo">${EXR[st.room].map(k => `<button type="button" class="opt mul" data-ex="${k}" aria-pressed="${st.ex.includes(k)}">${pic(EXT[k][0])}<b>${T['x_' + k]}</b><i aria-hidden="true"></i></button>`).join('')}</div>`;
  if (st.step === 6) b = `<div class="opts fm bas6">${Object.keys(BAS).map(k => card(k, st.base === k, `${pic(BAS[k])}<b>${T['b_' + k]}</b>`)).join('')}</div>`;
  if (st.step === 7) b = `${tiny()}<div class="res"><div>${chips()}<div class="lck" aria-hidden="true"><b>88 888 ${S.uah}</b><small>${T.lk1}</small></div></div><div class="r2"></div></div>`;
  if (st.step === 8) {
    const v = val(), e = estimate(v), alt = ['std', 'f120', 'slab'].filter(k => k !== st.fmt);
    b = `${st.note ? `<p class="msg" role="status">${st.note}</p>` : ''}${tiny()}<div class="res"><div class="r1"><b class="tot" data-n="${e.total}">${fmt(e.total)} ${S.uah}</b>${chips()}<div class="seg">${[e.work, e.extra, e.mat].map(x => `<i style="width:${x / e.total * 100}%"></i>`).join('')}</div><ul>${[['w', e.work], ['x', e.extra], ['mm', e.mat]].map(([k, n]) => `<li><span>${T[k]}</span><b data-r="${k}">${fmt(n)} ${S.uah}</b></li>`).join('')}<li class="bu"><span>${T.buy}</span><b>${dec(Math.ceil(e.stock * 10) / 10)} ${S.sqm}</b></li></ul><a class="btn" href="${st.link || C.telegram}" target="_blank" rel="noopener">${C.static ? S.stb : T.tg} ${svg('next')}</a></div><div><p class="cmp">${T.cmp}</p><div class="alts">${alt.map(k => `<button type="button" data-alt="${k}">${pic(FIM[k])}<span>${S.fm[k]}${k === 'slab' && !['straight', 'offset'].includes(st.pat) ? ', ' + S.pt.straight.toLowerCase() : ''}<b>${fmt(estimate(val({ format: k, pattern: k === 'slab' && !['straight', 'offset'].includes(st.pat) ? 'straight' : st.pat })).total)} ${S.uah}</b></span></button>`).join('')}</div>
<details class="own"${st.det ? ' open' : ''}><summary>${T.det}</summary><div class="dts">${[['cut', 'm'], ['holes', 'pcs'], ['rev', 'm']].map(([k, u]) => `<div class="dt"><span>${T[k]}<small>${T[k + 's']}</small></span><div class="stp1"><button type="button" data-d="${k},-1" aria-label="−1 ${T[k]}">−</button><output id="w-${k}">${st[k] || 0} ${T[u]}</output><button type="button" data-d="${k},1" aria-label="+1 ${T[k]}">+</button></div></div>`).join('')}${[['ep', 'eps'], ['mt', 'mts']].map(([k, d]) => `<label class="dt tg1" for="w-${k}"><span>${T[k]}<small>${T[d]}</small></span><input type="checkbox" role="switch" id="w-${k}" data-t="${k}" ${st[k] ? 'checked' : ''}></label>`).join('')}</div></details></div></div>`;
  }
  const nav = st.step === 8 ? `<button type="button" class="btn ln" data-go="0">${T.again}</button>` : `${st.step > 1 ? `<button type="button" class="bk1" data-go="-1">${svg('back')}${T.back}</button>` : ''}${st.step > 1 && st.step < 7 && st.step !== 6 ? `<button type="button" class="btn" data-go="1">${T.next} ${svg('next')}</button>` : ''}`;
  box.innerHTML = `<div class="wt"><div class="wm"><div>${st.step < 8 ? `<small>${T.step} ${pos + 1} / ${n6}</small>` : ''}<h2 class="h3" tabindex="-1">${st.step === 2 && !ROOM[st.room].sz ? T.q2h : st.step === 8 && st.who ? esc(T.q8n.replace('{n}', st.who)) : T['q' + st.step]}</h2><p>${T['s' + st.step]}</p></div></div><ol class="wg">${s.slice(0, n6).map((x, i) => `<li class="${i <= pos ? 'on' : ''}"></li>`).join('')}</ol></div><div class="wb ${dir > 0 ? 'fw' : 'bk'}">${b}</div>${nav ? `<div class="wf">${nav}</div>` : ''}`;
  if (st.step === 1 && last() && paid()) { const p = document.createElement('button'); p.type = 'button'; p.className = 'prv'; p.dataset.prv = ''; p.textContent = T.prv; $('.wb', box).append(p) }
  if (st.step === 7) { const t = $('#tpl-q'); $('.r2', box).append(t.content.cloneNode(true)); $('#calc-data', box).value = JSON.stringify(val()); $('.nt', box).value = [T[st.room], st.ex.map(k => T['x_' + k]).join(', '), st.base ? T['b_' + st.base] : ''].filter(Boolean).join(' / '); loading(box); initForms(box); $('form', box).addEventListener('lead', e => { store.set('pua-lead', '1'); st.note = e.detail.text; st.link = e.detail.link; st.who = e.detail.name; st.step = 8; store.set('pua-last', JSON.stringify(st)); drawWiz(box); $('h2', box).focus({ preventScroll: true }); const d = box.closest('dialog'); if (!d) box.scrollIntoView({ block: 'start', behavior: 'instant' }) }) }
  if (st.step === 8 && !st.det) count($('.tot', box));
  if (st.step === 2) fresh(box);
}
const save = () => { if (st.step === 8) store.set('pua-last', JSON.stringify(st)) }, last = () => { try { return JSON.parse(store.get('pua-last')) } catch { return null } }, esc = s => s.replace(/[&<>"]/g, '');
function loading(box) {
  if (calm || st.ldd) return; st.ldd = 1; const r = $('.wb', box), o = document.createElement('div'); o.className = 'ldg'; o.innerHTML = `<b>${W.ld[0]}</b><i></i>`; r.append(o);
  [1, 2].forEach(i => setTimeout(() => { if (o.isConnected) $('b', o).textContent = W.ld[i] }, i * 650)); setTimeout(() => o.remove(), 2000);
}
function fresh(box) {
  $$('[data-s]', box).forEach(i => { const u = i.dataset.s === 'n' ? '' : i.dataset.s === 'A' ? ' ' + S.sqm : ' ' + W.m; $('#wo-' + i.dataset.s, box).textContent = dec(st[i.dataset.s]) + u; i.style.setProperty('--f', (i.value - i.min) / (i.max - i.min) * 100 + '%') });
  const a = $('#w-area', box); if (a) a.textContent = dec(area()) + ' ' + S.sqm;
}
function count(el) { if (calm) return; const n = +el.dataset.n, t0 = performance.now(); (function f(t) { const p = Math.min(1, (t - t0) / 900), q = 1 - (1 - p) ** 3; el.textContent = fmt(n * q) + ' ' + S.uah; if (p < 1) requestAnimationFrame(f) })(t0) }
function wizard(box) {
  const go = d => { if (d === 0) st = seed(); else { const s = seq(); st.step = s[Math.max(0, Math.min(s.length - 1, s.indexOf(st.step) + d))] } drawWiz(box, d || -1); $('h2', box).focus({ preventScroll: true }); const y = box.getBoundingClientRect().top; if (y < 60 && !box.closest('dialog')) box.scrollIntoView({ block: 'start' }); };
  box.onclick = e => {
    const o = e.target.closest('.opt[data-v]'), g = e.target.closest('[data-go]'), z = e.target.closest('[data-size]'), d = e.target.closest('[data-d]'), a = e.target.closest('[data-alt]');
    if (o) { const v = o.dataset.v; if (st.step === 1) pickRoom(v); if (st.step === 3) { st.fmt = v; if (v === 'mosaic' || (v === 'slab' && !['straight', 'offset'].includes(st.pat))) st.pat = 'straight' } if (st.step === 4) st.pat = v; if (st.step === 6) st.base = v; $$('.opt', box).forEach(x => x.setAttribute('aria-pressed', x === o)); setTimeout(() => go(1), calm ? 0 : 190) }
    if (g) go(+g.dataset.go);
    if (e.target.closest('[data-prv]')) { st = last(); drawWiz(box); return }
    const m = e.target.closest('[data-ex]'); if (m) { const k = m.dataset.ex; st.ex = st.ex.includes(k) ? st.ex.filter(x => x !== k) : [...st.ex, k]; applyEx(); m.setAttribute('aria-pressed', st.ex.includes(k)) }
    if (z) { const [l, w] = z.dataset.size.split(',').map(Number); st[key1()] = l; if (w) st.Wd = w; applyEx(); $$('[data-size]', box).forEach(x => x.setAttribute('aria-pressed', x === z)); fresh(box); setTimeout(() => go(1), calm ? 0 : 260) }
    if (d) { const [k, n] = d.dataset.d.split(','); st[k] = Math.max(0, Math.min(200, (st[k] || 0) + +n)); redraw(box); $(`[data-d="${d.dataset.d}"]`, box).focus({ preventScroll: true }) }
    if (a) { st.fmt = a.dataset.alt; if (st.fmt === 'slab' && !['straight', 'offset'].includes(st.pat)) st.pat = 'straight'; redraw(box); st.det = false }
  };
  box.oninput = e => { const s = e.target.dataset.s, t = e.target.dataset.t; if (s) { st[s] = +e.target.value; applyEx(); $$('[data-size]', box).forEach(x => x.setAttribute('aria-pressed', x.parentNode.children[near()] === x)); fresh(box) } if (t) { st[t] = e.target.checked; redraw(box); $('#w-' + t, box).focus({ preventScroll: true }) } };
  drawWiz(box);
}
function redraw(box) { const d = box.closest('dialog'), y = d ? $('.wb', box).scrollTop : scrollY; st.det = true; drawWiz(box); const w = $('.wb', box); w.style.animation = 'none'; if (d) w.scrollTop = y; else scrollTo({ top: y, behavior: 'instant' }); st.det = false; save() }
function openWiz(preset) {
  st = seed();
  if (preset) { const p = JSON.parse(preset); if (p.room) { pickRoom(p.room); Object.assign(st, p, { step: p.L || p.n || p.A ? 5 : 2 }); applyEx() } else { st.fmt = p.fmt; if (p.fmt === 'slab') st.pat = 'straight'; st.step = 1 } }
  $$('dialog[open]').forEach(d => d.close());
  closeHelp(); const inl = $('main .wiz');
  if (inl) { drawWiz(inl); inl.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); return }
  const d = $('#pop-wiz'); let b = $('.wiz', d); if (!b) { b = document.createElement('div'); b.className = 'wiz'; d.append(b); wizard(b) } else drawWiz(b); d.showModal();
}

/* ---------- попапи ---------- */
function pop(id, coupon) {
  closeHelp();
  $$('dialog[open]').forEach(d => d.close());
  const d = $('#pop-' + id); if (!d) return; d.showModal();
  if (id === 'form') { if (coupon) sess.set('pua-cpn', '1'); const c = sess.get('pua-cpn') === '1'; $('.cpn', d).hidden = !c; $('.nt', d).value = c ? 'Купон 1550 грн, великий формат' : ''; $('[name=name]', d).value ? $('[name=phone]', d).focus() : $('[name=name]', d).focus() }
}
document.addEventListener('click', e => {
  const t = e.target, b = t.closest('[data-b]'), w = t.closest('[data-wiz]'), p = t.closest('[data-pop]'), v = t.closest('[data-video]'), r = t.closest('[data-r]');
  if (w) { e.preventDefault(); e.stopImmediatePropagation(); openWiz(w.dataset.wiz); return }
  if (p) { pop(p.dataset.pop, 'coupon' in p.dataset) }
  const h = t.closest('.hbt,.hbu,[data-chat]'), q = t.closest('.hlp [data-q]'), m = t.closest('.mr');
  if (h) h.matches('.hbt') && !$('.hch').hidden ? closeHelp() : openHelp();
  if (t.closest('[data-hx]')) closeHelp();
  if (q) { say('me', q.textContent); q.closest('.act')?.remove(); reply(q.dataset.q) }
  if (m) { const c = m.previousElementSibling; c.classList.toggle('on'); m.classList.toggle('on') }
  if (v) { e.preventDefault(); const d = $('#pop-vid'); $('video', d)?.remove(); const x = document.createElement('video'); x.src = v.dataset.video; x.controls = x.autoplay = x.playsInline = true; d.append(x); d.onclose = () => x.remove(); d.showModal() }
  if (t.closest('dialog .x, .nah') || t.matches('dialog.pop')) t.closest('dialog').close();
    const st = t.closest('[data-st]'); if (st) { const q = $$(`button[data-b="${st.dataset.st}"]`), i = q.findIndex(x => x.getAttribute('aria-pressed') === 'true'); q[(i + +st.value + q.length) % q.length].click(); return }
    if (b) { const g = b.dataset.b; $$(`[data-b="${g}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); $$(`[data-p="${g}"]`).forEach(x => x.hidden = x.dataset.i !== b.value); place() }
  const o = $('.nav details[open]'); if (o && !o.contains(t)) o.open = false;
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const d = $('.nav details[open]'); if (d) d.open = false } });
const busy = () => $('dialog[open]') || !$('.hch').hidden || document.activeElement?.matches('input,select');
const born = performance.now() - (+sess.get('pua-t') || 0) * 1000;
function offer() {
  clearInterval(offT); offT = setInterval(() => {
    const t = (performance.now() - born) / 1000; sess.set('pua-t', Math.round(t)); if (paid() || busy() || document.hidden) return;
    const w = $('main .wiz'), r = w && w.getBoundingClientRect(); if (r && r.top < innerHeight * .7 && r.bottom > innerHeight * .3) return;
    if (t > 45 && !sess.get('pua-off5')) { sess.set('pua-off5', '1'); pop('off') }
  }, 3000);
}
/* ---------- помічник: сценарій без сервера ---------- */
const KEY = [['small', /дріб|мелк|одн[уа] плит|кілька плит|пару плит|замін|small|repair/i], ['book', /замір|замер|запис|передзв|перезв|подзв|позвон|visit|book|call|measure/i], ['price', /цін|цен|кошт|стои|стоим|прайс|скільки за|сколько за|знижк|скидк|price|cost|how much|discount/i], ['time', /термін|строк|срок|довго|долго|трива|длит|днів|дней|коли|когда|time|long|when/i], ['warr', /гарант|договір|договор|guarant|contract/i], ['grout', /затир|епокс|эпокс|шов|шви|швы|grout/i], ['base', /основ|стяж|рівн|ровн|гідро|гидро|screed|base|level/i], ['size', /формат|розмір|размер|яку плит|какую плит|60|120|size|tile/i], ['where', /район|місто|город|київ|киев|дніпр|днепр|област|where|city|area/i]];
const say = (who, html) => { const l = $('.hcl'), p = document.createElement('div'); p.className = who; if (typeof html === 'string') p.textContent = html; else p.append(html); l.append(p); l.scrollTop = l.scrollHeight; return p };
function reply(k) {
  const T = S.cw, w = say('us typ', ''); w.innerHTML = '<i></i><i></i><i></i>';
  setTimeout(() => {
    w.remove(); say('us', T[k] || T.none);
    if (k === 'book' || k === 'none') { const f = $('#tpl-c').content.cloneNode(true), b = say('us frm', f); initForms(b) }
    else { const d = document.createElement('div'); d.className = 'act'; d.innerHTML = `<button type="button" data-wiz>${T.go}</button><button type="button" data-q="book">${T.goz}</button>`; $('.hcl').append(d); $('.hcl').scrollTop = 1e5 }
  }, calm ? 0 : 650);
}
function closeHelp() { const h = $('.hch'); if (h) { h.hidden = true; $('.hbt').setAttribute('aria-expanded', false) } }
function openHelp() { $$('dialog[open]').forEach(d => d.close()); $('.hbu').hidden = true; $('.hch').hidden = false; $('.hbt').setAttribute('aria-expanded', true); if (!$('.hcl').children.length) say('us', S.cw.hi); if (matchMedia('(min-width:700px)').matches) $('.hci input').focus() }
function bubble(k) { return; const b = $('.hbu'); if (!b || !$('.hch').hidden || sess.get('pua-b-' + k) || $('dialog[open]')) return; sess.set('pua-b-' + k, '1'); b.textContent = S.cw[k]; b.hidden = false; clearTimeout(tipT); tipT = setTimeout(() => b.hidden = true, 7000) }

/* ---------- форми ---------- */
const mask = v => { if (/^\s*(\+?3?8?0?|\+(?!3)\d.*)$/.test(v)) return v; const d = v.replace(/\D/g, '').replace(/^(380|80|0)/, '').replace(/^0+/, '').slice(0, 9); return '+38 (0' + d.slice(0, 2) + (d.length >= 2 ? ') ' : '') + d.slice(2, 5) + (d.length > 5 ? '-' + d.slice(5, 7) : '') + (d.length > 7 ? '-' + d.slice(7) : '') };
const digits = v => v.replace(/\D/g, '').length;
function initForms(root = document) {
  let me = {}; try { me = JSON.parse(store.get('pua-me')) || {} } catch {}
  $$('form.lf', root).forEach(f => {
    const born = Date.now(), ph = f.phone; if (me.name) { f.name.value ||= me.name } if (me.phone) ph.value = me.phone;
    ph.onfocus = () => { if (!ph.value) ph.value = '+38 (0' }; ph.onblur = () => { if (digits(ph.value) < 4) ph.value = '' };
    ph.oninput = e => { if (e.inputType === 'deleteContentBackward' || e.inputType === 'deleteContentForward') return; ph.value = mask(ph.value); $('.err', f).textContent = '' };
    ph.onchange = () => { ph.value = mask(ph.value) };
    f.onsubmit = async e => {
      e.preventDefault();
      const err = $('.err', f), msg = $('.msg', f), btn = $('button.btn', f), nm = f.elements.name; err.textContent = '';
      if (!nm.value.trim()) { nm.focus(); f.classList.add('bad'); return }
      if (digits(ph.value) < 11) { err.textContent = S.ephone; ph.focus(); return }
      f.age.value = Date.now() - born; store.set('pua-me', JSON.stringify({ name: nm.value.trim(), phone: ph.value }));
      const calc = f.calc && f.closest('.wiz'), end = (text, link) => { if (calc) return f.dispatchEvent(new CustomEvent('lead', { detail: { text, link, name: nm.value.trim().split(/\s+/)[0].slice(0, 24) } })); store.set('pua-lead', '1'); msg.textContent = text + ' '; const l = document.createElement('a'); l.href = link || C.telegram; l.textContent = C.static ? S.stb : S.totg; if (C.static) l.className = 'btn'; l.target = '_blank'; l.rel = 'noopener'; msg.append(l); f.classList.add('ok'); msg.focus() };
      if (C.preview) return end(calc ? S.democ : S.demo);
      if (C.static) { const v = f.calc?.value ? JSON.parse(f.calc.value) : null, t = [S.stm, nm.value.trim() + ', ' + ph.value, f.note.value, v && `${dec(v.area)} ${S.sqm}, ${S.fm[v.format]}, ${S.pt[v.pattern]}: ${fmt(estimate(v).total)} ${S.uah}`].filter(Boolean).join('\n'); return end(S.stg, C.telegram + '?text=' + encodeURIComponent(t)) }
      btn.disabled = true;
      try { const r = await fetch(C.api, { method: 'POST', body: new FormData(f) }), j = await r.json(); if (!j.ok) throw 0; end(S.ok, j.telegram); if (window.gtag) gtag('event', 'generate_lead') } catch { err.textContent = S.fail + ' ' + C.phone }
      btn.disabled = false;
    };
    if (window.turnstile && started) $$('.cf-turnstile', f).forEach(x => turnstile.render(x));
  });
}
/* ---------- самі рухаються: вкладки, картки, підказки біля точок ---------- */
let ios = [];
const seen = (el, f, o = { threshold: .3 }) => { const x = new IntersectionObserver(l => f(l.at(-1).isIntersecting), o); x.observe(el); ios.push(x) };
function place() {
  $$('[data-at]').forEach(c => {
    if (c.hidden) return; const box = c.offsetParent; if (!box || !box.clientWidth) return;
    const [x, y] = c.dataset.at.split(',').map(Number), W1 = box.clientWidth, H1 = box.clientHeight, w = c.offsetWidth, h = c.offsetHeight, px = x / 100 * W1, py = y / 100 * H1, g = 30;
    let l = px + g, t = py - h / 2; if (l + w > W1 - 8) l = px - g - w;
    if (l < 8) { l = Math.max(8, Math.min(W1 - w - 8, px - w / 2)); t = py - h - g > 4 ? py - h - g : py + g }
    c.style.left = l + 'px'; c.style.top = Math.max(8, Math.min(H1 - h - 8, t)) + 'px';
  });
}
function autos() {
  const calm = true; // спокійний сайт: вкладки й каруселі не крутяться самі
  ios.forEach(x => x.disconnect()); ios = [];
  $$('[data-auto]').forEach(el => {
    const g = el.dataset.auto, ms = +el.dataset.ms, b = $$(`button[data-b="${g}"]`, el); let on = false, hold = 0;
    if (b.length < 2 || calm && (g !== 'hr' || matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
    seen(el, v => { on = v; el.classList.toggle('run', v) }); el.style.setProperty('--ms', ms + 'ms');
    el.addEventListener('pointerdown', () => hold = Date.now() + 15000); el.addEventListener('focusin', () => hold = Date.now() + 15000); el.addEventListener('input', () => hold = Date.now() + 15000);
    every(() => { if (!on || Date.now() < hold || el.matches(':hover') && g !== 'hr' || $('dialog[open]') || document.hidden) return; const i = b.findIndex(x => x.getAttribute('aria-pressed') === 'true'), n = (i + 1) % b.length; $$(`[data-b="${g}"]`).forEach(x => x.setAttribute('aria-pressed', x === b[n])); $$(`[data-p="${g}"]`).forEach(x => x.hidden = x.dataset.i !== b[n].value); place(); keep(b[n]) }, ms);
  });
  reelsUi(); swipes(); dust();
  $$('[data-car]').forEach(c => {
    let on = false, hold = 0; const step = () => (c.children[1]?.offsetLeft - c.children[0]?.offsetLeft) || c.clientWidth, mv = d => { const end = c.scrollLeft + c.clientWidth >= c.scrollWidth - 8; c.scrollTo({ left: d > 0 && end ? 0 : d < 0 && c.scrollLeft < 8 ? c.scrollWidth : c.scrollLeft + d * step(), behavior: calm ? 'auto' : 'smooth' }) };
    const a = $('.arr', c.closest('section')); if (a) $$('button', a).forEach((x, i) => x.onclick = () => { hold = Date.now() + 15000; mv(i ? 1 : -1) });
    if (calm) return; seen(c, v => on = v); c.addEventListener('pointerdown', () => hold = Date.now() + 12000); c.addEventListener('wheel', () => hold = Date.now() + 8000, { passive: true });
    every(() => { if (on && Date.now() > hold && !c.matches(':hover,:focus-within') && !$('dialog[open]')) mv(1) }, +c.dataset.car);
  });
}
const keep = x => { const r = x.parentElement; if (r.scrollWidth > r.clientWidth + 4) r.scrollTo({ left: x.offsetLeft - r.clientWidth / 2 + x.offsetWidth / 2, behavior: 'smooth' }) };
/* ---------- рілси й фото ---------- */
let mus = false, lastReel = null;
function reelsUi() {
  if (!calm && !navigator.connection?.saveData) $$('video[data-live]').forEach(v => seen(v, on => { if (on) { v.muted = true; if (!v.src) v.src = v.dataset.live; v.play().catch(() => 0) } else v.pause() }, { threshold: .15 }));
  // прев'ю без звуку, лише поки картку видно
  if (!calm && !navigator.connection?.saveData) $$('.rl').forEach(c => seen(c, v => {
    let m = $('video', c);
    if (v && !m) { m = document.createElement('video'); m.muted = m.loop = m.playsInline = true; m.setAttribute('playsinline', ''); m.preload = 'metadata'; m.src = c.dataset.v; m.style.opacity = 0; m.onplaying = () => { m.style.opacity = 1; c.classList.add('on') }; $('img', c).after(m) }
    if (m) v && !$('dialog[open]') ? m.play().catch(() => 0) : m.pause();
  }, { threshold: .6 }));
}
function openReel(btn) {
  const d = $('#pop-reel'), box = $('.rvs', d), cs = [...btn.closest('.car').children], tpl = $('#tpl-reel'); if ('voice' in btn.dataset) mus = true; $$('.rl video').forEach(v => v.pause()); lastReel = btn; box.innerHTML = '';
  cs.forEach(c => {
    const n = tpl.content.firstElementChild.cloneNode(true), v = $('video', n); v.poster = $('img', c).src; v.dataset.src = c.dataset.v; if (c.dataset.sub) { const k = document.createElement('track'), u = $('.sub1', n); k.kind = 'captions'; k.src = c.dataset.sub; k.default = true; v.append(k); k.track.mode = 'hidden'; k.track.oncuechange = () => { const q = k.track.activeCues?.[0]; u.textContent = q ? q.text : ''; u.hidden = !q } } $('.rvb b', n).textContent = $('b', c).textContent;
    const l = $('.pl', n); c.dataset.ln ? l.href = c.dataset.ln : l.remove();
    v.ontimeupdate = () => $('.pg b', n).style.transform = `scaleX(${v.currentTime / v.duration || 0})`;
    v.onclick = () => { v.paused ? v.play() : v.pause(); n.classList.toggle('pau', v.paused) };
    $('.snd1', n).onclick = () => { mus = !mus; d.classList.toggle('mus', mus); $$('video', box).forEach(x => x.muted = !mus); $$('.snd1', box).forEach(x => x.setAttribute('aria-pressed', mus)); if (v.paused) { v.play(); n.classList.remove('pau') } };
    $('.snd1', n).setAttribute('aria-label', $('.snd1 span', n).textContent); $('.snd1', n).setAttribute('aria-pressed', mus); box.append(n);
  });
  d.classList.toggle('mus', mus); d.showModal();
  const list = [...box.children], load = n => { const v = n && $('video', n); if (v && !v.src) { v.src = v.dataset.src; v.preload = 'auto' } };
  const o = new IntersectionObserver(l => l.forEach(e => { const v = $('video', e.target); if (e.isIntersecting) { load(e.target); load(e.target.nextElementSibling); v.muted = !mus; e.target.classList.remove('pau'); v.play().catch(() => { v.muted = true; v.play().catch(() => e.target.classList.add('pau')) }) } else { v.pause(); if (v.src) v.currentTime = 0 } }), { root: box, threshold: .6 });
  box.scrollTop = list[+cs.indexOf(btn)].offsetTop; list.forEach(x => o.observe(x));
  const mv = k => box.scrollBy({ top: k * box.clientHeight, behavior: calm ? 'auto' : 'smooth' });
  $$('[data-rd]', d).forEach(b => b.onclick = () => mv(+b.dataset.rd));
  d.onkeydown = e => { const k = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); mv(k) } };
  d.onclose = () => { o.disconnect(); box.innerHTML = ''; if (lastReel?.isConnected) lastReel.focus({ preventScroll: true }) };
}
function openShot(btn) {
  const d = $('#pop-lb'), box = $('.lbs', d), cs = $$('[data-lb]', btn.closest('[data-lbs]')); box.innerHTML = '';
  cs.forEach(c => { const n = document.createElement('div'), i = new Image; i.loading = 'lazy'; i.decoding = 'async'; i.alt = c.dataset.c; i.src = c.dataset.lb; if (c.dataset.lv) { const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('playsinline', ''); v.poster = c.dataset.lb; v.preload = 'none'; v.dataset.s = c.dataset.lv; n.append(v) } else n.append(i); box.append(n) });
  const cap = () => { const n = Math.round(box.scrollLeft / box.clientWidth), c = cs[n]; $$('video', box).forEach(v => { const on = v.parentElement === box.children[n]; if (on) { if (!v.src) v.src = v.dataset.s; v.play().catch(() => 0) } else v.pause() }); if (c) $('.lbc', d).innerHTML = `<b>${n + 1} / ${cs.length}</b>` + c.dataset.c.replace(/</g, '&lt;') };
  d.showModal(); box.scrollLeft = cs.indexOf(btn) * box.clientWidth; cap(); box.onscroll = cap;
  const mv = k => box.scrollBy({ left: k * box.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  $$('[data-ld]', d).forEach(b => b.onclick = () => mv(+b.dataset.ld));
  d.onkeydown = e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); mv(k) } };
  d.onclose = () => { box.innerHTML = ''; btn.focus({ preventScroll: true }) };
}
document.addEventListener('click', e => { const r = e.target.closest('.rl'), l = e.target.closest('button[data-lb]'); if (r) openReel(r); if (l) openShot(l) });

/* ---------- живі деталі сторінок ---------- */
let timers = [];
const every = (f, ms) => { timers.push(setInterval(f, ms)) };
function extras() {
  timers.forEach(clearInterval); timers = [];
  // скільки плитки купити
  $$('[data-qty]').forEach(b => { const i = $('input', b), f = () => { const a = +i.value; $('output', b).textContent = a + ' ' + S.sqm; i.style.setProperty('--f', (a - i.min) / (i.max - i.min) * 100 + '%'); $$('[data-q]', b).forEach(x => { const [w, h] = x.dataset.q.split('x'); x.textContent = Math.ceil(a * 1.1 / (w * h / 1e4)) }) }; i.oninput = f; f() });
  // колір затирки
  $$('.sws button').forEach(x => x.onclick = () => { x.closest('section').style.setProperty('--g', x.dataset.g); $$('.sws button').forEach(y => y.setAttribute('aria-pressed', y === x)) });
  mosaic(); chat(); autos(); place(); [600, 1800].forEach(m => setTimeout(place, m));
  ['services', 'map', 'how', 'calc-home'].forEach(id => { const e = $('#' + id); if (e) seen(e, v => { if (v) bubble('b_' + id.replace('calc-home', 'calc')) }, { rootMargin: '-40% 0px -40% 0px' }) });
  const big = new Set(); $$('.hero, .tks, .fqs, .lst, .vst, .h-van, .crw, .h-con, .h-srv').forEach(e => { const x = new IntersectionObserver(l => { l.forEach(q => big[q.isIntersecting ? 'add' : 'delete'](e)); document.body.classList.toggle('bigm', big.size > 0) }, { rootMargin: '-30% 0px -30% 0px' }); x.observe(e); ios.push(x) });
  if (!sess.get('pua-b-b0')) setTimeout(() => bubble('b0'), 5000);
  $$('.zig li').forEach(l => seen(l, v => v && l.classList.add('on'), { threshold: .35 }));
}
function mosaic() {
  const c = $('#mz'); if (!c) return;
  const P = [['#2f7f92', '#4f9fae', '#77b9c2', '#9fd0d6', '#d9ecec', '#1f5f73'], ['#8a5a35', '#b98955', '#e0c79c', '#f0e4cc', '#5b3a22', '#cfa873'], ['#1d2b52', '#33467a', '#6b7cab', '#b9c3dc', '#e9edf6', '#0f1936']];
  const g = c.getContext('2d'), S1 = 30, W1 = c.width / S1, H1 = Math.floor(c.height / S1); let p = 0;
  const rnd = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.7) * 43758.5453; return v - Math.floor(v) }, sh = {};
  const cell = (x, y) => { const k = sh[x + ',' + y] || 0, q = P[p], r = rnd(x, y, k); g.fillStyle = '#eceae5'; g.fillRect(x * S1, y * S1, S1, S1); g.fillStyle = q[Math.floor((r * .55 + .45 * (Math.sin(x * .28 + y * .19) * .5 + .5)) * q.length) % q.length]; g.beginPath(); g.roundRect(x * S1 + 1.5, y * S1 + 1.5, S1 - 3, S1 - 3, 3); g.fill(); g.fillStyle = `rgba(255,255,255,${.05 + rnd(y, x, k) * .2})`; g.beginPath(); g.moveTo(x * S1 + 2, y * S1 + 2); g.lineTo(x * S1 + S1 - 3, y * S1 + 2); g.lineTo(x * S1 + 2, y * S1 + S1 - 3); g.fill() };
  const all = () => { for (let y = 0; y < H1 + 1; y++) for (let x = 0; x < W1; x++) cell(x, y) }; all();
  let lk = ''; c.onpointermove = c.onpointerdown = e => { const b = c.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * W1), y = Math.floor((e.clientY - b.top) / b.height * c.height / S1), k = x + ',' + y; if (k === lk) return; lk = k; sh[k] = (sh[k] || 0) + 1; cell(x, y) };
  $$('[data-mz]').forEach(b => b.onclick = () => { p = +b.dataset.mz; $$('[data-mz]').forEach(z => z.setAttribute('aria-pressed', z === b)); all() });
}
function chat() {
  const b = $('#tgc'); if (!b || calm) return;
  const m = [...b.children]; let run = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const play = async id => {
    m.forEach(x => x.classList.add('off')); b.scrollTop = 0;
    for (const x of m) {
      if (id !== run || !b.isConnected) return;
      if (x.className.startsWith('us')) { const t = document.createElement('p'); t.className = 'us typ'; t.innerHTML = '<i></i><i></i><i></i>'; x.before(t); b.scrollTop = b.scrollHeight; await wait(900); t.remove(); if (id !== run) return }
      x.classList.remove('off'); b.scrollTop = b.scrollHeight; if (x.dataset.s) $$('.stl li').forEach(l => l.classList.toggle('on', l.dataset.st === x.dataset.s)); await wait(x.className.startsWith('sy') ? 900 : 1300);
    }
    await wait(5000); if (id === run && b.isConnected) play(id);
  };
  new IntersectionObserver(l => { const on = l[0].isIntersecting; if (on && b.dataset.on !== '1') { b.dataset.on = '1'; play(++run) } else if (!on) { b.dataset.on = '0'; run++; m.forEach(x => x.classList.remove('off')); $$('.typ', b).forEach(x => x.remove()) } }, { threshold: .15 }).observe(b);
}
let io;
function initUi() {
  const n = $('.nav'), b = $('.burger');
  b.onclick = () => { const on = n.classList.toggle('on'); b.setAttribute('aria-expanded', on) };
  $$('.ba:not(.one)').forEach(x => $('input', x).addEventListener('input', e => x.style.setProperty('--x', e.target.value + '%')));
  $$('[data-f]').forEach(x => x.onclick = () => { $$('[data-f]').forEach(y => y.setAttribute('aria-pressed', y === x)); $$('main .pjs [data-t]').forEach(g => g.hidden = x.dataset.f !== 'all' && g.dataset.t !== x.dataset.f) });
  extras();
  $$('.ck-open').forEach(x => x.onclick = () => $('.ck-bar').hidden = false);
  $$('.ck-bar button').forEach(x => x.onclick = () => { store.set('pua-cookies', x.value); $('.ck-bar').hidden = true; if (x.value === 'all') analytics() });
  const c = store.get('pua-cookies'); $('.ck-bar').hidden = !!c; if (c === 'all') analytics();
  const w = $('main .wiz'); if (w) wizard(w);
  $('.hci').onsubmit = e => { e.preventDefault(); const i = $('.hci input'), v = i.value.trim(); if (!v) return; say('me', v); i.value = ''; if (digits(v) >= 9) return reply('book'); reply((KEY.find(k => k[1].test(v)) || ['none'])[0]) };
  /* на телефоні ховаємо нижню панель, поки людина рахує або заповнює форму */
  io && io.disconnect(); const seen = new Set(); io = new IntersectionObserver(l => { l.forEach(x => seen[x.isIntersecting ? 'add' : 'delete'](x.target)); document.body.classList.toggle('inw', seen.size > 0) }, { rootMargin: '-45% 0px -30% 0px' });
  document.body.classList.remove('inw'); $$('main .wiz, main .fc').forEach(x => io.observe(x));
  const pr = $('.rdg'); onscroll = pr ? () => pr.style.setProperty('--p', scrollY / (document.body.scrollHeight - innerHeight)) : null;
}
function analytics() {
  if (!C.ga4 || C.preview || window.gtag) return;
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + C.ga4; document.head.append(s);
  window.dataLayer = []; window.gtag = function () { dataLayer.push(arguments) }; gtag('js', new Date()); gtag('config', C.ga4);
}
function init() {
  S = JSON.parse($('#strings').textContent); W = S.W;
  st = seed();
  initUi(); initForms(); offer(); started = 1;
}
addEventListener('resize', place);
init();

// Лише для перегляду в Claude: сторінки підвантажуються без переходу. На живому сайті це звичайні посилання.
if (C.preview) {
  const cache = {}; let cur = '';
  const go = async (file, push) => {
    const key = file.replace('.html', ''), l = key.slice(0, 2);
    cache[l] ??= await (await fetch('pages/' + l + '.json')).json();
    const html = cache[l][key]; if (!html) return;
    const d = new DOMParser().parseFromString(html, 'text/html');
    document.title = d.title; document.documentElement.lang = l;
    ['header', 'main', 'footer', '.dock', '#strings', '.ck-bar'].forEach(s => $(s).replaceWith(document.adoptNode($(s, d))));
    init(); scrollTo({ top: 0, behavior: 'instant' }); if (push) location.hash = key;
  };
  const file = () => (/^#(uk|ru|en)-[a-z-]+$/.test(location.hash) ? location.hash.slice(1) : 'uk-home') + '.html';
  document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || 'wiz' in a.dataset) return; const h = a.getAttribute('href'); if (/^[\w-]+\.html$/.test(h)) { e.preventDefault(); e.stopImmediatePropagation(); cur = h; go(h, true) } }, true);
  addEventListener('hashchange', () => { if (/^#(uk|ru|en)-/.test(location.hash) && file() !== cur) { cur = file(); go(cur) } });
  if (/^#(uk|ru|en)-/.test(location.hash)) { cur = file(); go(cur) }
}
// картки, що гортаються пальцем, з крапками; перший екран теж слухає свайп
function swipes() {
  $$('[data-sw]').forEach(c => {
    const d = [...c.nextElementSibling.children], up = () => { const l = c.getBoundingClientRect().left; let n = 0, m = 1e9; [...c.children].forEach((x, i) => { const v = Math.abs(x.getBoundingClientRect().left - l - 18); if (v < m) { m = v; n = i } }); if (c.scrollLeft + c.clientWidth >= c.scrollWidth - 4) n = d.length - 1; d.forEach((x, i) => x.classList.toggle('on', i === n)) };
    c.addEventListener('scroll', up, { passive: true }); up();
  });
  const h = $('.hero[data-auto]'); if (!h) return; let x0 = null, y0 = 0;
  h.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, { passive: true });
  h.addEventListener('touchend', e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0; if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(t.clientY - y0)) { const b = $$('.qk button', h), i = b.findIndex(z => z.getAttribute('aria-pressed') === 'true'); b[(i + (dx < 0 ? 1 : -1) + b.length) % b.length].click() } x0 = null }, { passive: true });
}
// золотий пил на першому екрані; спить, коли екран не видно
function dust() {
  const c = $('canvas.dust'); if (!c || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const g = c.getContext('2d'), k = Math.min(2, devicePixelRatio || 1); let w, h, on = false, raf = 0;
  const size = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * k; c.height = h * k; g.setTransform(k, 0, 0, k, 0, 0) }; size(); addEventListener('resize', size);
  const p = Array.from({ length: innerWidth < 700 ? 34 : 70 }, () => ({ x: Math.random(), y: Math.random(), r: .5 + Math.random() * 1.5, v: .00012 + Math.random() * .0003, f: Math.random() * 6.3, s: .0008 + Math.random() * .0018 }));
  const draw = t => {
    if (!on || !c.isConnected) { raf = 0; return } g.clearRect(0, 0, w, h);
    p.forEach(q => { q.y -= q.v; if (q.y < -.02) { q.y = 1.02; q.x = Math.random() } const a = Math.pow(.5 + .5 * Math.sin(t * q.s + q.f), 3), x = (q.x + Math.sin(t * .0002 + q.f) * .012) * w, y = q.y * h; g.globalAlpha = a * .85; g.fillStyle = '#ffe3a0'; g.beginPath(); g.arc(x, y, q.r, 0, 6.3); g.fill(); if (a > .8 && q.r > 1.3) { const z = q.r * 5 * a; g.fillRect(x - z, y - .3, z * 2, .6); g.fillRect(x - .3, y - z, .6, z * 2) } });
    raf = requestAnimationFrame(draw);
  };
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on && !raf) raf = requestAnimationFrame(draw) }).observe(c);
}
}
