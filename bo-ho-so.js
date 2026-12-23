'use strict';
/* Bộ hồ sơ sơ đồ: Cập nhật nền GIS giữ chỉnh tay (GĐ1), Bộ kiểu JSON + Nhiều cảnh + Xuất hàng loạt + Kiểm trước xuất (GĐ2), Góp ý chủ trì + Xuất HTML xem độc lập (GĐ3). */
let bhsGhimOn = false, bhsHienGopY = true;
const bhsSlug = s => String(s || 'so-do').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'so-do';
const bhsChuanTen = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const bhsD8Mau = /(?:^|[^\p{L}])(?:ngu[ồo]n|source|ghi ch[úu])(?!\p{L})|\d[\d.,]*\s*(?:%|(?:ha|m2|m²|km2|km²|người|hộ|tầng)(?![\p{L}\d]))/iu;
const bhsD8Re = { test: s => bhsD8Mau.test(String(s || '').normalize('NFC')) };

function bhsChonTep(accept, cb) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = accept;
  inp.onchange = () => { if (inp.files && inp.files[0]) cb(inp.files[0]) };
  inp.click();
}

/* ========== GĐ 1: CẬP NHẬT NỀN GIS GIỮ CHỈNH TAY ========== */
/* Quy tọa độ nền mới về hệ của sơ đồ đang mở, để nét vẽ tay, ghim, khung đứng yên khi GIS đổi phạm vi hay khổ. */
function bhsQuyToaDo(moi) {
  const D = doc.frame, M = moi.frame, a = doc.geo, b = moi.geo;
  const trung = D && M && D.every((v, i) => Math.abs(v - M[i]) < .02);
  if (a && b && !doc.geoTay && !moi.geoTay && !doc.lonlat && !moi.lonlat) {
    if (b[0] >= a[1] || b[1] <= a[0] || b[2] >= a[3] || b[3] <= a[2]) throw new Error('Nền GIS nằm ngoài phạm vi sơ đồ đang mở (khác khu vực hoặc khác hệ tọa độ).');
    const kd = D[2] / (a[1] - a[0]), km = M[2] / (b[1] - b[0]), k = kd / km;
    const f = (x, y) => [D[0] + (b[0] - a[0]) * kd + (x - M[0]) * k, D[1] + (a[3] - b[3]) * kd + (y - M[1]) * k];
    return { giong: trung && a.every((v, i) => Math.abs(v - b[i]) < .5), f, chu: D[2] / M[2], vung: [...f(M[0], M[1]), ...f(M[0] + M[2], M[1] + M[3])] };
  }
  if (!trung) throw new Error('Không đủ tọa độ để khớp nền GIS với sơ đồ này (thiếu tọa độ gốc, khác khổ).');
  return { giong: true, f: (x, y) => [x, y], chu: 1, vung: [D[0], D[1], D[0] + D[2], D[1] + D[3]] };
}
function bhsDoiToaDo(o, Q) {
  const q = clone(o); if (Q.giong) return q;
  if (q.t === 'path') { for (const s of q.subs) for (const n of s.n) { [n[0], n[1]] = Q.f(n[0], n[1]).map(R); for (const k of [2, 4]) if (n.length > 5 && n[k] != null) [n[k], n[k + 1]] = Q.f(n[k], n[k + 1]).map(R) } }
  else if (q.x != null) { [q.x, q.y] = Q.f(q.x, q.y).map(R); if (q.st && q.st.size) q.st.size = R(q.st.size * Q.chu) }
  return q;
}
/* Số đo hình để so khớp: hộp bao, chiều dài, diện tích, điểm rải đều trên đường bao. */
function bhsDoHinh(o) {
  const doan = [], B = [1e9, 1e9, -1e9, -1e9]; let dai = 0, dt = 0;
  o.subs.forEach((s, i) => {
    if (!s.n.length) return; const p = flat(s, 6); if (s.c) p.push(p[0]); let S = 0;
    for (const q of p) { B[0] = Math.min(B[0], q[0]); B[1] = Math.min(B[1], q[1]); B[2] = Math.max(B[2], q[0]); B[3] = Math.max(B[3], q[1]) }
    for (let j = 0; j + 1 < p.length; j++) { const l = Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1]); S += p[j][0] * p[j + 1][1] - p[j + 1][0] * p[j][1]; if (l) { doan.push([...p[j], ...p[j + 1], l]); dai += l } }
    if (s.c && !i) dt = Math.abs(S / 2);
  });
  const diem = [], N = 32; let j = 0, c = 0;
  for (let i = 0; i < N && doan.length; i++) { const d = dai * (i + .5) / N; while (j < doan.length - 1 && c + doan[j][4] < d) c += doan[j++][4]; const e = doan[j], t = Math.min(1, (d - c) / e[4]); diem.push([e[0] + (e[2] - e[0]) * t, e[1] + (e[3] - e[1]) * t]) }
  return { B, dai, dt, kin: !!(o.subs[0] && o.subs[0].c), doan, diem };
}
/* Khoảng cách trung bình hai chiều giữa hai đường bao (pt); chỉ xét phần nằm trong vùng V. */
function bhsLech(a, b, V) {
  const mot = (p, q) => {
    let s = 0, n = 0;
    for (const [x, y] of p.diem) {
      if (x < V[0] + .3 || y < V[1] + .3 || x > V[2] - .3 || y > V[3] - .3) continue; let m = 1e18;
      for (const [x0, y0, x1, y1, l] of q.doan) { const t = Math.max(0, Math.min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / (l * l))), u = x0 + (x1 - x0) * t - x, v = y0 + (y1 - y0) * t - y; m = Math.min(m, u * u + v * v) }
      s += Math.sqrt(m); n++;
    }
    return n ? s / n : 0;
  };
  return Math.max(mot(a, b), mot(b, a));
}
const bhsTrong = (B, V) => B[0] >= V[0] - .05 && B[1] >= V[1] - .05 && B[2] <= V[2] + .05 && B[3] <= V[3] + .05;
const bhsNgoai = (B, V) => B[2] < V[0] || B[3] < V[1] || B[0] > V[2] || B[1] > V[3];

