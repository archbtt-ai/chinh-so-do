'use strict';
/* Cầu nối Clipper2 (clipper2.js, BSL-1.0): Offset vùng kín (O) và dò biên hatch (H, BH, BO).
   Thiếu thư viện hoặc lỗi thì nơi gọi tự quay về cách cũ. */
const C2P = 3, C2E = .02;
const c2Co = () => !!(window.C2 && C2.inflatePathsD);
const c2D = P => P.map(q => ({ x: q[0], y: q[1] }));
const c2A = P => P.map(q => [q.x, q.y]);
const c2Dt = P => { let z = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; z += a[0] * b[1] - b[0] * a[1] } return z / 2 };
let c2Nho = null;
const c2Van = (A, B) => { let h = 2166136261; for (const f of A) { h = Math.imul(h ^ f.length, 16777619); for (const q of f) h = Math.imul(h ^ Math.round(q[0] * 1000), 16777619) ^ Math.imul(Math.round(q[1] * 1000), 2246822519) } return h + ':' + A.length + ':' + B.join('') };
const c2Huong = (P, s) => Math.sign(c2Dt(P)) === s ? P : P.slice().reverse();
/* nét kín chỉ gồm đoạn thẳng (không tay nắm cong, không mũi) */
const c2Thang = s => !!s.c && s.n.length > 2 && s.n.every(n => n.length < 6 || (n[2] == null && n[4] == null)) && !s.n.some(n => typeof coMui === 'function' && coMui(n));

/* Offset vùng kín: d > 0 nở ra, d < 0 thu vào; goc 0 nhọn, 1 tròn, 2 vát (OFFSETGAPTYPE). Trả mảng sub. */
function c2Offset(s, d, goc) {
  const J = C2.JoinType, j = goc === 1 ? J.Round : goc === 2 ? J.Square : J.Miter, P = s.n.map(n => [n[0], n[1]]);
  let r = C2.inflatePathsD([c2D(P)], d, j, C2.EndType.Polygon, 50, C2P, Math.max(.01, Math.abs(d) / 400));
  r = C2.simplifyPathsD(r, .005, true).filter(Q => Q.length > 2 && Math.abs(C2.areaD(Q)) > 1e-3);
  return r.map(Q => ({ c: 1, n: c2A(Q).map(q => [R(q[0]), R(q[1])]) }));
}

