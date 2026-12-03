'use strict';
/* Bổ sung 02/12/2026 (anh duyệt "Làm cả A và B"): 6 bộ màu, 1 phong cách làm đẹp, 1 bộ sơ đồ, 7 nhóm kiểu.
   Thang tuần tự, phân kỳ theo ColorBrewer (Cynthia Brewer, Penn State, giấy phép Apache 2.0); bảng dễ phân biệt màu theo Okabe – Ito.
   Vai màu: trục chính, trục phụ, điểm nhấn, xanh sáng, xanh đậm, nước, ở, công cộng, thương mại, đậm chữ. */
Object.assign(BO, {
  ttnhat: ['Thuyết trình nhạt', ['#e2572b', '#f5b942', '#8e6fd0', '#94c96f', '#3f9c4a', '#9fd3e6', '#f6d98b', '#c6b3e6', '#e85d75', '#1f1f1f']],
  okabe: ['Dễ phân biệt màu (Okabe – Ito)', ['#d55e00', '#e69f00', '#cc79a7', '#8fd3b8', '#009e73', '#56b4e9', '#f0e442', '#0072b2', '#f3b8d6', '#000000']],
  tuantu: ['Tuần tự nhạt → đậm', ['#bd0026', '#f03b20', '#253494', '#a1dab4', '#2c7fb8', '#41b6c4', '#ffffb2', '#fecc5c', '#fd8d3c', '#3a3a3a']],
  phanky: ['Phân kỳ đỏ – xanh', ['#d7191c', '#fdae61', '#2c7bb6', '#a6d96a', '#1a9641', '#abd9e9', '#ffffbf', '#c2a5cf', '#f4a582', '#2b2b2b']],
  dentrang: ['In đen trắng', ['#1a1a1a', '#555555', '#000000', '#cfcfcf', '#8a8a8a', '#e6e6e6', '#f2f2f2', '#b0b0b0', '#6e6e6e', '#000000']],
  vetinh: ['Trên ảnh vệ tinh', ['#ff3b30', '#ffcc00', '#ff2d95', '#7cfc00', '#00c853', '#40c4ff', '#ffe082', '#b388ff', '#ff9100', '#ffffff']]
});
PCACH.tt = { ten: 'Thuyết trình nhạt', bo: 'ttnhat', phong: 'KTBarlowC', mo: .5, xam: 1 };