function bhsGopNenGis(moi) {
  if (!moi || !Array.isArray(moi.objects) || !Array.isArray(moi.layers)) throw new Error('Tệp nền GIS không đúng định dạng sơ đồ.');
  const Q = bhsQuyToaDo(moi), D = doc.frame, K = [D[0], D[1], D[0] + D[2], D[1] + D[3]], V = Q.vung;
  const chung = [Math.max(K[0], V[0]), Math.max(K[1], V[1]), Math.min(K[2], V[2]), Math.min(K[3], V[3])];
  const lopMoiIds = new Set(moi.layers.map(l => l.id)), fidCua = o => o.meta && o.meta.fid;
  /* Đối tượng nền cũ: có fid, hoặc hình "o…" ở lớp GIS. Bản chép của đối tượng có fid, chữ và mũi tên không fid coi là của người vẽ. */
  const cuTheoFid = new Map(), nenCu = [];
  for (const o of doc.objects) {
    const fid = fidCua(o), goc = /^[og]\d+$/.test(o.id || '');
    if (fid) { const c = cuTheoFid.get(fid); if (!c || (goc && !/^[og]\d+$/.test(c.id))) cuTheoFid.set(fid, o) }
    else if (o.t === 'path' && /^o\d+$/.test(o.id || '') && lopMoiIds.has(o.layer) && !['ve', 'khung'].includes(o.layer)) nenCu.push(o);
  }
  nenCu.push(...cuTheoFid.values());
  const coKhung = doc.objects.some(o => o.layer === 'khung');
  const dsMoi = moi.objects.filter(m => !(m.layer === 'khung' && coKhung)).map(m => bhsDoiToaDo(m, Q));

  /* Bước 1: khớp theo fid. Bước 2: hình còn lại khớp theo vị trí, hình dạng; chữ khớp theo nội dung. */
  const cap = new Map(), dung = new Set(), ghep = (m, cu, kieu) => { cap.set(m, { cu, kieu }); dung.add(cu) };
  for (const m of dsMoi) { const cu = fidCua(m) && cuTheoFid.get(fidCua(m)); if (cu && cu.t === m.t && !dung.has(cu)) ghep(m, cu, 'fid') }
  const kM = ptM(), ung = [], nhom = new Map(), do_ = new Map(), doH = o => { if (!do_.has(o)) do_.set(o, bhsDoHinh(o)); return do_.get(o) };
  for (const o of nenCu) if (!dung.has(o) && o.t === 'path') { const k = o.layer; nhom.has(k) || nhom.set(k, []); nhom.get(k).push(o) }
  for (const m of dsMoi) {
    if (cap.has(m) || m.t !== 'path') continue; const a = doH(m); if (!a.doan.length || bhsNgoai(a.B, K)) continue;
    for (const o of nhom.get(m.layer) || []) {
      const b = doH(o); if (a.kin !== b.kin || !b.doan.length || bhsNgoai([a.B[0] - .5, a.B[1] - .5, a.B[2] + .5, a.B[3] + .5], b.B)) continue;
      if (bhsTrong(a.B, chung) && bhsTrong(b.B, chung)) { const x = a.kin ? a.dt : a.dai, y = b.kin ? b.dt : b.dai; if (Math.min(x, y) < .5 * Math.max(x, y) && Math.max(x, y) > .1) continue }
      const d = bhsLech(a, b, chung), rong = 2 * Math.min(a.dt / a.dai, b.dt / b.dai), nguong = a.kin ? Math.max(.03, .3 * rong) : Math.max(.15, 8 * kM);
      if (d <= nguong) ung.push({ m, o, d, h: d / nguong + (o.cls === m.cls ? 0 : 2) });
    }
  }
  ung.sort((p, q) => p.h - q.h);
  for (const u of ung) if (!cap.has(u.m) && !dung.has(u.o)) ghep(u.m, u.o, u.d < .03 ? 'trung' : 'hinh');
  for (const m of dsMoi) if (!cap.has(m) && m.t === 'text') {
    let g = null, gd = 1e18; for (const o of doc.objects) if (o.t === 'text' && o.layer === m.layer && !dung.has(o) && bhsChuanTen(o.s) === bhsChuanTen(m.s)) { const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < gd) { gd = d; g = o } }
    if (g) ghep(m, g, 'fid');
  }
  for (const m of dsMoi) if (!cap.has(m) && !['text', 'path'].includes(m.t)) {
    let g = null, gd = 1e18; for (const o of doc.objects) if (o.t === m.t && o.layer === m.layer && !dung.has(o)) { const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < gd) { gd = d; g = o } }
    if (g) ghep(m, g, 'fid');
  }

  /* Bước 3: dựng danh sách mới, giữ mã và thứ tự vẽ của đối tượng cũ. */
  begin(); for (const o of doc.objects) touch(o.id);
  const thay = new Map(), moiIds = [], co = new Set(doc.objects.map(o => o.id)); let giu = 0, them = 0, doiHinh = 0, doiLoai = 0, khacLoai = 0, bo = 0, ngoai = 0;
  const nenSet = new Set(nenCu), vuot = o => o.t === 'path' && !bhsTrong(K, V) && !bhsTrong(doH(o).B, V);
  const chen = new Map(), dau = []; let truoc = null;
  for (const m of dsMoi) {
    const c = cap.get(m);
    if (c) {
      const q = clone(c.cu); q.meta = Object.assign({}, m.meta || {}, q.meta || {}, fidCua(m) ? { fid: fidCua(m) } : {});
      if (c.kieu === 'hinh' && !vuot(c.cu)) { q.subs = clone(m.subs); doiHinh++ }
      /* fid chứa loại lúc xuất từ GIS: fid đổi mà hình không đổi là GIS đổi loại. Sơ đồ cũ không fid thì không biết ai đổi, nên giữ loại trên sơ đồ và báo. */
      if (c.kieu !== 'fid' && q.cls !== m.cls) { if (fidCua(c.cu)) { q.cls = m.cls; if (q.style) delete q.style.fill; doiLoai++ } else khacLoai++; moiIds.push(q.id) }
      thay.set(c.cu.id, q); truoc = c.cu.id; giu++; continue;
    }
    if (m.t === 'path' && (!m.subs.length || bhsNgoai(doH(m).B, K))) { ngoai++; continue }
    if (m.t === 'text' && (m.x < K[0] || m.y < K[1] || m.x > K[2] || m.y > K[3])) { ngoai++; continue }
    if (!m.id || co.has(m.id)) { while (co.has('g' + seq) || idx['g' + seq]) seq++; m.id = 'g' + seq++ }
    co.add(m.id); moiIds.push(m.id); them++;
    if (truoc) { chen.has(truoc) || chen.set(truoc, []); chen.get(truoc).push(m) } else dau.push(m);
  }
  const ketQua = [...dau]; let tay = 0;
  for (const o of doc.objects) {
    if (thay.has(o.id)) ketQua.push(thay.get(o.id));
    else if (nenSet.has(o) && !vuot(o)) bo++;
    else { ketQua.push(o); tay++ }
    if (chen.has(o.id)) ketQua.push(...chen.get(o.id));
  }
  doc.objects = ketQua;
  const lopCu = new Set(doc.layers.map(l => l.id));
  for (const l of moi.layers) if (!lopCu.has(l.id) && ketQua.some(o => o.layer === l.id)) { const i = moi.layers.indexOf(l), t = i > 0 ? doc.layers.findIndex(x => x.id === moi.layers[i - 1].id) : -1; doc.layers.splice(t + 1, 0, clone(l)) }
  doc.classes = Object.assign({}, clone(moi.classes || {}), doc.classes);
  if (moi.gis) doc.gis = clone(moi.gis);
  reindex();
  commit();
  sel = moiIds.filter(i => idx[i] && usable(idx[i]));
  renderAll(); panel(); check();
  toast(`Cập nhật nền GIS xong: giữ ${giu} đối tượng, thêm ${them} mới, bỏ ${bo} cũ, giữ ${tay} đối tượng vẽ tay.`, 6500);
  return { giu, them, bo, veTay: tay, doiHinh, doiLoai, khacLoai, ngoai };
}

