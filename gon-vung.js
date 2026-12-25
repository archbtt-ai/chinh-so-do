'use strict';
/* Vẽ vùng trong chế độ Gọn: chạm trong ô, nắn nét vẽ tay, chấm điểm có kính lúp, gộp và khoét vùng, sửa điểm bằng ngón.
   Mọi cửa vào đều hỏi gonOn(); máy tính không chạy nhánh nào ở đây. */
let gvTho = null, gvPhep = '', gvDich = null, gvHen = 0, gvKq = null, gvCach = '';
const gvPx = v => v / view.z, gvCham = () => gonOn() && gonV && tool === 'line';
const gvKin = o => !!(o && o.t === 'path' && !o.kt && !o.hatch && o.subs.length && o.subs.every(s => s.c) && !coVung(o));

/* ---------- 1. chạm trong ô ---------- */
/* loang trên ảnh nhỏ: biết ngay ô quanh p có kín không, trải tới đâu, nét nào chạm mép ô. day = bề dày nét khi loang (bù khe hở) */
let gvAnh = null;
function gvLoang(p, r, S, day) {
  const k = S / Math.max(r[2] - r[0], r[3] - r[1]), W = Math.max(8, Math.ceil((r[2] - r[0]) * k)), H = Math.max(8, Math.ceil((r[3] - r[1]) * k)), cv = gvAnh || (gvAnh = document.createElement('canvas')); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true });
  c.setTransform(k, 0, 0, k, -r[0] * k, -r[1] * k); c.strokeStyle = '#000'; c.lineWidth = Math.max(1.6 / k, day); c.lineCap = 'round'; for (const o of doc.objects) { if (!gvXet(o, r)) continue; c.stroke(new Path2D(dOf(o.subs))) }
  const D = c.getImageData(0, 0, W, H).data, V = new Uint8Array(W * H), G = new Uint8Array(W * H), chan = i => D[i * 4 + 3] > 70; let x = Math.floor((p[0] - r[0]) * k), y = Math.floor((p[1] - r[1]) * k), i0 = -1; for (let d = 0; d < 5 && i0 < 0; d++) for (let v = -d; v <= d && i0 < 0; v++) for (let u = -d; u <= d; u++) { const X = x + u, Y = y + v; if (X > 0 && Y > 0 && X < W - 1 && Y < H - 1 && !chan(Y * W + X)) { i0 = Y * W + X; break } } if (i0 < 0) return null;
  const b = Math.ceil(c.lineWidth * k / 2) + 2, Q = [i0]; let x0 = W, x1 = 0, y0 = H, y1 = 0; V[i0] = 1; while (Q.length) { const i = Q.pop(), X = i % W, Y = (i - X) / W; if (X < 1 || Y < 1 || X > W - 2 || Y > H - 2) return null; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; for (const n of [i - 1, i + 1, i - W, i + W]) { if (V[n]) continue; if (!chan(n)) { V[n] = 1; Q.push(n); continue } if (G[n] === 2) continue; const a = n % W, e = (n - a) / W; for (let v = Math.max(0, e - b); v <= Math.min(H - 1, e + b); v++) for (let u = Math.max(0, a - b); u <= Math.min(W - 1, a + b); u++) if (!G[v * W + u]) G[v * W + u] = 1; G[n] = 2 } }
  const m = (b + 2) / k, K = [r[0] + x0 / k - m, r[1] + y0 / k - m, r[0] + (x1 + 1) / k + m, r[1] + (y1 + 1) / k + m];
  return { r: K, cham(a, b) { let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1]; for (const [d, u, v] of [[dx, K[0] - a[0], K[2] - a[0]], [dy, K[1] - a[1], K[3] - a[1]]]) { if (Math.abs(d) < 1e-9) { if (u > 0 || v < 0) return false; continue } const f = u / d, g = v / d; t0 = Math.max(t0, Math.min(f, g)); t1 = Math.min(t1, Math.max(f, g)) } if (t0 > t1) return false; const n = Math.ceil(Math.hypot(dx, dy) * (t1 - t0) * k / 1.5) + 1; for (let q = 0; q <= n; q++) { const t = t0 + (t1 - t0) * q / n, X = Math.floor((a[0] + dx * t - r[0]) * k), Y = Math.floor((a[1] + dy * t - r[1]) * k); if (X >= 0 && Y >= 0 && X < W && Y < H && G[Y * W + X]) return true } return false } }
}
const gvXet = (o, r) => { if (o.t !== 'path' || phu(o) || o.an || !lVis(layerOf(o.layer))) return false; const b = bboxOf2(o); return b[0] <= r[2] && b[2] >= r[0] && b[1] <= r[3] && b[3] >= r[1] };
/* biên chính xác: chỉ các khúc nét chạm mép ô, nở thành dải mỏng, hợp lại, lấy lỗ nhỏ nhất chứa p */
function gvDo(p, M, khe) {
  const L = [], dau = [], J = C2.JoinType, E = C2.EndType, r = M.r;
  for (const o of doc.objects) if (gvXet(o, r)) for (const s of o.subs) { const f = flat(s, 12).filter((q, i, a) => !i || dist(q, a[i - 1]) > 1e-4); if (f.length < 2) continue; const kin = !!s.c && f.length > 2; if (kin && dist(f[0], f[f.length - 1]) > 1e-4) f.push(f[0]); let c = null; for (let i = 1; i < f.length; i++) { if (!M.cham(f[i - 1], f[i])) { c = null; continue } if (!c) { L.push(c = [f[i - 1]]); if (!kin && i === 1) dau.push([f[0], c, 1]) } c.push(f[i]); if (!kin && i === f.length - 1) dau.push([f[i], c, c.length - 1]) } }
  if (!L.length) return null; const cau = []; if (khe) for (const [q, cua, vt] of dau) { let m = null; for (const c of L) for (let i = 1; i < c.length; i++) { if (c === cua && i === vt) continue; const a = c[i - 1], b = c[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), z = [a[0] + dx * t, a[1] + dy * t], d = dist(z, q); if (d <= khe && (!m || d < m.d)) m = { d, z } } if (m && m.d > C2E) cau.push([q, m.z]) }
  const T = new C2.PolyTreeD(); C2.booleanOpDWithPolyTree(C2.ClipType.Union, C2.inflatePathsD(L.concat(cau).map(c2D), C2E, J.Miter, E.Square, 4, C2P), null, T, C2.FillRule.NonZero, C2P);
  const P0 = { x: p[0], y: p[1] }; let nut = null; const tim = n => { for (let i = 0; i < n.count; i++) { const c = n.child(i); if (c.poly && C2.pointInPolygonD(P0, c.poly, C2P) === C2.PointInPolygonResult.IsInside) { nut = c; tim(c); return } } }; tim(T); if (!nut || !nut.isHole) return null;
  const no = (Q, d) => C2.simplifyPathsD(C2.inflatePathsD([Q], d, J.Miter, E.Polygon, 20, C2P), C2E / 2, true).filter(z => z.length > 2 && Math.abs(C2.areaD(z)) > .01).map(z => z.map(q => [Math.round(q.x * 100) / 100, Math.round(q.y * 100) / 100])), loop = no(nut.poly, C2E * 1.05).sort((a, b) => Math.abs(c2Dt(b)) - Math.abs(c2Dt(a)))[0]; if (!loop) return null;
  const dao = []; for (let i = 0; i < nut.count; i++) { const c = nut.child(i); if (c.poly) no(c.poly, -C2E * 1.05).forEach(z => dao.push(c2Huong(z, -1))) } return { loop: c2Huong(loop, 1), dao }
}
/* ô có eo hẹp hơn một điểm ảnh: lấy mọi nét quanh ô, chậm hơn nhưng không sót */
function gvRong(b) { const u = (b[2] - b[0]) * .4, v = (b[3] - b[1]) * .4, r = [b[0] - u, b[1] - v, b[2] + u, b[3] + v]; return { r, cham: (a, c) => Math.max(a[0], c[0]) >= r[0] && Math.min(a[0], c[0]) <= r[2] && Math.max(a[1], c[1]) >= r[1] && Math.min(a[1], c[1]) <= r[3] } }
function gvTrong(p) {
  const [fx, fy, fw, fh] = doc.frame; if (p[0] < fx || p[1] < fy || p[0] > fx + fw || p[1] > fy + fh) return toast('Chạm vào trong trang vẽ.', 1800); if (!c2Co()) return toast('Trình duyệt này không chạy được Chạm trong ô. Dùng Vẽ tay hoặc Từng điểm.', 3500);
  const N = khungNhin(), w = (N[2] - N[0]) * .1, h = (N[3] - N[1]) * .1, gan = [p[0] - w, p[1] - h, p[0] + w, p[1] + h], z = 2.5 * kDoc(); let q = null, khe = 0;
  try { for (const [r, S, k] of [[gan, 500, 0], [N, 1000, 0], [gan, 500, z], [N, 1000, z]]) { const M = gvLoang(p, r, S, k); if (M && (q = gvDo(p, M, k || C2E * 3) || gvDo(p, gvRong(M.r), k || C2E * 3))) { khe = k; break } } } catch (e) { console.warn('Chạm trong ô', e); q = null }
  if (!q) return toast('Chỗ này chưa có ô kín nằm trọn trong màn hình. Dùng Vẽ tay hoặc Từng điểm.', 3500);
  const S = Math.abs(c2Dt(q.loop)), dao = q.dao.filter(L => Math.abs(c2Dt(L)) > S * .01), lo = dao.reduce((a, L) => a + Math.abs(c2Dt(L)), 0) > S * .25 ? dao : []; addPath([q.loop, ...lo].map(L => ({ c: 1, n: gonBien(L) })), curStyle(true)); if (khe) toast('Đường bao có khe hở nhỏ, app đã tự nối.', 2500)
}

