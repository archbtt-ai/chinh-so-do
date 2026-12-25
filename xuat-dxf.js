'use strict';
/* Xuất DXF (AC1024, mở từ AutoCAD 2010). Đi theo đúng SVG app đang vẽ rồi đổi từng phần tử sang đối tượng CAD:
   nét -> LWPOLYLINE có cung (bulge), tô -> HATCH đặc, mẫu gạch hoặc chuyển màu, chữ -> TEXT, kích thước -> DIMENSION.
   Màu, kiểu nét, bề dày phổ biến nhất của lớp đặt ở lớp (ByLayer), hình nào khác mới ghi riêng. Tự viết, không dùng thư viện ngoài. */
const DXF_LW = [0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211];
const DXF_FONT = ['Arial', 'Arial Narrow', 'Times New Roman', 'Tahoma', 'Verdana', 'Calibri', 'Segoe UI', 'Georgia', 'Courier New'];
/* tên mẫu có sẵn trong AutoCAD: [tên, góc, số lần khoảng cách nét so với kc] */
const DXF_MAU = { cheo: ['ANSI31', 0, Math.SQRT1_2], cheot: ['ANSI31', 90, Math.SQRT1_2], carox: ['ANSI37', 0, Math.SQRT1_2], ngang: ['LINE', 0, 1], doc: ['LINE', 90, 1], caro: ['NET', 0, 1] };
const dxfTen = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9_$-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80) || '0';

/* ---------- ma trận, màu ---------- */
const dxfNhan = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const dxfDiem = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
function dxfTf(s) {
  let m = [1, 0, 0, 1, 0, 0]; for (const [, k, a] of String(s || '').matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const v = a.trim().split(/[\s,]+/).map(Number); let n = null;
    if (k === 'translate') n = [1, 0, 0, 1, v[0], v[1] || 0]; else if (k === 'scale') n = [v[0], 0, 0, v[1] ?? v[0], 0, 0]; else if (k === 'matrix') n = v;
    else if (k === 'rotate') { const r = v[0] * Math.PI / 180, c = Math.cos(r), t = Math.sin(r), x = v[1] || 0, y = v[2] || 0; n = [c, t, -t, c, x - c * x + t * y, y - t * x - c * y] }
    if (n) m = dxfNhan(m, n)
  } return m
}
/* -> [r, g, b, độ đậm] hoặc null */
function dxfMau(c) {
  if (!c || c === 'none' || c === 'transparent' || c.startsWith('url')) return null; mc.fillStyle = '#010203'; mc.fillStyle = c; const h = mc.fillStyle;
  if (h[0] === '#') return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).concat(1); const v = h.match(/[\d.]+/g).map(Number); return [v[0], v[1], v[2], v[3] ?? 1]
}

