'use strict';
/* Hoa gió, thước tỷ lệ. Dài tính theo tỷ lệ thật của bản vẽ (ptM); vạch chia theo mẫu chung _tools/hoa_gio_thuoc.py:
   5 đoạn nhỏ từ 0 đến 1/2, một đoạn dài đến hết, nhãn 0, 1/10, 1/2, tổng.
   st.tu: tự chọn độ dài theo tỷ lệ in; st.m: số mét tự nhập; st.km: cách ghi của sơ đồ cũ, vẫn đọc; st.so: ghi dòng tỷ lệ số. */
const thuocNgan = v => String(+(+v).toPrecision(5)).replace('.', ',');
/* số tròn dài 2,5 đến 4 cm trên giấy: ưu tiên 1, 2, 5 rồi 4, 3; không có số nào lọt thì lấy số gần 3,2 cm nhất */
function thuocTu(tl) {
  const mm = m => m * 1000 / tl, mu = Math.floor(Math.log10(tl * .032)), U = []; for (const d of [1, 2, 5, 4, 3]) for (let e = mu - 1; e <= mu + 1; e++) U.push(d * Math.pow(10, e));
  return U.find(m => mm(m) > 24.95 && mm(m) < 40.05) || U.reduce((a, b) => Math.abs(Math.log(mm(b) / 32)) < Math.abs(Math.log(mm(a) / 32)) ? b : a)
}
/* tỷ lệ in thật, chưa làm tròn; 0 khi hình chưa có tỷ lệ */
const thuocTl = () => ptM() ? 1000 * PMM / (ptM() * khoXuat().k) : 0;
/* chỉ ghi "Tỷ lệ 1/…" khi in đúng tỷ lệ chẵn hoặc tỷ lệ người dùng đặt */
function thuocTlSo() { const t = thuocTl(); return t ? [...TLIN, +khoDoc().tl || 0].find(x => x && Math.abs(t / x - 1) < 5e-4) || 0 : 0 }
function thuocGeo(o) {
  const s = o.st.s, k = ptM(), m = k ? o.st.tu ? thuocTu(thuocTl()) : o.st.m || o.st.km * 1000 || thuocTu(thuocTl()) : 0, L = m ? m * k : 60, st = { size: 7 * s, font: phongCG() }, km = m >= 1000, v = q => thuocNgan(m * q / (km ? 1000 : 1)), cuoi = m ? v(1) + (km ? ' km' : ' m') : '', tl = o.st.so ? thuocTlSo() : 0;
  const w = t => measure(t, st), nhan = m ? [['0', 0], ...(L / 10 >= (w('0') + w(v(.1))) / 2 + 1.7 * s ? [[v(.1), .1]] : []), ...(L / 2 >= (w(v(.5)) + w(cuoi)) / 2 + 1.7 * s ? [[v(.5), .5]] : []), [cuoi, 1]] : [];
  return { s, m, L, x: 24 * s, w: 24 * s + L + Math.max(12 * s, cuoi ? w(cuoi) / 2 + 2 * s : 0), h: (tl ? 30 : 22) * s, nhan, tl }
}
function thuocSvg(o) {
  const { s, L, x, w, h, nhan, tl } = thuocGeo(o), q = L / 10, t = 8 * s, r = 6.6 * s, c = [8 * s, 9 * s], D = R(t + 2); let d = `M${R(x)} ${D}`; for (let i = 0; i < 5; i++) d += `V${i % 2 ? D : 2}H${R(x + q * (i + 1))}`; d += `V${D}H${R(x + L)}V2`;
  const chu = (a, y, n) => `<text x="${R(a)}" y="${R(y)}">${n}</text>`;
  return `<g transform="translate(${o.x} ${o.y})"><rect x="-4" y="-4" width="${R(w + 4)}" height="${R(h + 4)}" fill="#fff"/><g transform="rotate(${o.st.rot || 0} ${c[0]} ${c[1]})"><circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="none" stroke="#000" stroke-width="${.9 * s}"/><path d="M${c[0] - r} ${c[1]}h${2 * r}M${c[0]} ${c[1] - r}v${2 * r}" stroke="#000" stroke-width="${.7 * s}"/><path d="M${c[0]} ${c[1] - r}v${r}" stroke="#000" stroke-width="${2.2 * s}"/></g><path d="${d}" fill="none" stroke="#000" stroke-width="${.8 * s}"/><g font-family="${phongCG()}" font-size="${7 * s}" text-anchor="middle" fill="#000">${nhan.map(([n, k]) => chu(x + L * k, t + 9.5 * s, n)).join('')}${tl ? chu(x + L / 2, t + 18 * s, 'Tỷ lệ 1/' + soVn(tl, 0, 1)) : ''}</g></g>`
}
const thuocCo = () => doc.objects.filter(o => o.t === 'thuoc');
/* đổi khổ, tỷ lệ, độ dài mà giữ mép gần khung: thước ở nửa phải giữ mép phải, nửa dưới giữ mép dưới. Gọi giữa begin() và commit(). */
function thuocDo() { const k0 = khoXuat().k, F = doc.frame, C = thuocCo().map(o => { touch(o.id); const g = thuocGeo(o); return { o, w: g.w, h: g.h, p: o.x + g.w / 2 > F[0] + F[2] / 2, d: o.y + g.h / 2 > F[1] + F[3] / 2 } }); return () => { if (doc.giuCo) coTheoKho(k0); for (const c of C) { const g = thuocGeo(c.o); if (c.p) c.o.x = R(c.o.x + c.w - g.w); if (c.d) c.o.y = R(c.o.y + c.h - g.h) } } }
/* xoay, đối xứng bản vẽ: khối thước đứng yên và nằm ngang, chỉ kim bắc quay theo */
function thuocQuay(o, a, lat) { const v = lat == null ? (o.st.rot || 0) + a : 2 * lat - (o.st.rot || 0) + 180; o.st.rot = R(((v + 180) % 360 + 360) % 360 - 180) }
/* xoay gần hết bản đồ mà không chọn thước thì kim bắc vẫn phải quay theo */
function thuocTheo(ids) { const S = new Set(ids), P = doc.objects.filter(o => o.t === 'path' && !o.kt && !o.an), n = P.filter(o => S.has(o.id)).length; return P.length > 1 && n >= P.length * .8 ? thuocCo().filter(o => !S.has(o.id)) : [] }
const thuocGiu = f => { const g = thuocDo(); f(); g() };
function thuocFields(o) {
  const g = thuocGeo(o), t = thuocTl(), mm = g.m * 1000 / t, ck = (k, n) => `<div class="r"><label class="ck" style="width:auto"><input type="checkbox" data-th="${k}" ${o.st[k] ? 'checked' : ''}> ${n}</label></div>`; let h = `<h4>Hoa gió, thước</h4>${num('s', 'Cỡ', o.st.s, .05, .4, 4)}<div class="r"><label>Hướng bắc lệch (°)</label><input type="number" data-th="rot" step="any" value="${o.st.rot || 0}" title="Theo chiều kim đồng hồ; 0 là bắc thẳng lên"></div>`;
  if (!t) return h + `<div class="note">${doc.lonlat ? 'Dữ liệu kinh vĩ độ, không đo theo mét được' : 'Hình chưa có tỷ lệ thật'}: thước không ghi số.${doc.lonlat ? '' : ' Đặt tỷ lệ bằng lệnh UN.'}</div>${doc.lonlat ? '' : '<div class="bt"><button data-thun>Đặt tỷ lệ (UN)</button></div>'}`;
  h += ck('tu', 'Tự chọn độ dài theo tỷ lệ in') + `<div class="r"><label>Độ dài (m)</label><input type="number" data-th="m" min="0" step="any" value="${+g.m.toPrecision(6)}" ${o.st.tu ? 'disabled' : ''}></div>` + ck('so', 'Ghi dòng tỷ lệ số');
  return h + `<div class="note">Tỷ lệ in 1/${soVn(t, 0, 1)}; thước dài ${soVn(mm, 1, 0)} mm trên giấy.${mm < 24.95 || mm > 40.05 ? ' Nên từ 25 đến 40 mm.' : ''}${o.st.so && !g.tl ? ' Chưa ghi dòng tỷ lệ số vì đang in tỷ lệ lẻ: chọn tỷ lệ chẵn ở lệnh PLOT.' : ''}</div>`
}
function thuocThem() {
  const co = thuocCo()[0], nhac = ptM() ? '' : doc.lonlat ? ' Dữ liệu kinh vĩ độ nên thước không ghi số.' : ' Hình chưa có tỷ lệ thật nên thước không ghi số: gõ UN để đặt.'; if (tool !== 'sel') setTool('sel');
  if (co) { sel = usable(co) ? [co.id] : []; tab = 'tt'; tabs(); overlay(); panel(); toast('Sơ đồ đã có thước.' + nhac, 4000); return }
  const Z = khoXuat(), F = doc.frame, le = (doc.noframe ? 5 : 1.5) * PMM / Z.k, l = layerOf('khung') || layerOf(curLayer) || doc.layers[doc.layers.length - 1], o = { id: newId(), t: 'thuoc', layer: l.id, x: 0, y: 0, st: { s: R(.95 / Z.k), km: 1, tu: true } }, g = thuocGeo(o); if (g.m) o.st.km = g.m / 1000;
  o.x = R(F[0] + F[2] - le - g.w); o.y = R(F[1] + F[3] - le - g.h); begin(); doc.objects.push(o); idx[o.id] = o; commit(); sel = usable(o) ? [o.id] : []; tab = 'tt'; renderAll(); tabs(); panel(); checkLater(); toast('Đã thêm hoa gió, thước.' + nhac, nhac ? 5000 : 1800)
}
function thuocInit() {
  LENH.TL = ['Hoa gió, thước tỷ lệ', thuocThem]; $('#bThuoc').onclick = thuocThem;
  addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.th; if (!k) return; const L = sel.map(i => idx[i]).filter(o => o && o.t === 'thuoc'), v = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; if (!L.length || (k === 'm' && !(v > 0))) { panel(); return } begin(); thuocGiu(() => L.forEach(o => { if (k === 'tu' && !v) o.st.m = thuocGeo(o).m; o.st[k] = v })); commit(); refresh(L.map(o => o.id)); panel() });
  addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-thun]')) unit() })
}