function bhsCapNhatGis() {
  if (!doc) return;
  bhsChonTep('.json,.csd,.geojson', async f => {
    try {
      toast('Đang đối chiếu nền GIS ' + f.name + '…', 8000);
      const moi = await docTep(f);
      const kq = bhsGopNenGis(moi);
      hop(`<h3>Đã cập nhật nền GIS</h3><p>Từ tệp <b>${esc(f.name)}</b>:</p><ul style="margin:6px 0 8px 18px;padding:0"><li>Giữ kiểu và chỉnh sửa: <b>${kq.giu}</b> đối tượng (đổi hình theo GIS: <b>${kq.doiHinh}</b>, đổi loại theo GIS: <b>${kq.doiLoai}</b>)</li><li>Đối tượng mới từ GIS: <b>${kq.them}</b> (đang được chọn)</li><li>Đối tượng không còn trong GIS: <b>${kq.bo}</b></li><li>Nét vẽ tay, chữ, khung giữ nguyên: <b>${kq.veTay}</b></li>${kq.khacLoai ? `<li>Loại trên sơ đồ khác GIS, giữ theo sơ đồ: <b>${kq.khacLoai}</b> (đang được chọn để anh xem)</li>` : ''}${kq.ngoai ? `<li>Nằm ngoài khung sơ đồ, không đưa vào: <b>${kq.ngoai}</b></li>` : ''}</ul><div class="note">Có thể bấm Ctrl+Z để hoàn tác toàn bộ bước cập nhật này.</div>`, [['Đóng', null, 'ch']]);
    } catch (e) { toast('Không cập nhật được nền GIS: ' + e.message, 7000) }
  });
}