/* ---------- đường: d của SVG -> [{kin, P0, doan: [[p1, p2, p3] | [p3]]}] ---------- */
function dxfDoc(d) {
  const T = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [], ra = []; let i = 0, k = '', x = 0, y = 0, sx = 0, sy = 0, u = null, tr = '', qx = 0, qy = 0; const so = () => +T[i++];
  const mo = () => { if (!u) { u = { kin: 0, P0: [x, y], doan: [] }; ra.push(u) } }, thang = (a, b) => { mo(); u.doan.push([[a, b]]); x = a; y = b }, cong = (a, b, c, e, f, g) => { mo(); u.doan.push([[a, b], [c, e], [f, g]]); x = f; y = g };
  while (i < T.length) {
    if (/[a-zA-Z]/.test(T[i])) k = T[i++]; const K = k.toUpperCase(), r = k !== K, ox = r ? x : 0, oy = r ? y : 0;
    if (K === 'Z') { if (u) { u.kin = 1; u = null } x = sx; y = sy; tr = K; continue }
    if (K === 'M') { x = ox + so(); y = oy + so(); sx = x; sy = y; u = null; k = r ? 'l' : 'L' } else if (K === 'L') thang(ox + so(), oy + so()); else if (K === 'H') thang(ox + so(), y); else if (K === 'V') thang(x, oy + so());
    else if (K === 'C' || K === 'S') { let a = x, b = y; if (K === 'C') { a = ox + so(); b = oy + so() } else if (tr === 'C' || tr === 'S') { a = 2 * x - qx; b = 2 * y - qy } const c = ox + so(), e = oy + so(), f = ox + so(), g = oy + so(); cong(a, b, c, e, f, g); qx = c; qy = e }
    else if (K === 'Q' || K === 'T') { let a, b; if (K === 'Q') { a = ox + so(); b = oy + so() } else if (tr === 'Q' || tr === 'T') { a = 2 * x - qx; b = 2 * y - qy } else { a = x; b = y } const f = ox + so(), g = oy + so(); cong(x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, f + (a - f) * 2 / 3, g + (b - g) * 2 / 3, f, g); qx = a; qy = b }
    else if (K === 'A') { const rx = so(), ry = so(), g = so(), l = so(), s = so(), a = ox + so(), b = oy + so(); for (const c of dxfCung(x, y, rx, ry, g, l, s, a, b)) cong(...c) }
    else break; tr = K
  } return ra.filter(z => z.doan.length)
}
/* cung elip của SVG -> các đoạn bậc ba */
function dxfCung(x1, y1, rx, ry, goc, lon, xuoi, x2, y2) {
  rx = Math.abs(rx); ry = Math.abs(ry); if (!rx || !ry || (x1 === x2 && y1 === y2)) return [[x1, y1, x2, y2, x2, y2]]; const f = goc * Math.PI / 180, c = Math.cos(f), s = Math.sin(f), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, a = c * dx + s * dy, b = -s * dx + c * dy, l = a * a / rx / rx + b * b / ry / ry; if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l) }
  const q = (!!lon === !!xuoi ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * b * b - ry * ry * a * a) / (rx * rx * b * b + ry * ry * a * a))), cx_ = q * rx * b / ry, cy_ = -q * ry * a / rx, cx = c * cx_ - s * cy_ + (x1 + x2) / 2, cy = s * cx_ + c * cy_ + (y1 + y2) / 2, t0 = Math.atan2((b - cy_) / ry, (a - cx_) / rx); let dt = Math.atan2((-b - cy_) / ry, (-a - cx_) / rx) - t0; if (xuoi && dt < 0) dt += 2 * Math.PI; if (!xuoi && dt > 0) dt -= 2 * Math.PI;
  const n = Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-9) || 1, h = dt / n, K = 4 / 3 * Math.tan(h / 4), P = (u, v) => [cx + rx * u * c - ry * v * s, cy + rx * u * s + ry * v * c], ra = []; for (let i = 0; i < n; i++) { const p = t0 + h * i, z = p + h, A = P(Math.cos(p) - K * Math.sin(p), Math.sin(p) + K * Math.cos(p)), B = P(Math.cos(z) + K * Math.sin(z), Math.sin(z) - K * Math.cos(z)), E = i === n - 1 ? [x2, y2] : P(Math.cos(z), Math.sin(z)); ra.push([...A, ...B, ...E]) } return ra
}
/* đoạn bậc ba -> các cặp cung tiếp xúc (biarc), sai số không quá e; ra đỉnh [x, y, bulge] nối tiếp, chưa gồm điểm cuối */
function dxfBiarc(p0, p1, p2, p3, e, ra, sau = 0) {
  const tru = (a, b) => [a[0] - b[0], a[1] - b[1]], dai = v => Math.hypot(v[0], v[1]), cheo = (a, b) => a[0] * b[1] - a[1] * b[0], L = dist(p0, p3), diem = t => bez(p0, p1, p2, p3, t); if (L < 1e-9 && dist(p0, p1) + dist(p2, p3) < 1e-9) return;
  if (L > 0 && Math.max(Math.abs(cheo(tru(p1, p0), tru(p3, p0))), Math.abs(cheo(tru(p2, p0), tru(p3, p0)))) / L < e && [p1, p2].every(p => { const t = ((p[0] - p0[0]) * (p3[0] - p0[0]) + (p[1] - p0[1]) * (p3[1] - p0[1])) / L / L; return t > -.01 && t < 1.01 })) { ra.push([p0[0], p0[1], 0]); return }
  const chia = () => { const g = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], a = g(p0, p1), b = g(p1, p2), c = g(p2, p3), d = g(a, b), f = g(b, c), m = g(d, f); dxfBiarc(p0, a, d, m, e, ra, sau + 1); dxfBiarc(m, f, c, p3, e, ra, sau + 1) };
  if (sau > 9) { ra.push([p0[0], p0[1], 0]); return }
  let u = tru(p1, p0), v = tru(p3, p2); if (dai(u) < 1e-9) u = tru(p2, p0); if (dai(v) < 1e-9) v = tru(p3, p1); if (dai(u) < 1e-9 || dai(v) < 1e-9) return chia(); u = u.map(z => z / dai(u)); v = v.map(z => z / dai(v));
  const D = cheo(u, v); if (Math.abs(D) < 1e-6) return chia(); const w = tru(p3, p0), t = cheo(w, v) / D, s = cheo(w, u) / D; if (t <= 0 || s >= 0) return chia(); const V = [p0[0] + u[0] * t, p0[1] + u[1] * t];
  /* tâm nội tiếp tam giác p0, V, p3 là điểm nối hai cung */
  const a = dist(V, p3), b = dist(p0, p3), c = dist(p0, V), S = a + b + c, G = [(a * p0[0] + b * V[0] + c * p3[0]) / S, (a * p0[1] + b * V[1] + c * p3[1]) / S];
  const bu = (A, B, tt, dau) => { const q = tru(B, A), g = Math.atan2(cheo(tt, q), tt[0] * q[0] + tt[1] * q[1]); return Math.tan((dau ? g : -g) / 2) }, b1 = bu(p0, G, u, 1), b2 = -bu(G, p3, v, 0) * -1;
  const lech = (A, B, z, p) => { const l = dist(A, B); if (Math.abs(z) < 1e-6 || l < 1e-9) return l < 1e-9 ? dist(A, p) : Math.abs(cheo(tru(B, A), tru(p, A))) / l; const r = l * (1 + z * z) / 4 / z, h = l * (1 - z * z) / 4 / z, n = [-(B[1] - A[1]) / l, (B[0] - A[0]) / l], C = [(A[0] + B[0]) / 2 + n[0] * h, (A[1] + B[1]) / 2 + n[1] * h]; return Math.abs(dist(C, p) - Math.abs(r)) };
  for (const q of [.12, .25, .38, .5, .62, .75, .88]) { const p = diem(q); if (Math.min(lech(p0, G, b1, p), lech(G, p3, b2, p)) > e) return chia() }
  if (Math.abs(b1) > 1 || Math.abs(b2) > 1) return chia(); ra.push([p0[0], p0[1], b1], [G[0], G[1], b2])
}

