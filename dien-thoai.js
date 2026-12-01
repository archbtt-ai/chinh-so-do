'use strict';
/* Điện thoại, tablet: thanh lệnh chạm thay bàn phím; chạm giữ kéo để ngắm rồi thả khi đang lệnh; xoay máy thì căn lại. */
let lmMo = 0, cham = null;
const NHANH = ['1', '2', '3', 'H', 'DLI', 'DAL', 'QDIM', 'M', 'CO', 'RO', 'SC', 'TR', 'O', 'PR', 'UN', 'PLOT'], laTayCham = () => CO || innerWidth < 900;
function lmVe() {
  const b = $('#lenhM'); if (!b) return; const co = laTayCham() && (lmMo || lc || CADT.includes(tool) || (pen && pen.n.length)); b.style.display = co ? 'block' : 'none'; document.body.classList.toggle('colm', !!co); if (!co) return; const dang = lc ? `<b>${esc(lc.ten)}</b> ${esc(lc.nhac || '')}` : CADT.includes(tool) ? esc((TOOLS.find(x => x && x[0] === tool) || ['', ''])[1]) : pen ? 'Đang vẽ: gõ số là độ dài, C khép kín, U lùi' : 'Gõ lệnh hoặc chọn nhanh'; const n = b.querySelector('.nh'); if (n.innerHTML !== dang) n.innerHTML = dang;
  const q = b.querySelector('.nq'), moi = lc || pen || CADT.includes(tool) ? '' : NHANH.filter(k => LENH[k]).map(k => `<button data-lmk="${k}"><b>${k}</b> ${esc(LENH[k][0].replace(/\s*\(.*\)$/, ''))}</button>`).join(''); if (q.dataset.c !== moi) { q.dataset.c = moi; q.innerHTML = moi }
}
function lmChay(t) { t = (t || '').trim(); const i = $('#lmI'); i.value = ''; if (t) { demLenh = ''; thucThi(t) } else if (lc) lenhEnter(); else if (pen) endPen(); else if (lenhCu && LENH[lenhCu]) LENH[lenhCu][1](); veLenh(); lmVe() }
function dtXong() { if (lc) { lenhEnter(); veLenh() } else if (pen) endPen(); else setTool('sel'); lmVe() }
function dtThoi() { $('#lmI').value = ''; demLenh = ''; if (lc) thoiLenh(); else if (pen) { pen = null; overlay() } else if (cadS) { cadS = null; overlay() } else if (tool !== 'sel') setTool('sel'); else lmMo = 0; veLenh(); lmVe() }
/* chạm khi đang lệnh: đặt ngón để ngắm, thả mới chốt điểm. Trả true nếu đã xử lý */
function chamXuong(p, e) { if (e.pointerType !== 'touch' || !lc || lc.up) return false; cham = 1; if (lc.move) lc.move(p, e); return true }
function chamLen(p, e) { if (!cham) return false; cham = null; if (tool === 'lenh' && lc && lc.click) lc.click(p, { target: document.elementFromPoint(e.clientX, e.clientY) || svg, clientX: e.clientX, clientY: e.clientY }); lmVe(); return true }
function dtInit() {
  const b = $('#lenhM'); b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { const k = e.target.closest('[data-lmk]'), x = e.target.closest('[data-lm]'); if (k) { lenhCu = k.dataset.lmk; LENH[lenhCu][1](); veLenh(); lmVe(); return } if (!x) return; const m = x.dataset.lm; if (m === 'ok') lmChay($('#lmI').value); else if (m === 'thoi') dtThoi(); else dsLenh() });
  $('#lmI').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); lmChay(e.target.value); if (!lc && !pen) e.target.blur() } else if (e.key === 'Escape') { e.target.blur(); dtThoi() } });
  const v0 = veLenh; veLenh = function () { v0(); lmVe() }; const o0 = overlay; let n = ''; overlay = function (x) { o0(x); const k = (lc ? lc.ten + lc.nhac : '') + tool + !!pen; if (k !== n) { n = k; lmVe() } };
  let w = innerWidth; const xoay = () => { if (Math.abs(innerWidth - w) < 80) return; w = innerWidth; if (doc && laTayCham()) fit(); lmVe() }; addEventListener('resize', xoay); if (window.ResizeObserver) new ResizeObserver(xoay).observe($('#cv')); lmVe()
}