/* ========== GĐ 2A: BỘ KIỂU DỰ ÁN (STYLE JSON) ========== */
function bhsXuatKieu() {
  if (!doc) return;
  const goi = {
    loai: 'csd-kieu', ver: 1, ten: doc.ten || 'Bo kieu',
    ngay: new Date().toISOString().slice(0, 10),
    theme: doc.theme || '', bo: doc.bo || '', fontTay: doc.fontTay || '',
    classes: clone(doc.classes || {}),
    legend: { size: doc.legend.size, cols: doc.legend.cols, lh: doc.legend.lh, sw: doc.legend.sw, font: doc.legend.font || '', khung: doc.legend.khung, vien: doc.legend.vien },
    kieu: clone(doc.kieu || [])
  };
  taiVe(bhsSlug(doc.ten) + '.kieu.json', new Blob([JSON.stringify(goi, null, 2)], { type: 'application/json' }));
  toast('Đã xuất bộ kiểu JSON (.kieu.json).');
}

function bhsApKieuJson(goi) {
  if (!goi || goi.loai !== 'csd-kieu') throw new Error('Không phải tệp bộ kiểu (.kieu.json).');
  begin();
  let khop = 0;
  const theoTen = new Map();
  for (const [k, c] of Object.entries(goi.classes || {})) theoTen.set(bhsChuanTen(c.name), c);
  for (const [cid, c] of Object.entries(doc.classes || {})) {
    const m = (goi.classes && goi.classes[cid]) || theoTen.get(bhsChuanTen(c.name));
    if (m && m.style) { c.style = clone(m.style); khop++ }
  }
  if (typeof goi.theme === 'string') doc.theme = goi.theme;
  if (typeof goi.bo === 'string') doc.bo = goi.bo;
  if (typeof goi.fontTay === 'string') doc.fontTay = goi.fontTay;
  if (goi.legend) {
    for (const k of ['size', 'cols', 'lh', 'sw', 'font', 'khung', 'vien']) {
      if (goi.legend[k] !== undefined) doc.legend[k] = goi.legend[k];
    }
  }
  if (Array.isArray(goi.kieu) && goi.kieu.length) {
    const co = new Set((doc.kieu || []).map(x => x[0]));
    doc.kieu = [...(doc.kieu || []), ...goi.kieu.filter(x => !co.has(x[0]))];
  }
  commit();
  giaoDien(); renderAll(); panel(); check();
  toast(`Đã áp bộ kiểu "${goi.ten || ''}": khớp ${khop} loại đất/đường.`, 4500);
}

function bhsNhapKieu() {
  if (!doc) return;
  bhsChonTep('.json', async f => {
    try { bhsApKieuJson(JSON.parse(await docFile(f))) }
    catch (e) { toast('Không nhập được bộ kiểu: ' + e.message, 6000) }
  });
}

/* ========== GĐ 2B: NHIỀU CẢNH (MULTI-SCENE) & XUẤT HÀNG LOẠT ========== */
function bhsTieuDeObj() { return doc.objects.find(o => o.t === 'text' && o.layer === 'khung') }
function bhsChupCanh(ten, idCu) {
  const lop = {};
  for (const l of doc.layers) lop[l.id] = { vis: !!l.vis, op: l.op ?? 1 };
  const td = bhsTieuDeObj();
  return {
    id: idCu || ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
    ten: ten || ('Cảnh ' + ((doc.canh || []).length + 1)),
    lop,
    theme: doc.theme || '',
    tieuDe: td ? td.s : '',
    lgOn: (doc.legend.items || []).map(i => i.on ? 1 : 0)
  };
}

