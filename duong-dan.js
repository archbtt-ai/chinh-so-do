'use strict';
/* Đường dẫn nối nhãn với lô, tuyến, ký hiệu khi nhãn phải đặt ra ngoài (như callout của QGIS).
   st.dan = {k:'gap'|'thang', dau:'cham'|'mui'|'', id: hình đích, u,v: chỗ trỏ theo tỷ lệ khung hình đích, p: điểm trỏ tự do, mau, sw, tu: 1 = tự thêm}
   Đầu trỏ tính lại mỗi lần vẽ nên dời nhãn hay dời lô đều nối đúng. Nhãn còn nằm trong lô thì không vẽ. */
const dnHop = z => { const X = [], Y = []; for (const s of z.subs) for (const p of flat(s, 8)) { X.push(p[0]); Y.push(p[1]) } return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] };
function dnTam(f) { const c = tamVung(f); if (trongVung(c, f) && kcCanh(c, f) > 1) return c; const X = f.map(p => p[0]), Y = f.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), d = Math.min(...Y), e = Math.max(...Y); let m = c, k = -1e9; for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) { const p = [a + (b - a) * i / 14, d + (e - d) * j / 14], q = kcCanh(p, f); if (q > k) { k = q; m = p } } return m }
const dnTamChu = P => [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length];
/* điểm trỏ; null khi không còn đích */
function dnDich(o, P) {
  const D = o.st.dan, z = D.id && idx[D.id]; if (!z) return D.p || null; if (z.t !== 'path') return [z.x, z.y]; if (D.u != null) { const b = dnHop(z); return [b[0] + D.u * (b[2] - b[0]), b[1] + D.v * (b[3] - b[1])] }
  const f = flat(z.subs[0], 8); if (z.subs[0].c) return dnTam(f); const c = dnTamChu(P || polyOf(o)); let m = null, k = 1e9; for (let i = 1; i < f.length; i++) { const a = f[i - 1], b = f[i], x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * x + (c[1] - a[1]) * y) / (x * x + y * y || 1))), q = [a[0] + x * t, a[1] + y * t], d = dist(q, c); if (d < k) { k = d; m = q } } return m
}
/* các điểm của đường dẫn, từ mép nhãn tới đích; null khi không cần vẽ */
function dnDiem(o) {
  const D = o.st.dan; if (!D || !D.k) return null; const P = polyOf(o), T = dnDich(o, P), z = D.id && idx[D.id]; if (!T || !P.length) return null; const c = dnTamChu(P), cs = (chuThuc(o).st || o.st).size, h = cs * (o.st.the ? .6 : .2);
  if (z && z.t === 'path' && z.subs[0].c && D.u == null && trongVung(c, flat(z.subs[0], 8))) return null; const N = gcNo(P, h); if (trongVung(T, N)) return null;
  const b = gcHop(N), s = cs * .9; let A = null, E = null; if (D.k === 'gap' && (T[0] < b[0] - s || T[0] > b[2] + s)) { const tr = T[0] < c[0], y = (b[1] + b[3]) / 2; A = [tr ? b[0] : b[2], y]; E = [A[0] + (tr ? -s : s), y] }
  else { let k = 1; for (let i = 0; i < 4; i++) { const p = N[i], q = N[(i + 1) % 4], x = T[0] - c[0], y = T[1] - c[1], X = q[0] - p[0], Y = q[1] - p[1], w = x * Y - y * X; if (Math.abs(w) < 1e-9) continue; const t = ((p[0] - c[0]) * Y - (p[1] - c[1]) * X) / w, u = ((p[0] - c[0]) * y - (p[1] - c[1]) * x) / w; if (t > 0 && t < k && u >= -.001 && u <= 1.001) k = t } A = [c[0] + (T[0] - c[0]) * k, c[1] + (T[1] - c[1]) * k] }
  let F = T; const g = E || A, l = dist(g, T) || 1, r = z && z.t === 'sym' ? (z.st.s || 10) * 1.05 : 0; if (r) { if (l <= r) return null; F = [T[0] + (g[0] - T[0]) * r / l, T[1] + (g[1] - T[1]) * r / l] } return { P: E ? [A, E, F] : [A, F], cs, T: F }
}
function danSvg(o) {
  const H = dnDiem(o); if (!H) return ''; const D = o.st.dan, m0 = chuThuc(o).st.color || '#333333', m = D.mau || (sangMau(m0) > .75 ? '#333333' : m0), w = D.sw || Math.max(.3, H.cs * .06), n = H.P.length, [a, b] = [H.P[n - 2], H.P[n - 1]], g = Math.atan2(b[1] - a[1], b[0] - a[0]), l = H.cs * .55; let Q = H.P, d = '';
  if (D.dau === 'mui') { const p = (x, y) => [R(b[0] + Math.cos(g) * x - Math.sin(g) * y), R(b[1] + Math.sin(g) * x + Math.cos(g) * y)].join(' '); d = `<path d="M${p(0, 0)}L${p(-l, l * .32)}L${p(-l, -l * .32)}Z" fill="${m}"/>`; if (dist(a, b) > l) Q = [...H.P.slice(0, -1), [b[0] - Math.cos(g) * l * .8, b[1] - Math.sin(g) * l * .8]] } else if (D.dau) d = `<circle cx="${R(b[0])}" cy="${R(b[1])}" r="${R(Math.max(w * 1.3, H.cs * .15))}" fill="${m}"/>`;
  return `<path d="M${Q.map(p => p.map(R).join(' ')).join('L')}" fill="none" stroke="${m}" stroke-width="${R(w)}" stroke-linejoin="round"/>${d}`
}
/* hình nằm dưới điểm p: ký hiệu, rồi lô nhỏ nhất, rồi tuyến gần */
function dnHinh(p, tru) { let m = null, s = 1e18; const hien = o => o.id !== tru && !o.an && !o.kt && lVis(layerOf(o.layer)); for (const o of doc.objects) if (o.t === 'sym' && hien(o) && dist([o.x, o.y], p) < (o.st.s || 10)) return o; for (const o of doc.objects) { if (o.t !== 'path' || !o.subs[0].c || !hien(o)) continue; const b = dnHop(o), a = (b[2] - b[0]) * (b[3] - b[1]); if (a < s && a < doc.w * doc.h * .5 && p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3] && trongVung(p, flat(o.subs[0], 8))) { s = a; m = o } } return m }
function dnTro(o, p) { const D = Object.assign({}, o.st.dan), z = dnHinh(p, o.id); delete D.u; delete D.v; delete D.p; delete D.id; delete D.tu; if (z) { D.id = z.id; if (z.t === 'path') { const b = dnHop(z); D.u = +((p[0] - b[0]) / (b[2] - b[0] || 1)).toFixed(4); D.v = +((p[1] - b[1]) / (b[3] - b[1] || 1)).toFixed(4) } } else D.p = p.map(R); o.st.dan = D }
function dnBat(o, k) {
  if (!k) { delete o.st.dan; return } if (o.st.dan) { o.st.dan = Object.assign({}, o.st.dan, { k }); delete o.st.dan.tu; return } const N = o.st.neo, c = dnTamChu(polyOf(o)), D = { k, dau: 'cham' }; if (N && idx[N.id]) D.id = N.id; else { const z = dnHinh(c, o.id); if (z) D.id = z.id; else D.p = [R(c[0] - o.st.size * 5), R(c[1] + o.st.size * 4)] } o.st.dan = D
}
/* nhãn bám lô bị kéo ra ngoài: tự thêm đường dẫn; kéo vào lại thì tự bỏ */
function dnTuDong(o, f, q) { const N = o.st.neo, D = o.st.dan; if (!trongVung(q, f)) { if (!D) o.st.dan = { k: 'gap', dau: 'cham', id: N.id, tu: 1 } } else if (D && D.tu) delete o.st.dan }
/* nhãn đặt ngoài lô: giữ đúng chỗ, đủ cỡ, chữ đậm theo màu lô */
function dnNgoai(o, st, N, S, f, c0) { const p = [c0[0] + N.dx, c0[1] + N.dy]; if (trongVung(p, f)) return null; const m = N.mau && S.fill ? tron2(S.fill, '#000000', .6) : sangMau(st.color) > .75 ? '#333333' : st.color; return { x: R(p[0]), y: R(p[1]), s: chuHoa(o.s, st.hoa).normalize('NFC').trim(), rot: 0, size: st.size, mau: m, halo: st.halo || R(st.size * .16), nho: false } }
/* xóa hình đích: nhãn giữ điểm trỏ cũ, đường tự thêm thì bỏ */
function dnGo(o, ids) { const D = o.st.dan; if (!D || !ids.includes(D.id)) return; if (D.tu) { delete o.st.dan; return } const p = dnDich(o); o.st.dan = Object.assign({}, D, { p: p.map(R) }); delete o.st.dan.id; delete o.st.dan.u; delete o.st.dan.v }
const dnBien = (o, f) => { const D = o.st && o.st.dan, H = o.st && o.st.the; if (H && H.tro) o.st = Object.assign({}, o.st, { the: Object.assign({}, H, { tro: f(H.tro).map(R) }) }); if (D && D.p && !D.id) o.st = Object.assign({}, o.st, { dan: Object.assign({}, D, { p: f(D.p).map(R) }) }) };
const dnTheo = (o, ids) => !!(o.st && o.st.dan && o.st.dan.id && ids.includes(o.st.dan.id));
function dnTay(o, k) { if (o.t !== 'text' || !o.st.dan) return ''; const H = dnDiem(o); return H ? `<circle data-t="1" cx="${R(H.T[0])}" cy="${R(H.T[1])}" r="${6 * k}" fill="#fff" fill-opacity=".6" stroke="#db2777" stroke-width="${1.6 * k}" style="cursor:move"/>` : '' }
function dnFields(s) {
  const D = s.dan || {}, o = (L, v) => L.map(x => `<option value="${x[0]}" ${(v || '') === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('');
  return `<h4>Đường dẫn nhãn</h4><div class="r"><label>Kiểu</label><select data-dn="k">${o([['', 'Không'], ['gap', 'Gấp khúc'], ['thang', 'Thẳng']], D.k)}</select></div>${D.k ? `<div class="r"><label>Đầu trỏ</label><select data-dn="dau">${o([['cham', 'Chấm tròn'], ['mui', 'Mũi tên'], ['', 'Không']], D.dau)}</select></div><div class="r"><label>Màu</label><input type="color" data-dn="mau" value="${/^#[0-9a-f]{6}$/i.test(D.mau || '') ? D.mau : '#333333'}"><button class="mini" data-dnx="mau">Theo chữ</button></div><div class="r"><label>Độ dày (pt)</label><input type="number" data-dn="sw" min="0" max="10" step=".05" value="${D.sw || ''}" placeholder="tự tính"></div><div class="note">Kéo nút tròn hồng để đổi chỗ trỏ. Nhãn còn nằm trong lô thì đường dẫn không hiện.</div>` : ''}`
}
function dnDoi(k, v) { const ids = sel.filter(i => idx[i].t === 'text'); if (!ids.length) return toast('Chọn nhãn chữ trước.'); act(ids, () => ids.forEach(i => { const o = idx[i]; if (k === 'k') dnBat(o, v); else if (o.st.dan) { const D = Object.assign({}, o.st.dan); if (v === '' && k !== 'dau') delete D[k]; else D[k] = v; o.st.dan = D } })); checkLater() }
function dnInit() {
  const B = $('#body'); LENH.LD = ['Đường dẫn nhãn (Leader)', () => { const T = sel.map(i => idx[i]).filter(o => o.t === 'text'); dnDoi('k', T.length && T.every(o => o.st.dan) ? '' : 'gap'); if (T.length && T.every(o => o.st.dan && !dnDiem(o))) toast('Nhãn còn nằm trong lô: kéo ra ngoài thì đường dẫn hiện.', 3500) }]; Object.assign(DAYDU, { LEADER: 'LD', MLEADER: 'LD', QLEADER: 'LD' });
  B.addEventListener('change', e => { const k = e.target.dataset.dn; if (!k) return; e.stopImmediatePropagation(); dnDoi(k, k === 'sw' ? (+e.target.value > 0 ? +e.target.value : '') : e.target.value) }, true); B.addEventListener('click', e => { const b = e.target.closest('[data-dnx]'); if (b) dnDoi(b.dataset.dnx, '') })
}