/* Dò biên quanh điểm p: nét → dải mỏng, hợp bằng Clipper2, lấy lỗ chứa p. Trả cùng dạng doBien. */
function doBienC(p, rect, khe, bo) {
  const L = [], own = [], kin = [], ends = []; let ns = 0;
  const trongR = q => q[0] <= rect[2] && q[2] >= rect[0] && q[1] <= rect[3] && q[3] >= rect[1], inR = q => q[0] > rect[0] && q[0] < rect[2] && q[1] > rect[1] && q[1] < rect[3];
  for (const o of doc.objects) {
    if (o.t !== 'path' || phu(o) || o.an || !lVis(layerOf(o.layer)) || (bo && bo.has(o.id))) continue; if (!trongR(bboxOf2(o))) continue;
    for (const s of o.subs) { const f = flat(s, 12).filter((q, i, a) => !i || dist(q, a[i - 1]) > 1e-4); if (f.length < 2) continue; const k = !!s.c && f.length > 2; if (k && dist(f[0], f[f.length - 1]) < 1e-4) f.pop(); L.push(f); own.push(o.id); kin.push(k); ns += f.length; if (!k) ends.push([f[0], L.length - 1, 0], [f[f.length - 1], L.length - 1, f.length - 2]) }
  }
  if (!L.length) return { ho: [] }; if (ns > 60000) return { qua: 1 };
  /* lưới đoạn để tìm gần */
  const S = []; L.forEach((f, li) => { const n = kin[li] ? f.length : f.length - 1; for (let i = 0; i < n; i++) S.push([f[i], f[(i + 1) % f.length], li, i]) });
  const G = Math.max(rect[2] - rect[0], rect[3] - rect[1]) / Math.min(200, Math.max(24, Math.sqrt(S.length))), M = Math.max(G, khe), cell = new Map(), key = (x, y) => x * 1000003 + y, ix = v => Math.floor(v / G);
  S.forEach(([a, b], i) => {
    const x0 = ix(Math.max(rect[0] - M, Math.min(a[0], b[0]))), x1 = ix(Math.min(rect[2] + M, Math.max(a[0], b[0]))), y0 = ix(Math.max(rect[1] - M, Math.min(a[1], b[1]))), y1 = ix(Math.min(rect[3] + M, Math.max(a[1], b[1]))), l = dist(a, b) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const cx = (x + .5) * G, cy = (y + .5) * G; if (Math.abs((cx - a[0]) * n[0] + (cy - a[1]) * n[1]) > G) continue; const k = key(x, y); let z = cell.get(k); if (!z) cell.set(k, z = []); z.push(i) }
  });
  const chieu = (q, u, v) => { const dx = v[0] - u[0], dy = v[1] - u[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((q[0] - u[0]) * dx + (q[1] - u[1]) * dy) / l)) : 0; return [u[0] + dx * t, u[1] + dy * t] };
  const gan = (q, r, loai) => { const out = [], xem = new Set(); for (let x = ix(q[0] - r); x <= ix(q[0] + r); x++) for (let y = ix(q[1] - r); y <= ix(q[1] + r); y++) for (const i of cell.get(key(x, y)) || []) { if (xem.has(i)) continue; xem.add(i); if (loai && !loai(i)) continue; const z = chieu(q, S[i][0], S[i][1]), d = dist(z, q); if (d <= r) out.push([d, i, z]) } return out.sort((a, b) => a[0] - b[0]) };
  /* bù khe: nối đầu hở vào nét gần nhất; đầu không chạm gì là đầu hở */
  const cau = [], ho = []; for (const [q, li, si] of ends) { const g = gan(q, Math.max(khe, C2E * 2), i => !(S[i][2] === li && S[i][3] === si)); if (g.length && g[0][0] <= C2E * 2) continue; if (khe > 0 && g.length) cau.push([q, g[0][2]]); else if (inR(q)) ho.push(q) }
  /* mực = nét nở C2E; vùng trống trong mực là các vùng kín */
  const E = C2.EndType, J = C2.JoinType, mo = L.filter((f, i) => !kin[i]).concat(cau).map(c2D), dong = L.filter((f, i) => kin[i]).map(c2D);
  const van = c2Van(L.concat(cau), kin); if (c2Nho && c2Nho.van === van) return c2Tim(c2Nho.T, p, L, own, kin, S, gan, ho);
  let ink = []; if (mo.length) ink = ink.concat(C2.inflatePathsD(mo, C2E, J.Miter, E.Square, 4, C2P)); if (dong.length) ink = ink.concat(C2.inflatePathsD(dong, C2E, J.Miter, E.Joined, 4, C2P));
  const T = new C2.PolyTreeD(); C2.booleanOpDWithPolyTree(C2.ClipType.Union, ink, null, T, C2.FillRule.NonZero, C2P); c2Nho = { van, T };
  return c2Tim(T, p, L, own, kin, S, gan, ho);
}
/* tìm lỗ chứa p trong cây vùng, dựng biên, đảo, nét nguồn */
function c2Tim(T, p, L, own, kin, S, gan, ho) {
  const E = C2.EndType, J = C2.JoinType, pt = { x: p[0], y: p[1] }, chua = P => C2.pointInPolygonD(pt, P, C2P) === C2.PointInPolygonResult.IsInside;
  let nut = null; const tim = n => { for (let i = 0; i < n.count; i++) { const c = n.child(i); if (c.poly && chua(c.poly)) { nut = c; tim(c); return } } }; tim(T);
  if (!nut || !nut.isHole) return { ho };
  const no = (P, d) => C2.simplifyPathsD(C2.inflatePathsD([P], d, J.Miter, E.Polygon, 20, C2P), C2E / 2, true).filter(Q => Q.length > 2 && Math.abs(C2.areaD(Q)) > .01).map(Q => Q.map(q => [Math.round(q.x * 100) / 100, Math.round(q.y * 100) / 100]));
  const vong = no(nut.poly, C2E * 1.05).sort((a, b) => Math.abs(c2Dt(b)) - Math.abs(c2Dt(a)))[0]; if (!vong) return { ho };
  const loop = c2Huong(vong, 1), dao = []; for (let i = 0; i < nut.count; i++) { const c = nut.child(i); if (c.poly) no(c.poly, -C2E * 1.05).forEach(P => dao.push(c2Huong(P, -1))) }
  const src = new Set(), thuoc = P => P.forEach((q, i) => { const r = P[(i + 1) % P.length]; for (const z of [q, [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]]) for (const [, k] of gan(z, C2E * 4)) src.add(own[S[k][2]]) }); thuoc(loop);
  return { loop, dao, daoIdx: dao, thuocDao: () => dao.forEach(thuoc), src, ho: [] };
}
