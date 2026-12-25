'use strict';
/* Chế độ Gọn cho iPad, điện thoại: 8 nút lớn, thẻ chỉnh ở đáy, bút vẽ - ngón tay dời, chạm 2 ngón hoàn tác, 3 ngón làm lại.
   Chỉ bật trên máy cảm ứng; máy tính không chạy nhánh nào ở đây. */
let gonV = 0, gonGiu = 0, gonK = null, gonM = 0;
const gonBat = () => CO && LS('csd-gon') !== 0, gonOn = () => document.body.classList.contains('gon');
const gonHinh = t => { const T = TOOLS.find(x => x && x[0] === t); return T ? T[3] : '' };
const GONC = [['sel', 'Chọn', 'sel'], ['free', 'Vẽ tay', 'free'], ['duong', 'Đường', 'line'], ['arrow', 'Mũi tên', 'arrow'], ['vung', 'Vùng', 'trong', '<path d="M5 8l7-4 8 5-2 9-9 2-5-5z" fill="currentColor" fill-opacity=".25"/>'], ['text', 'Chữ', 'text'], ['sym', 'Ký hiệu', 'sym'], ['tay', 'Tẩy', 'tay', '<path d="M8 20h12M5 14l8-9 6 5-8 9H9z"/>']];
const GONBT = { duong: [['line', 'Thẳng'], ['curve', 'Cong']], vung: [['trong', 'Chạm trong ô'], ['free', 'Vẽ tay'], ['line', 'Từng điểm'], ['rect', 'Chữ nhật'], ['ell', 'Elip']] };
const gonTen = () => gonV && ['trong', 'free', 'line', 'rect', 'ell'].includes(tool) ? 'vung' : ['line', 'curve'].includes(tool) ? 'duong' : tool;
function gonChon(k, t) { gonV = k === 'vung' ? 1 : 0; gonM = 0; gvThoi(); setTool(t || (k === 'vung' && gvCach) || GONC.find(x => x[0] === k)[2]); gonVe() }