/* ---------- 2. nắn nét vẽ tay ---------- */
/* cắt phần thừa ở chỗ đầu, cuối nét gặp nhau */
function gvCat(P, r) { const n = P.length, a = Math.max(1, Math.floor(n * .15)), b = Math.floor(n * .7); let m = null; for (let i = 0; i <= a; i++) for (let j = Math.max(b, i + 3); j < n; j++) { const d = dist(P[i], P[j]) + (i + n - 1 - j) * 1e-3 * r; if (d < r && (!m || d < m.d)) m = { d, i, j } } return m ? P.slice(m.i, m.j + 1) : P }
/* rải điểm đều quanh vòng kín */
function gvDeu(P, b) { const Q = [...P, P[0]], r = []; let du = 0; for (let i = 1; i < Q.length; i++) { const L = dist(Q[i - 1], Q[i]); if (L < 1e-9) continue; let t = du; while (t < L) { const u = t / L; r.push([Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * u, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * u]); t += b } du = t - L } return r }
const gvXa = (q, a, b) => { const l = dist(a, b); return l < 1e-9 ? dist(q, a) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / l };
/* góc của vòng: hướng đổi nhiều trong một cửa sổ ngắn */
function gvGoc(D, w) {
  const n = D.length, A = D.map((q, i) => { const a = D[(i - w + n) % n], b = D[(i + w) % n]; let g = Math.atan2(b[1] - q[1], b[0] - q[0]) - Math.atan2(q[1] - a[1], q[0] - a[0]); g = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))); return g });
  const L = []; for (let i = 0; i < n; i++) { if (A[i] < .66) continue; let to = 1; for (let k = 1; k <= w && to; k++) if (A[(i + k) % n] > A[i] || A[(i - k + n) % n] >= A[i]) to = 0; if (to) L.push(i) } return L
}
/* đường thẳng khớp nhất qua một đoạn điểm */
function gvThang(L) { const n = L.length; let x = 0, y = 0, a = 0, b = 0, c = 0; for (const q of L) { x += q[0] / n; y += q[1] / n } for (const q of L) { const u = q[0] - x, v = q[1] - y; a += u * u; b += u * v; c += v * v } const g = .5 * Math.atan2(2 * b, a - c); return { p: [x, y], u: [Math.cos(g), Math.sin(g)] } }
const gvGiao = (A, B) => { const k = A.u[0] * B.u[1] - A.u[1] * B.u[0]; if (Math.abs(k) < .2) return null; const t = ((B.p[0] - A.p[0]) * B.u[1] - (B.p[1] - A.p[1]) * B.u[0]) / k; return [A.p[0] + A.u[0] * t, A.p[1] + A.u[1] * t] };
/* kiểu: '' tự nắn, 'thang' đa giác, 'cong' giữ nét tay. e = một điểm ảnh tính theo đơn vị bản vẽ */
function gvNan(P0, e, kieu) {
  const mem = L => { const s = { c: 1, n: L.map(q => q.map(R)) }; smoothAll(s); s.n.forEach(n => { n[6] = 'a' }); return s };
  const C = gvCat(P0, 26 * e); if (kieu === 'cong') return mem(rdp(C, 2.2 * e));
  const D = gvDeu(C, 2 * e), n = D.length; if (n < 12) return mem(rdp(C, 2.2 * e)); const chu = n * 2, w = Math.max(4, Math.round(Math.min(26, Math.max(8, chu * .05)) / 2)), S = D.map((_, i) => { let x = 0, y = 0; for (let k = -2; k <= 2; k++) { const q = D[(i + k + n) % n]; x += q[0] / 5; y += q[1] / 5 } return [x, y] });
  const ng2 = L => Math.max(2.6, Math.min(8, L * .013)) * e; let G = gvGoc(S, w); const doan = (i, j) => { const L = []; for (let k = i; ; k = (k + 1) % n) { L.push(S[k]); if (k === j) break } return L };
  if (kieu === 'thang') { let i0 = G[0] || 0, xa = 0, j0 = 0; S.forEach((q, i) => { const d = dist(q, S[i0]); if (d > xa) { xa = d; j0 = i } }); const ng = Math.max(5, Math.min(9, chu * .014)) * e, tim = (i, j) => { const L = doan(i, j); let m = 0, k = 0; L.forEach((q, t) => { const d = gvXa(q, L[0], L[L.length - 1]); if (d > m) { m = d; k = t } }); return m > ng ? [...tim(i, (i + k) % n), ...tim((i + k) % n, j)] : [i] }; G = G.length > 1 ? G.flatMap((g, k) => tim(g, G[(k + 1) % G.length])) : [...tim(i0, j0), ...tim(j0, i0)] }
  if (G.length < 2) { const i0 = G[0] || 0; let xa = 0, j0 = 0; S.forEach((q, i) => { const d = dist(q, S[i0]); if (d > xa) { xa = d; j0 = i } }); const s = mem([...rdp(doan(i0, j0), ng2(chu)).slice(0, -1), ...rdp(doan(j0, i0), ng2(chu)).slice(0, -1)]); if (G.length) s.n[0] = s.n[0].slice(0, 2); return s }
  const K = G.map((g, k) => { const L = doan(g, G[(k + 1) % G.length]), c = Math.min(Math.floor(L.length / 4), w), T = L.slice(c, L.length - c), t = gvThang(T.length > 2 ? T : L); return { L, t, thang: kieu === 'thang' || Math.max(...L.map(q => gvXa(q, L[0], L[L.length - 1]))) < Math.max(4.5 * e, L.length * 2 * e * .035) } });
  const N = []; K.forEach((c, k) => { const tr = K[(k - 1 + K.length) % K.length]; let q = c.L[0]; if (c.thang && tr.thang) { const x = gvGiao(tr.t, c.t); if (x && dist(x, q) < 14 * e) q = x } N.push(q.map(R)); if (!c.thang) rdp(c.L, ng2(c.L.length * 3)).slice(1, -1).forEach(x => { const z = x.map(R); z.cong = 1; N.push(z) }) });
  if (N.length < 3) return mem(rdp(C, 2.2 * e)); const s = { c: 1, n: N }, M = N.map(q => q.cong); s.n.forEach((q, i) => { if (M[i]) { smoothNode(s, i); s.n[i][6] = 'a' } }); s.n.forEach(q => { delete q.cong }); return s
}
function gvTay(d) {
  if (!gonOn() || !gonV) return false; const P = d.P.filter((q, i, a) => !i || dist(q, a[i - 1]) > 1e-6), e = gvPx(1), b = [Math.min(...P.map(q => q[0])), Math.min(...P.map(q => q[1])), Math.max(...P.map(q => q[0])), Math.max(...P.map(q => q[1]))];
  if (P.length < 4 || Math.max(b[2] - b[0], b[3] - b[1]) < 14 * e) { overlay(); return true } const o = addPath([gvNan(P, e, '')], curStyle(true)); gvTho = gvKq ? null : { id: o.id, P, e, kieu: '', s: JSON.stringify(o.subs) }; gvKq = null; gonVe(); return true
}
const gvCoTho = () => gvTho && idx[gvTho.id] && JSON.stringify(idx[gvTho.id].subs) === gvTho.s;
function gvDoiKieu(k) { if (!gvCoTho()) return; const T = gvTho; T.kieu = T.kieu === k ? '' : k; act([T.id], () => { idx[T.id].subs = [gvNan(T.P, T.e, T.kieu)] }); T.s = JSON.stringify(idx[T.id].subs); overlay() }