function bhsApCanh(id, khongLuuUndo) {
  const c = (doc.canh || []).find(x => x.id === id);
  if (!c) return false;
  if (!khongLuuUndo) begin();
  for (const l of doc.layers) {
    if (c.lop && c.lop[l.id]) { l.vis = !!c.lop[l.id].vis; l.op = c.lop[l.id].op ?? 1 }
  }
  doc.theme = c.theme || '';
  const td = bhsTieuDeObj();
  if (td && typeof c.tieuDe === 'string' && c.tieuDe) { if (!khongLuuUndo) touch(td.id); td.s = c.tieuDe }
  if (Array.isArray(c.lgOn) && doc.legend && Array.isArray(doc.legend.items)) {
    doc.legend.items.forEach((it, i) => { if (i < c.lgOn.length) it.on = c.lgOn[i] ? 1 : 0 });
  }
  if (!khongLuuUndo) commit();
  giaoDien(); renderAll(); panel(); check();
  return true;
}

async function bhsXuatHangLoat(loai) {
  const ds = doc.canh || [];
  if (!ds.length) return toast('Chưa có cảnh nào để xuất hàng loạt. Hãy lưu ít nhất 1 cảnh trước.');
  const goc = bhsChupCanh('_goc', '_goc');
  const maGoc = doc.ma, tenGoc = doc.ten;
  let xong = 0;
  clearTimeout(markDirty.t);
  try {
    for (const c of ds) {
      bhsApCanh(c.id, true);
      const so = String(ds.indexOf(c) + 1).padStart(2, '0'), tenFile = `${bhsSlug(tenGoc)}-${so}-${bhsSlug(c.ten)}`;
      const maFile = `${bhsSlug(maGoc).slice(0, 20)}-${so}-${bhsSlug(c.ten)}`.slice(0, 40).replace(/-+$/, '');
      if (loai === 'svg') {
        const s = svgStr();
        if (!SV) await taiVe(tenFile + '.svg', new Blob([s], { type: 'image/svg+xml' }));
        else await api(`/api/anh/${maFile}.svg`, s, 'image/svg+xml');
      } else {
        doc.ma = maFile;
        doc.ten = tenFile;
        await png();
      }
      xong++;
      await new Promise(r => setTimeout(r, 220));
    }
    toast(`Đã xuất hàng loạt ${xong}/${ds.length} cảnh (${loai.toUpperCase()}).`, 5500);
  } catch (e) {
    toast(`Xuất loạt dừng ở cảnh ${xong + 1}/${ds.length}: ${e.message}`, 9000);
  } finally {
    doc.ma = maGoc; doc.ten = tenGoc;
    for (const l of doc.layers) if (goc.lop[l.id]) { l.vis = goc.lop[l.id].vis; l.op = goc.lop[l.id].op }
    doc.theme = goc.theme;
    const td = bhsTieuDeObj(); if (td && goc.tieuDe) td.s = goc.tieuDe;
    if (goc.lgOn && doc.legend && doc.legend.items) doc.legend.items.forEach((it, i) => { if (i < goc.lgOn.length) it.on = goc.lgOn[i] });
    giaoDien(); renderAll(); panel(); if (dirty) markDirty();
  }
}

/* ========== GĐ 2C: KIỂM TRƯỚC KHI XUẤT (PRE-FLIGHT QA) ========== */
function bhsKiemXuat() {
  check();
  const Z = khoXuat(), kMm = Z.k / PMM, kq = [];
  for (const e of errs) kq.push({ muc: 'Bố cục', m: e.m, ids: e.ids });
  for (const o of doc.objects) {
    if (o.t !== 'text' || !lVis(layerOf(o.layer)) || o.an || !o.s || !o.s.trim()) continue;
    const mm = (o.st.size || 0) * kMm;
    if (mm > 0 && mm < 1.6) kq.push({ muc: 'Cỡ chữ nhỏ', m: `Chữ "${o.s.slice(0, 26)}" chỉ ${mm.toFixed(1)} mm khi in ${Z.ten} (< 1,6 mm)`, ids: [o.id] });
    if (bhsD8Re.test(o.s)) kq.push({ muc: 'Đ8', m: `Nhãn có chữ nguồn/ghi chú/số liệu: "${o.s.slice(0, 34)}"`, ids: [o.id] });
  }
  for (const it of (doc.legend && doc.legend.items) || []) {
    if (it.on && bhsD8Re.test(it.l || '')) kq.push({ muc: 'Đ8', m: `Chú giải có số liệu/nguồn: "${it.l}"`, ids: [] });
  }
  const gpMo = (doc.gopy || []).filter(g => g.trangThai !== 'xong').length;
  if (gpMo) kq.push({ muc: 'Góp ý', m: `Còn ${gpMo} góp ý chủ trì chưa đánh dấu xong.`, ids: [] });
  return kq;
}