/* ---------- thanh công cụ, nút ⋯ ---------- */
function gonThanh() {
  const t = $('#tools'); for (const [k, n, , h] of [...GONC, ['them', 'Khác', '', '']]) { const b = document.createElement('button'); b.className = 'g'; b.dataset.gc = k; b.title = n; b.innerHTML = `<svg viewBox="0 0 24 24">${k === 'them' ? '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/>' : h || gonHinh(k === 'duong' ? 'line' : k)}</svg><span>${n}</span>`; b.onclick = e => { e.stopPropagation(); if (k === 'them') { gonM = !gonM; gonVe() } else gonChon(k) }; t.appendChild(b) }
  const m = document.createElement('div'); m.id = 'gonM'; document.body.appendChild(m); m.onclick = e => { const b = e.target.closest('button'); if (!b) return; const D = b.dataset; gonM = 0; if (D.gt) { gonV = 0; setTool(D.gt) } else if (D.gl === 'nhieu') { setTool('sel'); gonNhieu(!nhieu) } else if (D.gl === 'lenh') { lmMo = lmMo ? 0 : 1; lmVe() } else if (D.gl === 'but') { const c = $('#butOnly'); c.checked = !c.checked; LS('csd-but', c.checked ? 1 : 0); toast(c.checked ? 'Bút vẽ, ngón tay dời hình.' : 'Ngón tay vẽ được.') } else if (D.gl === 'fit') fit(); else if (D.gl === 'bang') { tab = 'tt'; tabs(); panel(); $('#pan').classList.add('mo') } else if (D.gl === 'du') gonDoi(); gonVe() };
  addEventListener('pointerdown', e => { if (gonM && !e.target.closest('#gonM') && !e.target.closest('[data-gc=them]')) { gonM = 0; gonVe() } }, true)
}
function gonMuc() { const co = GONC.map(x => x[2]).concat('curve', 'rect', 'ell'), o = (a, h, n, on) => `<button ${a} class="${on ? 'on' : ''}"><svg viewBox="0 0 24 24">${h}</svg><span>${n}</span></button>`; return o('data-gl="nhieu"', '<rect x="4" y="4" width="11" height="11" stroke-dasharray="3 2"/><path d="M12 14l3 3 6-7"/>', 'Chọn nhiều', nhieu) + TOOLS.filter(t => t && !co.includes(t[0])).map(t => o(`data-gt="${t[0]}"`, t[3], esc(t[1].replace(/\s*[:(,].*$/, '')), tool === t[0])).join('') + o('data-gl="lenh"', '<path d="M4 7l5 5-5 5M12 17h8"/>', 'Dòng lệnh', lmMo) + o('data-gl="bang"', '<path d="M4 6h16M4 12h16M4 18h16"/>', 'Bảng đầy đủ') + o('data-gl="fit"', '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', 'Vừa khung') + o('data-gl="but"', '<path d="M4 20l2-6L16 4l4 4L10 18z"/>', 'Chỉ bút vẽ', $('#butOnly').checked) + o('data-gl="du"', '<rect x="3" y="4" width="18" height="16"/><path d="M9 4v16M15 4v16"/>', 'Giao diện đầy đủ') }
function gonNhieu(v) { nhieu = v; const b = $('#nut [data-n=nhieu]'); if (b) b.classList.toggle('on', !!v) }

/* ---------- thẻ chỉnh ở đáy ---------- */
const gonMau = ds => `<div class="gm">${ds.map(c => `<button data-gm="${c}" style="background:${c}" class="${''}" title="${c}"></button>`).join('')}<label class="gx" title="Màu khác"><input type="color" data-gmx></label></div>`;
const gonNut = (k, n, on, x = '') => `<button data-g2="${k}" class="${on ? 'on' : ''} ${x}">${n}</button>`;
const gonSo = (n, v) => `<span class="gs"><button data-g2="-">−</button><b>${n} ${soVn(v, 0, 1)}</b><button data-g2="+">+</button></span>`;
const gonNeo = () => { const o = sel.length === 1 && idx[sel[0]]; return o && o.t === 'text' && laNeoTuyen(o) ? o : null };
function gonThe() {
  const mau = BO[boNay][1], nut = gvThe(); if (nut !== null) return nut; if (sel.length && tool === 'sel') {
    const O = sel.map(i => idx[i]).filter(Boolean), o = O[0]; if (!o) return ''; const lo = o.cls && (doc.classes[o.cls] || {}).nhom === 'lo', neo = gonNeo(), so = o.t === 'text' ? gonSo('Cỡ', o.st.size) : o.t === 'sym' ? gonSo('Cỡ', o.st.s) : o.t === 'path' && !o.cls ? gonSo('Nét', styleOf(o).sw || 1) : '';
    const rv = (sel.length === 1 && o.t === 'path' && !o.kt && !o.hatch ? gonNut('v:diem', 'Sửa điểm') : '') + gvNutPhep() + gvNutNan(); return (lo ? '' : gonMau(mau)) + (rv ? `<div class="gn">${rv}</div>` : '') + `<div class="gn">${so}${o.t === 'text' && sel.length === 1 ? gonNut('chu', 'Sửa chữ') : ''}${neo ? gonNut('khac', 'Đường khác', 0, 'nx') + gonNut('giu', 'Giữ đường cũ', gonGiu, 'nx') : ''}${gvNutTo(o)}${gonNut('kieu', 'Kiểu')}${gonNut('nb', 'Nhân bản')}${gonNut('nhieu', 'Nhiều', nhieu)}${gonNut('them', 'Thêm')}${gonNut('xoa', 'Xóa', 0, 'do')}</div>`
  }
  if (nhieu && tool === 'sel') return `<div class="gn"><span class="gt">Chạm từng hình hoặc kéo khung</span>${gonNut('nhieu', 'Thôi chọn nhiều', 1)}</div>`;
  const k = gonTen(); if (k === 'tay') return `<div class="gn"><span class="gt">Chạm hoặc quẹt qua hình đã vẽ để tẩy</span>${gonNut('xong', 'Xong')}</div>`;
  if (k === 'sym') { const L = [...new Set(['nutchinh', ...Object.keys(KHD)])].slice(0, 10), M = Object.entries(khKho()).slice(0, 6); return `<div class="gm to">${L.filter(x => KHD[x]).map(x => `<button data-gk="${x}" class="${curSym.k === x ? 'on' : ''}" title="${esc(KHD[x][0])}"><svg viewBox="-12 -12 24 24">${KHD[x][1](curSym.color, curSym.c2 || '#ffffff', curSym.t)}</svg></button>`).join('')}</div><div class="gn">${gonSo('Cỡ', curSym.s)}${M.length ? gonNut('khoi', 'Ký hiệu của tôi') : ''}${gonNut('kieu', 'Ký hiệu khác')}${gonNut('xong', 'Xong')}</div>` }
  if (['free', 'duong', 'arrow', 'vung'].includes(k)) { const dang = pen && pen.n.length; const rv = k === 'vung' && !dang ? gvNutNan() + gvNutPhep() : ''; return (gvPhep ? '' : gonMau(mau)).replace(`data-gm="${cur.stroke}"`, `data-gm="${cur.stroke}" data-on`) + (rv ? `<div class="gn">${rv}</div>` : '') + `<div class="gn">${(GONBT[k] || []).map(([t, n]) => gonNut('t:' + t, n, tool === t)).join('')}${gvPhep ? '' : gonSo('Nét', cur.sw)}${dang ? gonNut('lui', 'Lùi') + gonNut('chot', k === 'vung' ? 'Khép vùng' : 'Xong nét', 1) : gonNut('kieu', 'Kiểu') + gonNut('xong', 'Xong')}</div>` } return ''
}
function gonVe() {
  if (!gonOn() || !doc) return; if (gvPhep && (tool === 'sel' || !gonV || !idx[gvDich])) gvThoi(); const lenh = !!(lc || CADT.includes(tool) || lmMo); document.body.classList.toggle('glenh', lenh); document.body.classList.toggle('gnode', tool === 'node'); const k = gonTen(); document.querySelectorAll('#tools .g').forEach(b => b.classList.toggle('on', b.dataset.gc === k || (b.dataset.gc === 'them' && !!gonM)));
  const m = $('#gonM'); m.classList.toggle('mo', !!gonM); if (gonM) m.innerHTML = gonMuc(); const T = $('#gonT'); if (drag && drag.k !== 'pan' && !(pen && pen.n.length)) { if (drag.k === 'mv' && drag.moved && gonNeo()) { const h = `<div class="gn">${gonNut('khac', 'Đường khác', 0, 'nx')}${gonNut('giu', 'Giữ đường cũ', gonGiu, 'nx')}</div>`; if (T.dataset.h !== h) { T.dataset.h = h; T.innerHTML = h } T.style.display = 'flex' } return }
  const h = lenh ? '' : gonThe(); if (T.dataset.h !== h) { const x = [...T.children].map(c => c.scrollLeft); T.dataset.h = h; T.innerHTML = h; [...T.children].forEach((c, i) => { c.scrollLeft = x[i] || 0 }) } T.style.display = h ? 'flex' : 'none'
}
function gonCo(f) { if (tool === 'sym' && !sel.length) curSym.s = R(Math.max(2, curSym.s * f)); else if (!sel.length || tool !== 'sel') { giuLts(cur); cur.sw = R(Math.max(.2, cur.sw * f)) } else act(sel, () => sel.forEach(i => { const o = idx[i]; if (o.t === 'text') o.st.size = R(Math.max(1, o.st.size * f)); else if (o.t === 'sym') o.st.s = R(Math.max(1, o.st.s * f)); else if (o.t === 'path' && !o.cls) { giuLts(o); o.style.sw = R(Math.max(.2, (styleOf(o).sw || 1) * f)) } })) }
function gonDatMau(c) { if (sel.length && tool === 'sel') { if (!gvMau(c)) toMau(c) } else { cur.stroke = c; if (cur.fill) cur.fill = c; panel() } }
function gonBam(e) {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset; if (D.gm) { gonDatMau(D.gm); return gonVe() } if (D.gk) { curSym = Object.assign({}, curSym, { k: D.gk }); delete curSym.kh; if (tool !== 'sym') setTool('sym'); return gonVe() } const k = D.g2; if (!k) return; if (k.startsWith('v:')) { gvBam(k); return gonVe() }
  if (k === '+' || k === '-') gonCo(k === '+' ? 1.12 : 1 / 1.12); else if (k === 'chu') editText(idx[sel[0]]); else if (k === 'khac') gonDuong(); else if (k === 'giu') gonGiuDuong(); else if (k === 'kieu' || k === 'khoi') { tab = 'ks'; tabs(); panel(); $('#pan').classList.add('mo') } else if (k === 'them') { tab = 'tt'; tabs(); panel(); $('#pan').classList.toggle('mo') } else if (k === 'nb') CMD.dup(); else if (k === 'nhieu') gonNhieu(!nhieu); else if (k === 'xoa') del(); else if (k === 'xong') { if (pen) endPen(); gonV = 0; gvThoi(); setTool('sel') } else if (k === 'chot') endPen(); else if (k === 'lui') { pen.n.pop(); if (!pen.n.length) pen = null; overlay() } else if (k.startsWith('t:')) { setTool(k.slice(2)); if (gonV) gvCach = tool } gonVe()
}

/* ---------- chữ theo đường: Đường khác, Giữ đường cũ ---------- */
function gonDuong() {
  if (drag) { gonGiu = 0; neoTab(); return } const o = gonNeo(); if (!o) return; const nho = gonK && gonK.id === o.id && gonK.den === o.st.neo.id ? gonK : { id: o.id, N: Object.assign({}, o.st.neo), p: neoTam(o) }, tu = o.st.neo.id;
  act([o.id], () => neoToi(idx[o.id], nho.p, nho.N, dsTuyenKeo(idx[o.id]), 1, 1)); const den = idx[o.id].st.neo.id; gonK = Object.assign(nho, { den }); gonGiu = 0; if (den === tu) toast('Quanh đây không có đường nào khác đủ dài cho chữ này.'); else { sangVe(den); clearTimeout(gonDuong.t); gonDuong.t = setTimeout(() => sangVe(null), 1200) }
}
/* bật: chữ không nhảy sang đường khác nữa; vừa kéo nhầm sang đường khác thì trả về đường cũ */
function gonGiuDuong() { gonGiu = gonGiu ? 0 : 1; if (!gonGiu || drag) return; const o = gonNeo(); if (o && gonK && gonK.id === o.id && gonK.den === o.st.neo.id && gonK.N.id !== o.st.neo.id && idx[gonK.N.id]) { act([o.id], () => { const q = idx[o.id]; q.st.neo = Object.assign({}, gonK.N); neoToi(q, gonK.p, gonK.N, null, 1) }); gonK = null } }

/* ---------- ngón tay, bút ---------- */
const GONDIEM = ['line', 'curve', 'text', 'sym', 'vungm', 'vong', 'pick', 'trong'];
let gonPhat = 0, gonBut = 0, gonChi = null; const gonChan = new Set();
/* gọi trong pointerdown của app sau khi đếm ngón: ngón tay kéo là dời hình, chạm rồi nhấc mới chọn hoặc đặt điểm */
function gonNgon(e) {
  if (!gonOn() || gonPhat || e.pointerType !== 'touch' || lc) return false; if (gvNgon(e)) return true; const nd = GONDIEM.includes(tool) || (tool === 'node' && gvNutXa(e)); if (tool === 'sel') { if (nhieu || e.target.closest('#ov')) return false; const i = chonTai(e, idAt(e)); if (i && sel.includes(i)) return false; const L = e.target.closest('#lg'); if (L) return false } else if (!nd) return false;
  drag = { k: 'pan', gon: 1, x: e.clientX - view.x, y: e.clientY - view.y, x0: e.clientX, y0: e.clientY, v: Object.assign({}, view), bo: nd && tool !== 'node' && $('#butOnly').checked }; return true
}
function gonCham(d, e) {
  if (!d.gon) return; if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 9) return; view = d.v; applyView(); if (d.bo) return; const el = document.elementFromPoint(d.x0, d.y0) || svg, t = svg.contains(el) ? el : svg, ph = k => (k === 'pointerup' || !svg.contains(t) ? svg : t).dispatchEvent(new PointerEvent(k, { bubbles: true, cancelable: true, pointerId: e.pointerId, pointerType: 'touch', isPrimary: true, button: 0, buttons: k === 'pointerup' ? 0 : 1, clientX: d.x0, clientY: d.y0 })); gonPhat = 1; try { ph('pointerdown'); ph('pointerup') } finally { gonPhat = 0 } gonVe()
}
/* chặn tỳ tay: đang có bút, hoặc vừa nhấc bút, thì bỏ mọi chạm ngón */
function gonLoc(e) {
  if (!gonOn() || gonPhat) return; const xuong = e.type === 'pointerdown', het = e.type === 'pointerup' || e.type === 'pointercancel';
  if (e.pointerType === 'pen') { if (xuong) { gonBut = 1; if (LS('csd-but') == null) { LS('csd-but', 1); $('#butOnly').checked = true; toast('Đã nhận bút: bút để vẽ, ngón tay để dời hình.', 4000) } if (PT_.size) { const v = drag && drag.gon ? drag.v : pinch ? { z: pinch.z, x: pinch.x, y: pinch.y } : null; huyDrag(); pinch = null; for (const i of PT_.keys()) gonChan.add(i); PT_.clear(); if (v) { view = v; applyView() } } gonChi = null } else if (het) gonBut = Date.now(); return }
  if (e.pointerType !== 'touch') return; if (xuong && (gonBut === 1 || (gonBut && Date.now() - gonBut < 350))) gonChan.add(e.pointerId); if (gonChan.has(e.pointerId)) { e.stopPropagation(); if (het) gonChan.delete(e.pointerId); return } gonChiDem(e, xuong, het)
}
/* chạm nhanh hai ngón: hoàn tác; ba ngón: làm lại */
function gonChiDem(e, xuong, het) {
  if (xuong) { if (!gonChi || !gonChi.n) gonChi = { n: 0, max: 0, t: Date.now(), P: new Map(), v: Object.assign({}, view), sel: sel.slice(), h: hist.length }; gonChi.n++; gonChi.max = Math.max(gonChi.max, gonChi.n); gonChi.P.set(e.pointerId, [e.clientX, e.clientY]); return } const g = gonChi; if (!g) return; const a = g.P.get(e.pointerId); if (a && Math.hypot(e.clientX - a[0], e.clientY - a[1]) > 14) g.di = 1; if (!het) return; g.n--; if (e.type === 'pointercancel') g.di = 1; if (g.n > 0) return; gonChi = null; if (g.max < 2 || g.max > 3 || g.di || Date.now() - g.t > 380 || lc || pen) { if (pen && g.max === 2 && !g.di && Date.now() - g.t <= 380) { pen.n.pop(); if (!pen.n.length) pen = null; setTimeout(() => { overlay(); gonVe() }, 0) } return }
  setTimeout(() => { if (hist.length > g.h) undo(); view = g.v; applyView(); const lam = g.max === 2 ? undo : redo, co = g.max === 2 ? hist.length : fut.length; if (co) { lam(); toast(g.max === 2 ? 'Hoàn tác' : 'Làm lại', 700) } else toast(g.max === 2 ? 'Không còn gì để hoàn tác' : 'Không còn gì để làm lại', 900); overlay(); gonVe() }, 0)
}
/* tẩy: chỉ hình tự vẽ, một lượt quẹt là một bước hoàn tác */
function gonTay(e, p) { drag = { k: 'tay', co: new Set() }; gonTayQua(e) }
function gonTayQua(e) { const d = drag; for (const [x, y] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) { const i = duoiTro(e.clientX + x, e.clientY + y).find(i => !d.co.has(i)); if (!i) continue; if (idx[i].cls) { d.nen = 1; continue } d.co.add(i); const g = svg.querySelector(`#ct [data-id="${CSS.escape(i)}"]`); if (g) g.style.opacity = .2; if (e.pointerType !== 'mouse') break } }
function gonTayXong(d) { const ids = [...d.co].filter(i => idx[i]); if (ids.length) { begin(); removeIds(ids); commit(); renderAll(); panel() } else if (d.nen) toast('Hình nền không tẩy được. Muốn bỏ thì chọn hình rồi bấm Xóa.'); overlay(); gonVe() }