(() => {
  const N = (k, hl = 4.2, hw = 3.6) => ({ k, auto: 1, hl, hw }), H = (m, c, kc = 5, nt = .8, goc = 0) => ({ k: 'mau', m, c, kc, nt, goc });
  const thang = (ten, M) => M.map((c, i) => [`${ten} ${i + 1}${i === 0 ? ' (thấp)' : i === M.length - 1 ? ' (cao)' : ''}`, { fill: c, fop: .85, stroke: '#ffffff', sw: .5 }]);
  const NHOM = [
    ['Điều kiện bờ', [
      ['Bờ công viên', { stroke: '#2e9e4f', sw: 3.4, cap: 'round', join: 'round' }],
      ['Bờ sinh thái, tự nhiên', { stroke: '#1b6f5a', sw: 3.4, dash: '5,3', cap: 'round', join: 'round' }],
      ['Bờ đô thị', { stroke: '#e07b28', sw: 3.4, cap: 'round', join: 'round' }],
      ['Bờ kè cứng', { stroke: '#4a4a4a', sw: 3.6, cap: 'butt', join: 'miter', ruot: { c: '#ffffff', w: 1.2, dash: '' } }],
      ['Bến thuyền, bến nước', { stroke: '#1764c0', sw: 3.4, dash: '6,2', cap: 'butt' }],
      ['Bờ công trình công cộng', { stroke: '#8e6fd0', sw: 3.4, cap: 'round', join: 'round' }]]],
    ['Phân kỳ đầu tư', [
      ['Giai đoạn 1', { fill: '#e2572b', fop: .8, stroke: '#ffffff', sw: .8 }],
      ['Giai đoạn 2', { fill: '#f6c08a', fop: .7, ft: H('cheo', '#e2572b', 5, .9, 45), stroke: '#e2572b', sw: .8 }],
      ['Giai đoạn 3', { fill: '#fbe3c4', fop: .7, ft: H('caro', '#f08c2e', 6, .6), stroke: '#f08c2e', sw: .8 }],
      ['Giai đoạn sau', { fill: '#ffffff', fop: .6, stroke: '#f08c2e', sw: 1, dash: '4,3' }],
      ['Ranh giai đoạn', { stroke: '#e2572b', sw: 1.6, dash: '6,3', cap: 'round' }]]],
    ['Nhãn, đường dẫn', [
      ['Đường dẫn chấm đầu', { stroke: '#3a3a3a', sw: .6, cap: 'round', a0: N('tron', 2.2, 1.4) }],
      ['Đường dẫn mũi nở', { stroke: '#3a3a3a', sw: .6, cap: 'round', a1: N('rong', 6, 3.2) }],
      ['Khung ảnh tròn', { fill: '#ffffff', stroke: '#3f9c4a', sw: 2.4 }],
      ['Khung chú thích', { fill: '#ffffff', fop: .92, stroke: '#3a3a3a', sw: .6 }],
      ['Thẻ nhãn vàng', { fill: '#ffd23f', fop: 1, stroke: '', sw: 0 }]]],
    ['Ngập và nước', [
      ['Vùng ngập thường xuyên', { fill: '#2b7bb9', fop: .35, stroke: '', sw: 0 }],
      ['Vùng ngập triều cường', { fill: '#6fb7d4', fop: .25, stroke: '#2b7bb9', sw: .6, dash: '3,2' }],
      ['Hồ điều tiết', { fill: '#9fd3e6', fop: .9, stroke: '#1764c0', sw: 1 }],
      ['Hành lang thoát lũ', { fill: '#cfe7ee', fop: .6, ft: H('song', '#2b7bb9', 6, .6), stroke: '#2b7bb9', sw: .6 }],
      ['Hướng dòng chảy', { stroke: '#1764c0', sw: 1.6, cap: 'round', a1: N('rong') }],
      ['Đê, bờ bao', { stroke: '#6b4f2a', sw: 2.6, cap: 'butt', ruot: { c: '#d9c7a3', w: 1.2, dash: '' } }]]],
    ['Đi bộ, xe đạp', [
      ['Phố đi bộ', { stroke: '#e76f51', sw: 6, op: .5, cap: 'round', join: 'round' }],
      ['Đường đi bộ chính', { stroke: '#e76f51', sw: 2, dash: '0.01,2.4', cap: 'round' }],
      ['Đường đi bộ phụ', { stroke: '#e76f51', sw: 1.2, dash: '0.01,2', cap: 'round', op: .8 }],
      ['Làn xe đạp', { stroke: '#12908e', sw: 2.2, dash: '6,2', cap: 'butt' }],
      ['Cầu đi bộ', { stroke: '#3a3a3a', sw: 3, cap: 'butt', ruot: { c: '#ffffff', w: 1.6, dash: '' } }],
      ['Lối xuyên khối', { stroke: '#e76f51', sw: 1.4, dash: '2,2', cap: 'round', a0: N('rong', 5, 3), a1: N('rong', 5, 3) }]]],
    ['Tầm nhìn', [
      ['Hành lang tầm nhìn', { stroke: '#6b2fa0', sw: 1.2, dash: '6,3', cap: 'round', a1: N('rong', 6, 3.4) }],
      ['Tia nhìn', { stroke: '#8e6fd0', sw: .8, dash: '2,2', cap: 'round' }],
      ['Vùng quạt nhìn', { fill: '#8e6fd0', fop: .18, stroke: '#8e6fd0', sw: .6 }],
      ['Mặt đứng quan trọng', { stroke: '#6b2fa0', sw: 3, cap: 'butt', dash: '1.2,1.2' }]]],
    ['Thang màu số liệu', [
      ...thang('Tuần tự ấm', ['#ffffb2', '#fecc5c', '#fd8d3c', '#f03b20', '#bd0026']),
      ...thang('Tuần tự lạnh', ['#ffffcc', '#a1dab4', '#41b6c4', '#2c7fb8', '#253494']),
      ...thang('Phân kỳ', ['#d7191c', '#fdae61', '#ffffbf', '#abd9e9', '#2c7bb6']),
      ...thang('Xám in', ['#f2f2f2', '#cfcfcf', '#a6a6a6', '#6e6e6e', '#333333'])]]
  ];
  const i = KS.findIndex(g => g[0] === 'Mũi nở'); KS.splice(i + 1, 0, ...NHOM);
  KIT.push(['Thuyết trình nhạt', 'ttnhat', ['Đường đi bộ chính', 'Làn xe đạp', 'Bờ công viên', 'Bờ đô thị', 'Hướng dòng chảy', 'Hành lang tầm nhìn', 'Giai đoạn 1', 'Đường dẫn mũi nở', 'Mũi nở', 'Trục mũi nở'], ['ct']]);
})();