/* ---------- mẫu gạch: ô lặp của app -> các họ đường của HATCH (tọa độ ô, chưa đổi sang bản vẽ) ---------- */
function dxfMauNet(w, h, el) {
  const doan = [], cham = []; for (const e of el.querySelectorAll('path,rect,circle')) {
    if (e.tagName === 'circle') { const x = +e.getAttribute('cx'), y = +e.getAttribute('cy'), r = +e.getAttribute('r'); if (!e.getAttribute('stroke')) { cham.push([x, y, r]); continue } for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = a + Math.PI / 6; doan.push([[x + r * Math.cos(a), y + r * Math.sin(a)], [x + r * Math.cos(b), y + r * Math.sin(b)]]) } continue }
    if (e.tagName === 'rect') { const x = +e.getAttribute('x') || 0, y = +e.getAttribute('y') || 0, a = +e.getAttribute('width'), b = +e.getAttribute('height'); if (!e.hasAttribute('x')) continue; const P = [[x, y], [x + a, y], [x + a, y + b], [x, y + b]]; P.forEach((p, i) => doan.push([p, P[(i + 1) % 4]])); if (!e.getAttribute('stroke')) for (let i = 1; i < 6; i++) doan.push([[x, y + b * i / 6], [x + a, y + b * i / 6]]); continue }
    for (const z of dxfDoc(e.getAttribute('d'))) { let p = z.P0; for (const s of z.doan) { if (s.length === 1) { doan.push([p, s[0]]); p = s[0] } else { let a = p; for (let i = 1; i <= 6; i++) { const b = bez(p, s[0], s[1], s[2], i / 6); doan.push([a, b]); a = b } p = s[2] } } if (z.kin) doan.push([p, z.P0]) }
  }
  const HO = []; for (let i = -6; i <= 6; i++) for (let j = 0; j <= 6; j++) { if (!j && i !== 1) continue; let a = Math.abs(i), b = j; while (b) [a, b] = [b, a % b]; if (a === 1) HO.push([i, j]) }
  const ra = [], mod = (x, m) => (x % m + m) % m; for (let [p, q] of doan) {
    let v = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(v[0], v[1]); if (l < 1e-6) continue; if (v[1] < -1e-9 || (Math.abs(v[1]) <= 1e-9 && v[0] < 0)) { [p, q] = [q, p]; v = [-v[0], -v[1]] } const g = Math.atan2(v[1], v[0]); let best = null;
    for (const [i, j] of HO) { let d = Math.abs(Math.atan2(j * h, i * w) - g); d = Math.min(d, Math.PI - d); const m = d + .012 * (Math.abs(i) + j); if (!best || m < best.m) best = { m, i, j } }
    const { i, j } = best, U = [i * w, j * h], T = Math.hypot(U[0], U[1]), d = w * h / T; let k = null; for (let a = -7; a <= 7 && !k; a++) for (let b = -7; b <= 7; b++) if (i * b - j * a === 1) { k = [a * w, b * h]; break }
    ra.push({ p, U, T, k, l: Math.min(l, T), lien: l >= T - 1e-6, key: i + '_' + j, off: mod((U[0] * p[1] - U[1] * p[0]) / T, d), d })
  }
  const gan = (a, b) => { const x = Math.abs(a.off - b.off); return Math.min(x, a.d - x) < a.d * .01 }, kq = []; for (const x of ra.filter(z => z.lien)) if (!kq.some(z => z.key === x.key && gan(z, x))) kq.push(x); const nl = kq.length; for (const x of ra.filter(z => !z.lien)) if (!kq.slice(0, nl).some(z => z.key === x.key && gan(z, x))) kq.push(x);
  /* chấm: gạch rất ngắn, bề dày nét bằng đường kính chấm */
  for (const p of cham) kq.push({ p, U: [w, 0], T: w, k: [0, h], l: Math.min(p[2] * .3, w * .1), lien: false }); return kq
}