/* ---------- bật, tắt ---------- */
function gonAp() { const b = gonBat(); document.body.classList.toggle('gon', b); const n = $('#bGon'); n.textContent = b ? 'Đầy đủ' : 'Gọn'; n.title = b ? 'Về giao diện đầy đủ' : 'Về giao diện gọn cho cảm ứng'; $('#butOnly').checked = b ? LS('csd-but') === 1 : $('#butOnly').checked; gonNhieu(false); gonV = gonM = gonGiu = 0; $('#pan').classList.remove('mo'); if (!b) { $('#gonT').style.display = 'none'; $('#gonM').classList.remove('mo'); document.body.classList.remove('glenh', 'gnode') } if (tool === 'tay') setTool('sel') }
function gonDoi() { LS('csd-gon', gonBat() ? 0 : 1); gonAp(); topXep(); if (doc) { fit(); panel(); gonVe() } toast(gonOn() ? 'Giao diện gọn.' : 'Giao diện đầy đủ. Bấm nút Gọn để quay lại.', 2500) }
function gonInit() {
  if (!CO) return; $('#bGon').style.display = ''; $('#bGon').onclick = gonDoi; gonThanh(); const T = document.createElement('div'); T.id = 'gonT'; $('#cv').appendChild(T); T.addEventListener('click', gonBam); T.addEventListener('input', e => { if (e.target.dataset.gmx !== undefined && !sel.length) gonDatMau(e.target.value) }); T.addEventListener('change', e => { if (e.target.dataset.gmx !== undefined) { gonDatMau(e.target.value); gonVe() } });
  const C = $('#cv'); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(k => C.addEventListener(k, e => { if (svg.contains(e.target)) gonLoc(e) }, true)); svg.addEventListener('touchstart', e => { if (gonOn() && e.touches.length > 1 && e.cancelable) e.preventDefault() }, { passive: false }); svg.addEventListener('pointerup', () => setTimeout(gonVe, 0));
  const o0 = overlay; overlay = function (x) { o0((x || '') + gvLop()); gonVe() }; const a0 = addPath; addPath = function (subs, st, ex) { if (gonOn() && gonV) { for (const s of subs) if (s.n.length > 2) s.c = 1; const z = gvNhan(subs); if (z) return z; delete st.but; if (!st.fill && !(st.ft && st.ft.k)) { st.fill = st.stroke; st.fop = .35 } delete st.a0; delete st.a1; delete st.dai } return a0(subs, st, ex) }; const e0 = endPen; endPen = function (c) { return e0(c || (gonOn() && gonV && pen && pen.kind === 'line' && pen.n.length > 2)) };
  const k0 = neoKeo; neoKeo = function (d, o, dx, dy, giu, t) { k0(d, o, dx, dy, giu || (gonOn() && gonGiu && !t), t); if (gonOn()) { const K = d.neo[o.id]; gonK = { id: o.id, N: K.N, p: [K.p[0] + dx, K.p[1] + dy], den: o.st.neo.id } } }; gvInit(); gonAp()
}