/* ========== GĐ 3A: GÓP Ý CHỦ TRÌ (REVIEW MODE) ========== */
function bhsVeGopY(k) {
  if (!bhsHienGopY || !doc || !Array.isArray(doc.gopy) || !doc.gopy.length) return '';
  return doc.gopy.map((g, i) => {
    const xong = g.trangThai === 'xong', mau = xong ? '#16a34a' : '#dc2626', r = 8 * k;
    return `<g data-gy="${g.id}" style="cursor:pointer"><circle cx="${g.x}" cy="${g.y}" r="${r}" fill="${mau}" stroke="#fff" stroke-width="${1.5 * k}"/><text x="${g.x}" y="${g.y + 3 * k}" font-family="Arial" font-size="${8.5 * k}" font-weight="bold" fill="#fff" text-anchor="middle" pointer-events="none">${i + 1}</text></g>`;
  }).join('');
}

function bhsSuaGopY(id) {
  const g = (doc.gopy || []).find(x => x.id === id);
  if (!g) return;
  hop(`<h3>Góp ý #${doc.gopy.indexOf(g) + 1}</h3><div class="r"><textarea id="gyNd" rows="3" style="width:100%">${esc(g.nd)}</textarea></div><div class="r"><label>Trạng thái</label><select id="gyTt"><option value="mo" ${g.trangThai !== 'xong' ? 'selected' : ''}>Chưa xử lý</option><option value="xong" ${g.trangThai === 'xong' ? 'selected' : ''}>Đã xong</option></select></div><div class="note">${esc(g.ngay || '')}</div>`, [
    ['Xóa', () => { begin(); doc.gopy = doc.gopy.filter(x => x.id !== id); commit(); overlay() }, 'd'],
    ['Đóng'],
    ['Lưu', () => { begin(); g.nd = $('#gyNd').value.trim() || g.nd; g.trangThai = $('#gyTt').value; commit(); overlay() }, 'ch']
  ]);
}

function bhsXuLyBam(e, p) {
  const gy = e.target && e.target.closest && e.target.closest('[data-gy]');
  if (gy) { bhsSuaGopY(gy.dataset.gy); return true }
  if (!bhsGhimOn) return false;
  nhap('Nội dung góp ý tại điểm này', '', nd => {
    begin();
    doc.gopy = doc.gopy || [];
    doc.gopy.push({ id: 'gy' + Date.now().toString(36), x: R(p[0]), y: R(p[1]), nd, trangThai: 'mo', ngay: new Date().toLocaleString('vi') });
    commit(); overlay(); toast('Đã ghim góp ý #' + doc.gopy.length);
  });
  return true;
}

function bhsXuatGopY() {
  const ds = doc.gopy || [];
  if (!ds.length) return toast('Chưa có góp ý nào để xuất.');
  taiVe(bhsSlug(doc.ten) + '.gopy.json', new Blob([JSON.stringify({ loai: 'csd-gopy', ma: doc.ma, ten: doc.ten, gopy: ds }, null, 2)], { type: 'application/json' }));
  toast(`Đã xuất ${ds.length} góp ý (.gopy.json).`);
}

function bhsNhapGopY() {
  bhsChonTep('.json', async f => {
    try {
      const J = JSON.parse(await docFile(f));
      if (!J || J.loai !== 'csd-gopy' || !Array.isArray(J.gopy)) throw new Error('Không phải tệp góp ý (.gopy.json).');
      begin();
      const co = new Set((doc.gopy || []).map(x => x.id));
      doc.gopy = [...(doc.gopy || []), ...J.gopy.filter(x => !co.has(x.id))];
      commit(); bhsHienGopY = true; overlay();
      toast(`Đã nhập ${J.gopy.length} góp ý lên sơ đồ.`);
    } catch (e) { toast('Không nhập được góp ý: ' + e.message, 6000) }
  });
}

