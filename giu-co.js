'use strict';
/* Giữ cỡ chữ, nét theo mm trên giấy khi đổi khổ, tỷ lệ in (giống Annotative của AutoCAD).
   doc.giuCo = 1: mỗi lần đổi khổ, mọi thông số tính bằng pt được nhân với (hệ số phóng cũ / mới), nên lên giấy không đổi cỡ.
   Vị trí hình, nút, bán kính bo góc lô, mũi tên vùng là hình học của bản đồ nên giữ nguyên. */
function nhanCo(o, K, q) { if (o) for (const k of K) if (typeof o[k] === 'number' && isFinite(o[k])) o[k] = +(o[k] * q).toPrecision(5) }
function nhanKieu(S, q) {
  if (!S) return; nhanCo(S, ['sw', 'halo', 'rung', 'nhoe', 'lts'], q); if (S.ft && S.ft.k) { S.ft = Object.assign({}, S.ft); if (['mau', 'tay'].includes(S.ft.k) && S.ft.kc == null) S.ft.kc = 4; nhanCo(S.ft, ['kc', 'nt'], q) }
  for (const [k, L] of [['hat', ['b', 'r']], ['doc', ['s', 'b']], ['bong', ['x', 'y', 'b']], ['ruot', ['w']], ['giua', ['b']], ['a0', ['l', 'w']], ['a1', ['l', 'w']]]) if (S[k] && typeof S[k] === 'object') { S[k] = Object.assign({}, S[k]); nhanCo(S[k], L, q) }
}
function nhanHinh(o, q) {
  if (o.t === 'path') { if (o.style) nhanKieu(o.style, q); if (o.kt) nhanCo(o.kt, ['s', 'm', 'go', 'vuot', 'halo'], q); return } const s = o.st; if (!s) return;
  if (o.t === 'text') { nhanCo(s, ['size', 'halo', 'gian'], q); nhanCo(s.tron, ['r', 'sw'], q); nhanCo(s.the, ['bo'], q); nhanCo(s.dan, ['sw'], q); if (s.neo) { if (s.neo.co && s.neo.min == null) s.neo.min = 3.2; nhanCo(s.neo, ['max', 'min', 'lap'], q); nhanCo(s.neo, ['lech'], q) } }
  else if (o.t === 'sym' || o.t === 'thuoc') nhanCo(s, ['s'], q); else if (o.t === 'arrow') nhanCo(s, ['l', 'w'], q)
}
/* gọi giữa begin() và commit(); k0: hệ số phóng khi in trước lúc đổi khổ. Chú giải đổi cỡ làm đổi chiều cao trang nên lặp vài lượt khi in vừa khổ. */
function coTheoKho(k0) {
  let tong = 1; for (let v = 0; v < 4; v++) {
    const q = k0 / khoXuat().k / tong; if (!isFinite(q) || q <= 0 || Math.abs(q - 1) < 5e-4) break; tong *= q; doc.objects.forEach(o => { touch(o.id); nhanHinh(o, q) }); doc.classes = clone(doc.classes); for (const c of Object.values(doc.classes)) nhanKieu(c.style, q);
    doc.legend = clone(doc.legend); nhanCo(doc.legend, ['size', 'sw'], q); doc.legend.nk = +((doc.legend.nk || 1) * q).toPrecision(5); doc.legend.items.forEach(i => nhanKieu(i.st, q)); if (doc.ktMac) { doc.ktMac = clone(doc.ktMac); nhanCo(doc.ktMac, ['s', 'm', 'go', 'vuot', 'halo', 'sw'], q) }
    doc.wk = (doc.wk || doc.w) * Math.pow(q, 1 / .72); nhanCo(cur, ['sw'], q)
  } neoNho.clear(); return tong
}
