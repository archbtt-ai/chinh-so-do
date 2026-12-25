'use strict';
/* Ký hiệu của tôi: gom vài hình thành một mẫu, chèn nhiều bản; sửa mẫu thì mọi bản đổi theo (như Block của AutoCAD, Component của Figma).
   Mẫu: doc.khoi[ma] = {ten, v (lúc sửa), r (nửa cỡ gốc, pt), b: khung quanh gốc 0,0, m: màu chính, h: [hình]}. Đi kèm sơ đồ nên mở máy nào cũng đủ.
   Bản chèn: t 'sym', st {k:'khoi', kh: ma, s, rot, op, lat, color: màu riêng, t: chữ riêng}. Kho dùng chung các sơ đồ nằm trên trình duyệt ('csd-khoi'). */
let khS = null; const khNho = new Map();
const khKho = () => LS('csd-khoi') || {}, laKhoi = o => !!(o && o.t === 'sym' && o.st.k === 'khoi');
const khoiDef = ma => (doc && doc.khoi && doc.khoi[ma]) || khKho()[ma] || khNho.get(ma) || null;
function khKhoGhi(f) { const K = khKho(); f(K); try { localStorage.setItem('csd-khoi', JSON.stringify(K)); return true } catch (e) { toast('Kho ký hiệu trên trình duyệt đã đầy: xuất kho ra tệp rồi xóa bớt.', 6000); return false } }
const khMauChinh = h => { const D = {}; for (const m of JSON.stringify(h).toLowerCase().match(/#[0-9a-f]{6}\b/g) || []) { const [r, g, b] = [1, 3, 5].map(i => parseInt(m.slice(i, i + 2), 16)); if (Math.max(r, g, b) - Math.min(r, g, b) > 18) D[m] = (D[m] || 0) + 1 } return (Object.entries(D).sort((a, b) => b[1] - a[1])[0] || [''])[0] };
/* gọi giữa begin() và commit(): chép mẫu vào sơ đồ nếu chưa có */
function khoiVao(st) { if (!st || st.k !== 'khoi') return; if (!(doc.khoi && doc.khoi[st.kh])) { const K = khoiDef(st.kh); if (K) doc.khoi = Object.assign({}, doc.khoi, { [st.kh]: clone(K) }) } }

/* ---------- vẽ ---------- */
/* bản lật gương: chữ vẫn đọc xuôi như MIRRTEXT = 0 của AutoCAD; c là tâm chữ trong mẫu */
function khChuLat(z, rot) { const c = dnTamChu(polyOf(z)), g = (rot + (z.st.rot || 0)) * Math.PI / 180; if (Math.cos(g) > -.01) return [z, c]; return [Object.assign({}, z, { x: 2 * c[0] - z.x, y: 2 * c[1] - z.y, st: Object.assign({}, z.st, { rot: (z.st.rot || 0) + 180 }) }), c] }
function khHinh(K, st) { let h = K.h; if (st.color && K.m && st.color.toLowerCase() !== K.m) h = JSON.parse(JSON.stringify(h).replace(new RegExp(K.m, 'gi'), st.color)); if (st.t) { const i = h.findIndex(z => z.t === 'text'); if (i >= 0) { h = h.slice(); h[i] = Object.assign({}, h[i], { s: String(st.t) }) } } return h }
function khoiVe(o, exp) {
  const K = khoiDef(o.st.kh), st = o.st; if (!K) return KHD.nut[1]('#94a3b8', '#ffffff'); const q = 10 / K.r, B = K.b, L = khHinh(K, st).map(z => { if (!st.lat || z.t !== 'text') return objSvg(z, true); const [t, c] = khChuLat(z, st.rot || 0); return `<g transform="translate(0 ${+(2 * c[1]).toFixed(4)}) scale(1 -1)">${objSvg(t, true)}</g>` }).join('');
  return `<g transform="scale(${+q.toPrecision(8)} ${+(st.lat ? -q : q).toPrecision(8)})">${L}${exp ? '' : `<rect x="${B[0]}" y="${B[1]}" width="${R(B[2] - B[0])}" height="${R(B[3] - B[1])}" fill="#000" fill-opacity="0" pointer-events="all"/>`}</g>`
}
function khKhung(o) { const K = khoiDef(o.st.kh), q = (o.st.s || 10) * 1.05; if (!K) return [-q, -q, q, q]; const k = (o.st.s || 10) / K.r, B = K.b; return o.st.lat ? [B[0] * k, -B[3] * k, B[2] * k, -B[1] * k] : B.map(v => v * k) }

/* ---------- phá, dựng mẫu ---------- */
function khNhan(z, q) { if (z.t === 'path') { z.style = z.style || {}; if (z.style.sw == null) z.style.sw = 1; if (z.style.bo) z.style.bo *= q } nhanHinh(z, q) }
/* các hình rời của một bản chèn, đúng chỗ, đúng cỡ, đúng màu */
function khTach(o) {
  const K = khoiDef(o.st.kh); if (!K) return []; const q = (o.st.s || 10) / K.r, a = (o.st.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), op = o.st.op ?? 1;
  return khHinh(K, o.st).map(h => { let z = clone(h); if (o.st.lat) { if (z.t === 'text') { const [t, c] = khChuLat(z, o.st.rot || 0); z = clone(t); z.y -= 2 * c[1] } else bienHinh2(z, p => [p[0], -p[1]], 1, 0, 0) } khNhan(z, q); bienHinh2(z, p => [o.x + (p[0] * c - p[1] * s) * q, o.y + (p[0] * s + p[1] * c) * q], 1, o.st.rot || 0); if (z.t === 'path' && z.style.ft && z.style.ft.k === 'mau' && o.st.rot) z.style.ft = Object.assign({}, z.style.ft, { goc: R((z.style.ft.goc || 0) + o.st.rot) }); if (op < 1) { if (z.t === 'path') z.style.op = R((z.style.op ?? 1) * op); else if (z.t !== 'text') z.st.op = R((z.st.op ?? 1) * op) } z.id = newId(); idx[z.id] = z; z.layer = o.layer; return z })
}
/* gom hình đang có thành danh sách hình của mẫu, gốc tại c */
function khDung(O, c) {
  const h = []; const nhan = o => {
    if (laKhoi(o)) { khTach(o).forEach(z => { delete idx[z.id]; nhan(z) }); return } if (o.kt) { ktTach(o).forEach(nhan); return } const z = clone(o); if (z.t === 'text') { if (z.st.neo) goNeo(z); delete z.st.dan; if (z.st.the) { z.st.the = Object.assign({}, z.st.the); delete z.st.the.tro } }
    if (z.cls) { z.style = Object.assign({}, clone((doc.classes[z.cls] || {}).style || {}), z.style); delete z.style._bg } for (const k of ['cls', 'meta', 'grp', 'zl', 'an', 'khoa', 'hatch', 'ten', 'layer', 'gis']) delete z[k]; h.push(z)
  }; O.forEach(nhan); let b = [1e9, 1e9, -1e9, -1e9]; for (const z of h) { const sw = z.t === 'path' ? (z.style.stroke ? (z.style.sw ?? 1) / 2 : 0) : 0, P = z.t === 'path' ? [dnHop(z)] : [gcHop(polyOf(z))]; for (const q of P) b = [Math.min(b[0], q[0] - sw), Math.min(b[1], q[1] - sw), Math.max(b[2], q[2] + sw), Math.max(b[3], q[3] + sw)] }
  c = c || [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; h.forEach((z, i) => { bienHinh2(z, p => [p[0] - c[0], p[1] - c[1]]); z.id = 'kh' + i }); return { h, c, b: [b[0] - c[0], b[1] - c[1], b[2] - c[0], b[3] - c[1]].map(R), r: R(Math.max(1, b[2] - b[0], b[3] - b[1]) / 2), m: khMauChinh(h) }
}
const khDuoc = O => O.length && O.every(o => ['path', 'text', 'arrow', 'sym'].includes(o.t));
function khoiTao() {
  if (khS) return toast('Đang sửa mẫu: bấm Xong trước.'); const O = doc.objects.filter(o => sel.includes(o.id)); if (!O.length) return toast('Chọn các hình cần gom thành ký hiệu trước.'); if (!khDuoc(O)) return toast('Ký hiệu chỉ gom nét, vùng, chữ, mũi tên, ký hiệu; bỏ chọn ảnh, hoa gió, thước rồi làm lại.', 4000);
  nhap('Tên ký hiệu', O.length === 1 && O[0].ten || 'Ký hiệu mới', ten => {
    const D = khDung(O), ma = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), K = { ten, v: Date.now(), r: D.r, b: D.b, m: D.m, h: D.h }, tren = O[O.length - 1]; begin(); const o = { id: newId(), t: 'sym', layer: tren.layer, x: R(D.c[0]), y: R(D.c[1]), st: { k: 'khoi', kh: ma, s: D.r, rot: 0 } }; if (layerOf(o.layer).id === 'khung') o.layer = lopVe('ve');
    doc.khoi = Object.assign({}, doc.khoi, { [ma]: K }); doc.objects.splice(doc.objects.indexOf(tren) + 1, 0, o); idx[o.id] = o; removeIds(O.map(z => z.id)); commit(); sel = [o.id]; khKhoGhi(L => L[ma] = clone(K)); if (tool !== 'sel') setTool('sel'); renderAll(); panel(); toast(`Đã tạo ký hiệu "${ten}" và cất vào kho. Chèn thêm ở thẻ Kiểu, mục Ký hiệu của tôi.`, 4500)
  })
}
/* chọn từ kho: thay ký hiệu đang chọn, hoặc cầm trên tay để đặt */
function khoiDat(ma) {
  const K = khoiDef(ma); if (!K) return; khNho.set(ma, K); const ids = sel.filter(i => idx[i].t === 'sym'); if (ids.length) { act(ids, () => { khoiVao({ k: 'khoi', kh: ma }); ids.forEach(i => { const o = idx[i], c = o.st; o.st = { k: 'khoi', kh: ma, s: laKhoi(o) ? c.s : K.r, rot: c.rot || 0 }; if (c.op != null) o.st.op = c.op }) }); renderAll(); panel(); return }
  curSym = { k: 'khoi', kh: ma, s: K.r, rot: 0, color: curSym.color, c2: curSym.c2 }; setTool('sym'); toast('Bấm lên sơ đồ để đặt. Esc để thôi.', 1800)
}
function khoiPha(ids) { const L = ids.filter(i => laKhoi(idx[i])); if (!L.length) return; begin(); const moi = []; for (const i of L) { touch(i); const o = idx[i], Z = khTach(o), v = doc.objects.indexOf(o); Z.forEach(z => { delete z.grp; if (o.grp) z.grp = o.grp.slice() }); doc.objects.splice(v, 0, ...Z); moi.push(...Z.map(z => z.id)) } removeIds(L); commit(); sel = moi; renderAll(); panel(); toast(`Đã phá ${L.length} ký hiệu thành hình rời.`) }

/* ---------- sửa mẫu ---------- */
const khKhoa = o => !!(khS && khS.khac.has(o.id));
/* chạy f với sơ đồ như trước khi sửa mẫu: dùng cho xuất hình, xuất DXF, lưu tệp */
function khTam(f) { const S = khS, ob = doc.objects, ix = idx; khS = null; doc.objects = S.snap.map(s => JSON.parse(s)); reindex(); neoNho.clear(); try { return f() } finally { khS = S; doc.objects = ob; idx = ix; neoNho.clear() } }
function khoiSua(id) {
  const o = idx[id || sel.find(i => laKhoi(idx[i]))]; if (!laKhoi(o)) return toast('Chọn một ký hiệu tự tạo trước.'); if (khS) return; const K = khoiDef(o.st.kh); if (!K) return toast('Sơ đồ này thiếu mẫu của ký hiệu.'); if (!usable(o)) return toast('Ký hiệu nằm ở lớp khóa.');
  if (tool !== 'sel') setTool('sel'); const S = { kh: o.st.kh, ten: K.ten, r: K.r, c: [o.x, o.y], snap: doc.objects.map(z => JSON.stringify(z)), rest: rest(), hist, fut, khac: new Set(doc.objects.filter(z => z !== o).map(z => z.id)), sel: o.id }; const Z = khTach(Object.assign({}, o, { st: { k: 'khoi', kh: o.st.kh, s: K.r, rot: 0 } }));
  doc.objects.splice(doc.objects.indexOf(o), 1, ...Z); delete idx[o.id]; hist = []; fut = []; khS = S; sel = []; vaoNhom = null; bbC = new WeakMap(); renderAll(); const k = K.r * 1.6; fit([o.x - k, o.y - k, o.x + k, o.y + k]); panel(); khThanh()
}
function khTra() { const S = khS; khS = null; doc.objects = S.snap.map(s => JSON.parse(s)); reindex(); Object.assign(doc, JSON.parse(S.rest)); hist = S.hist; fut = S.fut; nodeSel = null; neoNho.clear(); bbC = new WeakMap(); if (tool !== 'sel') setTool('sel'); sel = [S.sel]; khThanh(); return S }
function khoiXong(nhan) {
  if (!khS) return; hideText(); if (pen) endPen(); const O = doc.objects.filter(o => !khS.khac.has(o.id)); let D = null; if (nhan) { if (!O.length) return toast('Mẫu phải còn ít nhất một hình.'); if (!khDuoc(O)) return toast('Ký hiệu không chứa được ảnh, hoa gió, thước: xóa rồi bấm Xong.', 4000); D = khDung(O, khS.c) }
  const S = khTra(); if (nhan) { const K = { ten: S.ten, v: Date.now(), r: S.r, b: D.b, m: D.m, h: D.h }, cu = khoiDef(S.kh); if (cu.m && JSON.stringify(K.h).toLowerCase().includes(cu.m)) K.m = cu.m; if (JSON.stringify([cu.h, cu.b]) !== JSON.stringify([K.h, K.b])) { begin(); doc.khoi = Object.assign({}, doc.khoi, { [S.kh]: K }); commit(); if (khKho()[S.kh]) khKhoGhi(L => L[S.kh] = clone(K)); const n = khDem(S.kh); toast(`Đã sửa mẫu "${S.ten}": ${n} bản trong sơ đồ này đổi theo.`, 3500) } }
  renderAll(); fit(); panel(); checkLater()
}
function khThanh() { let b = $('#khBar'); if (!khS) { if (b) b.remove(); return } if (!b) { b = document.createElement('div'); b.id = 'khBar'; $('#cv').appendChild(b); b.onclick = e => { const k = e.target.dataset.khx; if (k) khoiXong(k === 'xong') } } b.innerHTML = `<span>Đang sửa mẫu <b>${esc(khS.ten)}</b></span><button data-khx="xong" class="ch">Xong</button><button data-khx="bo">Bỏ</button>` }
/* làm mờ mọi hình ngoài mẫu */
const khPhu = () => { if (!khS) return ''; const N = `#ct [data-id]:not(${doc.objects.filter(o => !khS.khac.has(o.id)).map(o => `[data-id="${CSS.escape(o.id)}"]`).join(',') || '#kh0'})`; return `<style>${N}{opacity:.18}${N},${N} *{pointer-events:none!important}</style>` };

/* ---------- bảng, kho ---------- */
const khDem = ma => doc.objects.filter(o => laKhoi(o) && o.st.kh === ma).length;
const khAnh = (K, co = 44) => { const w = K.r * 2.3; return `<svg width="${co}" height="${co}" viewBox="${-w / 2} ${-w / 2} ${w} ${w}">${K.h.map(z => objSvg(z, true)).join('')}</svg>` };
/* mẫu của sơ đồ đang mở trước, rồi tới kho */
function khDs() { const L = Object.assign({}, khKho()); for (const [m, K] of Object.entries(doc.khoi || {})) L[m] = K; return Object.entries(L).sort((a, b) => a[1].ten.localeCompare(b[1].ten, 'vi')) }
const khCu = ma => { const a = (doc.khoi || {})[ma], b = khKho()[ma]; return !!(a && b && b.v > a.v) };
function khLuoiHtml(hop) { const L = khDs().filter(([, K]) => hop([K.ten, 0, 'ký hiệu của tôi'])); if (!L.length && kho.q) return ''; return `<h4>Ký hiệu của tôi</h4>${L.length ? `<div class="ksg nut">${L.map(([m, K]) => `<button data-khd="${m}" title="${esc(K.ten)}">${khAnh(K)}<span>${esc(K.ten)}</span></button>`).join('')}</div>` : '<div class="note">Chọn vài hình rồi bấm Tạo ký hiệu. Sửa mẫu một lần, mọi bản đổi theo.</div>'}<div class="bt"><button data-khb="tao" title="Lệnh B">Tạo từ hình đang chọn</button><button data-khb="ql">Quản lý kho…</button></div>` }
function khoiFields(s) {
  const K = khoiDef(s.kh), chon = sel.length && laKhoi(idx[sel[0]]); if (!K) return '<h4>Ký hiệu của tôi</h4><div class="note">Sơ đồ này thiếu mẫu của ký hiệu.</div>'; const chu = K.h.find(z => z.t === 'text');
  return `<h4>Ký hiệu: ${esc(K.ten)}</h4>${chon ? `<div class="bt"><button data-khb="sua" class="ch" title="Lệnh BE">Sửa mẫu</button><button data-khb="pha">Phá thành hình rời</button><button data-khb="moi">Chọn mọi bản (${khDem(s.kh)})</button></div>${khCu(s.kh) ? `<div class="note">Kho có bản mới hơn của mẫu này.</div><div class="bt"><button data-khcn="${s.kh}">Lấy bản mới từ kho</button></div>` : ''}` : ''}${num('s', 'Cỡ', s.s, .5, 1, Math.max(120, R(K.r * 3)))}${num('rot', 'Góc xoay', s.rot || 0, 5, -180, 180)}${chon ? `${num('op', 'Độ đậm', s.op ?? 1, .05, 0, 1)}${K.m ? col('color', 'Màu riêng', s.color || K.m) : ''}${chu ? `<div class="r"><label>Chữ riêng</label><input type="text" data-p="t" value="${esc(s.t || '')}" placeholder="${esc(chu.s.replace(/\n/g, ' '))}"></div>` : ''}<div class="bt"><button data-khb="goc">Trả màu, chữ, cỡ về mẫu</button></div>` : ''}`
}
function khoiKho() {
  const L = khDs(), K0 = khKho(); hop(`<h3>Ký hiệu của tôi</h3><div style="max-height:52vh;overflow:auto">${L.map(([m, K]) => `<div class="li">${khAnh(K, 30)}<input type="text" data-khten="${m}" value="${esc(K.ten)}"><small>${khDem(m)} bản${K0[m] ? '' : ', chưa có trong kho'}</small>${khCu(m) ? `<button class="mini" data-khcn="${m}">Lấy bản mới</button>` : ''}${K0[m] ? '' : `<button class="mini" data-khcat="${m}">Cất vào kho</button>`}<button class="mini d" data-khxoa="${m}">Xóa</button></div>`).join('') || '<div class="note">Chưa có ký hiệu nào.</div>'}</div><div class="note">Kho nằm trên trình duyệt của máy này. Sang máy khác: xuất kho ra tệp rồi nhập lại. Mẫu đã dùng trong sơ đồ thì luôn đi kèm sơ đồ.</div><div class="bt"><button data-khb="xuat">Xuất kho ra tệp</button><button data-khb="nhap">Nhập kho từ tệp</button></div>`, [['Đóng', null, 'ch']])
}
function khLayMoi(ma) { const K = khKho()[ma]; if (!K) return; begin(); doc.khoi = Object.assign({}, doc.khoi, { [ma]: clone(K) }); commit(); renderAll(); panel(); checkLater(); toast(`Đã lấy bản mới của "${K.ten}": ${khDem(ma)} bản đổi theo.`) }
function khTen(ma, ten) { ten = ten.trim(); if (!ten) return; if (doc.khoi && doc.khoi[ma]) { begin(); doc.khoi = Object.assign({}, doc.khoi, { [ma]: Object.assign({}, doc.khoi[ma], { ten }) }); commit() } if (khKho()[ma]) khKhoGhi(L => L[ma].ten = ten); panel() }
function khXoa(ma) { const n = khDem(ma), K = khoiDef(ma); if (n) return toast(`Sơ đồ đang dùng ${n} bản của "${K.ten}": phá hoặc xóa các bản đó trước.`, 4000); hoi(`Xóa ký hiệu "${K.ten}" khỏi kho? Sơ đồ khác đã dùng vẫn giữ mẫu của nó.`, () => { if (doc.khoi && doc.khoi[ma]) { begin(); doc.khoi = Object.assign({}, doc.khoi); delete doc.khoi[ma]; commit() } khKhoGhi(L => delete L[ma]); khNho.delete(ma); panel(); setTimeout(khoiKho, 0) }, () => setTimeout(khoiKho, 0)) }
/* tệp kho: chỉ nhận đúng cấu trúc, bỏ mọi thứ không phải hình vẽ */
function khSach(K) { if (!K || typeof K !== 'object' || !Array.isArray(K.h) || !K.h.length || !(+K.r > 0) || !Array.isArray(K.b) || K.b.length !== 4 || !K.b.every(Number.isFinite)) return null; if (!K.h.every(z => z && ['path', 'text', 'arrow', 'sym'].includes(z.t) && (z.t === 'path' ? Array.isArray(z.subs) && z.subs.length : z.st && Number.isFinite(z.x) && Number.isFinite(z.y)))) return null; if (/[<>]|\\"|javascript:|url\(/i.test(JSON.stringify(K.h.map(z => z.t === 'text' ? Object.assign({}, z, { s: '' }) : z)))) return null; return { ten: String(K.ten || 'Ký hiệu').slice(0, 80), v: +K.v || Date.now(), r: +K.r, b: K.b, m: /^#[0-9a-f]{6}$/.test(K.m) ? K.m : '', h: K.h } }
function khNhapTep() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json'; i.onchange = async () => { try { const J = JSON.parse(await i.files[0].text()); let n = 0, bo = 0; if (!J.khoi) throw new Error('không phải tệp kho ký hiệu'); if (khKhoGhi(L => { for (const [m, x] of Object.entries(J.khoi)) { const K = /^k[a-z0-9]{4,24}$/.test(m) && khSach(x); if (!K) { bo++; continue } if (!L[m] || L[m].v < K.v) { L[m] = K; n++ } } })) toast(`Đã nhập ${n} ký hiệu${bo ? `, bỏ ${bo} mục hỏng` : ''}.`); panel(); khoiKho() } catch (e) { toast('Không nhập được: ' + e.message, 5000) } }; i.click() }
function khoiInit() {
  Object.assign(LENH, { B: ['Tạo ký hiệu (Block)', khoiTao], BE: ['Sửa mẫu ký hiệu (Bedit)', () => khoiSua()], KH: ['Kho ký hiệu của tôi', khoiKho] }); Object.assign(DAYDU, { BLOCK: 'B', BEDIT: 'BE', REFEDIT: 'BE' });
  addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-khd],[data-khb],[data-khcn],[data-khcat],[data-khxoa]'); if (!b) return; const D = b.dataset, dang = $('#hop').style.display === 'grid'; if (D.khd) return khoiDat(D.khd); if (D.khcn) { khLayMoi(D.khcn); if (dang) khoiKho(); return } if (D.khcat) { khKhoGhi(L => L[D.khcat] = clone(khoiDef(D.khcat))); khoiKho(); return } if (D.khxoa) return khXoa(D.khxoa);
    const k = D.khb; if (k === 'tao') khoiTao(); else if (k === 'ql') khoiKho(); else if (k === 'sua') khoiSua(); else if (k === 'pha') khoiPha(sel.slice()); else if (k === 'moi') { const s = new Set(sel.map(i => idx[i]).filter(laKhoi).map(o => o.st.kh)); sel = doc.objects.filter(o => laKhoi(o) && s.has(o.st.kh) && usable(o)).map(o => o.id); overlay(); panel() }
    else if (k === 'goc') act(sel, () => sel.forEach(i => { const o = idx[i]; if (!laKhoi(o)) return; o.st = Object.assign({}, o.st, { s: khoiDef(o.st.kh).r }); delete o.st.color; delete o.st.t; delete o.st.op })); else if (k === 'nhap') khNhapTep(); else if (k === 'xuat') taiVe('kho-ky-hieu.json', new Blob([JSON.stringify({ khoi: khKho() })], { type: 'application/json' }))
  });
  addEventListener('change', e => { const m = e.target.dataset && e.target.dataset.khten; if (m) khTen(m, e.target.value) })
}