/* ========== GĐ 3B: XUẤT HTML XEM ĐỘC LẬP (KHÔNG NHÚNG PHÔNG BẢN QUYỀN) ========== */
function bhsXuatXem() {
  if (!doc) return;
  const s = svgKho(0).replace(/<\/script/gi, '<\\/script');
  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(doc.ten || 'Sơ đồ')}</title><style>*{box-sizing:border-box}html,body{margin:0;height:100%;overflow:hidden;font:13px "Segoe UI",Arial,sans-serif;background:#e5e7eb}#tb{height:40px;background:#1f2937;color:#fff;display:flex;align-items:center;gap:8px;padding:0 12px}#tb b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tb button{background:#374151;color:#fff;border:1px solid #4b5563;border-radius:5px;padding:4px 10px;cursor:pointer}#v{height:calc(100% - 40px);overflow:hidden;cursor:grab;position:relative;touch-action:none}#w{position:absolute;left:0;top:0;transform-origin:0 0;background:#fff;box-shadow:0 8px 30px #0003}#w svg{display:block}@page{size:${n2(khoXuat().W / PMM)}mm ${n2(khoXuat().H / PMM)}mm;margin:0}@media print{html,body{height:auto;overflow:visible;background:#fff}#tb{display:none}#v{height:auto;overflow:visible}#w{position:static;transform:none!important;box-shadow:none}}</style></head><body><div id="tb"><b>${esc(doc.ten || 'Sơ đồ')}</b><button onclick="fit()">Vừa khung</button><button onclick="window.print()">In / PDF</button></div><div id="v"><div id="w">${s}</div></div><script>const v=document.getElementById('v'),w=document.getElementById('w'),sv=w.querySelector('svg');let z=1,x=0,y=0,d=null;function ap(){w.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'}function fit(){const r=v.getBoundingClientRect(),b={width:w.offsetWidth,height:w.offsetHeight};z=Math.min(r.width/b.width,r.height/b.height)*.94;x=(r.width-b.width*z)/2;y=(r.height-b.height*z)/2;ap()}v.onwheel=e=>{e.preventDefault();const r=v.getBoundingClientRect(),k=e.deltaY<0?1.15:1/1.15,nz=Math.max(.1,Math.min(30,z*k));x=e.clientX-r.left-(e.clientX-r.left-x)*nz/z;y=e.clientY-r.top-(e.clientY-r.top-y)*nz/z;z=nz;ap()};v.onpointerdown=e=>{d={x:e.clientX-x,y:e.clientY-y};v.setPointerCapture(e.pointerId)};v.onpointermove=e=>{if(!d)return;x=e.clientX-d.x;y=e.clientY-d.y;ap()};v.onpointerup=()=>d=null;addEventListener('resize',fit);fit();<\/script></body></html>`;
  taiVe(bhsSlug(doc.ten) + '-xem.html', new Blob([html], { type: 'text/html;charset=utf-8' }));
  toast('Đã xuất bản HTML xem độc lập (chạy offline, không cần cài app).', 4500);
}

