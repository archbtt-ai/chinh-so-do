'use strict';
/* Tìm và thay chữ (Ctrl+F, lệnh FIND): chữ, chữ kích thước, chữ trong ký hiệu, chú giải, tên cảnh, ký hiệu của tôi.
   Có thể áp cho mọi sơ đồ đã lưu: máy chủ ghi thành phiên bản mới, không đè bản cũ. Luôn xem trước rồi mới thay. */
let tc = null;
const TC0 = { tim: '', thay: '', hoa: 0, tu: 0, giu: 1, pv: 'nay' };
/* mọi chỗ chứa chữ của một sơ đồ; chạy được cả với sơ đồ chưa mở */
function tcNguon(D, chon) {
  const L = [], lop = {}, them = (o, k, loai, x) => { if (o && typeof o[k] === 'string' && o[k]) L.push(Object.assign({ o, k, loai }, x)) };
  for (const l of D.layers || []) { const t = (D.thu || []).find(z => z.id === l.thu); lop[l.id] = !!(l.lock || (t && t.lock)) }
  for (const o of D.objects) { if (chon && !chon.has(o.id)) continue; const x = { id: o.id, khoa: !!(o.khoa || lop[o.layer]) }; if (o.t === 'text') them(o, 's', 'Chữ', x); else if (o.kt) them(o.kt, 'chu', 'Kích thước', x); else if (o.t === 'sym') them(o.st, 't', 'Ký hiệu', x) }
  if (chon) return L; for (const i of (D.legend || {}).items || []) them(i, 'l', 'Chú giải'); for (const c of D.canh || []) them(c, 'ten', 'Tên cảnh');
  for (const K of Object.values(D.khoi || {})) for (const o of K.h) if (o.t === 'text') them(o, 's', 'Mẫu ký hiệu ' + K.ten); return L
}
function tcMau(Z) { const t = Z.tim.normalize('NFC').trim(); if (!t) return null; const m = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'); return new RegExp(Z.tu ? `(?<![\\p{L}\\p{N}])${m}(?![\\p{L}\\p{N}])` : m, 'gu' + (Z.hoa ? '' : 'i')) }
/* giữ chỗ xuống dòng và kiểu CHỮ HOA của chữ cũ */
function tcThay(m, Z) {
  let r = Z.thay.normalize('NFC'); if (Z.giu && !Z.hoa && m === m.toLocaleUpperCase('vi') && m !== m.toLocaleLowerCase('vi')) r = r.toLocaleUpperCase('vi');
  if (/\n/.test(m)) { const n = m.match(/\s+/g), W = r.split(/\s+/); if (W.length === n.length + 1) r = W.map((w, i) => w + (n[i] || '')).join('') } return r
}
function tcTim(D, Z, chon) { const re = tcMau(Z); if (!re) return []; const L = []; for (const x of tcNguon(D, chon)) { const cu = x.o[x.k].normalize('NFC'); let n = 0; const moi = cu.replace(re, m => { n++; return tcThay(m, Z) }); if (n) L.push(Object.assign(x, { cu, moi, n, rong: !moi.trim(), on: !x.khoa && !!moi.trim() })) } return L }
const tcGhi = L => { let n = 0; for (const x of L) if (x.on && !x.rong) { x.o[x.k] = x.moi; n += x.n } return n };
const tcDong = s => esc(s.replace(/\n/g, ' ↵ '));

function tcMo() {
  hideText(); const Z = Object.assign({}, TC0, tc && tc.Z); if (Z.pv === 'chon' && !sel.length) Z.pv = 'nay'; tc = { Z, D: [] };
  hop(`<h3>Tìm và thay chữ</h3><div class="r"><label>Tìm</label><input type="text" id="tcT" value="${esc(Z.tim)}" autocomplete="off"></div><div class="r"><label>Thay bằng</label><input type="text" id="tcR" value="${esc(Z.thay)}" autocomplete="off"></div><div class="r"><label>Phạm vi</label><select id="tcP"><option value="nay">Sơ đồ đang mở</option>${sel.length ? `<option value="chon">${sel.length} hình đang chọn</option>` : ''}<option value="het">Mọi sơ đồ đã lưu</option></select></div><div class="bt"><label class="ck"><input type="checkbox" id="tcH" ${Z.hoa ? 'checked' : ''}> Phân biệt hoa thường</label><label class="ck"><input type="checkbox" id="tcW" ${Z.tu ? 'checked' : ''}> Trọn từ</label><label class="ck"><input type="checkbox" id="tcG" ${Z.giu ? 'checked' : ''}> Giữ kiểu CHỮ HOA</label></div><div id="tcK" style="max-height:42vh;overflow:auto"></div>`, [['Đóng'], ['Thay', () => { tcNhan(); return false }, 'ch']]);
  $('#tcP').value = Z.pv; const doc1 = () => { Object.assign(Z, { tim: $('#tcT').value, thay: $('#tcR').value, hoa: +$('#tcH').checked, tu: +$('#tcW').checked, giu: +$('#tcG').checked, pv: $('#tcP').value }) }, lai = () => { doc1(); clearTimeout(tcMo.t); tcMo.t = setTimeout(tcDo, 160) };
  for (const i of ['tcT', 'tcR']) $('#' + i).oninput = lai; for (const i of ['tcH', 'tcW', 'tcG']) $('#' + i).onchange = lai; $('#tcP').onchange = async () => { doc1(); if (Z.pv === 'het') await tcNap(tc); tcDo() };
  $('#tcK').onchange = e => { const v = e.target.dataset.tc; if (v === undefined) return; const [i, j] = v.split('|').map(Number), G = tc.KQ[i]; if (j < 0) G.L.forEach(x => { if (!x.rong) x.on = e.target.checked }); else G.L[j].on = e.target.checked; tcVe() };
  $('#tcK').onclick = e => { const i = e.target.closest('[data-tcx]'); if (!i || !idx[i.dataset.tcx]) return; sel = [i.dataset.tcx]; const q = selBox(), m = 80; fit([q[0] - m, q[1] - m, q[2] + m, q[3] + m]); panel() };
  (async () => { if (Z.pv === 'het') await tcNap(tc); tcDo() })()
}
/* nạp bản lưu mới nhất của các sơ đồ khác; sơ đồ có bản nháp chưa lưu thì bỏ qua để không lệch với bản nháp */
async function tcNap(T) {
  if (T.nap) return; T.nap = 1; T.D = []; T.bo = []; T.loi = []; if ($('#tcK')) $('#tcK').innerHTML = '<div class="note">Đang đọc các sơ đồ đã lưu…</div>'; await listDocs();
  for (const d of LIST) { if (d.ma === doc.ma || d.moi) continue; try { if (await DB.get('nhap:' + d.ma).catch(() => null)) { T.bo.push(d.ten); continue } const D = d.db ? (await DB.get(d.ma)).d : await api(d.luu[0] ? '/api/luu/' + d.luu[0] : '/api/goc/' + d.ma); T.D.push({ d, D, ver: d.luu[0] || '' }) } catch (e) { T.loi.push(d.ten) } }
}
function tcDo() { if (!tc || !$('#tcK')) return; const Z = tc.Z; tc.KQ = [{ ten: doc.ten, nay: 1, js: doc, L: tcTim(doc, Z, Z.pv === 'chon' ? new Set(sel) : null) }]; if (Z.pv === 'het') for (const x of tc.D) tc.KQ.push({ ten: x.d.ten, x, L: tcTim(x.D, Z) }); tcVe() }
function tcVe() {
  const K = $('#tcK'), Z = tc.Z; if (!K) return; if (!Z.tim.trim()) { K.innerHTML = '<div class="note">Gõ chữ cần tìm. Để trống ô Thay bằng là xóa cụm chữ đó.</div>'; return }
  const R1 = tc.KQ.filter(g => g.L.length), n = R1.reduce((a, g) => a + g.L.reduce((b, x) => b + x.n, 0), 0), kh = R1.reduce((a, g) => a + g.L.filter(x => x.khoa && !x.on).length, 0), cuon = K.scrollTop;
  K.innerHTML = `<div class="note">${n ? `Thấy ${n} chỗ${tc.KQ.length > 1 ? ` trong ${R1.length} sơ đồ` : ''}.` : 'Không thấy.'}${kh ? ` ${kh} dòng ở lớp khóa chưa đánh dấu; muốn thay thì đánh dấu.` : ''}${Z.pv === 'het' && tc.bo && tc.bo.length ? ` Bỏ qua ${tc.bo.length} sơ đồ còn bản nháp chưa lưu: ${esc(tc.bo.join(', '))}.` : ''}${tc.loi && tc.loi.length ? ` Không đọc được: ${esc(tc.loi.join(', '))}.` : ''}</div>` + tc.KQ.map((g, i) => !g.L.length ? '' : `${tc.KQ.length > 1 ? `<h4><label class="ck"><input type="checkbox" data-tc="${i}|-1" ${g.L.some(x => x.on) ? 'checked' : ''}> ${esc(g.ten)} (${g.L.length})</label></h4>` : ''}${g.L.slice(0, 300).map((x, j) => `<div class="li"><input type="checkbox" data-tc="${i}|${j}" ${x.on ? 'checked' : ''} ${x.rong ? 'disabled' : ''}><span class="n" ${g.nay && x.id ? `data-tcx="${x.id}" style="cursor:pointer"` : ''} title="${tcDong(x.cu)}">${tcDong(x.cu)} → <b>${x.rong ? '(sẽ rỗng, không thay)' : tcDong(x.moi)}</b></span><small>${esc(x.loai)}${x.khoa ? ', khóa' : ''}</small></div>`).join('')}${g.L.length > 300 ? `<div class="note">Còn ${g.L.length - 300} dòng nữa.</div>` : ''}`).join(''); K.scrollTop = cuon
}
async function tcNhan() {
  if (!tc || tc.ban) return; clearTimeout(tcMo.t); const Z = tc.Z; if (!Z.tim.trim()) return; tcDo2(); const nay = tc.KQ[0], M = nay.L.filter(x => x.on && !x.rong), kh = tc.KQ.slice(1).filter(g => g.L.some(x => x.on && !x.rong)); if (!M.length && !kh.length) return toast('Chưa có chỗ nào được đánh dấu.');
  tc.ban = 1; let n = 0, sd = 0; const loi = [], tra = [];
  try {
    if (M.length) { begin(); M.forEach(x => x.id && touch(x.id)); n += tcGhi(M); sd++; neoNho.clear(); commit(); renderAll(); panel(); check() }
    if (kh.length) await listDocs();
    for (const g of kh) { const { d, D, ver } = g.x, l = LIST.find(x => x.ma === d.ma); try { if (!l || !d.db && (l.luu[0] || '') !== ver) throw new Error('đã có bản lưu mới'); if (d.db) { const cu = clone((await DB.get(d.ma)).d); tra.push(cu) } const c = tcGhi(g.L); if (d.db) await DB.put(D); else await api('/api/luu', JSON.stringify(D)); n += c; sd++ } catch (e) { loi.push(`${g.ten} (${e.message})`) } }
    if (kh.length) await listDocs()
  } finally { tc.ban = 0; tc.nap = 0; tc.D = [] }
  const bao = `Đã thay ${n} chỗ trong ${sd} sơ đồ.${M.length ? ' Sơ đồ đang mở: Ctrl+Z để trả lại, nhớ bấm Lưu.' : ''}${kh.length && !tra.length ? ' Sơ đồ khác: đã lưu thành phiên bản mới, bản cũ còn trong danh sách phiên bản.' : ''}${loi.length ? ' Không lưu được: ' + loi.join('; ') + '.' : ''}`;
  if (tra.length || loi.length) hop(`<h3>Tìm và thay chữ</h3><p>${esc(bao)}</p>`, [...(tra.length ? [['Trả lại sơ đồ khác như cũ', async () => { for (const D of tra) await DB.put(D); toast(`Đã trả lại ${tra.length} sơ đồ.`) }]] : []), ['Đóng', null, 'ch']]); else { $('#hop').style.display = 'none'; toast(bao, 6000) }
}
/* tìm lại ngay trước khi thay, giữ các dòng đã bỏ đánh dấu */
function tcDo2() { const cu = tc.KQ || []; Object.assign(tc.Z, { tim: $('#tcT').value, thay: $('#tcR').value }); tcDo(); tc.KQ.forEach((g, i) => { const c = cu[i]; if (c && c.L.length === g.L.length && c.L.every((x, j) => x.cu === g.L[j].cu && x.moi === g.L[j].moi)) g.L.forEach((x, j) => x.on = c.L[j].on) }) }
function tcInit() {
  LENH.FIND = ['Tìm và thay chữ', tcMo]; Object.assign(DAYDU, { TIM: 'FIND' });
  addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || !['f', 'h'].includes(e.key.toLowerCase()) || !doc || $('#hop').style.display === 'grid') return; e.preventDefault(); e.stopImmediatePropagation(); tcMo() }, true)
}
