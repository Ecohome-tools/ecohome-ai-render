// Ecohome AI Render Web 3 - Ghep model vao anh hien trang (reverse perspective match)
// Layer 0: SITE_REFERENCE, Layer 1: model PNG trong suot (bien dang 4 goc chi de xem / dat thu).
// Toa do noi bo: pixel cua anh hien trang. Xuat ra: chuan hoa [0,1] (goc tren-trai = 0,0).
var EARSITE = (function(){
  'use strict';
  function $(id){ return document.getElementById(id); }
  var ROLES = ['base_left', 'base_right', 'top_left', 'top_right'];
  var ROLE_VI = {base_left: 'Chân trái', base_right: 'Chân phải', top_left: 'Đỉnh trái', top_right: 'Đỉnh phải'};
  var S = {site: null, sw: 0, sh: 0, model: null, mw: 0, mh: 0, quad: null, op: 0.6, tool: 'move',
    pins: [], pend: null, arrow: null, mask: null, mctx: null, brush: 40, drag: null, scale: 1, ox: 0, oy: 0, hasMask: false};
  var cv, ctx, wrap;

  // ---------------------------------------------------------- homography
  // H anh xa (u,v) trong [0,1]^2 cua anh model -> diem trong anh hien trang (quad TL, TR, BR, BL)
  function sqToQuad(q){
    var x0 = q[0].x, y0 = q[0].y, x1 = q[1].x, y1 = q[1].y, x2 = q[2].x, y2 = q[2].y, x3 = q[3].x, y3 = q[3].y;
    var dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    var g = 0, h = 0, den = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9){ if (Math.abs(den) < 1e-12) den = 1e-12; g = (sx * dy2 - dx2 * sy) / den; h = (dx1 * sy - sx * dy1) / den; }
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
  }
  function apply(H, u, v){ var w = H[6] * u + H[7] * v + H[8]; return {x: (H[0] * u + H[1] * v + H[2]) / w, y: (H[3] * u + H[4] * v + H[5]) / w}; }
  function inv3(m){
    var a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8];
    var A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    if (Math.abs(det) < 1e-12) return null;
    return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
  }
  function toModel(p){ var Hi = inv3(sqToQuad(S.quad)); if (!Hi) return null; var r = apply(Hi, p.x, p.y); return (r.x >= -0.001 && r.x <= 1.001 && r.y >= -0.001 && r.y <= 1.001) ? {x: Math.min(1, Math.max(0, r.x)), y: Math.min(1, Math.max(0, r.y))} : null; }
  function toSite(m){ return apply(sqToQuad(S.quad), m.x, m.y); }

  // ve anh bi bien dang theo homography bang luoi tam giac affine
  function tri(c, img, s0, s1, s2, d0, d1, d2, grow){
    c.save();
    var cx = (d0.x + d1.x + d2.x) / 3, cy = (d0.y + d1.y + d2.y) / 3;
    function ex(p){ var dx = p.x - cx, dy = p.y - cy, l = Math.sqrt(dx * dx + dy * dy) || 1; return {x: p.x + dx / l * grow, y: p.y + dy / l * grow}; }
    var e0 = ex(d0), e1 = ex(d1), e2 = ex(d2);
    c.beginPath(); c.moveTo(e0.x, e0.y); c.lineTo(e1.x, e1.y); c.lineTo(e2.x, e2.y); c.closePath(); c.clip();
    var den = s0.x * (s2.y - s1.y) - s1.x * s2.y + s2.x * s1.y + (s1.x - s2.x) * s0.y;
    if (Math.abs(den) < 1e-9){ c.restore(); return; }
    var a = -(s0.y * (d2.x - d1.x) - s1.y * d2.x + s2.y * d1.x + (s1.y - s2.y) * d0.x) / den;
    var b = (s1.y * d2.y + s0.y * (d1.y - d2.y) - s2.y * d1.y + (s2.y - s1.y) * d0.y) / den;
    var cc = (s0.x * (d2.x - d1.x) - s1.x * d2.x + s2.x * d1.x + (s1.x - s2.x) * d0.x) / den;
    var d = -(s1.x * d2.y + s0.x * (d1.y - d2.y) - s2.x * d1.y + (s2.x - s1.x) * d0.y) / den;
    var e = (s0.x * (s2.y * d1.x - s1.y * d2.x) + s0.y * (s1.x * d2.x - s2.x * d1.x) + (s2.x * s1.y - s1.x * s2.y) * d0.x) / den;
    var f = (s0.x * (s2.y * d1.y - s1.y * d2.y) + s0.y * (s1.x * d2.y - s2.x * d1.y) + (s2.x * s1.y - s1.x * s2.y) * d0.y) / den;
    c.transform(a, b, cc, d, e, f);
    c.drawImage(img, 0, 0);
    c.restore();
  }
  function drawWarp(c, img, iw, ih, quad, alpha, N, grow){
    var H = sqToQuad(quad); N = N || 10; grow = grow || 0.7;
    c.save(); c.globalAlpha = alpha;
    for (var i = 0; i < N; i++) for (var j = 0; j < N; j++){
      var u0 = i / N, u1 = (i + 1) / N, v0 = j / N, v1 = (j + 1) / N;
      var p00 = apply(H, u0, v0), p10 = apply(H, u1, v0), p11 = apply(H, u1, v1), p01 = apply(H, u0, v1);
      var s00 = {x: u0 * iw, y: v0 * ih}, s10 = {x: u1 * iw, y: v0 * ih}, s11 = {x: u1 * iw, y: v1 * ih}, s01 = {x: u0 * iw, y: v1 * ih};
      tri(c, img, s00, s10, s11, p00, p10, p11, grow); tri(c, img, s00, s11, s01, p00, p11, p01, grow);
    }
    c.restore();
  }

  // ---------------------------------------------------------- nap anh
  function loadImg(src, cb){ var im = new Image(); im.onload = function(){ cb(im); }; im.onerror = function(){ window.EAR.toast('Không đọc được ảnh.', 'err'); }; im.src = src; }
  function initMask(){
    var k = Math.min(1, 1600 / Math.max(S.sw, S.sh));
    S.mask = document.createElement('canvas'); S.mask.width = Math.round(S.sw * k); S.mask.height = Math.round(S.sh * k);
    S.mctx = S.mask.getContext('2d'); S.hasMask = false;
  }
  function fitQuad(){
    if (!S.site || !S.model) return;
    var w = S.sw * 0.6, h = w * S.mh / S.mw;
    if (h > S.sh * 0.75){ h = S.sh * 0.75; w = h * S.mw / S.mh; }
    var x = (S.sw - w) / 2, y = (S.sh - h) / 2;
    S.quad = [{x: x, y: y}, {x: x + w, y: y}, {x: x + w, y: y + h}, {x: x, y: y + h}];
  }
  function onRef(d){
    if (!d){ S.site = null; S.quad = null; S.pins = []; S.pend = null; S.arrow = null; S.hasMask = false; pinList(); ui(); return; }
    loadImg(d.image, function(im){
      var keep = S.site && S.quad, ksx = keep ? im.naturalWidth / S.sw : 1, ksy = keep ? im.naturalHeight / S.sh : 1;
      S.site = im; S.sw = im.naturalWidth; S.sh = im.naturalHeight;
      if (keep) S.quad = S.quad.map(function(p){ return {x: p.x * ksx, y: p.y * ksy}; });
      S.pins = []; S.pend = null; S.arrow = null; initMask();
      if (!S.quad) fitQuad();
      pinList(); ui(); draw();
    });
  }
  function onModel(d){
    if (!d){ S.model = null; S.quad = null; S.pins = []; S.pend = null; pinList(); ui(); return; }
    loadImg(d.image, function(im){
      S.model = im; S.mw = im.naturalWidth; S.mh = im.naturalHeight;
      S.pins.forEach(function(p){ p.model = null; }); S.pins = S.pins.filter(function(p){ return p.model; });
      fitQuad();
      pinList(); ui(); draw();
    });
  }

  // ---------------------------------------------------------- ve
  function resize(){
    if (!cv) return;
    var W = wrap.clientWidth || 400, Hh = Math.max(220, wrap.clientHeight || 220);
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = W + 'px'; cv.style.height = Hh + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
    if (S.site){ S.scale = Math.min(W / S.sw, Hh / S.sh); S.ox = (W - S.sw * S.scale) / 2; S.oy = (Hh - S.sh * S.scale) / 2; }
    draw();
  }
  function draw(){
    if (!ctx) return;
    var dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    if (!S.site){
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#8a958d'; ctx.font = '13px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Chọn ảnh hiện trạng để bắt đầu', cv.width / dpr / 2, cv.height / dpr / 2); return;
    }
    ctx.setTransform(dpr * S.scale, 0, 0, dpr * S.scale, dpr * S.ox, dpr * S.oy);
    ctx.drawImage(S.site, 0, 0);
    if (S.model && S.quad) drawWarp(ctx, S.model, S.mw, S.mh, S.quad, S.pend ? Math.min(S.op, 0.25) : S.op, 12, 1.2 / S.scale);
    if (S.mask && S.hasMask){ ctx.save(); ctx.globalAlpha = 0.45; ctx.drawImage(tint(S.mask), 0, 0, S.sw, S.sh); ctx.restore(); }
    overlay(ctx, 1 / S.scale, true);
  }
  var tintCv = null;
  function tint(m){
    if (!tintCv){ tintCv = document.createElement('canvas'); }
    tintCv.width = m.width; tintCv.height = m.height;
    var t = tintCv.getContext('2d'); t.drawImage(m, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = '#e53935'; t.fillRect(0, 0, m.width, m.height); t.globalCompositeOperation = 'source-over';
    return tintCv;
  }
  function overlay(c, k, edit){
    if (S.quad){
      c.save(); c.lineWidth = 2 * k; c.strokeStyle = '#00b8d4'; c.setLineDash([8 * k, 5 * k]);
      c.beginPath(); S.quad.forEach(function(p, i){ if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }); c.closePath(); c.stroke(); c.setLineDash([]);
      if (edit && S.model){ S.quad.forEach(function(p){ c.fillStyle = S.tool === 'distort' ? '#00b8d4' : '#fff'; c.strokeStyle = '#00838f'; c.beginPath(); c.arc(p.x, p.y, 6 * k, 0, Math.PI * 2); c.fill(); c.stroke(); }); }
      c.restore();
    }
    S.pins.forEach(function(p, i){ pinMark(c, k, p, i); });
    if (S.pend && S.pend.model){ var m = toSite(S.pend.model); dot(c, m.x, m.y, k, '#ff9800', 'P' + (S.pins.length + 1)); }
    if (S.arrow) arrow(c, k, S.arrow.from, S.arrow.to);
  }
  function dot(c, x, y, k, col, label){
    c.save(); c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2 * k;
    c.beginPath(); c.arc(x, y, 7 * k, 0, Math.PI * 2); c.fill(); c.stroke();
    if (label){ c.font = 'bold ' + Math.round(13 * k) + 'px Segoe UI, sans-serif'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 3 * k; c.strokeText(label, x + 10 * k, y - 8 * k); c.fillText(label, x + 10 * k, y - 8 * k); }
    c.restore();
  }
  function pinMark(c, k, p, i){
    var s = {x: p.site.x * S.sw, y: p.site.y * S.sh}, m = S.quad ? toSite(p.model) : null;
    if (m){ c.save(); c.strokeStyle = '#ffeb3b'; c.lineWidth = 2 * k; c.setLineDash([5 * k, 4 * k]); c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(s.x, s.y); c.stroke(); c.restore(); dot(c, m.x, m.y, k * 0.8, '#ff9800', null); }
    dot(c, s.x, s.y, k, '#43a047', 'P' + (i + 1));
  }
  function arrow(c, k, a, b){
    var A = {x: a.x * S.sw, y: a.y * S.sh}, B = {x: b.x * S.sw, y: b.y * S.sh}, ang = Math.atan2(B.y - A.y, B.x - A.x), L = 16 * k;
    c.save(); c.strokeStyle = '#ffd600'; c.fillStyle = '#ffd600'; c.lineWidth = 4 * k;
    c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke();
    c.beginPath(); c.moveTo(B.x, B.y); c.lineTo(B.x - L * Math.cos(ang - 0.45), B.y - L * Math.sin(ang - 0.45)); c.lineTo(B.x - L * Math.cos(ang + 0.45), B.y - L * Math.sin(ang + 0.45)); c.closePath(); c.fill();
    c.restore();
  }

  // ---------------------------------------------------------- thao tac
  function evPt(e){ var r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left - S.ox) / S.scale, y: (e.clientY - r.top - S.oy) / S.scale}; }
  function inQuad(p){ var q = S.quad, ins = false; for (var i = 0, j = 3; i < 4; j = i++){ if (((q[i].y > p.y) !== (q[j].y > p.y)) && (p.x < (q[j].x - q[i].x) * (p.y - q[i].y) / (q[j].y - q[i].y) + q[i].x)) ins = !ins; } return ins; }
  function centroid(){ var x = 0, y = 0; S.quad.forEach(function(p){ x += p.x; y += p.y; }); return {x: x / 4, y: y / 4}; }
  function scaleQ(f){ var c = centroid(); S.quad = S.quad.map(function(p){ return {x: c.x + (p.x - c.x) * f, y: c.y + (p.y - c.y) * f}; }); }
  function rotQ(deg){ var c = centroid(), a = deg * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a); S.quad = S.quad.map(function(p){ var dx = p.x - c.x, dy = p.y - c.y; return {x: c.x + dx * cs - dy * sn, y: c.y + dx * sn + dy * cs}; }); }
  function paint(p, last){
    var k = S.mask.width / S.sw, m = S.mctx;
    m.globalCompositeOperation = S.tool === 'erase' ? 'destination-out' : 'source-over';
    m.strokeStyle = '#000'; m.fillStyle = '#000'; m.lineCap = 'round'; m.lineWidth = S.brush * 2 * k;
    m.beginPath(); m.moveTo((last || p).x * k, (last || p).y * k); m.lineTo(p.x * k, p.y * k); m.stroke();
    if (S.tool !== 'erase') S.hasMask = true;
  }
  function down(e){
    if (!S.site) return;
    var p = evPt(e), t = S.tool, near = -1;
    if (t === 'pin'){
      if (S.pins.length >= 4 && !S.pend){ msg('Đã đủ 4 cặp điểm. Bỏ bớt một điểm để ghim tiếp.'); return; }
      if (!S.pend){
        if (!S.model || !S.quad || !inQuad(p)){ msg('Bước 1: bấm vào một điểm TRÊN MODEL (trong khung xanh).'); return; }
        var mp = toModel(p); if (!mp){ msg('Không xác định được điểm trên model, bấm lại.'); return; }
        S.pend = {model: mp}; msg('Bước 2: bấm vào điểm tương ứng TRÊN ẢNH HIỆN TRẠNG (model đang mờ đi). Esc để huỷ.');
      } else {
        var i = S.pins.length;
        S.pins.push({model: S.pend.model, site: {x: Math.min(1, Math.max(0, p.x / S.sw)), y: Math.min(1, Math.max(0, p.y / S.sh))}, role: ROLES[i], note: ''});
        S.pend = null; msg('Đã ghim P' + (i + 1) + '. ' + (S.pins.length < 4 ? 'Bấm tiếp vào model để ghim cặp mới.' : 'Đã đủ 4 cặp.'));
        pinList();
      }
      draw(); return;
    }
    if (t === 'arrow'){ var n = {x: p.x / S.sw, y: p.y / S.sh}; S.arrow = {from: n, to: n}; S.drag = {k: 'arrow'}; return; }
    if (t === 'mask' || t === 'erase'){ paint(p, null); S.drag = {k: 'paint', last: p}; draw(); return; }
    if (!S.quad) return;
    S.quad.forEach(function(q, i){ if (Math.hypot(q.x - p.x, q.y - p.y) < 12 / S.scale) near = i; });
    if (near >= 0 && (t === 'distort' || e.altKey)){ S.drag = {k: 'corner', i: near}; return; }
    if (t === 'distort' && near < 0){ msg('Chế độ bẻ góc: kéo một trong 4 chấm ở góc khung xanh.'); return; }
    if (inQuad(p)) S.drag = {k: 'move', last: p};
  }
  function move(e){
    if (!S.drag) return;
    var p = evPt(e), d = S.drag;
    if (d.k === 'move'){ var dx = p.x - d.last.x, dy = p.y - d.last.y; S.quad = S.quad.map(function(q){ return {x: q.x + dx, y: q.y + dy}; }); d.last = p; }
    else if (d.k === 'corner'){ S.quad[d.i] = {x: p.x, y: p.y}; }
    else if (d.k === 'arrow'){ S.arrow.to = {x: Math.min(1, Math.max(0, p.x / S.sw)), y: Math.min(1, Math.max(0, p.y / S.sh))}; }
    else if (d.k === 'paint'){ paint(p, d.last); d.last = p; }
    draw();
  }
  function up(){
    if (S.drag && S.drag.k === 'arrow' && S.arrow && Math.hypot(S.arrow.to.x - S.arrow.from.x, S.arrow.to.y - S.arrow.from.y) < 0.01) S.arrow = null;
    S.drag = null; draw();
  }
  function wheel(e){
    if (!S.quad || !S.model) return;
    e.preventDefault();
    if (e.shiftKey) rotQ(e.deltaY > 0 ? 1 : -1); else scaleQ(e.deltaY > 0 ? 0.97 : 1.03);
    draw();
  }
  function msg(t){ $('sMsg').textContent = t; }

  // ---------------------------------------------------------- danh sach diem
  function pinList(){
    var box = $('sPins'); box.innerHTML = '';
    S.pins.forEach(function(p, i){
      var row = document.createElement('div'); row.className = 'sp';
      var b = document.createElement('b'); b.textContent = 'P' + (i + 1); row.appendChild(b);
      var s = document.createElement('select');
      ROLES.forEach(function(r){ var o = document.createElement('option'); o.value = r; o.textContent = ROLE_VI[r]; s.appendChild(o); }); s.value = p.role;
      s.addEventListener('change', function(){ p.role = s.value; }); row.appendChild(s);
      var n = document.createElement('input'); n.type = 'text'; n.placeholder = 'Ghi chú (VD: góc đáy trái chạm chân tường)'; n.value = p.note;
      n.addEventListener('input', function(){ p.note = n.value; }); row.appendChild(n);
      var x = document.createElement('button'); x.type = 'button'; x.className = 'sm'; x.textContent = '×'; x.title = 'Bỏ điểm này';
      x.addEventListener('click', function(){ S.pins.splice(i, 1); pinList(); draw(); }); row.appendChild(x);
      box.appendChild(row);
    });
    $('sPinNum').textContent = S.pins.length + '/4 cặp điểm';
  }
  function setTool(t){
    S.tool = t; S.pend = null;
    var bs = document.querySelectorAll('#sTools button[data-t]'); for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-t') === t);
    $('sBrushBox').classList.toggle('hidden', t !== 'mask' && t !== 'erase');
    cv.style.cursor = (t === 'move') ? 'move' : 'crosshair';
    msg({move: 'Kéo khung để di chuyển. Lăn chuột = phóng to/nhỏ, Shift + lăn = xoay. Giữ Alt để kéo góc.', distort: 'Kéo 4 chấm ở góc để bẻ phối cảnh thử (chỉ để hình dung, AI không chép độ méo này).',
      pin: 'Ghim cặp điểm: bấm 1 điểm trên model, rồi bấm điểm tương ứng trên ảnh hiện trạng. Tối đa 4 cặp.', arrow: 'Kéo một mũi tên chỉ hướng mặt tiền của model.',
      mask: 'Tô lên các vật cản tiền cảnh (bàn, ghế, cột, cây...) phải nằm TRƯỚC model.', erase: 'Tẩy vùng vật cản đã tô.'}[t] || '');
    draw();
  }
  function ui(){
    var ok = !!(S.site && S.model);
    var bs = document.querySelectorAll('#sTools button'); for (var i = 0; i < bs.length; i++) bs[i].disabled = !S.site || (!S.model && /move|distort|pin|fit|plus|minus|rotl|rotr/.test(bs[i].getAttribute('data-t') || bs[i].id));
    if (!ok) msg(!S.model && !S.site ? 'Chọn ảnh model (PNG nền trong suốt) và ảnh hiện trạng ở panel bên cạnh.' : !S.model ? 'Còn thiếu ảnh model.' : 'Còn thiếu ảnh hiện trạng.');
    else if (S.tool === 'move') setTool('move');
    setTimeout(resize, 0);
  }

  // ---------------------------------------------------------- xuat
  function norm(p){ return {x: +(p.x / S.sw).toFixed(4), y: +(p.y / S.sh).toFixed(4)}; }
  function payload(){
    return {
      version: '1.0', mode: 'reverse_perspective_match',
      images: {original_model: {width: S.mw, height: S.mh}, site_reference: {width: S.sw, height: S.sh}},
      anchors: S.pins.map(function(p, i){ return {id: 'P' + (i + 1), role: p.role, model_norm: {x: +p.model.x.toFixed(4), y: +p.model.y.toFixed(4)}, site_norm: {x: +p.site.x.toFixed(4), y: +p.site.y.toFixed(4)}, note: p.note}; }),
      front_direction: S.arrow ? {from: S.arrow.from, to: S.arrow.to} : null,
      placement_quad: S.quad ? S.quad.map(norm) : null,
      has_occlusion_mask: S.hasMask,
      context_inputs: {space_type: $('sSpace').value, contact_surface: $('sContact').value,
        lighting: [$('sSunDir').value, $('sKelvin').value.trim() ? $('sKelvin').value.trim() + 'K' : ''].filter(Boolean).join(', '),
        occlusions: $('sOcc').value.trim(), fidelity: $('sFid').value}
    };
  }
  function guide(){
    var k = Math.min(1, 1600 / Math.max(S.sw, S.sh)), c = document.createElement('canvas');
    c.width = Math.round(S.sw * k); c.height = Math.round(S.sh * k);
    var g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    g.drawImage(S.site, 0, 0);
    if (S.model && S.quad) drawWarp(g, S.model, S.mw, S.mh, S.quad, 0.38, 12, 1.2 / k);
    if (S.hasMask){ g.save(); g.globalAlpha = 0.5; g.drawImage(tint(S.mask), 0, 0, S.sw, S.sh); g.restore(); }
    overlay(g, Math.max(1, Math.max(S.sw, S.sh) / 1200), false);
    return c.toDataURL('image/jpeg', 0.88);
  }
  function previewGuide(){
    if (!S.site) return;
    var d = document.createElement('div'); d.className = 'modal'; d.setAttribute('role', 'dialog');
    var b = document.createElement('div'); b.className = 'mbox'; b.style.maxWidth = '980px'; b.style.maxHeight = '92vh'; b.style.overflow = 'auto'; d.appendChild(b);
    var h = document.createElement('h3'); h.textContent = 'Xem trước ảnh dẫn (Image 3) và JSON gửi đi'; b.appendChild(h);
    var im = document.createElement('img'); im.src = guide(); im.style.cssText = 'max-width:100%;max-height:55vh;display:block;margin:0 auto 10px;border-radius:6px'; b.appendChild(im);
    var pre = document.createElement('pre'); pre.textContent = JSON.stringify(payload(), null, 2); pre.style.cssText = 'max-height:22vh;overflow:auto;font-size:11px;background:var(--bg2);padding:8px;border-radius:6px;margin:0 0 10px'; b.appendChild(pre);
    var x = document.createElement('button'); x.type = 'button'; x.textContent = 'Đóng'; x.addEventListener('click', function(){ d.remove(); }); b.appendChild(x);
    document.body.appendChild(d); x.focus();
  }

  function init(){
    cv = $('sCanvas'); wrap = $('sWrap'); ctx = cv.getContext('2d');
    if (window.ResizeObserver) new ResizeObserver(function(){ if (wrap.offsetParent) resize(); }).observe(wrap);
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', wheel, {passive: false});
    window.addEventListener('resize', resize);
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && S.pend){ S.pend = null; msg('Đã huỷ điểm đang ghim.'); draw(); } });
    var bs = document.querySelectorAll('#sTools button[data-t]');
    for (var i = 0; i < bs.length; i++) (function(b){ b.addEventListener('click', function(){ setTool(b.getAttribute('data-t')); }); })(bs[i]);
    $('sFit').addEventListener('click', function(){ fitQuad(); draw(); });
    $('sPlus').addEventListener('click', function(){ scaleQ(1.05); draw(); });
    $('sMinus').addEventListener('click', function(){ scaleQ(0.95); draw(); });
    $('sRotL').addEventListener('click', function(){ rotQ(-2); draw(); });
    $('sRotR').addEventListener('click', function(){ rotQ(2); draw(); });
    $('sOp').addEventListener('input', function(){ S.op = this.value / 100; $('sOpV').textContent = this.value + '%'; draw(); });
    $('sBrush').addEventListener('input', function(){ S.brush = +this.value; });
    $('sClrPins').addEventListener('click', function(){ S.pins = []; S.pend = null; pinList(); draw(); });
    $('sClrMask').addEventListener('click', function(){ if (S.mctx){ S.mctx.clearRect(0, 0, S.mask.width, S.mask.height); S.hasMask = false; draw(); } });
    $('sClrArrow').addEventListener('click', function(){ S.arrow = null; draw(); });
    $('sPreview').addEventListener('click', previewGuide);
    pinList(); setTool('move'); ui();
  }
  return {init: init, onModel: onModel, onRef: onRef, payload: payload, guide: guide, state: function(){ return S; }, resize: resize, _h: {sqToQuad: sqToQuad, apply: apply, inv3: inv3}};
})();