/* ---------- xuất ---------- */
/* dem: đối tượng nhận số liệu {anh, HATCH, TEXT, …} để báo sau khi xuất */
function dxfText(dem = {}) {
  if (khS) return khTam(() => dxfText(dem));
  const Z = khoXuat(), geo = doc.geo, k = geo ? doc.frame[2] / (geo[1] - geo[0]) : PMM / Z.k, [fx, fy] = doc.frame, ex = .06 / k * (kDoc() || 1);
  const G = geo ? [1 / k, 0, 0, -1 / k, geo[0] - fx / k, geo[3] + fy / k] : [1 / k, 0, 0, -1 / k, 0, pageH() / k];
  const E = [], LOP = new Map(), LT = new Map(), ST = new Map(), KH = [], KHB = new Map(), DS = new Map(); let hd = 0x100; const H = () => (hd++).toString(16).toUpperCase(), so = v => { const s = (Math.abs(v) < 1e-9 ? 0 : v).toFixed(6); return s.replace(/\.?0+$/, '') || '0' };
  const lop = (t, tat) => { const n = dxfTen(t); if (!LOP.has(n)) LOP.set(n, { tat: tat ? 1 : 0 }); return n };
  const them = (dich, o) => { dich.push(o); dem[o.t] = (dem[o.t] || 0) + 1; return o };
  const mauDxf = c => { const [r, g, b] = c; return Math.max(r, g, b) < 64 && Math.max(r, g, b) - Math.min(r, g, b) < 24 ? '7' : '#' + (Math.round(r) * 65536 + Math.round(g) * 256 + Math.round(b)) };
  const lw = w => { const v = w * Z.k / PMM * 100; return v > 230 ? -9 : DXF_LW.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a) };
  const kieuNet = (a, m) => { if (!a || a === 'none') return 'Continuous'; let v = a.trim().split(/[\s,]+/).map(x => +x * m / k); if (v.some(x => !(x >= 0)) || !v.some(x => x > 0)) return 'Continuous'; if (v.length % 2) v = [...v, ...v]; v = v.map((x, i) => i % 2 ? -x : x * k < .06 ? 0 : x); const key = v.map(x => x.toPrecision(3)).join(); if (!LT.has(key)) LT.set(key, { n: 'CSD_' + (LT.size + 1), v }); return LT.get(key).n };
  const kieuChu = (f, b, i) => { const key = f + (b ? '|b' : '') + (i ? '|i' : ''); if (!ST.has(key)) ST.set(key, { n: dxfTen(f + (b ? '_Dam' : '') + (i ? '_Nghieng' : '')), f, b, i }); return ST.get(key).n };
  /* đường con -> đỉnh có bulge trong hệ bản vẽ */
  const dinh = (z, m) => { const P = [], q = p => dxfDiem(m, p[0], p[1]); let a = q(z.P0); for (const s of z.doan) { const b = s.map(q); if (b.length === 1) P.push([a[0], a[1], 0]); else dxfBiarc(a, b[0], b[1], b[2], ex, P); a = b[b.length - 1] } let kin = z.kin; if (kin && P.length && dist(a, P[0]) < 1e-6) { } else P.push([a[0], a[1], 0]); const r = P.filter((p, i) => !i || dist(p, P[i - 1]) > 1e-7 || p[2]); return { kin, P: r } };
  const tron = (cx, cy, rx, ry) => { const K = .5522847498; return [{ kin: 1, P0: [cx + rx, cy], doan: [[[cx + rx, cy + ry * K], [cx + rx * K, cy + ry], [cx, cy + ry]], [[cx - rx * K, cy + ry], [cx - rx, cy + ry * K], [cx - rx, cy]], [[cx - rx, cy - ry * K], [cx - rx * K, cy - ry], [cx, cy - ry]], [[cx + rx * K, cy - ry], [cx + rx, cy - ry * K], [cx + rx, cy]]] }] };
  const dagiac = (P, kin) => [{ kin, P0: P[0], doan: P.slice(1).map(p => [p]) }];

  /* một cây SVG -> đối tượng CAD trên lớp L */
  function di(goc, L, dich, op0, G0 = G) {
    const ID = {}; goc.querySelectorAll('[id]').forEach(e => ID[e.id] = e); const kq = { net: 0, to: null };
    const chu = (e, m, c) => {
      const mf = dxfMau(c.fill ?? '#000000'); if (!mf) return; const an = c['text-anchor'] || 'start', cs = parseFloat(c['font-size']) || 10, fam = c['font-family'] || 'Arial', dam = /bold|[6-9]00/.test(c['font-weight'] || ''), ng = (c['font-style'] || '') === 'italic', f0 = fam.split(',')[0].replace(/["']/g, '').trim(), f = DXF_FONT.includes(f0) ? f0 : 'Arial', tl = Math.hypot(m[0], m[1]), gian = parseFloat(c['letter-spacing']) || 0;
      const ghi = (s, x, y, g, a) => { if (!s.trim()) return; const p = dxfDiem(m, x, y), st = { size: 100, bold: dam, italic: ng }, w0 = measure(s, Object.assign({ font: fam }, st)) + gian * s.length * 100 / cs, w1 = measure(s, Object.assign({ font: f }, st)) || 1; them(dich, { t: 'TEXT', L, c: mauDxf(mf), op: op0 * c.op * mf[3], s: s.normalize('NFC'), p, h: cs * tl * .716, w: f === f0 && !gian ? 1 : Math.max(.3, Math.min(3, w0 / w1)), g: Math.atan2(m[1] * Math.cos(g) + m[3] * Math.sin(g), m[0] * Math.cos(g) + m[2] * Math.sin(g)) * 180 / Math.PI, a: a === 'middle' ? 1 : a === 'end' ? 2 : 0, st: kieuChu(f, dam, ng), ng }) };
      const ds = (a, d) => (e.getAttribute(a) || d).trim().split(/[\s,]+/).map(Number), X = ds('x', '0'), Y = ds('y', '0');
      if (X.length > 1) { const Q = [...e.textContent], R_ = ds('rotate', '0'), r = i => (R_[Math.min(i, R_.length - 1)] || 0) * Math.PI / 180; let quay = 0; for (let i = 1; i < X.length; i++) { let d = Math.abs(r(i) - r(0)) % (2 * Math.PI); quay = Math.max(quay, Math.min(d, 2 * Math.PI - d)) } const n = X.length - 1, i0 = 0; if (quay < .06) { ghi(Q.join(''), X[i0], Y[i0], Math.atan2(Y[n] - Y[0], X[n] - X[0]), 'start') } else Q.forEach((q, i) => i <= n && ghi(q, X[i], Y[i], r(i), 'start')); return }
      const ts = [...e.children].filter(z => z.tagName === 'tspan'); if (!ts.length) return ghi(e.textContent, X[0], Y[0], 0, an); let y = Y[0]; for (const z of ts) { y += parseFloat(z.getAttribute('dy')) || 0; ghi(z.textContent, z.hasAttribute('x') ? parseFloat(z.getAttribute('x')) : X[0], y, 0, an) }
    };
    const hinh = (e, m, c) => {
      const s = n => parseFloat(e.getAttribute(n)) || 0; let D; switch (e.tagName) { case 'path': D = dxfDoc(e.getAttribute('d') || ''); break; case 'rect': { const x = s('x'), y = s('y'), w = s('width'), h = s('height'); if (!w || !h) return; const r = Math.min(s('rx'), w / 2, h / 2); D = r > 0 ? dxfDoc(`M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`) : dagiac([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], 1); break } case 'circle': D = tron(s('cx'), s('cy'), s('r'), s('r')); break; case 'ellipse': D = tron(s('cx'), s('cy'), s('rx'), s('ry')); break; case 'line': D = dagiac([[s('x1'), s('y1')], [s('x2'), s('y2')]], 0); break; case 'polygon': case 'polyline': { const v = (e.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number), P = []; for (let i = 0; i + 1 < v.length; i += 2) P.push([v[i], v[i + 1]]); if (P.length < 2) return; D = dagiac(P, e.tagName === 'polygon' ? 1 : 0); break } default: return }
      const B = D.map(z => dinh(z, m)).filter(z => z.P.length > 1), tl = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) * k; if (!B.length) return;
      const to = c.fill == null ? '#000' : c.fill, V = B.filter(z => z.P.length > 2 || z.P.some(p => p[2])), fo = op0 * c.op * (c['fill-opacity'] != null ? +c['fill-opacity'] : 1), url = (to.match(/url\(["']?#([^)"']+)/) || [])[1];
      if (V.length && fo > .01) {
        if (url && ID[url]) {
          const g = ID[url]; if (g.tagName === 'pattern') {
            const w = +g.getAttribute('width'), h = +g.getAttribute('height'), nen = [...g.children].find(z => z.tagName === 'rect' && !z.hasAttribute('x')), mt = dxfNhan(m, dxfTf(g.getAttribute('patternTransform'))), net = g.querySelector('[stroke]'), q = net || g.querySelector('circle,rect[x]'), cq = q && dxfMau(q.getAttribute(net ? 'stroke' : 'fill')), cn = nen && dxfMau(nen.getAttribute('fill')); if (cn) { them(dich, { t: 'HATCH', L, c: mauDxf(cn), op: fo * cn[3], B: V }); kq.to = kq.to || mauDxf(cn) }
            if (cq) { const vt = v => [mt[0] * v[0] + mt[2] * v[1], mt[1] * v[0] + mt[3] * v[1]], N = dxfMauNet(w, h, g).map(z => { const u = vt(z.U), T = Math.hypot(u[0], u[1]), l = z.l / z.T * T; return { g: Math.atan2(u[1], u[0]) * 180 / Math.PI, p: dxfDiem(mt, z.p[0], z.p[1]), o: vt(z.k), d: z.lien ? [] : l ? [l, l - T] : [0, -T] } }); if (N.length) them(dich, { t: 'HATCH', L, c: mauDxf(cq), op: fo * cq[3], B: V, N, m: this_m, w: (net ? parseFloat(net.getAttribute('stroke-width')) : q.tagName === 'circle' ? 2 * q.getAttribute('r') : q.getAttribute('height') / 5) * Math.sqrt(Math.abs(mt[0] * mt[3] - mt[1] * mt[2])) * k }); kq.to = kq.to || mauDxf(cq) }
          } else if (!url.startsWith('mc')) { const s = [...g.children], a = dxfMau(s[0].getAttribute('stop-color')) || [255, 255, 255, 1], b = dxfMau(s[s.length - 1].getAttribute('stop-color')) || a, o2 = +(s[s.length - 1].getAttribute('stop-opacity') ?? 1), bb = b.map((v, i) => i < 3 ? 255 + (v - 255) * o2 : 1), g1 = (g.getAttribute('gradientTransform') || '').match(/rotate\(([-\d.]+)/); them(dich, { t: 'HATCH', L, c: mauDxf(a), op: fo, B: V, G: [g.tagName === 'linearGradient' ? 'LINEAR' : 'INVSPHERICAL', a, bb, -(g1 ? +g1[1] : 0)] }); kq.to = kq.to || mauDxf(a) }
        } else { const f = dxfMau(to); if (f) { them(dich, { t: 'HATCH', L, c: mauDxf(f), op: fo * f[3], B: V }); kq.to = kq.to || mauDxf(f) } }
      }
      const st = dxfMau(c.stroke), w = (c['stroke-width'] != null ? parseFloat(c['stroke-width']) : 1) * tl, so_ = op0 * c.op * (c['stroke-opacity'] != null ? +c['stroke-opacity'] : 1); if (!st || w < .01 || so_ < .01) return;
      const l = kieuNet(c['stroke-dasharray'], tl), n = l !== 'Continuous' && c['stroke-linecap'] !== 'round' && w * Z.k / PMM > .6 ? -9 : lw(w); /* đứt bản rộng, đầu vuông: dùng bề rộng polyline vì lineweight luôn bo đầu */ for (const z of B) { them(dich, { t: 'LWPOLYLINE', L, c: mauDxf(st), op: so_ * st[3], w: n === -9 ? 0 : n, W: n === -9 ? w / k : 0, l, P: z.P, kin: z.kin }); kq.net++ }
    };
    let this_m = goc.mauGach || null; const KE = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-opacity', 'fill-opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'letter-spacing'];
    (function buoc(e, m, c) {
      for (const z of e.children) {
        const t = z.tagName; if (['defs', 'mask', 'filter', 'clipPath', 'pattern', 'title', 'style'].includes(t)) continue; if (t === 'image') { dem.anh = (dem.anh || 0) + 1; continue } const q = Object.assign({}, c); for (const a of KE) if (z.hasAttribute(a)) q[a] = z.getAttribute(a); if (z.hasAttribute('opacity')) q.op *= +z.getAttribute('opacity');
        const m2 = z.hasAttribute('transform') ? dxfNhan(m, dxfTf(z.getAttribute('transform'))) : m; if (t === 'g') { if (!z.hasAttribute('clip-path')) buoc(z, m2, q) } else if (t === 'text') chu(z, m2, q); else hinh(z, m2, q)
      }
    })(goc, G0, { op: 1 }); return kq
  }
  const cay = s => { const g = document.createElementNS(NS, 'svg'); g.innerHTML = s; return g }, W = p => dxfDiem(G, p[0], p[1]);

  for (const l of doc.layers) for (const o of doc.objects) {
    if (o.an || tangVe(o) !== l.id) continue; const lo = layerOf(o.layer); if (!lVis(lo)) continue; const th = thuCua(lo), op = (lo.op ?? 1) * (th ? th.op ?? 1 : 1);
    if (o.kt) { kichThuoc(o, op); continue }
    if (laKhoi(o) && khChen(o, lo, op)) continue;
    if (o.t !== 'path') { const L = lop(o.t === 'text' && lo.id !== 'chu' ? 'CHU_' + lo.name : ['text', 'thuoc'].includes(o.t) ? 'BV_Ten_Chugiai' : lo.name); di(cay(objSvg(o, true)), L, E, op); continue }
    const c = o.cls && doc.classes[o.cls], S = styleOf(o), mt = o.meta || {}, L = lop(o.hatch ? 'HATCH' : (c && c.dxf) || mt.la || (c && c.name) || lo.name);
    /* quầng trắng, bóng đổ, nhòe chỉ để in hình: không đưa vào CAD */
    const g = cay(pathSvg(Object.assign({}, o, { style: Object.assign({}, o.style, { halo: 0, bong: null, nhoe: 0 }) }), true)); g.mauGach = S.ft && S.ft.k === 'mau' ? [S.ft.m || 'cheo', Math.max(.6, S.ft.kc ?? 4) / k, S.ft.goc || 0] : null;
    const r = di(g, L, E, op), goc = (Lx, c_, tat) => { for (const z of dxfDoc(dOf(o.subs))) { const q = dinh(z, G); if (q.P.length > 1) them(E, { t: 'LWPOLYLINE', L: tat ? lop(Lx, 1) : Lx, c: c_, op: 1, w: 0, W: 0, l: 'Continuous', P: q.P, kin: q.kin }) } };
    if (!r.net && r.to && !o.hatch && o.subs[0].c) goc(L, r.to); /* vùng chỉ có màu tô: vẫn cần ranh khép kín để đo, chọn */
    if (S.but || (S.dai && S.dai.k) || (S.doc && ['song', 'zz', 'tau'].includes(S.doc.k))) goc(L + '_TIM', '7', 1); /* nét trang trí: kèm đường gốc ở lớp tắt */
    if (c && c.nhom === 'lo' && mt.cls0 != null && mt.cls0 !== o.cls) { goc('DOI_LOAI_DAT', '#16711935', 1); const p = W(o.subs[0].n[0]); them(E, { t: 'TEXT', L: 'DOI_LOAI_DAT', c: '#16711935', op: 1, s: `${mt.h || ''} ${mt.la || ''} -> ${c.name}`.trim(), p, h: 5 / k, w: 1, g: 0, a: 0, st: kieuChu('Arial') }) }
  }
  { const g = cay(legendSvg()); if (g.firstElementChild) { const n = g.firstElementChild; if (doc.legend.vien === 1) n.setAttribute('fill', 'none'); else n.remove(); di(g, lop('BV_Ten_Chugiai'), E, 1) } }

  /* ký hiệu của tôi: BLOCK và INSERT thật, sửa block trong CAD là mọi bản đổi theo; bản có màu, chữ, độ trong riêng thì xuất nét rời */
  function khChen(o, lo, op) {
    const K = khoiDef(o.st.kh), st = o.st, chu = K && K.h.some(z => z.t === 'text'); if (!K || op < .995 || (st.op ?? 1) < 1 || st.t || st.nen || (st.lat && chu) || (st.color && K.m && st.color.toLowerCase() !== K.m)) return false;
    let b = KHB.get(st.kh); if (!b) { let n = dxfTen('KH_' + K.ten), i = 2; while (KH.some(x => x.n.toLowerCase() === n.toLowerCase())) n = dxfTen('KH_' + K.ten) + '_' + i++; b = { n, E: [], L: '0' }; di(cay(symSvg({ x: 0, y: 0, st: { k: 'khoi', kh: st.kh, s: K.r } }, true)), '0', b.E, 1, [1 / k, 0, 0, -1 / k, 0, 0]); KHB.set(st.kh, b); KH.push(b) }
    const q = st.s / K.r; them(E, { t: 'INSERT', L: lop(lo.name), c: '7', op: 1, n: b.n, p: W([o.x, o.y]), sx: q, sy: st.lat ? -q : q, g: -(st.rot || 0) }); return true
  }

  /* kích thước: đối tượng DIMENSION thật, hình lấy từ app */
  function kichThuoc(o, op) {
    const K = o.kt, S = styleOf(o), L = lop('KICH_THUOC'), h = ktHinh(o), N = o.subs[0].n.map(W), B = [], c = mauDxf(dxfMau(S.stroke || '#333333') || [0, 0, 0]); di(cay(ktSvg(o, true)), L, B, op); const T = W(h.T.p), goc3 = K.k === 'dan'; let hs = 1, do_ = 0;
    if (goc3) do_ = doKt(o) * Math.PI / 180; else { hs = doKt(o); do_ = K.k === 'dra' ? dist(N[0], N[1]) : K.k === 'ddi' ? 2 * dist(N[0], N[1]) : dist(W(h.A), W(h.B)); hs = do_ ? hs / do_ : 1 }
    const kd = { h: K.s / k * .716, m: K.m / k, go: K.go / k, vuot: K.vuot / k, le: Math.max(0, Math.min(4, Math.round(+K.le || 0))), hs: +hs.toPrecision(6), mui: K.mui, dv: K.dv || '', w: Math.max(0, lw((S.sw ?? .4))), f: kieuChu(DXF_FONT.includes(K.f) ? K.f : 'Arial', K.b), c }, key = JSON.stringify(kd); if (!DS.has(key)) DS.set(key, Object.assign({ n: 'CSD_DIM_' + (DS.size + 1) }, kd)); const kh = { n: '*D' + (KH.length + 1), E: B, L }; KH.push(kh);
    them(E, { t: 'DIMENSION', L, c, op, k: K.k, N, A: h.A && W(h.A), D: h.B && W(h.B), T, kh: kh.n, st: DS.get(key).n, chu: K.chu || '', do_, goc: -(K.goc || 0), tay: K.k === 'dan' ? N[4] : K.k === 'dli' || K.k === 'dal' ? N[3] : 1 })
  }

  /* ---------- giá trị chung của lớp ---------- */
  const T7 = new Map(); for (const e of E) { let q = T7.get(e.L); if (!q) T7.set(e.L, q = { c: {}, w: {}, l: {}, n: 0 }); const d = (m, v, n) => m[v] = (m[v] || 0) + n; d(q.c, e.c, e.t === 'HATCH' ? /^DAT_/.test(e.L) && !e.N ? 1.01 : .001 : 1); if (e.t === 'LWPOLYLINE') { d(q.w, e.w, 1); d(q.l, e.l, 1) } }
  for (const [n, l] of LOP) { const q = T7.get(n) || { c: {}, w: {}, l: {} }, nh = (m, d) => (Object.entries(m).sort((a, b) => b[1] - a[1])[0] || [d])[0]; l.c = nh(q.c, '7'); l.w = +nh(q.w, 0); l.l = nh(q.l, 'Continuous') }

  /* ---------- ghi tệp ---------- */
  const O = [], g = (...a) => { for (let i = 0; i < a.length; i += 2) O.push(a[i], typeof a[i + 1] === 'number' && !Number.isInteger(a[i + 1]) ? so(a[i + 1]) : a[i + 1]) }, pt = (m, p) => g(m, so(p[0]), m + 10, so(p[1]), m + 20, 0), aci = c => { if (c === '7') return 7; const v = +c.slice(1), r = v >> 16, a = v >> 8 & 255, b = v & 255; let best = 7, d0 = 1e9; for (let i = 1; i < 256; i++) { const h = aciHex(i), d = (parseInt(h.slice(1, 3), 16) - r) ** 2 + (parseInt(h.slice(3, 5), 16) - a) ** 2 + (parseInt(h.slice(5, 7), 16) - b) ** 2; if (d < d0) { d0 = d; best = i } } return best }, aciN = {}, mauG = (c, am) => { const v = aciN[c] || (aciN[c] = aci(c)); g(62, am ? -v : v); if (c !== '7') g(420, +c.slice(1)) }, sach = s => String(s).replace(/[\r\n]+/g, ' ').replace(/\^/g, '^ ');
  let x0 = 1e99, y0 = 1e99, x1 = -1e99, y1 = -1e99; for (const e of E) for (const p of e.P || (e.B ? e.B.flatMap(z => z.P) : [e.p || e.T])) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]) } if (x0 > x1) x0 = y0 = x1 = y1 = 0;
  const MS = H(), PS = H(), BM = H(), BP = H(); O.push(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1024', 9, '$DWGCODEPAGE', 3, 'ANSI_1258', 9, '$HANDSEED', 5, 'MAM', 9, '$INSUNITS', 70, geo ? 6 : 4, 9, '$MEASUREMENT', 70, 1, 9, '$LTSCALE', 40, 1, 9, '$LWDISPLAY', 290, 1, 9, '$EXTMIN', 10, so(x0), 20, so(y0), 30, 0, 9, '$EXTMAX', 10, so(x1), 20, so(y1), 30, 0, 0, 'ENDSEC', 0, 'SECTION', 2, 'CLASSES', 0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES');
  const bang = (t, ds, f) => { const h = H(); g(0, 'TABLE', 2, t, 5, h, 330, 0, 100, 'AcDbSymbolTable', 70, ds.length); if (t === 'DIMSTYLE') g(100, 'AcDbDimStyleTable', 71, ds.length); for (const x of ds) f(x, h); g(0, 'ENDTAB') }, ghiB = (t, lp, n, h, ha, ma) => g(0, t, ma || 5, ha || H(), 330, h, 100, 'AcDbSymbolTableRecord', 100, lp, 2, n, 70, 0);
  const MUI = { mo: '_Open30', cham: '_Dot', khong: '_None' }, KM = [...new Set([...DS.values()].map(d => MUI[d.mui]).filter(Boolean))].map(n => ({ n, E: [], r: H() })); KH.forEach(b => b.r = H()); const HST = {}; [['Standard'], ...[...ST.values()].map(s => [s.n])].forEach(([n]) => HST[n] = H());
  bang('VPORT', [1], (x, h) => { ghiB('VPORT', 'AcDbViewportTableRecord', '*Active', h); g(10, 0, 20, 0, 11, 1, 21, 1, 12, so((x0 + x1) / 2), 22, so((y0 + y1) / 2), 13, 0, 23, 0, 14, 10, 24, 10, 15, 10, 25, 10, 16, 0, 26, 0, 36, 1, 17, 0, 27, 0, 37, 0, 40, so(Math.max(y1 - y0, (x1 - x0) / 1.8, 1) * 1.05), 41, 1.8, 42, 50, 43, 0, 44, 0, 50, 0, 51, 0, 71, 0, 72, 1000, 73, 1, 74, 3, 75, 0, 76, 0, 77, 0, 78, 0) });
  bang('LTYPE', [{ n: 'ByBlock', v: [] }, { n: 'ByLayer', v: [] }, { n: 'Continuous', v: [] }, ...LT.values()], (x, h) => { ghiB('LTYPE', 'AcDbLinetypeTableRecord', x.n, h); g(3, x.v.length ? 'Net dut ' + x.n : '', 72, 65, 73, x.v.length, 40, so(x.v.reduce((a, b) => a + Math.abs(b), 0))); for (const v of x.v) g(49, so(v), 74, 0) });
  bang('LAYER', [['0', { c: '7', w: 0, l: 'Continuous' }], ...LOP], ([n, l], h) => { ghiB('LAYER', 'AcDbLayerTableRecord', n, h); mauG(l.c, l.tat); g(6, l.l, 370, n === '0' ? -3 : l.w, 390, 0) });
  bang('STYLE', [{ n: 'Standard', f: 'Arial' }, ...ST.values()], (s, h) => { ghiB('STYLE', 'AcDbTextStyleTableRecord', s.n, h, HST[s.n]); g(40, 0, 41, 1, 50, 0, 71, 0, 42, 2.5, 3, '', 4, '', 1001, 'ACAD', 1000, s.f, 1071, (s.b ? 0x2000000 : 0) + (s.i ? 0x1000000 : 0) + 34) });
  bang('VIEW', [], () => { }); bang('UCS', [], () => { }); bang('APPID', ['ACAD'], (n, h) => ghiB('APPID', 'AcDbRegAppTableRecord', n, h));
  bang('DIMSTYLE', [{ n: 'Standard' }, ...DS.values()], (d, h) => { ghiB('DIMSTYLE', 'AcDbDimStyleTableRecord', d.n, h, null, 105); if (!d.h) return; if (d.dv) g(3, '<>' + d.dv); g(40, 1, 41, d.m, 42, d.go, 44, d.vuot, 140, d.h, 142, d.mui === 'xien' ? d.m / 2 : 0, 144, d.hs, 147, d.h * .35, 73, 0, 74, 0, 77, 1, 78, 8, 176, aciN[d.c] || (aciN[d.c] = aci(d.c)), 177, aciN[d.c], 178, aciN[d.c], 179, 1, 271, d.le, 278, 44, 340, HST[d.f]); const m = KM.find(x => x.n === MUI[d.mui]); if (m) g(342, m.r); g(371, d.w, 372, d.w) });
  const KHOI = [{ n: '*Model_Space', r: MS, E: [], b: BM }, { n: '*Paper_Space', r: PS, E: [], b: BP }, ...KM, ...KH]; bang('BLOCK_RECORD', KHOI, (b, h) => { g(0, 'BLOCK_RECORD', 5, b.r, 330, h, 100, 'AcDbSymbolTableRecord', 100, 'AcDbBlockTableRecord', 2, b.n, 340, 0, 70, 0, 280, 1, 281, 0) });
  function ghi(e, chu) {
    const l = LOP.get(e.L) || {}; g(0, e.t, 5, H(), 330, chu, 100, 'AcDbEntity', 8, e.L); if (e.t === 'LWPOLYLINE' && e.l !== l.l) g(6, e.l); if (e.c !== l.c) mauG(e.c); const w = e.t === 'HATCH' && e.N ? lw(e.w) : e.w; if ((e.t === 'LWPOLYLINE' || (e.t === 'HATCH' && e.N)) && w !== l.w) g(370, w < 0 ? 211 : w); if (e.op < .995) g(440, 0x2000000 + Math.max(26, Math.round(e.op * 255)));
    if (e.t === 'LWPOLYLINE') { g(100, 'AcDbPolyline', 90, e.P.length, 70, (e.kin ? 1 : 0) + 128, 43, so(e.W)); for (const p of e.P) { g(10, so(p[0]), 20, so(p[1])); if (p[2]) g(42, so(p[2])) } }
    else if (e.t === 'TEXT') { const p = e.p; g(100, 'AcDbText'); pt(10, p); g(40, so(e.h), 1, sach(e.s), 50, so(e.g), 41, so(e.w), 7, e.st, 72, e.a); if (e.a) pt(11, p); g(100, 'AcDbText') }
    else if (e.t === 'HATCH') {
      const M = e.m && DXF_MAU[e.m[0]]; g(100, 'AcDbHatch', 10, 0, 20, 0, 30, 0, 210, 0, 220, 0, 230, 1, 2, e.N ? M ? M[0] : dxfTen('CSD_' + (e.m ? e.m[0] : 'MAU')).toUpperCase() : 'SOLID', 70, e.N ? 0 : 1, 71, 0, 91, e.B.length); e.B.forEach((z, i) => { const co = z.P.some(p => p[2]) ? 1 : 0; g(92, i ? 18 : 3, 72, co, 73, 1, 93, z.P.length); for (const p of z.P) { g(10, so(p[0]), 20, so(p[1])); if (co) g(42, so(p[2])) } g(97, 0) });
      g(75, 0, 76, e.N && !M ? 2 : 1); if (e.N) { g(52, so(M ? M[1] - e.m[2] : 0), 41, so(M ? e.m[1] * M[2] / 3.175 : 1), 77, 0, 78, e.N.length); for (const n of e.N) { g(53, so(n.g), 43, so(n.p[0]), 44, so(n.p[1]), 45, so(n.o[0]), 46, so(n.o[1]), 79, n.d.length); for (const d of n.d) g(49, so(d)) } } g(98, 0);
      if (e.G) { const [t, a, b, q] = e.G, v = c => Math.round(c[0]) * 65536 + Math.round(c[1]) * 256 + Math.round(c[2]); g(450, 1, 451, 0, 460, so(q * Math.PI / 180), 461, 0, 452, 0, 462, 0, 453, 2, 463, 0, 63, 5, 421, v(a), 463, 1, 63, 2, 421, v(b), 470, t) }
    } else if (e.t === 'INSERT') { g(100, 'AcDbBlockReference', 2, e.n); pt(10, e.p); g(41, so(e.sx), 42, so(e.sy), 43, so(e.sx), 50, so(e.g))
    } else if (e.t === 'DIMENSION') {
      const N = e.N, k3 = e.k; g(100, 'AcDbDimension', 280, 0, 2, e.kh); const p10 = k3 === 'dra' ? N[0] : k3 === 'ddi' ? [2 * N[0][0] - N[1][0], 2 * N[0][1] - N[1][1]] : k3 === 'dan' ? N[3] : e.D; pt(10, p10); pt(11, e.T); g(70, ({ dli: 0, dal: 1, ddi: 3, dra: 4, dan: 5 })[k3] + 32 + (e.tay ? 128 : 0), 71, 5, 42, so(e.do_), 1, sach(e.chu), 3, e.st);
      if (k3 === 'dli' || k3 === 'dal') { g(100, 'AcDbAlignedDimension'); pt(13, N[0]); pt(14, N[1]); if (k3 === 'dli') g(50, so(e.goc), 100, 'AcDbRotatedDimension') } else if (k3 === 'dan') { g(100, 'AcDb3PointAngularDimension'); pt(13, N[1]); pt(14, N[2]); pt(15, N[0]) } else { g(100, k3 === 'dra' ? 'AcDbRadialDimension' : 'AcDbDiametricDimension'); pt(15, N[1]); g(40, 0) }
    }
  }
  g(0, 'ENDSEC', 0, 'SECTION', 2, 'BLOCKS'); for (const b of KHOI) {
    const ps = b.n === '*Paper_Space', L = b.L || '0'; g(0, 'BLOCK', 5, H(), 330, b.r, 100, 'AcDbEntity'); if (ps) g(67, 1); g(8, L, 100, 'AcDbBlockBegin', 2, b.n, 70, b.n.startsWith('*D') ? 1 : 0, 10, 0, 20, 0, 30, 0, 3, b.n, 1, ''); for (const e of b.E) ghi(e, b.r);
    const net = (P, kin, w) => { g(0, 'LWPOLYLINE', 5, H(), 330, b.r, 100, 'AcDbEntity', 8, '0', 62, 0, 100, 'AcDbPolyline', 90, P.length, 70, kin, 43, w); for (const p of P) { g(10, p[0], 20, p[1]); if (p[2]) g(42, p[2]) } }; if (b.n === '_Open30') net([[-1, .26794919], [0, 0], [-1, -.26794919]], 0, 0); if (b.n === '_Dot') { net([[-.25, 0, 1], [.25, 0, 1]], 1, .5); net([[-1, 0], [-.5, 0]], 0, 0) }
    g(0, 'ENDBLK', 5, H(), 330, b.r, 100, 'AcDbEntity'); if (ps) g(67, 1); g(8, L, 100, 'AcDbBlockEnd')
  }
  g(0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES'); for (const e of E) ghi(e, MS);
  const D0 = H(), D1 = H(); g(0, 'ENDSEC', 0, 'SECTION', 2, 'OBJECTS', 0, 'DICTIONARY', 5, D0, 330, 0, 100, 'AcDbDictionary', 281, 1, 3, 'ACAD_GROUP', 350, D1, 0, 'DICTIONARY', 5, D1, 330, D0, 100, 'AcDbDictionary', 281, 1, 0, 'ENDSEC', 0, 'EOF'); O[O.indexOf('MAM')] = H(); return O.join('\r\n') + '\r\n'
}