/* ---------- 3. chấm điểm: bám góc trước, mép sau; kính lúp; kéo lại điểm đã đặt ---------- */
function gvBat(p, ex = [], ban = 22) {
  if (!$('#snap').checked) return { p }; const T = gvPx(ban); let m = null; const them = (q, ten, k) => { const d = dist(q, p) * k; if (d <= T && (!m || d < m.d)) m = { d, p: [q[0], q[1]], ten } };
  for (const o of doc.objects) { if (o.t !== 'path' || phu(o) || o.an || ex.includes(o.id) || !lVis(layerOf(o.layer))) continue; const b = bboxOf2(o); if (p[0] < b[0] - T || p[0] > b[2] + T || p[1] < b[1] - T || p[1] > b[3] + T) continue;
    for (const s of o.subs) { const N = s.n, L = N.length; for (let i = 0; i < L; i++) { const n = N[i]; if (Math.abs(n[0] - p[0]) > T || Math.abs(n[1] - p[1]) > T) continue; if (!s.c && (i === 0 || i === L - 1)) { them(n, 'Đầu nét', 1); continue } const a = N[(i - 1 + L) % L], c = N[(i + 1) % L], u = n[2] != null ? [n[2], n[3]] : a, v = n[4] != null ? [n[4], n[5]] : c; let g = Math.atan2(v[1] - n[1], v[0] - n[0]) - Math.atan2(n[1] - u[1], n[0] - u[0]); g = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))); if (g > .5) them(n, 'Góc', 1) } } }
  const cu = osO; try { osO = { int: 1 }; const r = osTim(p, ex, gvPx(ban * .7)); if (r && r.k === 'int') them(r.p, 'Giao điểm', 1.15); if (!m) { osO = { nea: 1 }; const z = osTim(p, ex, gvPx(ban * .6)); if (z) m = { p: [z.p[0], z.p[1]], ten: 'Mép' } } } finally { osO = cu } return m || { p }
}
const gvGan = p => { if (!pen || pen.kind !== 'line') return -1; let m = -1, d = gvPx(24); pen.n.forEach((n, i) => { const z = dist(n, p); if (z < d) { d = z; m = i } }); return m };
function gvDat(p) { const i = gvGan(p); if (i === 0 && pen.n.length > 2) { endPen(true); return } if (i >= 0 && dist(pen.n[i], p) < gvPx(10)) return; const q = gvBat(p).p.map(R); if (!pen) pen = { kind: 'line', n: [], goc: new Set() }; pen.n.push(q); pen.m = null; overlay() }
/* true = đã nhận cú chạm này */
function gvXuong(e, p) { if (!gvCham()) return false; if (gonPhat) { gvDat(p); return true } if (e.pointerType === 'touch') return false; gvNam(e, p) || gvBatDau(e, p); return true }
function gvNam(e, p) { const i = gvGan(p); if (i < 0) return false; drag = { k: 'gvd', i, x0: e.clientX, y0: e.clientY, g: pen.n[i].slice(), but: e.pointerType !== 'touch' }; return true }
function gvBatDau(e, p) { drag = { k: 'gvl', but: e.pointerType !== 'touch' }; gvKeo(drag, p) }
function gvNgon(e) {
  if (!gvCham() || $('#butOnly').checked) return false; const p = pt(e); if (gvNam(e, p)) return true; drag = { k: 'pan', gon: 1, x: e.clientX - view.x, y: e.clientY - view.y, x0: e.clientX, y0: e.clientY, v: Object.assign({}, view) };
  const d = drag; clearTimeout(gvHen); gvHen = setTimeout(() => { if (drag !== d || PT_.size !== 1 || Math.hypot(view.x - d.v.x, view.y - d.v.y) > 9) return; view = d.v; applyView(); if (navigator.vibrate) try { navigator.vibrate(12) } catch (x) { } gvBatDau({ pointerType: 'touch' }, p) }, 260); return true
}
function gvKeo(d, p, e) {
  if (d.k === 'gvd') { if (!d.di) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 9) return; d.di = 1 } const q = gvBat(p, [], 14); pen.n[d.i] = q.p.map(R); pen.m = null; overlay(); gvLup(q, d.but); return }
  const q = d.q = gvBat(p, [], 14); if (pen) pen.m = q.p; overlay(gvDau(q)); gvLup(q, d.but)
}
function gvTha(d, e) {
  gvTat(); if (d.k === 'gvd') { if (!d.di && d.i === 0 && pen && pen.n.length > 2) endPen(true); else overlay(); gonVe(); return }
  if (pen) pen.m = null; const i = gvGan(d.q.p); if (i === 0 && pen.n.length > 2) endPen(true); else { if (!pen) pen = { kind: 'line', n: [], goc: new Set() }; const q = d.q.p.map(R), c = pen.n[pen.n.length - 1]; if (!c || dist(c, q) > gvPx(2)) pen.n.push(q); overlay() } gonVe()
}
function gvHuy(d) { gvTat(); clearTimeout(gvHen); if (d.k === 'gvd' && pen && pen.n[d.i]) pen.n[d.i] = d.g; if (pen) pen.m = null; overlay() }
const gvDau = q => `<circle cx="${q.p[0]}" cy="${q.p[1]}" r="${gvPx(9)}" fill="${q.ten ? '#16a34a' : '#2563eb'}" fill-opacity=".25" stroke="${q.ten ? '#16a34a' : '#2563eb'}" stroke-width="${gvPx(2)}" pointer-events="none"/>`;
/* điểm đã đặt vẽ to, điểm đầu có vòng khép, tô thử vùng */
function gvLop() { if (!gonOn() || !gonV || !pen || pen.kind !== 'line' || !pen.n.length) return ''; const N = pen.m ? [...pen.n, pen.m] : pen.n, a = pen.n[0]; return (N.length > 2 ? `<path d="M${N.map(q => q[0] + ' ' + q[1]).join('L')}Z" fill="${cur.stroke}" fill-opacity=".18" stroke="none" pointer-events="none"/>` : '') + (pen.n.length > 2 ? `<circle cx="${a[0]}" cy="${a[1]}" r="${gvPx(17)}" fill="#16a34a" fill-opacity=".18" stroke="#16a34a" stroke-width="${gvPx(2.5)}" pointer-events="none"/>` : '') + pen.n.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="${gvPx(8)}" fill="${i ? '#fff' : '#16a34a'}" stroke="${i ? '#2563eb' : '#fff'}" stroke-width="${gvPx(2.5)}" pointer-events="none"/>`).join('') }
/* kính lúp: phóng 2,6 lần quanh điểm đang đặt, nằm phía trên ngón tay */
function gvLup(q, but) {
  const L = $('#gvL'); if (!L || but) return; const r = $('#cv').getBoundingClientRect(), s = svg.getBoundingClientRect(), x = s.left - r.left + view.x + q.p[0] * view.z, y = s.top - r.top + view.y + q.p[1] * view.z, D = 136, tren = y - D - 44 > 4, w = D / 2.6 / view.z;
  if (!L.firstChild) L.innerHTML = '<svg><use href="#ct"/><g class="d"></g></svg><b></b>'; const v = L.firstChild; v.setAttribute('viewBox', `${q.p[0] - w / 2} ${q.p[1] - w / 2} ${w} ${w}`); const k = w / D, N = pen ? pen.n : []; v.querySelector('.d').innerHTML = (N.length > 1 ? `<path d="M${N.map(z => z[0] + ' ' + z[1]).join('L')}" fill="none" stroke="#2563eb" stroke-width="${2 * k}"/>` : '') + `<path d="M${q.p[0] - 16 * k} ${q.p[1]}h${32 * k}M${q.p[0]} ${q.p[1] - 16 * k}v${32 * k}" stroke="#fff" stroke-width="${4 * k}"/><path d="M${q.p[0] - 16 * k} ${q.p[1]}h${32 * k}M${q.p[0]} ${q.p[1] - 16 * k}v${32 * k}" stroke="${q.ten ? '#16a34a' : '#dc2626'}" stroke-width="${1.8 * k}"/>`;
  L.lastChild.textContent = q.ten || ''; L.style.display = 'block'; L.style.left = Math.max(4, Math.min(r.width - D - 4, tren ? x - D / 2 : x > r.width / 2 ? x - D - 56 : x + 56)) + 'px'; L.style.top = Math.max(4, tren ? y - D - 44 : y - D / 2) + 'px'
}
function gvTat() { const L = $('#gvL'); if (L) L.style.display = 'none' }

/* ---------- 4. sửa điểm: ngón chạm gần là bắt được tay nắm ---------- */
function gvNamGan(e) { if (!gonOn() || tool !== 'node' || e.pointerType !== 'touch') return null; let m = null; for (const c of svg.querySelectorAll('#ov [data-n],#ov [data-g],#ov [data-h]')) { const b = c.getBoundingClientRect(), d = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) + (c.dataset.n ? 0 : 7); if (d < 26 && (!m || d < m.d)) m = { d, c } } return m ? m.c.dataset : null }
/* trong sửa điểm: ngón xa hình đang sửa thì dời bản vẽ */
function gvNutXa(e) { if (gvNamGan(e) || Object.keys(e.target.dataset || {}).some(k => ['mt', 'mw', 'mm', 'n', 'g', 'h'].includes(k))) return false; const p = pt(e); return !sel.some(i => idx[i] && idx[i].t === 'path' && idx[i].subs.some(s => nearSub(s, p).d < 9 * HS() / view.z)) }
/* kéo nút: giữ khoảng cách ngón - nút lúc chạm, bám góc và mép hình khác */
function gvNutKeo(d, p) { const q = gvBat([d.g0[0] + p[0] - d.p0[0], d.g0[1] + p[1] - d.p0[1]], [d.i], 14); return { p: q.p, s: 1, k: 'gv', ten: q.ten } }
const gvTo = o => gvKin(o) && !o.cls && styleOf(o).fill;
function gvDoTo(f) { const L = sel.filter(i => gvTo(idx[i])); if (L.length) act(L, () => L.forEach(i => { const S = idx[i].style; S.fop = Math.max(.05, Math.min(1, Math.round(((S.fop ?? 1) + f) * 20) / 20)) })) }
/* vùng tô và viền cùng màu thì đổi cả hai */
function gvMau(c) { const L = sel.map(i => idx[i]); if (!L.length || !L.every(o => gvTo(o) && o.style.stroke === o.style.fill && !(o.style.ft && o.style.ft.k))) return false; act(sel, () => L.forEach(o => { o.style.fill = o.style.stroke = c })); return true }

/* ---------- 5. nối thêm, khoét bớt ---------- */
function gvBatPhep(k) { const o = idx[gvDich] && tool !== 'sel' ? idx[gvDich] : sel.length === 1 && idx[sel[0]]; if (!gvKin(o)) return toast('Chọn một vùng khép kín trước.'); const d = o.id; gvDich = d; gvPhep = k; gonV = 1; if (!['free', 'line', 'rect', 'ell', 'trong'].includes(tool)) setTool('free'); gvPhep = k; gvDich = d; sel = [d]; overlay(); panel(); toast(k === 'noi' ? 'Vẽ mảng chạm vào vùng để nối thêm.' : 'Vẽ đè lên phần muốn bỏ.', 2200) }
function gvThoi() { gvPhep = ''; gvDich = null }
function gvGop(A, B, k) {
  const cong = s => s.n.some(n => n.length > 5 && (n[2] != null || n[4] != null)), pl = L => L.map(s => c2D(flat(s, 14))), X = A.some(cong) || B.some(cong), a = C2.unionD(pl(A), [], C2.FillRule.EvenOdd, C2P), b = C2.unionD(pl(B), [], C2.FillRule.EvenOdd, C2P);
  const r = C2.simplifyPathsD(k === 'noi' ? C2.unionD(a, b, C2.FillRule.NonZero, C2P) : C2.differenceD(a, b, C2.FillRule.NonZero, C2P), .005, true).filter(Q => Q.length > 2 && Math.abs(C2.areaD(Q)) > .05), ng = L => L.filter(Q => C2.areaD(Q) > 0).length;
  return { subs: r.map(Q => ({ c: 1, n: X ? gvThua(c2A(Q)) : gonBien(c2A(Q)) })), roi: k === 'noi' && ng(r) >= ng(a) + ng(b), rong: !r.length, dt: r.reduce((s, Q) => s + C2.areaD(Q), 0), dt0: a.reduce((s, Q) => s + C2.areaD(Q), 0) }
}
/* bớt điểm trên cung đã chia đoạn, lệch không quá 0,08 pt */
function gvThua(P) { let xa = 0, j = 0; P.forEach((q, i) => { const d = dist(q, P[0]); if (d > xa) { xa = d; j = i } }); const L = [...rdp(P.slice(0, j + 1), .08).slice(0, -1), ...rdp([...P.slice(j), P[0]], .08).slice(0, -1)]; return (L.length > 2 ? L : P).map(q => q.map(R)) }
/* hình vừa vẽ khi đang nối, khoét: true = đã xử lý */
function gvNhan(subs) {
  gvKq = null; const o = idx[gvDich]; if (!gvPhep || !gvKin(o) || !c2Co()) return null; let g; try { g = gvGop(o.subs, subs, gvPhep) } catch (e) { console.warn('Gộp vùng', e); toast('Không gộp được hai hình này.'); sel = [o.id]; overlay(); return gvKq = o }
  if (g.roi) toast('Mảng vừa vẽ chưa chạm vùng, app chưa nối. Vẽ lấn vào vùng một chút.', 3500); else if (g.rong) toast('Phần khoét phủ hết vùng, app không làm. Muốn bỏ cả vùng thì bấm Xóa.', 3500); else if (Math.abs(g.dt - g.dt0) < 1e-3 * g.dt0) toast(gvPhep === 'noi' ? 'Mảng vẽ nằm gọn trong vùng nên không thêm gì.' : 'Mảng vẽ không đè lên vùng nên không khoét gì.', 3000); else act([o.id], () => { idx[o.id].subs = g.subs });
  sel = [o.id]; gvTho = null; overlay(); panel(); return gvKq = idx[o.id]
}

/* ---------- thẻ đáy ---------- */
function gvThe() {
  if (tool === 'node') { const o = sel.length === 1 && idx[sel[0]], b = (c, t) => `<button data-c3="${c}">${t}</button>`; return o && o.t === 'path' ? `<div class="gn">${b('dThem', '+ Điểm')}${b('dBot', '− Điểm')}${b('dGoc', 'Góc')}${b('dTron', 'Cong')}${b('dThang', 'Cạnh thẳng')}${b('dTru', 'Thưa điểm')}${b('dMuot', 'Làm mượt')}${o.subs[0].c ? b('mKeo', 'Kéo nhánh') + b('mGan', 'Gắn mũi') : ''}${gonNut('xong', 'Xong', 1)}</div>` : `<div class="gn"><span class="gt">Chạm vào hình cần sửa điểm</span>${gonNut('xong', 'Xong')}</div>` } return null
}
const gvNutNan = () => gvCoTho() ? gonNut('v:thang', 'Nắn thẳng', gvTho.kieu === 'thang') + gonNut('v:cong', 'Giữ cong', gvTho.kieu === 'cong') : '';
const gvNutPhep = () => { const co = gvPhep ? gvKin(idx[gvDich]) : sel.length === 1 && gvKin(idx[sel[0]]); return co ? gonNut('v:noi', 'Nối thêm', gvPhep === 'noi') + gonNut('v:khoet', 'Khoét bớt', gvPhep === 'khoet') : '' };
const gvNutTo = o => gvTo(o) ? `<span class="gs"><button data-g2="v:nhat">−</button><b>Tô ${Math.round((o.style.fop ?? 1) * 100)}%</b><button data-g2="v:dam">+</button></span>` : '';
function gvBam(k) { if (k === 'v:thang' || k === 'v:cong') gvDoiKieu(k.slice(2)); else if (k === 'v:noi' || k === 'v:khoet') { const t = k.slice(2); if (gvPhep === t) { gvThoi(); overlay() } else gvBatPhep(t) } else if (k === 'v:nhat' || k === 'v:dam') gvDoTo(k === 'v:dam' ? .1 : -.1); else if (k === 'v:diem') { nodeSel = null; setTool('node') } }
function gvInit() {
  const L = document.createElement('div'); L.id = 'gvL'; $('#cv').appendChild(L); $('#gonT').addEventListener('click', e => { const b = e.target.closest('[data-c3]'); if (b) { lenh3(b.dataset.c3); gonVe() } });
  svg.addEventListener('pointermove', e => { if (gonOn() && drag && drag.k === 'n' && drag.di && e.pointerType === 'touch') { const o = idx[drag.i], n = o && o.subs[drag.s] && o.subs[drag.s].n[drag.n]; if (n) gvLup({ p: [n[0], n[1]], ten: '' }) } }); for (const k of ['pointerup', 'pointercancel']) svg.addEventListener(k, () => { clearTimeout(gvHen); gvTat() })
}