/* ========== BẢNG ĐIỀU KHIỂN BỘ HỒ SƠ ========== */
function bhsMoBang() {
  if (!doc) return;
  const canh = doc.canh || [], gopy = doc.gopy || [], qa = bhsKiemXuat();
  const hCanh = canh.length ? canh.map(c => `<div class="li"><span class="n" title="${esc(c.ten)}">${esc(c.ten)}</span><button class="mini" data-bc="ap" data-id="${c.id}">Mở</button><button class="mini" data-bc="cap" data-id="${c.id}" title="Lưu đè trạng thái hiện tại">Cập nhật</button><button class="mini" data-bc="xoa" data-id="${c.id}">×</button></div>`).join('') : '<div class="note">Chưa có cảnh nào. Bật/tắt lớp cho từng sơ đồ rồi bấm "+ Lưu cảnh" để xuất hàng loạt đồng bộ.</div>';
  const hGy = gopy.length ? gopy.map((g, i) => `<div class="li"><span class="n" style="cursor:pointer;${g.trangThai === 'xong' ? 'text-decoration:line-through;color:#6b7280' : 'color:#b91c1c'}" data-bgy="${g.id}">#${i + 1} ${esc(g.nd)}</span><button class="mini" data-bgyt="${g.id}">${g.trangThai === 'xong' ? 'Mở lại' : 'Xong'}</button></div>`).join('') : '<div class="note">Chưa có góp ý. Bật "Ghim góp ý" rồi bấm trực tiếp lên sơ đồ.</div>';
  const hQa = qa.length ? qa.slice(0, 8).map((q, i) => `<div class="li"><span class="n" style="white-space:normal;color:#b91c1c;cursor:pointer" data-bqa="${i}"><b>[${esc(q.muc)}]</b> ${esc(q.m)}</span></div>`).join('') : '<div class="note" style="color:#15803d">Đạt kiểm tra trước khi xuất (không chữ đè, không chữ quá nhỏ, đạt Đ8).</div>';

  hop(`<h3>Bộ hồ sơ, GIS & Chia sẻ</h3>
    <h4>1. Nền GIS & Bộ kiểu dự án</h4>
    <div class="bt">
      <button data-ba="gis" class="ch1">↻ Cập nhật nền GIS (giữ chỉnh tay)</button>
      <button data-ba="xkieu">Xuất bộ kiểu JSON</button>
      <button data-ba="nkieu">Nhập bộ kiểu JSON</button>
    </div>
    <h4>2. Nhiều cảnh trên cùng khung (${canh.length})</h4>
    <div style="max-height:110px;overflow:auto">${hCanh}</div>
    <div class="bt">
      <button data-ba="luuc">+ Lưu cảnh hiện tại</button>
      <button data-ba="bpng" ${canh.length ? '' : 'disabled'}>Xuất loạt PNG</button>
      <button data-ba="bsvg" ${canh.length ? '' : 'disabled'}>Xuất loạt SVG</button>
    </div>
    <h4>3. Góp ý chủ trì (${gopy.filter(g => g.trangThai !== 'xong').length} mở / ${gopy.length}) & Chia sẻ</h4>
    <div style="max-height:95px;overflow:auto">${hGy}</div>
    <div class="bt">
      <button data-ba="ghim" class="${bhsGhimOn ? 'on' : ''}">${bhsGhimOn ? '● Đang ghim góp ý (bấm tắt)' : '📍 Bật ghim góp ý'}</button>
      <button data-ba="hgy">${bhsHienGopY ? 'Ẩn ghim' : 'Hiện ghim'}</button>
      <button data-ba="xgy">Xuất góp ý</button>
      <button data-ba="ngy">Nhập góp ý</button>
      <button data-ba="xem">Xuất HTML xem offline</button>
    </div>
    <h4>4. Kiểm trước khi xuất (${qa.length})</h4>
    <div style="max-height:95px;overflow:auto">${hQa}</div>`, [['Đóng', null, 'ch']]);

  const hb = $('#hop .hb');
  hb.style.width = 'min(520px,94vw)';
  hb.onclick = e => {
    const b = e.target.closest('[data-ba],[data-bc],[data-bgy],[data-bgyt],[data-bqa]');
    if (!b) return;
    e.stopPropagation();
    const D = b.dataset;
    if (D.ba === 'gis') { $('#hop').style.display = 'none'; bhsCapNhatGis() }
    else if (D.ba === 'xkieu') bhsXuatKieu();
    else if (D.ba === 'nkieu') { $('#hop').style.display = 'none'; bhsNhapKieu() }
    else if (D.ba === 'luuc') { nhap('Tên cảnh (vd: Cấu trúc, Cây xanh, Giao thông)', 'Cảnh ' + ((doc.canh || []).length + 1), ten => { begin(); doc.canh = [...(doc.canh || []), bhsChupCanh(ten)]; commit(); toast('Đã lưu cảnh "' + ten + '".'); setTimeout(bhsMoBang) }) }
    else if (D.ba === 'bpng') { $('#hop').style.display = 'none'; bhsXuatHangLoat('png') }
    else if (D.ba === 'bsvg') { $('#hop').style.display = 'none'; bhsXuatHangLoat('svg') }
    else if (D.ba === 'ghim') { bhsGhimOn = !bhsGhimOn; $('#bHoSo') && $('#bHoSo').classList.toggle('ch', bhsGhimOn); $('#hop').style.display = 'none'; toast(bhsGhimOn ? 'Chế độ Ghim góp ý ĐANG BẬT: bấm lên sơ đồ để ghim, bấm lại Bộ hồ sơ để tắt.' : 'Đã tắt chế độ Ghim góp ý.', 4000) }
    else if (D.ba === 'hgy') { bhsHienGopY = !bhsHienGopY; overlay(); bhsMoBang() }
    else if (D.ba === 'xgy') bhsXuatGopY();
    else if (D.ba === 'ngy') { $('#hop').style.display = 'none'; bhsNhapGopY() }
    else if (D.ba === 'xem') { $('#hop').style.display = 'none'; bhsXuatXem() }
    else if (D.bc === 'ap') { bhsApCanh(D.id); toast('Đã chuyển cảnh.'); bhsMoBang() }
    else if (D.bc === 'cap') { const c = doc.canh.find(x => x.id === D.id); if (c) { begin(); const i = doc.canh.indexOf(c); doc.canh[i] = bhsChupCanh(c.ten, c.id); commit(); toast('Đã cập nhật cảnh "' + c.ten + '".'); bhsMoBang() } }
    else if (D.bc === 'xoa') { begin(); doc.canh = doc.canh.filter(x => x.id !== D.id); commit(); bhsMoBang() }
    else if (D.bgy) { const g = doc.gopy.find(x => x.id === D.bgy); if (g) { $('#hop').style.display = 'none'; fit([g.x - 90, g.y - 90, g.x + 90, g.y + 90]); bhsSuaGopY(g.id) } }
    else if (D.bgyt) { const g = doc.gopy.find(x => x.id === D.bgyt); if (g) { begin(); g.trangThai = g.trangThai === 'xong' ? 'mo' : 'xong'; commit(); overlay(); bhsMoBang() } }
    else if (D.bqa !== undefined) { const q = qa[+D.bqa]; if (q && q.ids && q.ids.length) { $('#hop').style.display = 'none'; sel = q.ids.filter(i => idx[i]); const B = selBox(); fit([B[0] - 60, B[1] - 60, B[2] + 60, B[3] + 60]); panel() } }
  };
}

function bhsInit() {
  if (typeof LENH !== 'undefined') {
    Object.assign(LENH, {
      GISUP: ['Cập nhật nền GIS (giữ chỉnh tay)', bhsCapNhatGis],
      CANH: ['Bộ hồ sơ, nhiều cảnh, góp ý', bhsMoBang],
      GOPY: ['Bật/tắt ghim góp ý chủ trì', () => { bhsGhimOn = !bhsGhimOn; toast(bhsGhimOn ? 'Đang bật Ghim góp ý.' : 'Đã tắt Ghim góp ý.') }]
    });
  }
  const b = $('#bHoSo'); if (b) b.onclick = bhsMoBang;
  const bG = $('#bGisUp'); if (bG) bG.onclick = bhsCapNhatGis;
  const bX = $('#bXemHtml'); if (bX) bX.onclick = bhsXuatXem;
}
