/* Ecohome AI Render Web 2.0 - giao dien cac man */
(function () {
  'use strict';
  var EAR = window.EAR, P = window.EAR_PRESETS, Q = EAR.prompts, el = EAR.el;
  function $(id) { return document.getElementById(id); }
  var tabs = {}, order = [], meta = {};

  // ---------------------------------------------------------------- tien ich giao dien
  function field(label, node, hint) {
    var f = el('div', { class: 'f' });
    var id = node && node.id;
    f.appendChild(el('label', { text: label, for: id || null }));
    f.appendChild(node);
    if (hint) f.appendChild(el('div', { class: 'hint', text: hint }));
    return f;
  }
  function textarea(id, rows, ph) {
    var a = el('textarea', { id: id, rows: rows || 2, placeholder: ph || '' });
    a.value = EAR.store.get('f_' + id, '');
    a.addEventListener('input', function () { EAR.store.set('f_' + id, a.value); if (a._onchange) a._onchange(); });
    return a;
  }
  function input(id, ph) {
    var a = el('input', { id: id, type: 'text', placeholder: ph || '' });
    a.value = EAR.store.get('f_' + id, '');
    a.addEventListener('input', function () { EAR.store.set('f_' + id, a.value); });
    return a;
  }
  function select(id, list, def) {
    var s = el('select', { id: id });
    list.forEach(function (o) { s.appendChild(el('option', { value: o[0], text: o[1] })); });
    var v = EAR.store.get('s_' + id, def !== undefined ? def : list[0][0]);
    s.value = v; if (s.value !== v) s.value = list[0][0];
    s.addEventListener('change', function () { EAR.store.set('s_' + id, s.value); });
    return s;
  }
  function check(id, label, def) {
    var c = el('input', { type: 'checkbox', id: id });
    c.checked = EAR.store.get('c_' + id, def ? '1' : '0') === '1';
    c.addEventListener('change', function () { EAR.store.set('c_' + id, c.checked ? '1' : '0'); if (c._onchange) c._onchange(); });
    var l = el('label', { class: 'chk', for: id }, c, el('span', { text: label }));
    l.input = c;
    return l;
  }
  function numSel(id, max, def) {
    var l = []; for (var i = 1; i <= max; i++) l.push([String(i), String(i)]);
    return select(id, l, String(def || 1));
  }
  function modeSel(id) { return select(id, [['fast', 'Nhanh (cân bằng)'], ['quality', 'Chất lượng cao (chậm hơn)']], 'fast'); }
  function section(title, content) { return el('div', { class: 'sec' }, title ? el('h3', { text: title }) : null, content); }
  function fold(title, content, open, id) {
    var d = el('details', { class: 'sec fold' }, el('summary', { text: title }), content);
    var k = 'd_' + (id || title);
    if (EAR.store.get(k, open ? '1' : '0') === '1') d.open = true;
    d.addEventListener('toggle', function () { EAR.store.set(k, d.open ? '1' : '0'); });
    return d;
  }
  // Nut chay chinh: dua vao thanh chay co dinh. Dang chay thi bam = Dung.
  function goBtn(text, fn) {
    var b = EAR.ibtn('spark', text, { class: 'go-main runbtn primary', 'data-label': text });
    b.onclick = function () { if (EAR.run.busy) { EAR.cancel(); return; } EAR.lastRun = fn; fn(); };
    return b;
  }
  function row() { var r = el('div', { class: 'row' }); for (var i = 0; i < arguments.length; i++) if (arguments[i]) r.appendChild(arguments[i]); return r; }
  // kind: 'form' (Dau vao | Ket qua) hoac 'canvas' (Canvas | Chi tiet vung)
  function addTab(id, label, build, o) {
    o = o || {};
    var pane = el('div', { class: 'pane ' + (o.kind || 'form'), id: 'pane_' + id });
    tabs[id] = pane; meta[id] = { label: label, icon: o.icon, group: o.group, kind: o.kind || 'form', fixed: o.fixed, run: label === 'Cài đặt' ? 'Kiểm tra kết nối' : (o.run || label) };
    order.push([id, label, build]);
  }
  EAR.tabLabel = function (id) { return meta[id] ? meta[id].label : ''; };

  function showTab(id) {
    if (!tabs[id]) id = 'render';
    EAR.curTab = id;
    EAR.$$('.pane').forEach(function (p) { p.classList.toggle('on', p.id === 'pane_' + id); });
    EAR.$$('#nav .nitem').forEach(function (b) { var on = b.dataset.tab === id; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    EAR.$$('#runrows .runrow').forEach(function (r) { r.classList.toggle('hidden', r.dataset.tab !== id); });
    if (EAR.placeShared) EAR.placeShared(id);
    document.body.dataset.kind = meta[id].kind;
    document.body.dataset.tab = id;
    document.body.classList.remove('showres', 'navopen');
    EAR.store.set('tab', id);
    var ct = $('curtab'); if (ct) ct.textContent = meta[id].label;
    EAR.activeSlot = null;
    EAR.renderGallery();
    window.dispatchEvent(new Event('resize'));
  }
  EAR.showTab = showTab;
  EAR.curSlot = function () { return meta[EAR.curTab] && meta[EAR.curTab].slot; };

  // Chay mot luot: fn(signal) tra ve Promise<results[]>
  function exec(phase, fn) {
    var signal = EAR.begin(phase);
    if (!signal) return;
    var t0 = Date.now();
    Promise.resolve().then(function () { return fn(signal); }).then(function (res) {
      if (res && res.length) {
        EAR.addResults(res);
        var ok = res.filter(function (r) { return r.ok; }).length;
        if (ok) EAR.toast('Xong ' + ok + ' ảnh trong ' + Math.round((Date.now() - t0) / 1000) + ' giây.');
        else if (res.every(function (r) { return r.error === 'Đã dừng.'; })) EAR.toast('Đã dừng.');
      }
    }).catch(function (e) {
      if (e && e.name === 'AbortError') EAR.toast('Đã dừng. Các phương án đã xong vẫn được giữ.');
      else EAR.banner((e && e.message) || String(e), EAR.lastRun);
    }).then(function () { EAR.end(); });
  }
  function need(slot, msg) {
    if (!slot.first()) { EAR.toast(msg || 'Hãy chọn ảnh nguồn trước.', 'err'); if (slot.root.scrollIntoView) slot.root.scrollIntoView({ block: 'center' }); slot.root.focus(); return false; }
    return true;
  }
  function pinBlobs(on, max) { return on ? EAR.pins().slice(0, max || 4).map(function (x) { return x.blob; }) : []; }
  function aspectOf(selId, first) { return EAR.aspectFor($(selId).value, first); }
  // x: ngu canh gan them (EAR.extras): bang chot, boi canh, moodboard, do roi, anh sieu thuc. Khong co x = gui nguyen prompt
  function mk(prompt, images, label, asp, x) {
    var d = x ? EAR.decorate(prompt, images, x) : { prompt: prompt, images: images };
    return { prompt: d.prompt, images: d.images, label: label, aspect: asp.api, fit: asp.fit };
  }
  function setSlot(id, s) { meta[id].slot = s; var old = s.onchange; s.onchange = function () { if (old) old(); if (EAR.curTab === id) EAR.renderGallery(); }; }

  EAR.ui = { field: field, textarea: textarea, input: input, select: select, check: check, numSel: numSel, modeSel: modeSel, section: section, fold: fold, goBtn: goBtn, row: row, addTab: addTab, exec: exec, need: need,
    pinBlobs: pinBlobs, aspectOf: aspectOf, mk: mk, setSlot: setSlot, canvasPane: canvasPane, toolBtn: toolBtn, pad2: pad2, meta: meta };
  function sharedHere() { return el('div', { class: 'shared-slot' }); }

  // ================================================================ RENDER
  var renderSlot;
  function renderState() {
    var sel = {};
    P.render.groups.forEach(function (g) { var e = $('g_' + g.id); if (e) sel[g.id] = e.value; });
    return sel;
  }
  function renderPrompt(extra) {
    var o = {
      sel: renderState(), brief: $('r_brief').value, materials: $('r_mats').value, extra: $('r_extra').value, neg: $('r_neg').value,
      edge: false, pins: $('r_pins').checked ? pinBlobs(true, 4).length : 0, refs: 0, refine: $('r_refine').checked,
      quality: $('r_mode').value === 'quality'
    };
    for (var k in (extra || {})) o[k] = extra[k];
    return Q.render(o);
  }
  EAR.renderCore = function () {
    return Q.render({ sel: renderState(), brief: $('r_brief').value, materials: $('r_mats').value, extra: $('r_extra').value, neg: $('r_neg').value, edge: false, pins: 0, refs: 0, refine: false });
  };
  addTab('render', 'Render', function (pane) {
    renderSlot = EAR.slot({ hint: 'Ảnh khối / viewport SketchUp, ảnh chụp màn hình hoặc ảnh phác (JPG, PNG, WebP).', max: 1 });
    setSlot('render', renderSlot);
    var man = false, pv = el('textarea', { id: 'r_prompt', rows: 10 }), tagMan = el('span', { class: 'tagman hidden', text: 'Đã chỉnh tay' });
    function refresh() { if (!man) pv.value = renderPrompt(); }
    pv.addEventListener('input', function () { man = true; tagMan.classList.remove('hidden'); });
    var brief = textarea('r_brief', 3, 'Không bắt buộc. Ví dụ: bếp Japandi ấm, nhiều ánh sáng tự nhiên…');
    var mats = textarea('r_mats', 2, 'Gỗ sồi, đá marble trắng, kính…');
    var extra = textarea('r_extra', 2, 'Yêu cầu thêm');
    var neg = textarea('r_neg', 1, 'Tránh: chữ, người, logo…');
    if (!neg.value) neg.value = P.render.neg || '';
    [brief, mats, extra, neg].forEach(function (a) { a._onchange = refresh; });
    var main = el('div'), more = el('div', { class: 'grid2' }), sels = {};
    var PRIMARY = ['style', 'lighting', 'fidelity'];
    P.render.groups.forEach(function (g) {
      var s = select('g_' + g.id, g.options.map(function (o) { return [o.id, o.label]; }), g['default']);
      s.addEventListener('change', refresh); sels[g.id] = s;
      if (g.id !== 'refmode' && PRIMARY.indexOf(g.id) < 0) more.appendChild(field(g.label, s));
    });
    PRIMARY.forEach(function (id) { var g = P.render.groups.filter(function (x) { return x.id === id; })[0]; if (g) main.appendChild(field(g.label, sels[id])); });
    var pins = check('r_pins', 'Bám theo ảnh chuẩn đã chốt (tối đa 4)', true), refine = check('r_refine', 'Tinh chỉnh ảnh đã render (giữ nguyên bố cục)', false);
    pins.input._onchange = refresh; refine.input._onchange = refresh;
    var mode = modeSel('r_mode'); mode.addEventListener('change', refresh);
    EAR.onPinsChange = refresh;
    pane.appendChild(section('Ảnh nguồn', renderSlot.root));
    pane.appendChild(section('Lựa chọn chính', el('div', null, main, field('Mô tả', brief),
      el('button', { class: 'go sm', type: 'button', text: 'AI mô tả ảnh nguồn', onclick: function () {
        if (!need(renderSlot)) return;
        exec('AI đang đọc ảnh nguồn', function (signal) {
          return EAR.describeScene(renderSlot.first(), mats.value, brief.value, signal).then(function (d) {
            brief.value = d.text; if (d.mats) mats.value = d.mats;
            [brief, mats].forEach(function (a) { a.dispatchEvent(new Event('input')); }); EAR.toast('Đã điền mô tả và vật liệu. Bạn sửa lại nếu cần.'); return [];
          });
        });
      } }))));
    pane.appendChild(sharedHere());
    pane.appendChild(fold('Thiết lập chi tiết', el('div', null, more, field('Vật liệu', mats), field('Yêu cầu thêm', extra), field('Tránh', neg), pins, refine), false, 'r_more'));
    pane.appendChild(fold('Claude trợ lý', el('div', null, check('r_dir', 'Claude phân tích cảnh trước khi render', false), check('r_judge', 'Claude chấm điểm ảnh sau khi render', false), check('r_fix', 'Tự render lại 1 ảnh nếu điểm bám hình dưới 7', false), el('div', { class: 'hint', text: 'Dùng hạn mức gói Claude. Render chậm hơn 1–3 phút.' })), false, 'r_claude'));
    pane.appendChild(fold('Prompt nâng cao', el('div', null, el('div', { class: 'row between' }, el('span', { class: 'hint', text: 'Prompt tự cập nhật theo lựa chọn. Có thể sửa tay.' }), tagMan), pv,
      el('button', { class: 'sm', text: 'Tạo lại prompt', onclick: function () {
        (man ? EAR.ask('Tạo lại prompt sẽ ghi đè phần bạn đã sửa tay. Tiếp tục?', 'Tạo lại') : Promise.resolve(true)).then(function (ok) { if (!ok) return; man = false; tagMan.classList.add('hidden'); refresh(); });
      } })), false, 'r_prompt'));
    var asp = EAR.aspectSelect('r_aspect'), cnt = numSel('r_count', 3, 1);
    pane.appendChild(section('Xuất', row(field('Tỉ lệ ảnh', asp), field('Số phương án', cnt), field('Chế độ', mode))));
    pane.appendChild(goBtn('Tạo ảnh render', function () {
      if (!need(renderSlot)) return;
      exec('Đang tạo ảnh', function (signal) {
        return aspectOf('r_aspect', renderSlot.first()).then(function (a) {
          var n = +$('r_count').value, src = renderSlot.first(), refine = $('r_refine').checked, imgs = [src].concat(refine ? [] : pinBlobs($('r_pins').checked, 4));
          var pr = man ? pv.value : renderPrompt(), x;
          if (!refine) EAR.noteView(src, renderSlot.names[0]);
          x = EAR.extras();
          function jobsFor(p2, k, lb) { var js = []; for (var i = 0; i < k; i++) js.push(mk(p2, imgs, lb || (k > 1 ? 'Render ' + (i + 1) : 'Render'), a, x)); return js; }
          return EAR.assistRender({ prompt: pr, src: src, brief: brief.value, mats: mats.value, count: n, jobs: jobsFor, signal: signal,
            director: $('r_dir').checked, judge: $('r_judge').checked, fix: $('r_fix').checked });
        });
      });
    }));
    refresh();
  }, { icon: 'render', group: 'Tạo ảnh' });

  // ================================================================ khung canvas dung chung
  function canvasPane(pane, tools, detailTitle) {
    var tb = el('div', { class: 'cvtools', role: 'toolbar', 'aria-label': 'Công cụ canvas' });
    var col = el('div', { class: 'cvcol' }, tb);
    var head = el('div', { class: 'dhead' }, el('h2', { text: detailTitle }));
    var resBtn = el('button', { class: 'sm', type: 'button' }, el('span', { text: 'Kết quả ' }), el('span', { class: 'gcount num', text: '(0)' }));
    resBtn.onclick = function () { document.body.classList.add('showres'); };
    head.appendChild(resBtn);
    var body = el('div', { class: 'dbody' });
    var det = el('div', { class: 'detail' }, head, body);
    var dtoggle = el('button', { class: 'sm dtoggle', type: 'button', text: detailTitle });
    dtoggle.onclick = function () { document.body.classList.toggle('detailopen'); };
    tb.appendChild(dtoggle);
    pane.appendChild(col); pane.appendChild(det);
    return { col: col, tb: tb, body: body };
  }
  function toolBtn(icon, text, fn, attrs) { var b = EAR.ibtn(icon, text, Object.assign({ class: 'sm tool', type: 'button' }, attrs || {})); b.onclick = fn; return b; }
  function zoomTools(tb, v) {
    var z = el('span', { class: 'num zl', text: '100%' });
    v.onZoom = function (s) { z.textContent = Math.round(s * 100) + '%'; };
    tb.appendChild(el('span', { class: 'tsep' }));
    tb.appendChild(toolBtn('zout', '', function () { v.zoomAt(0.8); }, { class: 'sm tool icon', 'aria-label': 'Thu nhỏ' }));
    tb.appendChild(z);
    tb.appendChild(toolBtn('zin', '', function () { v.zoomAt(1.25); }, { class: 'sm tool icon', 'aria-label': 'Phóng to' }));
    tb.appendChild(toolBtn('fit', 'Vừa khung', function () { v.fit(); }));
  }
  function pip(pt, poly) {
    var x = pt[0], y = pt[1], inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  // ================================================================ Y TUONG NOI THAT
  var iSlot, iZones = [], iBase = null, iMap = null, iHasMap = false, iPoly = null, iTool = 'select', iSel = null, iMask = null, iV, iNo = 0, iMouse = null;
  var I_PAL = ['#e6194b','#3cb44b','#ffe119','#4363d8','#f58231','#911eb4','#42d4f4','#f032e6','#bfef45','#fabed4','#469990','#dcbeff','#9a6324','#800000','#aaffc3','#808000','#ffd8b1','#000075','#ff6f61','#2e8b57','#c71585','#00ced1','#ff8c00','#6a5acd'];
  function iHex(r, g, b) { return '#' + [r, g, b].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); }
  function iRgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function iNext() { var u = {}; iZones.forEach(function (z) { u[z.color] = 1; }); for (var i = 0; i < I_PAL.length; i++) if (!u[I_PAL[i]]) return I_PAL[i]; return iHex(Math.random() * 255 | 0, Math.random() * 255 | 0, Math.random() * 255 | 0); }
  function iK() { return iMap ? iMap.width / iV.w : 1; }
  function iDraw(g, v) {
    if (iHasMap && $('i_show').checked) { g.globalAlpha = 0.28; g.imageSmoothingEnabled = false; g.drawImage(iMap, 0, 0, v.w, v.h); g.imageSmoothingEnabled = true; g.globalAlpha = 1; }
    var lw = v.px(2), hs = v.px(5);
    if (iSel && iSel.poly) {
      g.strokeStyle = '#ffffff'; g.lineWidth = v.px(4); path(g, iSel.poly, true); g.stroke();
      g.strokeStyle = iSel.color; g.lineWidth = lw; g.stroke();
      g.fillStyle = '#fff'; iSel.poly.forEach(function (p) { g.fillRect(p[0] - hs, p[1] - hs, hs * 2, hs * 2); g.strokeRect(p[0] - hs, p[1] - hs, hs * 2, hs * 2); });
    } else if (iSel && iMask) { g.globalAlpha = 0.6; g.drawImage(iMask, 0, 0, v.w, v.h); g.globalAlpha = 1; }
    if (iPoly && iPoly.length) {
      g.strokeStyle = '#c2185b'; g.lineWidth = lw; path(g, iPoly.concat(iMouse ? [iMouse] : []), false); g.stroke();
      g.fillStyle = '#c2185b'; iPoly.forEach(function (p, k) { var r = k === 0 ? hs * 1.6 : hs; g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); });
    }
  }
  function path(g, pts, close) { g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); if (close) g.closePath(); }
  function iSelect(z) {
    iSel = z; iMask = null;
    if (z && !z.poly && iHasMap) {
      var c = iRgb(z.color), d = iMap.getContext('2d').getImageData(0, 0, iMap.width, iMap.height), D = d.data;
      for (var i = 0; i < D.length; i += 4) { var on = Math.abs(D[i] - c[0]) < 10 && Math.abs(D[i + 1] - c[1]) < 10 && Math.abs(D[i + 2] - c[2]) < 10; D[i + 3] = on ? 255 : 0; }
      iMask = document.createElement('canvas'); iMask.width = iMap.width; iMask.height = iMap.height; iMask.getContext('2d').putImageData(d, 0, 0);
    }
    EAR.$$('#i_zones .zrow').forEach(function (r) { var on = z && r.dataset.no === String(z.no); r.classList.toggle('sel', on); if (on && r.scrollIntoView) r.scrollIntoView({ block: 'nearest' }); });
    iV.draw();
  }
  function iPick(p) {
    for (var i = iZones.length - 1; i >= 0; i--) if (iZones[i].poly && pip(p, iZones[i].poly)) return iZones[i];
    if (!iHasMap) return null;
    var k = iK(), x = Math.floor(p[0] * k), y = Math.floor(p[1] * k);
    if (x < 0 || y < 0 || x >= iMap.width || y >= iMap.height) return null;
    var d = iMap.getContext('2d').getImageData(x, y, 1, 1).data, best = null, bd = 60;
    iZones.forEach(function (z) { var c = iRgb(z.color), dd = Math.abs(c[0] - d[0]) + Math.abs(c[1] - d[1]) + Math.abs(c[2] - d[2]); if (dd < bd) { bd = dd; best = z; } });
    return best;
  }
  function iLoad(blob) {
    var had = iZones.length;
    iZones = []; iHasMap = false; iPoly = null; iSel = null; iMask = null; iNo = 0;
    if (!blob) { iBase = null; iV.setImage(null); iRender(); return; }
    EAR.bitmap(blob).then(function (bm) {
      iBase = bm; var s = Math.min(1, 1600 / Math.max(bm.width, bm.height));
      iMap = document.createElement('canvas'); iMap.width = Math.round(bm.width * s); iMap.height = Math.round(bm.height * s);
      var g = iMap.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, iMap.width, iMap.height);
      iV.setImage(bm); iRender();
      if (had) EAR.toast('Đã đổi ảnh nguồn: các vùng cũ được xoá để tránh áp sai lên ảnh mới.');
    });
  }
  function iFromMap(blob) {
    return EAR.bitmap(blob).then(function (bm) {
      var g = iMap.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(bm, 0, 0, iMap.width, iMap.height);
      var d = g.getImageData(0, 0, iMap.width, iMap.height), D = d.data, buckets = {}, tot = 0;
      for (var i = 0; i < D.length; i += 4) {
        var k = (D[i] >> 4) + '_' + (D[i + 1] >> 4) + '_' + (D[i + 2] >> 4);
        var b = buckets[k] || (buckets[k] = { n: 0, r: 0, g: 0, b: 0 }); b.n++; b.r += D[i]; b.g += D[i + 1]; b.b += D[i + 2]; tot++;
      }
      var list = Object.keys(buckets).map(function (k) { var b = buckets[k]; return { n: b.n, c: [Math.round(b.r / b.n), Math.round(b.g / b.n), Math.round(b.b / b.n)] }; })
        .filter(function (b) { return b.n / tot > 0.006 && (b.c[0] + b.c[1] + b.c[2]) > 40; })
        .sort(function (a, b) { return b.n - a.n; });
      var kept = [];
      list.forEach(function (b) {
        var near = kept.filter(function (k) { return Math.abs(k.c[0] - b.c[0]) + Math.abs(k.c[1] - b.c[1]) + Math.abs(k.c[2] - b.c[2]) < 48; })[0];
        if (near) near.n += b.n; else kept.push(b);
      });
      list = kept.slice(0, 20);
      for (var p = 0; p < D.length; p += 4) {
        var best = -1, bd = 2400;
        for (var j = 0; j < list.length; j++) { var c = list[j].c, dd = (D[p] - c[0]) * (D[p] - c[0]) + (D[p + 1] - c[1]) * (D[p + 1] - c[1]) + (D[p + 2] - c[2]) * (D[p + 2] - c[2]); if (dd < bd) { bd = dd; best = j; } }
        var cc = best >= 0 ? list[best].c : [0, 0, 0]; D[p] = cc[0]; D[p + 1] = cc[1]; D[p + 2] = cc[2];
      }
      g.putImageData(d, 0, 0);
      // giu lai vung lasso da ve, ve lai len tren
      var lassos = iZones.filter(function (z) { return z.poly; });
      iZones = list.map(function (b) { return { no: ++iNo, color: iHex(b.c[0], b.c[1], b.c[2]), name: 'Vùng ' + pad2(iNo), kind: 'ai', mat: '' }; });
      lassos.forEach(function (z) { iFill(z); iZones.push(z); });
      iHasMap = true; iSelect(null); iRender();
    });
  }
  function iFill(z) { var g = iMap.getContext('2d'), k = iK(); g.fillStyle = z.color; path(g, z.poly.map(function (p) { return [p[0] * k, p[1] * k]; }), true); g.fill(); }
  function iRender() {
    var box = $('i_zones'); box.innerHTML = '';
    if (!iZones.length) { box.appendChild(el('div', { class: 'hint', text: iBase ? 'Chưa có vùng. Bấm "AI tô màu vùng" hoặc dùng công cụ Vẽ đa giác trên ảnh.' : 'Chọn ảnh không gian trước.' })); return; }
    box.appendChild(el('div', { class: 'zrow zhead' }, el('span', { text: 'Mã' }), el('span', { text: '' }), el('span', { text: 'Tên đồ' }), el('span', { text: 'Vật liệu' }), el('span', { text: 'Dùng' }), el('span')));
    iZones.forEach(function (z) {
      var n = el('input', { type: 'text', value: z.name, 'aria-label': 'Tên vùng ' + pad2(z.no) }); n.addEventListener('input', function () { z.name = n.value; }); z._in = n;
      var m = el('input', { type: 'text', value: z.mat || '', placeholder: 'theo moodboard', 'aria-label': 'Vật liệu vùng ' + pad2(z.no) }); m.addEventListener('input', function () { z.mat = m.value; });
      var c = el('input', { type: 'checkbox', 'aria-label': 'Dùng vùng ' + pad2(z.no) }); c.checked = !z.hidden; c.addEventListener('change', function () { z.hidden = !c.checked; r.classList.toggle('off', z.hidden); });
      var del = z.poly ? EAR.ibtn('trash', '', { class: 'sm icon', 'aria-label': 'Xoá vùng ' + pad2(z.no), type: 'button' }) : el('span');
      if (z.poly) del.onclick = function () { iErase(z); };
      var r = el('div', { class: 'zrow' + (z.hidden ? ' off' : '') + (iSel === z ? ' sel' : ''), 'data-no': String(z.no) }, el('span', { class: 'num zno', text: pad2(z.no) }), el('span', { class: 'sw', style: 'background:' + z.color }), n, m, c, del);
      r.addEventListener('focusin', function () { if (iSel !== z) iSelect(z); });
      r.addEventListener('click', function (e) { if (e.target === r || e.target.classList.contains('zno') || e.target.classList.contains('sw')) iSelect(z); });
      box.appendChild(r);
    });
  }
  function iErase(z) {
    var g = iMap.getContext('2d'), k = iK(); g.fillStyle = '#000'; path(g, z.poly.map(function (p) { return [p[0] * k, p[1] * k]; }), true); g.fill();
    iZones.splice(iZones.indexOf(z), 1);
    iZones.filter(function (q) { return q.poly; }).forEach(iFill); // ve lai cac lasso con lai
    if (iSel === z) iSel = null; iRender(); iV.draw();
  }
  function iSetTool(t) { iTool = t; if (t !== 'poly') iPoly = null; EAR.$$('#pane_interior .tool[data-tool]').forEach(function (b) { var on = b.dataset.tool === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); iV.wrap.classList.toggle('drawing', t === 'poly'); iV.draw(); }
  function iClose() {
    if (!iPoly || iPoly.length < 3) { EAR.toast('Vùng đa giác cần ít nhất 3 điểm.', 'err'); return; }
    var z = { no: ++iNo, color: iNext(), name: 'Vùng ' + pad2(iNo), kind: 'lasso', mat: '', poly: iPoly };
    iFill(z); iHasMap = true; iZones.push(z); iPoly = null; iMouse = null;
    iRender(); iSelect(z); if (z._in) { z._in.focus(); z._in.select(); }
  }
  function iMapBlob() { return EAR.canvasToBlob(iMap, 'image/png'); }
  addTab('interior', 'Ý tưởng nội thất', function (pane) {
    var IP = P.int, st = null;
    var cp = canvasPane(pane, null, 'Chi tiết vùng');
    iV = EAR.canvasView({
      onDraw: iDraw,
      onDown: function (p, e) { st = { p: p, x: e.clientX, y: e.clientY, ox: iV.ox, oy: iV.oy, moved: false }; return true; },
      onMove: function (p, e) {
        if (iTool === 'poly' && iPoly) { iMouse = p; iV.draw(); }
        if (!st) return;
        if (Math.abs(e.clientX - st.x) + Math.abs(e.clientY - st.y) > 4) st.moved = true;
        if (st.moved) { iV.ox = st.ox + e.clientX - st.x; iV.oy = st.oy + e.clientY - st.y; iV.draw(); }
      },
      onUp: function (p) {
        if (!st) return; var s0 = st; st = null; if (s0.moved) return;
        if (iTool === 'poly') {
          iPoly = iPoly || [];
          if (iPoly.length >= 3) { var f = iPoly[0]; if (Math.hypot(f[0] - p[0], f[1] - p[1]) < iV.px(10)) { iClose(); return; } }
          iPoly.push(p); iV.draw();
        } else iSelect(iPick(p));
      },
      onDbl: function () { if (iTool === 'poly' && iPoly) { while (iPoly.length > 3) { var a = iPoly[iPoly.length - 1], b = iPoly[iPoly.length - 2]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < iV.px(4)) iPoly.pop(); else break; } iClose(); } }
    });
    iV.empty.appendChild(el('p', { text: 'Chọn ảnh không gian ở panel Chi tiết vùng để bắt đầu.' }));
    cp.col.appendChild(iV.wrap);
    var tb = cp.tb;
    tb.insertBefore(toolBtn('pointer', 'Chọn vùng', function () { iSetTool('select'); }, { 'data-tool': 'select' }), tb.firstChild);
    tb.insertBefore(toolBtn('poly', 'Vẽ đa giác', function () { iSetTool('poly'); }, { 'data-tool': 'poly' }), tb.children[1]);
    tb.insertBefore(toolBtn('undo', 'Hoàn tác', function () {
      if (iPoly && iPoly.length) { iPoly.pop(); iV.draw(); return; }
      var l = iZones.filter(function (z) { return z.poly; }).pop(); if (l) iErase(l);
    }), tb.children[2]);
    var show = check('i_show', 'Hiện lớp màu', true); show.input._onchange = function () { iV.draw(); }; show.classList.add('tchk');
    tb.insertBefore(show, tb.children[3]);
    zoomTools(tb, iV);
    tb.appendChild(el('span', { class: 'hint thint', text: 'Bấm để đặt điểm · bấm điểm đầu hoặc Enter để khép · Esc huỷ · kéo để di chuyển ảnh' }));
    document.addEventListener('keydown', function (e) {
      if (EAR.curTab !== 'interior' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector('.viewer,.modal,.capture')) return;
      if (iPoly && e.key === 'Enter') { e.preventDefault(); iClose(); }
      else if (iPoly && e.key === 'Escape') { iPoly = null; iMouse = null; iV.draw(); }
      else if (iPoly && e.key === 'Backspace') { e.preventDefault(); iPoly.pop(); iV.draw(); }
    });
    iSlot = EAR.slot({ hint: 'Viewport SketchUp, ảnh phác hoặc ảnh hiện trạng căn phòng.', max: 1 });
    setSlot('interior', iSlot);
    iSlot.onchange = (function (o) { return function () { iLoad(iSlot.first()); if (o) o(); }; })(iSlot.onchange);
    var useMap = check('i_usemap', 'Gửi bản đồ màu cho AI để giữ đúng vị trí từng đồ', true);
    var table = textarea('i_table', 4, '- Tường: sơn limewash be ấm, mờ\n- Sàn: gỗ sồi sáng, vân thẳng\n- Tủ áo: veneer óc chó, tay nắm đồng');
    function opts(l) { return l.map(function (o) { return [o.id, o.label]; }); }
    var pack = select('i_pack', [['', '— Chọn gói để điền sẵn —']].concat(opts(IP.packs)), '');
    var room = select('i_room', opts(IP.rooms)), style = select('i_style', opts(IP.styles)), fid = select('i_fid', opts(IP.fidelity)), mfid = select('i_mfid', opts(IP.moodfid));
    var gsel = {}, gchips = el('div', { class: 'chips seg', role: 'tablist', 'aria-label': 'Nhóm thiết lập' }), gbody = el('div', { class: 'gbody' }), gcur = EAR.store.get('i_gcur', IP.groups[0].id);
    function showGroup(id) {
      gcur = id; EAR.store.set('i_gcur', id);
      EAR.$$('button', gchips).forEach(function (b) { var on = b.dataset.g === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      EAR.$$('.f', gbody).forEach(function (f) { f.classList.toggle('hidden', f.dataset.g !== id); });
    }
    IP.groups.forEach(function (gr) {
      gsel[gr.id] = select('i_g_' + gr.id, opts(gr.options), 'auto');
      var f = field(gr.label, gsel[gr.id]); f.dataset.g = gr.id; gbody.appendChild(f);
      var b = el('button', { class: 'chip', type: 'button', role: 'tab', 'data-g': gr.id, text: gr.label }); b.onclick = function () { showGroup(gr.id); }; gchips.appendChild(b);
    });
    showGroup(gcur);
    pack.addEventListener('change', function () {
      var p = IP.packs.filter(function (x) { return x.id === pack.value; })[0]; if (!p) return;
      room.value = p.ids[0]; style.value = p.ids[1];
      IP.groups.forEach(function (gr, k) { if (p.ids[k + 2]) gsel[gr.id].value = p.ids[k + 2]; });
      [room, style].concat(IP.groups.map(function (gr) { return gsel[gr.id]; })).forEach(function (s) { s.dispatchEvent(new Event('change')); });
    });
    var moodGen = check('i_moodgen', 'Không có moodboard: AI tạo moodboard theo phong cách trước (thêm 1 lượt tạo ảnh)', false);
    var pins = check('i_pins', 'Kèm ảnh chuẩn đã chốt', false);
    var note = textarea('i_note', 2, 'Ghi chú thêm'), neg = textarea('i_neg', 1, 'Tránh'), cnt = numSel('i_count', 4, 2), mode = modeSel('i_mode'), asp = EAR.aspectSelect('i_aspect');
    var pv = el('textarea', { rows: 8, placeholder: 'Bấm "Xem prompt" để xem, có thể sửa tay.' }), usePv = check('i_usepv', 'Dùng prompt đã sửa ở trên', false);
    function state(moodGenOn) {
      var stl = IP.styles.filter(function (s) { return s.id === style.value; })[0] || IP.styles[0], o = {};
      IP.groups.forEach(function (gr) { o[gr.id] = gsel[gr.id].value; });
      var zs = iZones.filter(function (z) { return !z.hidden && z.name.trim(); });
      return { st: stl, o: { room: room.value, fid: fid.value, moodfid: mfid.value, zones: zs, map: useMap.input.checked && iHasMap && zs.length > 0, moodGen: moodGenOn, moods: 0, mbMat: EAR.moodMat(), pins: pinBlobs(pins.input.checked, 2).length, table: table.value, opts: o, note: note.value, neg: neg.value, quality: mode.value === 'quality' } };
    }
    var B = cp.body;
    B.appendChild(section('Ảnh không gian', iSlot.root));
    B.appendChild(section('Các vùng', el('div', null,
      row(el('button', { class: 'go sm', type: 'button', text: 'AI tô màu vùng', title: 'Tốn 1 lượt tạo ảnh', onclick: function () {
        if (!need(iSlot)) return;
        exec('AI đang tô màu các vùng', function (signal) {
          return EAR.genImage({ prompt: Q.zoneMap(), images: [iSlot.first()], signal: signal }).then(iFromMap).then(function () { EAR.toast('Đã tô ' + iZones.length + ' vùng.'); return []; });
        });
      } }), el('button', { class: 'go sm', type: 'button', text: 'AI nhận diện tên đồ', onclick: function () {
        if (!iHasMap) { EAR.toast('Chưa có bản đồ màu: dùng "AI tô màu vùng" hoặc Vẽ đa giác.', 'err'); return; }
        exec('AI đang nhận diện các vùng', function (signal) {
          return iMapBlob().then(function (mb) { return EAR.genText({ prompt: Q.zoneNames(iZones), images: [iSlot.first(), mb], json: true, signal: signal }); }).then(function (h) {
            (Array.isArray(h.vung) ? h.vung : []).forEach(function (v) { iZones.forEach(function (z) { if (z.color.toLowerCase() === String(v.mau).toLowerCase()) { if (v.ten) z.name = String(v.ten).slice(0, 40); if (v.khong_thay) z.hidden = true; } }); });
            iRender(); EAR.toast('Đã đặt tên các vùng. Kiểm tra lại.'); return [];
          });
        });
      } })),
      el('div', { id: 'i_zones', class: 'zones' }), useMap)));
    B.appendChild(sharedHere());
    B.appendChild(section('Bảng vật liệu theo vùng', el('div', null,
      el('button', { class: 'go sm', type: 'button', text: 'AI phân tích moodboard → bảng vật liệu', onclick: function () {
        var mfs = EAR.moodFiles(); if (!mfs.length) { EAR.toast('Chưa có ảnh ở mục Moodboard.', 'err'); return; }
        exec('AI đang đọc moodboard', function (signal) {
          var items = iZones.filter(function (z) { return !z.hidden; }).map(function (z) { return z.name; });
          return EAR.genText({ prompt: Q.moodTable(mfs.length, items), images: mfs, json: true, signal: signal }).then(function (h) {
            table.value = (Array.isArray(h.bang) ? h.bang : []).map(function (v) { return '- ' + v.hang_muc + ': ' + [v.vat_lieu, v.mau, v.be_mat].filter(Boolean).join(', '); }).join('\n');
            table.dispatchEvent(new Event('input'));
            EAR.toast(h.tong_the ? 'Tổng thể: ' + h.tong_the : 'Đã lập bảng vật liệu.'); return [];
          });
        });
      } }),
      field('Bảng vật liệu (mỗi dòng: hạng mục: vật liệu, màu, bề mặt)', table), field('Mức bám moodboard', mfid), moodGen)));
    B.appendChild(section('Thiết lập theo nhóm', el('div', null, gchips, gbody)));
    B.appendChild(section('Phương án', el('div', null, field('Gói nhanh', pack), el('div', { class: 'grid2' }, field('Loại phòng', room), field('Phong cách', style)),
      field('Mức bám vị trí và hình khối đồ', fid))));
    B.appendChild(fold('Thiết lập chi tiết', el('div', null, field('Ghi chú', note), field('Tránh', neg), pins), false, 'i_more'));
    B.appendChild(fold('Prompt nâng cao', el('div', null,
      el('button', { class: 'sm', type: 'button', text: 'Xem prompt', onclick: function () { var s = state(moodGen.input.checked && !EAR.moodMat()); pv.value = (s.o.moodGen ? '[Bước 1: moodboard]\n' + Q.intMood(s.o, s.st) + '\n\n[Bước 2: phương án]\n' : '') + Q.interior(s.o, s.st); } }), pv, usePv), false, 'i_prompt'));
    B.appendChild(section('Xuất', row(field('Tỉ lệ ảnh', asp), field('Số phương án', cnt), field('Chế độ', mode))));
    B.appendChild(goBtn('Tạo ý tưởng nội thất', function () {
      if (!need(iSlot, 'Hãy chọn ảnh không gian.')) return;
      exec('Đang dựng phương án nội thất', function (signal) {
        var s = state(moodGen.input.checked && !EAR.moodMat());
        return Promise.all([aspectOf('i_aspect', iSlot.first()), s.o.map ? iMapBlob() : Promise.resolve(null)]).then(function (r) {
          var a = r[0], mapB = r[1], out = [];
          var step = s.o.moodGen ? EAR.runJobs([mk(Q.intMood(s.o, s.st), [iSlot.first()], 'Moodboard · ' + s.st.label, a)], { signal: signal, phase: 'Đang tạo moodboard' }) : Promise.resolve([]);
          return step.then(function (mr) {
            out = mr; var mb = mr[0] && mr[0].ok ? mr[0].blob : null;
            s.o.moodGen = !!mb;
            var pr = usePv.input.checked && pv.value.trim() && pv.value.indexOf('[Bước') < 0 ? pv.value : Q.interior(s.o, s.st);
            var imgs = [iSlot.first()].concat(mapB ? [mapB] : []).concat(mb ? [mb] : []).concat(pinBlobs(pins.input.checked, 2));
            var n = +cnt.value, jobs = [], x = EAR.extras();
            for (var i = 0; i < n; i++) jobs.push(mk(pr, imgs, 'Nội thất ' + (n > 1 ? (i + 1) + ' ' : '') + '· ' + s.st.label, a, x));
            return EAR.runJobs(jobs, { signal: signal, phase: 'Đang dựng phương án' }).then(function (r2) { return out.filter(function (x) { return x.ok; }).concat(r2); });
          });
        });
      });
    }));
    iSetTool('select'); iRender();
  }, { icon: 'int', group: 'Tạo ảnh', kind: 'canvas' });

  // ================================================================ HAU KY
  var editSlot, eRegs = [], eNo = 0, eSel = null, eTool = 'rect', eV, eImg = null;
  function eDraw(g, v) {
    var W = v.w, H = v.h;
    eRegs.forEach(function (r) {
      var x = r.x * W, y = r.y * H, w = r.w * W, h = r.h * H, sel = r === eSel;
      g.fillStyle = sel ? 'rgba(123,197,155,.18)' : 'rgba(255,255,255,.06)'; g.fillRect(x, y, w, h);
      g.lineWidth = v.px(sel ? 2.5 : 1.25); g.strokeStyle = r.on ? (sel ? '#7BC59B' : '#ffffff') : '#9aa59f';
      if (!r.on) g.setLineDash([v.px(6), v.px(4)]);
      g.strokeRect(x, y, w, h); g.setLineDash([]);
      var fs = v.px(13), lab = pad2(r.no), tw = fs * 1.9;
      g.fillStyle = sel ? '#7BC59B' : 'rgba(32,43,37,.85)'; g.fillRect(x + v.px(6), y + v.px(6), tw, fs * 1.5);
      g.fillStyle = sel ? '#10291D' : '#fff'; g.font = '600 ' + fs + 'px "Segoe UI",Roboto,sans-serif'; g.textBaseline = 'middle';
      g.fillText(lab, x + v.px(6) + fs * 0.35, y + v.px(6) + fs * 0.78);
      if (sel) { var hs = v.px(5); g.fillStyle = '#fff'; g.strokeStyle = '#246344'; g.lineWidth = v.px(1.5); eHandles(r, W, H).forEach(function (q) { g.fillRect(q[1] - hs, q[2] - hs, hs * 2, hs * 2); g.strokeRect(q[1] - hs, q[2] - hs, hs * 2, hs * 2); }); }
    });
  }
  function eHandles(r, W, H) { var x = r.x * W, y = r.y * H, w = r.w * W, h = r.h * H; return [['nw', x, y], ['n', x + w / 2, y], ['ne', x + w, y], ['e', x + w, y + h / 2], ['se', x + w, y + h], ['s', x + w / 2, y + h], ['sw', x, y + h], ['w', x, y + h / 2]]; }
  function eSetTool(t) { eTool = t; EAR.$$('#pane_edit .tool[data-tool]').forEach(function (b) { var on = b.dataset.tool === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); eV.wrap.classList.toggle('drawing', t === 'rect'); }
  function eSelect(r) { eSel = r; eList(); eV.draw(); }
  function eList() {
    var box = $('e_regions'); box.innerHTML = '';
    if (!eRegs.length) { box.appendChild(el('div', { class: 'empty sm' }, el('p', { text: 'Khoanh vùng trên ảnh để thêm yêu cầu chỉnh sửa.' }))); return; }
    eRegs.forEach(function (r) {
      var ap = el('input', { type: 'checkbox', id: 'e_on_' + r.no }); ap.checked = r.on; ap.onchange = function () { r.on = ap.checked; eV.draw(); };
      var del = EAR.ibtn('trash', '', { class: 'sm icon', type: 'button', 'aria-label': 'Xoá vùng ' + pad2(r.no) }); del.onclick = function () { eRegs.splice(eRegs.indexOf(r), 1); if (eSel === r) eSel = null; eList(); eV.draw(); };
      var d = el('textarea', { rows: 2, placeholder: 'Mô tả chỉnh sửa cho vùng này (ví dụ: sofa vải xám 3 chỗ)', maxlength: '300', 'aria-label': 'Mô tả vùng ' + pad2(r.no) }); d.value = r.desc || '';
      var cnt = el('span', { class: 'hint num', text: (r.desc || '').length + ' / 300' });
      d.oninput = function () { r.desc = d.value; cnt.textContent = d.value.length + ' / 300'; };
      var rf = el('input', { type: 'file', accept: 'image/*', class: 'hidden' }), refBox = el('div', { class: 'refbox' });
      function refUi() {
        refBox.innerHTML = '';
        if (r.ref) {
          var u = URL.createObjectURL(r.ref), x = EAR.ibtn('close', '', { class: 'sx', type: 'button', 'aria-label': 'Xoá ảnh mẫu' });
          x.onclick = function () { r.ref = null; refUi(); };
          refBox.appendChild(el('div', { class: 'sth' }, el('img', { src: u, alt: 'Ảnh mẫu vùng ' + pad2(r.no) }), x));
        } else { var b = EAR.ibtn('image', 'Thêm ảnh mẫu', { class: 'sm', type: 'button' }); b.onclick = function () { rf.click(); }; refBox.appendChild(b); }
      }
      rf.onchange = function () { if (rf.files[0]) { if (!/^image\//.test(rf.files[0].type)) { EAR.toast('Ảnh mẫu phải là file ảnh.', 'err'); return; } r.ref = rf.files[0]; refUi(); } };
      refUi();
      var card = el('div', { class: 'rcard' + (r === eSel ? ' sel' : '') },
        el('div', { class: 'rhead' }, el('b', { class: 'num', text: 'Vùng ' + pad2(r.no) }), el('label', { class: 'chk', for: 'e_on_' + r.no }, ap, el('span', { text: 'Áp dụng' })), del),
        el('div', { class: 'rbody' }, refBox, el('div', { class: 'rdesc' }, d, cnt)), rf);
      card.addEventListener('focusin', function () { if (eSel !== r) { eSel = r; eV.draw(); EAR.$$('.rcard', box).forEach(function (c) { c.classList.toggle('sel', c === card); }); } });
      box.appendChild(card);
      if (r === eSel && card.scrollIntoView) card.scrollIntoView({ block: 'nearest' });
    });
  }
  function eAnnotated(items) {
    var s = Math.min(1, 1400 / Math.max(eImg.width, eImg.height)), c = document.createElement('canvas');
    c.width = Math.round(eImg.width * s); c.height = Math.round(eImg.height * s);
    var g = c.getContext('2d'); g.drawImage(eImg, 0, 0, c.width, c.height);
    items.forEach(function (r, i) {
      g.lineWidth = Math.max(2, c.width / 300); g.strokeStyle = '#ff00ff'; g.fillStyle = 'rgba(255,0,255,.12)';
      g.fillRect(r.x * c.width, r.y * c.height, r.w * c.width, r.h * c.height); g.strokeRect(r.x * c.width, r.y * c.height, r.w * c.width, r.h * c.height);
      var fs = Math.max(16, c.width / 38); g.font = 'bold ' + fs + 'px sans-serif'; g.fillStyle = '#ff00ff';
      g.fillRect(r.x * c.width, r.y * c.height, fs * 1.1, fs * 1.2); g.fillStyle = '#fff'; g.fillText(String(i + 1), r.x * c.width + fs * 0.25, r.y * c.height + fs * 0.95);
    });
    return EAR.canvasToBlob(c, 'image/jpeg', 0.92);
  }
  addTab('edit', 'Hậu kỳ', function (pane) {
    var cp = canvasPane(pane, null, 'Chi tiết vùng'), op = null;
    function hit(p) {
      var W = eV.w, H = eV.h, tol = eV.px(8);
      if (eSel) { var h = eHandles(eSel, W, H).filter(function (q) { return Math.abs(q[1] - p[0]) < tol && Math.abs(q[2] - p[1]) < tol; })[0]; if (h) return { r: eSel, h: h[0] }; }
      for (var i = eRegs.length - 1; i >= 0; i--) { var r = eRegs[i]; if (p[0] > r.x * W && p[0] < (r.x + r.w) * W && p[1] > r.y * H && p[1] < (r.y + r.h) * H) return { r: r, h: 'm' }; }
      return null;
    }
    function clampN(v) { return Math.max(0, Math.min(1, v)); }
    eV = EAR.canvasView({
      onDraw: eDraw,
      onDown: function (p, e) {
        var W = eV.w, H = eV.h, h = hit(p);
        if (h) { eSelect(h.r); op = { t: h.h, r: h.r, p: p, o: { x: h.r.x, y: h.r.y, w: h.r.w, h: h.r.h } }; return true; }
        if (eTool === 'rect') { if (eRegs.length >= 12) { EAR.toast('Tối đa 12 vùng.', 'err'); return true; } var r = { no: ++eNo, x: clampN(p[0] / W), y: clampN(p[1] / H), w: 0, h: 0, desc: '', ref: null, on: true }; eRegs.push(r); eSel = r; op = { t: 'new', r: r, p: p }; return true; }
        op = { t: 'pan', x: e.clientX, y: e.clientY, ox: eV.ox, oy: eV.oy }; if (eSel) eSelect(null); return true;
      },
      onMove: function (p, e) {
        var W = eV.w, H = eV.h;
        if (!op) { var h = eImg && hit(p); eV.cv.style.cursor = h ? (h.h === 'm' ? 'move' : ({ n: 'ns', s: 'ns', e: 'ew', w: 'ew', ne: 'nesw', sw: 'nesw', nw: 'nwse', se: 'nwse' })[h.h] + '-resize') : ''; return; }
        if (op.t === 'pan') { eV.ox = op.ox + e.clientX - op.x; eV.oy = op.oy + e.clientY - op.y; eV.draw(); return; }
        var r = op.r, nx = clampN(p[0] / W), ny = clampN(p[1] / H);
        if (op.t === 'new') { var sx = clampN(op.p[0] / W), sy = clampN(op.p[1] / H); r.x = Math.min(sx, nx); r.y = Math.min(sy, ny); r.w = Math.abs(nx - sx); r.h = Math.abs(ny - sy); }
        else if (op.t === 'm') { r.x = Math.max(0, Math.min(1 - r.w, op.o.x + (p[0] - op.p[0]) / W)); r.y = Math.max(0, Math.min(1 - r.h, op.o.y + (p[1] - op.p[1]) / H)); }
        else {
          var x1 = op.o.x, y1 = op.o.y, x2 = op.o.x + op.o.w, y2 = op.o.y + op.o.h;
          if (op.t.indexOf('w') >= 0) x1 = nx; if (op.t.indexOf('e') >= 0) x2 = nx; if (op.t.indexOf('n') >= 0) y1 = ny; if (op.t.indexOf('s') >= 0) y2 = ny;
          r.x = Math.min(x1, x2); r.y = Math.min(y1, y2); r.w = Math.abs(x2 - x1); r.h = Math.abs(y2 - y1);
        }
        eV.draw();
      },
      onUp: function () {
        if (!op) return; var o = op; op = null;
        if (o.t === 'new') { if (o.r.w < 0.01 || o.r.h < 0.01) { eRegs.pop(); eNo--; eSel = null; } eList(); eV.draw(); }
        else if (o.r) eList();
      }
    });
    eV.empty.appendChild(el('p', { text: 'Chọn ảnh cần chỉnh ở panel Chi tiết vùng để bắt đầu.' }));
    cp.col.appendChild(eV.wrap);
    var tb = cp.tb;
    tb.insertBefore(toolBtn('pointer', 'Chọn / sửa vùng', function () { eSetTool('select'); }, { 'data-tool': 'select' }), tb.firstChild);
    tb.insertBefore(toolBtn('rect', 'Khoanh chữ nhật', function () { eSetTool('rect'); }, { 'data-tool': 'rect' }), tb.children[1]);
    zoomTools(tb, eV);
    tb.appendChild(el('span', { class: 'hint thint', text: 'Kéo trên ảnh để khoanh · kéo tay nắm để đổi kích thước · Delete xoá vùng đang chọn' }));
    document.addEventListener('keydown', function (e) {
      if (EAR.curTab !== 'edit' || !eSel || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector('.viewer,.modal,.capture')) return;
      if (e.key === 'Delete') { eRegs.splice(eRegs.indexOf(eSel), 1); eSel = null; eList(); eV.draw(); }
      else if (e.key === 'Escape') eSelect(null);
    });
    editSlot = EAR.slot({ hint: 'Ảnh render hoặc ảnh chụp cần chỉnh.', max: 1 });
    setSlot('edit', editSlot);
    editSlot.onchange = (function (o) { return function () {
      var b = editSlot.first(), had = eRegs.length; eRegs = []; eSel = null; eNo = 0; eList();
      if (!b) { eImg = null; eV.setImage(null); } else EAR.bitmap(b).then(function (bm) { eImg = bm; eV.setImage(bm); if (had) EAR.toast('Đã đổi ảnh: các vùng cũ được xoá để tránh áp sai lên ảnh mới.'); });
      if (o) o();
    }; })(editSlot.onchange);
    var action = select('e_action', [['add', 'Thêm vật thể vào vùng khoanh'], ['material', 'Đổi vật liệu'], ['color', 'Đổi màu'], ['light', 'Đổi ánh sáng (cả ảnh)'], ['detail', 'Sửa chi tiết']], 'add');
    var glob = textarea('e_global', 2, 'Yêu cầu chung (ví dụ: chuyển sang ánh sáng hoàng hôn ấm)'), note = textarea('e_note', 1, 'Ghi chú thêm'), asp = EAR.aspectSelect('e_aspect'), mode = modeSel('e_mode'), cnt = numSel('e_count', 3, 1);
    var B = cp.body;
    B.appendChild(section('Ảnh cần chỉnh', editSlot.root));
    B.appendChild(section('Việc cần làm', el('div', null, field('Kiểu chỉnh', action), field('Yêu cầu chung', glob))));
    B.appendChild(section('Vùng chỉnh sửa', el('div', { id: 'e_regions', class: 'rlist' })));
    B.appendChild(fold('Thiết lập chi tiết', field('Ghi chú', note), false, 'e_more'));
    B.appendChild(section('Xuất', row(field('Tỉ lệ ảnh', asp), field('Số phương án', cnt), field('Chế độ', mode))));
    B.appendChild(goBtn('Áp dụng hậu kỳ', function () {
      if (!need(editSlot)) return;
      var act = action.value, items = eRegs.filter(function (r) { return r.on && r.w > 0; });
      if (act === 'add' && !items.length) { EAR.toast('Hãy khoanh ít nhất một vùng (và bật Áp dụng) để thêm vật thể.', 'err'); return; }
      if (act !== 'add' && act !== 'light' && !items.length && !glob.value.trim()) { EAR.toast('Hãy khoanh vùng hoặc nhập yêu cầu chung.', 'err'); return; }
      exec('Đang xử lý hậu kỳ', function (signal) {
        return Promise.all([aspectOf('e_aspect', editSlot.first()), items.length ? eAnnotated(items) : Promise.resolve(null)]).then(function (r) {
          var a = r[0], annBlob = r[1], imgs = [editSlot.first()], refIdx = [];
          if (annBlob) imgs.push(annBlob);
          items.forEach(function (it, i) { if (it.ref) { imgs.push(it.ref); refIdx[i] = imgs.length; } });
          var pr = act === 'add' ? Q.compose(items, refIdx, note.value) : Q.edit(act, items, refIdx, note.value, glob.value);
          if (mode.value === 'quality') pr += '\n' + EAR.QUALITY_HINT;
          var n = +cnt.value, jobs = []; for (var i = 0; i < n; i++) jobs.push(mk(pr, imgs, 'Hậu kỳ' + (n > 1 ? ' ' + (i + 1) : ''), a, EAR.extras('edit')));
          return EAR.runJobs(jobs, { signal: signal });
        });
      });
    }));
    eSetTool('rect'); eList();
  }, { icon: 'edit', group: 'Hoàn thiện', kind: 'canvas' });

  // ================================================================ LEN Y TUONG (ngoai that)
  var conBase;
  addTab('concept', 'Ý tưởng ngoại thất', function (pane) {
    var C = P.con;
    conBase = EAR.slot({ hint: 'Ảnh hình khối cơ bản của công trình (chụp từ SketchUp hoặc ảnh khối thô).', max: 1 });
    setSlot('concept', conBase);
    function opts(list) { return list.map(function (o) { return [o.id, o.label]; }); }
    var pack = select('k_pack', [['', '— Chọn bộ có sẵn —']].concat(opts(C.packs)), '');
    var type = select('k_type', opts(C.types)), set = select('k_set', opts(C.settings)), lit = select('k_light', opts(C.lights)),
      cam = select('k_cam', opts(C.cameras)), fid = select('k_fid', opts(C.fidelity), 'strict');
    var styleBox = el('div', { class: 'chips' }), styleIn = {};
    C.styles.forEach(function (s) {
      var c = el('input', { type: 'checkbox', value: s.id });
      styleIn[s.id] = c;
      c.addEventListener('change', function () {
        var n = Object.keys(styleIn).filter(function (k) { return styleIn[k].checked; }).length;
        if (n > 4) { c.checked = false; EAR.toast('Chọn tối đa 4 phong cách.', 'err'); }
      });
      styleBox.appendChild(el('label', { class: 'chip' }, c, el('span', { text: s.label })));
    });
    styleIn[C.styles[0].id].checked = true;
    pack.addEventListener('change', function () {
      var p = null; C.packs.forEach(function (x) { if (x.id === pack.value) p = x; });
      if (!p) return;
      var ids = p.ids, kinds = { type: type, set: set, lit: lit, cam: cam };
      Object.keys(styleIn).forEach(function (k) { styleIn[k].checked = false; });
      ids.forEach(function (id) {
        if (styleIn[id]) styleIn[id].checked = true;
        [type, set, lit, cam].forEach(function (s) { for (var i = 0; i < s.options.length; i++) if (s.options[i].value === id) s.value = id; });
      });
    });
    var moodGen = check('k_moodgen', 'AI vẽ moodboard vật liệu riêng cho từng phong cách (thêm 1 lượt/phong cách)', false);
    var pins = check('k_pins', 'Bám theo ảnh chuẩn đã chốt', false);
    var note = textarea('k_note', 2, 'Ghi chú của kiến trúc sư'), neg = textarea('k_neg', 1, 'Tránh'), count = numSel('k_count', 4, 2), mode = modeSel('k_mode'), asp = EAR.aspectSelect('k_aspect');
    pane.appendChild(section('Ảnh khối', conBase.root));
    pane.appendChild(sharedHere());
    pane.appendChild(section('Bộ cài sẵn', field('Công trình + phong cách + bối cảnh', pack, 'Chọn một bộ để điền nhanh các mục dưới.')));
    pane.appendChild(section('Chi tiết', el('div', { class: 'grid2' }, field('Loại công trình', type), field('Bối cảnh', set), field('Ánh sáng / bầu trời', lit), field('Góc máy', cam), field('Mức bám khối', fid))));
    pane.appendChild(section('Phong cách (tối đa 4)', styleBox));
    pane.appendChild(section('Tuỳ chọn', el('div', null, moodGen, pins, field('Ghi chú', note), field('Tránh', neg))));
    pane.appendChild(section('Xuất', row(field('Tỉ lệ ảnh', asp), field('Số phương án', count), field('Chế độ', mode))));
    pane.appendChild(goBtn('Tạo ý tưởng ngoại thất', function () {
      if (!need(conBase, 'Hãy chọn ảnh khối.')) return;
      var ids = Object.keys(styleIn).filter(function (k) { return styleIn[k].checked; });
      if (!ids.length) { EAR.toast('Chọn ít nhất 1 phong cách.', 'err'); return; }
      exec('Đang lên phương án…', function (signal) {
        return aspectOf('k_aspect', conBase.first()).then(function (a) {
          var styles = ids.map(function (id) { return C.styles.filter(function (s) { return s.id === id; })[0]; });
          var base = { type: type.value, setting: set.value, light: lit.value, camera: cam.value, fid: fid.value, note: note.value, neg: neg.value, quality: mode.value === 'quality' };
          var pinB = pinBlobs(pins.input.checked, 2), n = styles.length > 1 ? 1 : +count.value;
          var moodJobs = moodGen.input.checked && !EAR.moodMat() ? styles.map(function (s) { return mk(Q.mood(base, s), [conBase.first()], 'Moodboard · ' + s.label, a); }) : [];
          var p0 = moodJobs.length ? EAR.runJobs(moodJobs, { signal: signal, phase: 'Đang vẽ moodboard' }) : Promise.resolve([]);
          return p0.then(function (mres) {
            var jobs = [];
            styles.forEach(function (s, si) {
              var m = mres[si] && mres[si].ok ? mres[si].blob : null;
              var imgs = [conBase.first()].concat(m ? [m] : []).concat(pinB);
              var o = {}; for (var k in base) o[k] = base[k];
              o.moodGen = !!m; o.moods = 0; o.mbMat = EAR.moodMat(); o.pins = pinB.length;
              for (var i = 0; i < n; i++) jobs.push(mk(Q.concept(o, s), imgs, (n > 1 ? 'Ý tưởng ' + (i + 1) : 'Phương án') + ' · ' + s.label, a, EAR.extras('concept')));
            });
            return EAR.runJobs(jobs, { signal: signal, phase: 'Đang dựng phương án' }).then(function (res) { return mres.filter(function (r) { return r.ok; }).concat(res); });
          });
        });
      });
    }));
  }, { icon: 'ext', group: 'Tạo ảnh' });

  // ================================================================ GOC PHAT TRIEN
  var angSlot, magicList = [], MAXANG = 12;
  addTab('angle', 'Góc phát triển', function (pane) {
    angSlot = EAR.slot({ label: 'Ảnh chốt của phương án (tối đa 6)', hint: 'Các ảnh đã chốt của CÙNG công trình. Ảnh đầu là ảnh chính. Nhiều góc thì AI hiểu không gian đúng hơn.', max: 6 });
    setSlot('angle', angSlot);
    var angBox = el('div', { class: 'chips' }), angIn = {};
    P.angles.forEach(function (a) {
      var c = el('input', { type: 'checkbox', value: a.id }); angIn[a.id] = c;
      angBox.appendChild(el('label', { class: 'chip' }, c, el('span', { text: a.label })));
    });
    var magicBox = el('div', { class: 'chips' }), kind = select('a_kind', [['ext', 'Ngoại thất'], ['int', 'Nội thất']], 'ext');
    var note = textarea('a_note', 1, 'Ghi chú cho AI nghĩ góc (không bắt buộc)'), focus = input('a_focus', 'Tập trung vào (ví dụ: bàn ăn, mặt tiền)'), more = textarea('a_extra', 1, 'Ghi chú thêm khi render');
    var asp = EAR.aspectSelect('a_aspect'), mode = modeSel('a_mode');
    function showMagic(list) {
      magicList = list; magicBox.innerHTML = '';
      list.forEach(function (g, i) {
        var c = el('input', { type: 'checkbox' }); g.cb = c;
        magicBox.appendChild(el('label', { class: 'chip', title: g.prompt }, c, el('span', { text: g.ten + (g.nhom ? ' · ' + g.nhom : '') })));
      });
    }
    function setAll(v) { magicList.forEach(function (g) { g.cb.checked = v; }); }
    pane.appendChild(section('Ảnh gốc', angSlot.root));
    pane.appendChild(section('Góc có sẵn', angBox));
    pane.appendChild(section('Góc nghệ thuật (Magic)', el('div', null,
      row(field('Loại công trình', kind), el('button', { text: 'Hiện 25 góc có sẵn (tức thì)', onclick: function () { showMagic(P.quick[kind.value].map(function (x) { return { ten: x.ten, nhom: x.nhom, prompt: x.prompt }; })); } })),
      field('Ghi chú cho AI', note),
      el('button', { class: 'go', text: 'AI đề xuất góc theo ảnh (mất 1–3 phút)', onclick: function () {
        if (!need(angSlot)) return;
        exec('AI đang nghĩ các góc camera…', function (signal) {
          return EAR.genText({ prompt: Q.magic_prompt(note.value, 25, angSlot.blobs.length), images: angSlot.blobs, maxLong: 1280, json: true, signal: signal }).then(function (h) {
            var l = (Array.isArray(h.goc) ? h.goc : []).filter(function (g) { return g && g.prompt; }).map(function (g) { return { ten: String(g.ten || 'Góc'), nhom: String(g.nhom || ''), prompt: String(g.prompt) }; });
            if (!l.length) throw new Error('AI không đề xuất được góc nào.');
            showMagic(l); EAR.toast('AI đề xuất ' + l.length + ' góc. Tick để chọn.'); return [];
          });
        });
      } }),
      row(el('button', { text: 'Chọn hết', onclick: function () { setAll(true); } }), el('button', { text: 'Bỏ chọn', onclick: function () { setAll(false); } })),
      magicBox)));
    pane.appendChild(section('Tuỳ chọn', el('div', null, field('Tập trung vào', focus), field('Ghi chú thêm', more), check('a_light', 'Cho đổi ánh sáng, thời điểm để có góc nghệ thuật', true), check('a_decor', 'Cho thêm vài món decor nhỏ', true), check('a_pins', 'Kèm ảnh chuẩn đã chốt để giữ vật liệu', true), el('div', { class: 'hint', text: 'Hình dáng, đồ nội thất, bố cục và chi tiết nhỏ luôn được khoá theo ảnh chốt.' }))));
    pane.appendChild(section('Xuất', row(field('Tỉ lệ ảnh', asp), field('Chế độ', mode))));
    pane.appendChild(goBtn('Tạo góc phát triển', function () {
      if (!need(angSlot)) return;
      var list = [];
      P.angles.forEach(function (a) { if (angIn[a.id].checked) list.push([a.label, a.text]); });
      magicList.forEach(function (g) { if (g.cb.checked) list.push([g.ten, g.prompt]); });
      if (!list.length) { EAR.toast('Hãy chọn ít nhất một góc.', 'err'); return; }
      if (list.length > MAXANG) { EAR.toast('Tối đa ' + MAXANG + ' góc mỗi lượt, hãy bỏ bớt.', 'err'); return; }
      exec('Đang render các góc…', function (signal) {
        return aspectOf('a_aspect', angSlot.first()).then(function (a) {
          var ns = angSlot.blobs.length, pb = pinBlobs($('a_pins').checked, Math.min(3, 8 - ns)).filter(function (b) { return angSlot.blobs.indexOf(b) < 0; }), imgs = angSlot.blobs.concat(pb);
          var jobs = list.map(function (x) {
            var pr = Q.angle_prompt(x[1], ns, pb.length, focus.value.trim(), more.value.trim(), { light: $('a_light').checked, decor: $('a_decor').checked }) + (mode.value === 'quality' ? '\n' + EAR.QUALITY_HINT : '');
            return mk(pr, imgs, x[0], a, EAR.extras('angle'));
          });
          return EAR.runJobs(jobs, { signal: signal });
        });
      });
    }));
  }, { icon: 'angle', group: 'Biến thể', fixed: 'Số ảnh = số góc đã chọn' });



  // ================================================================ NHIEU GOC
  var mSlot;
  function describeInto(names, nRef, imgs, real, fillers) {
    return EAR.genText({ prompt: Q.describe({ names: names, nRef: nRef, materials: fillers.materials, brief: fillers.brief, real: real }), images: imgs, json: true, signal: fillers.signal }).then(Q.lockFields);
  }
  addTab('multi', 'Nhiều góc', function (pane) {
    mSlot = EAR.slot({ label: 'Chọn các góc nhìn (2–8 ảnh)', hint: 'Các ảnh của CÙNG một công trình, mỗi ảnh một góc. Giữ Ctrl để chọn nhiều ảnh.', max: 8 });
    setSlot('multi', mSlot);
    var ctx = textarea('m_ctx', 2, 'Bối cảnh chung'), light = textarea('m_light', 2, 'Ánh sáng chung (một hướng sáng duy nhất)'), mats = textarea('m_mats', 3, 'Vật liệu (mỗi dòng một vị trí)'), style = textarea('m_style', 1, 'Phong cách từ ảnh tham khảo'), views = textarea('m_views', 3, '1) Nhìn về…; góc máy…; thấy…');
    var useCore = check('m_core', 'Dùng mô tả và lựa chọn ở tab Render (bật/tắt)', true), useAuto = check('m_auto', 'Nếu các ô khoá còn trống, AI tự phân tích các góc trước khi render', true);
    var strict = check('m_strict', 'Đồng bộ chặt: render góc đầu làm ảnh chuẩn rồi các góc còn lại bám theo (chậm hơn)', true), pins = check('m_pins', 'Bám theo ảnh chuẩn đã chốt', false);
    var asp = EAR.aspectSelect('m_aspect'), mode = modeSel('m_mode');
    function lockNow() { return { ctx: ctx.value, light: light.value, mats: mats.value, style: style.value, views: views.value }; }
    function setLock(l) { ctx.value = l.ctx; light.value = l.light; mats.value = l.mats; style.value = l.style; views.value = l.views; [ctx, light, mats, style, views].forEach(function (a) { a.dispatchEvent(new Event('input')); }); }
    function names() { return mSlot.blobs.map(function (b, i) { return mSlot.names[i] ? mSlot.names[i].replace(/\.[^.]+$/, '') : 'Góc ' + (i + 1); }); }
    pane.appendChild(section('Các góc nhìn', mSlot.root));
    pane.appendChild(sharedHere());
    pane.appendChild(section('Bản khoá đồng bộ (giống nhau ở mọi góc)', el('div', null,
      field('Bối cảnh', ctx), field('Ánh sáng', light), field('Vật liệu', mats), field('Phong cách', style), field('Mô tả từng góc', views),
      el('button', { class: 'go', text: 'AI phân tích các góc và điền bản khoá', onclick: function () {
        if (mSlot.blobs.length < 2) { EAR.toast('Cần ít nhất 2 ảnh.', 'err'); return; }
        exec('AI đang phân tích các góc…', function (signal) {
          return describeInto(names(), EAR.moodFiles().length, mSlot.blobs.concat(EAR.moodFiles()), false, { materials: $('r_mats').value, brief: $('r_brief').value, signal: signal }).then(function (l) { setLock(l); EAR.toast('Đã điền bản khoá. Bạn có thể sửa trước khi render.'); return []; });
        });
      } }))));
    pane.appendChild(section('Tuỳ chọn', el('div', null, useCore, useAuto, strict, pins)));
    pane.appendChild(section('Xuất', row(field('Tỉ lệ ảnh', asp), field('Chế độ', mode))));
    pane.appendChild(goBtn('Tạo nhiều góc', function () {
      if (mSlot.blobs.length < 2) { EAR.toast('Cần ít nhất 2 ảnh góc nhìn.', 'err'); return; }
      exec('Đang chuẩn bị…', function (signal) {
        var nm = names(), lock = lockNow(), filled = Object.keys(lock).some(function (k) { return lock[k].trim(); });
        var prep = Promise.resolve(lock);
        if (useAuto.input.checked && !filled) {
          EAR.setStatus('AI đang phân tích các góc…', 4);
          prep = describeInto(nm, EAR.moodFiles().length, mSlot.blobs.concat(EAR.moodFiles()), false, { materials: $('r_mats').value, brief: $('r_brief').value, signal: signal }).then(function (l) { setLock(l); return l; })
            .catch(function (e) { if (e.name === 'AbortError') throw e; EAR.toast('AI mô tả lỗi, render vẫn chạy: ' + e.message.slice(0, 120), 'err'); return lock; });
        }
        return prep.then(function (lk) {
          return aspectOf('m_aspect', mSlot.first()).then(function (a) {
            var pb = pinBlobs(pins.input.checked, 3), tail = pb, core = useCore.input.checked ? EAR.renderCore() : '';
            var q = mode.value === 'quality', strictOn = strict.input.checked && !pb.length;
            function pr(i, master) { return Q.multi({ name: nm[i], hasMaster: master, pins: pb.length, refs: 0, core: core, quality: q }, lk, i); }
            mSlot.blobs.forEach(function (b, i) { EAR.noteView(b, nm[i]); });
            if (EAR.extras().fu && !strictOn) EAR.toast('Đang thêm đồ rời mà không có ảnh chuẩn: đồ ở các góc có thể khác nhau. Nên bật Đồng bộ chặt.', 'err');
            var out = [], start = 0, master = null;
            var first = Promise.resolve();
            if (strictOn) {
              first = EAR.runJobs([mk(pr(0, false), [mSlot.blobs[0]].concat(tail), nm[0], a, EAR.extras())], { signal: signal, phase: 'Đang render ảnh chuẩn (góc đầu)' }).then(function (r) {
                out = out.concat(r); start = 1; if (r[0].ok) master = r[0].blob; else EAR.toast('Ảnh chuẩn lỗi: các góc còn lại chỉ dựa vào bản khoá.', 'err');
              });
            }
            return first.then(function () {
              var jobs = []; for (var i = start; i < mSlot.blobs.length; i++) jobs.push(mk(pr(i, !!master), [mSlot.blobs[i]].concat(master ? [master] : []).concat(tail), nm[i], a, EAR.extras('new', !!master)));
              return EAR.runJobs(jobs, { signal: signal, phase: 'Đang render các góc' }).then(function (r) { return out.concat(r); });
            });
          });
        });
      });
    }));
  }, { icon: 'multi', group: 'Biến thể', fixed: '1 ảnh cho mỗi góc nhìn' });



  // ================================================================ ANH THAT
  var pSlot, pCtx;
  addTab('photo', 'Ảnh thật', function (pane) {
    pSlot = EAR.slot({ label: 'Chọn ảnh nguồn (phác thảo hoặc ảnh đã render)', hint: 'Ảnh phác/sketch hoặc ảnh đã render. Có thể bỏ bước vẽ phác.', max: 1 });
    setSlot('photo', pSlot);
    pCtx = EAR.slot({ label: 'Ảnh hiện trạng xung quanh', hint: 'Ảnh thật khu vực xung quanh/cảnh nhìn qua cửa sổ (không bắt buộc).', max: 1 });
    var skip = check('p_skip', 'Bỏ qua bước vẽ phác (ảnh nguồn đã là phác thảo hoặc chỉ muốn chuyển ảnh thật)', false), stop = check('p_stop', 'Chỉ dừng ở bước vẽ phác (không làm ảnh thật)', false);
    var style = select('p_style', [['watercolor', 'Màu nước'], ['pencil', 'Chì'], ['ink', 'Mực']], 'watercolor'), snote = input('p_snote', 'Ghi chú phác thảo');
    var useR = check('p_user', 'Dùng mô tả và vật liệu ở tab Render (bật/tắt)', true);
    var ctx = textarea('p_ctx', 2, 'Bối cảnh thực tế (cửa sổ nhìn ra gì, thời điểm trong ngày…)'), mats = textarea('p_mats', 3, 'Vật liệu thật của từng bề mặt'), extra = textarea('p_extra', 2, 'Yêu cầu thêm'), neg = textarea('p_neg', 1, 'Tránh');
    var usePins = check('p_pins', 'Bám theo ảnh chuẩn đã chốt (tối đa 3)', false), cnt = numSel('p_count', 2, 1), mode = modeSel('p_mode'), asp = EAR.aspectSelect('p_aspect');
    pane.appendChild(section('Ảnh nguồn', pSlot.root));
    pane.appendChild(section('Bước 1: vẽ phác', el('div', null, skip, stop, row(field('Kiểu vẽ', style), field('Ghi chú', snote)))));
    pane.appendChild(section('Bước 2: ảnh thật', el('div', null, pCtx.root, sharedHere(), useR, field('Bối cảnh thực tế', ctx), field('Vật liệu thật', mats),
      el('button', { class: 'go', text: 'AI tự mô tả bối cảnh và vật liệu thật từ ảnh', onclick: function () {
        if (!need(pSlot)) return;
        exec('AI đang mô tả…', function (signal) {
          return describeInto(['Ảnh nguồn'], EAR.moodFiles().length, [pSlot.first()].concat(EAR.moodFiles()), true, { materials: useR.input.checked ? $('r_mats').value : '', brief: useR.input.checked ? $('r_brief').value : '', signal: signal }).then(function (l) {
            ctx.value = l.ctx + (l.light ? '. Ánh sáng: ' + l.light : '') + (l.style ? '. Phong cách: ' + l.style : ''); mats.value = l.mats;
            ctx.dispatchEvent(new Event('input')); mats.dispatchEvent(new Event('input')); EAR.toast('Đã điền mô tả. Bạn có thể sửa.'); return [];
          });
        });
      } }),
      field('Yêu cầu thêm', extra), field('Tránh', neg), usePins)));
    pane.appendChild(section('Xuất', row(field('Tỉ lệ ảnh', asp), field('Số phương án', cnt), field('Chế độ', mode))));
    pane.appendChild(goBtn('Tạo ảnh thật', function () {
      if (!need(pSlot)) return;
      exec('Đang chuyển sang ảnh thật…', function (signal) {
        return aspectOf('p_aspect', pSlot.first()).then(function (a) {
          var q = mode.value === 'quality', out = [];
          var step1 = Promise.resolve(pSlot.first());
          if (!skip.input.checked) {
            step1 = EAR.runJobs([mk(Q.sketch(style.value, snote.value), [pSlot.first()], 'Phác thảo', a)], { signal: signal, phase: 'Đang vẽ phác' }).then(function (r) {
              out = out.concat(r); if (!r[0].ok) throw new Error(r[0].error); return r[0].blob;
            });
          }
          return step1.then(function (sk) {
            if (stop.input.checked && !skip.input.checked) return out;
            var pb = pinBlobs(usePins.input.checked, 3), ctxB = pCtx.first();
            var useRender = useR.input.checked;
            var o = { ctxPhoto: !!ctxB, pins: pb.length, refs: 0, ctxText: ctx.value, brief: useRender ? $('r_brief').value : '', materials: mats.value.trim() ? mats.value : (useRender ? $('r_mats').value : ''), extra: extra.value + (useRender && $('r_extra').value.trim() ? (extra.value ? '\n' : '') + $('r_extra').value : ''), neg: neg.value || (useRender ? $('r_neg').value : ''), quality: q };
            var imgs = [sk].concat(ctxB ? [ctxB] : []).concat(pb), n = +cnt.value, jobs = [], x = EAR.extras();
            for (var i = 0; i < n; i++) jobs.push(mk(Q.photo(o), imgs, 'Ảnh thật' + (n > 1 ? ' ' + (i + 1) : ''), a, x));
            return EAR.runJobs(jobs, { signal: signal, phase: 'Đang tạo ảnh thật' }).then(function (r) { return out.concat(r); });
          });
        });
      });
    }));
  }, { icon: 'photo', group: 'Biến thể' });



  // ================================================================ UPSCALE
  var uSlot;
  function bigCanvas(bm, longSide) {
    var w = bm.width, h = bm.height, s = longSide / Math.max(w, h);
    var tw = Math.round(w * s), th = Math.round(h * s);
    var cur = document.createElement('canvas'); cur.width = w; cur.height = h; cur.getContext('2d').drawImage(bm, 0, 0);
    // phong to tung buoc <= 2x de net hon
    while (cur.width < tw) {
      var nw = Math.min(tw, cur.width * 2), nh = Math.round(nw * th / tw);
      var n = document.createElement('canvas'); n.width = nw; n.height = nh;
      var g = n.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, nw, nh);
      cur = n;
    }
    if (cur.width !== tw) { var f = document.createElement('canvas'); f.width = tw; f.height = th; var g2 = f.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(cur, 0, 0, tw, th); cur = f; }
    return cur;
  }
  function sharpen(c, amount) {
    var w = c.width, h = c.height, g = c.getContext('2d');
    var b = document.createElement('canvas'); b.width = w; b.height = h;
    var bg = b.getContext('2d'); bg.filter = 'blur(1.1px)'; bg.drawImage(c, 0, 0);
    var a = g.getImageData(0, 0, w, h), d = bg.getImageData(0, 0, w, h), A = a.data, D = d.data;
    for (var i = 0; i < A.length; i += 4) for (var k = 0; k < 3; k++) { var v = A[i + k] + amount * (A[i + k] - D[i + k]); A[i + k] = v < 0 ? 0 : v > 255 ? 255 : v; }
    g.putImageData(a, 0, 0);
  }
  function localUp(blob, longSide, amount) {
    return EAR.bitmap(blob).then(function (bm) {
      var c = bigCanvas(bm, longSide); if (bm.close) bm.close();
      if (amount > 0) sharpen(c, amount);
      return c;
    });
  }
  function tilesUp(srcBlob, o, signal, a) {
    return localUp(srcBlob, o.long, 0.35).then(function (big) {
      var W = big.width, H = big.height, g = o.grid, ov = 0.14;
      var tw = W / (g - (g - 1) * ov), th = H / (g - (g - 1) * ov), rects = [];
      for (var r = 0; r < g; r++) for (var c = 0; c < g; c++) {
        var x = Math.round(c * tw * (1 - ov)), y = Math.round(r * th * (1 - ov));
        rects.push({ r: r, c: c, x: Math.min(x, W - Math.round(tw)), y: Math.min(y, H - Math.round(th)), w: Math.round(tw), h: Math.round(th) });
      }
      var ctx = document.createElement('canvas'), cs = 1280 / Math.max(W, H); ctx.width = Math.round(W * cs); ctx.height = Math.round(H * cs);
      ctx.getContext('2d').drawImage(big, 0, 0, ctx.width, ctx.height);
      return EAR.canvasToBlob(ctx, 'image/jpeg', 0.9).then(function (ctxB) {
        return Promise.all(rects.map(function (t) {
          var tc = document.createElement('canvas'); tc.width = t.w; tc.height = t.h;
          tc.getContext('2d').drawImage(big, t.x, t.y, t.w, t.h, 0, 0, t.w, t.h);
          return EAR.canvasToBlob(tc, 'image/jpeg', 0.95);
        })).then(function (tb) {
          var jobs = rects.map(function (t, i) { return { prompt: Q.tile({ grid: g, strength: o.strength }, t.r, t.c), images: [tb[i], ctxB], label: 'Ô ' + (t.r + 1) + '-' + (t.c + 1), aspect: null }; });
          return EAR.runJobs(jobs, { signal: signal, phase: 'AI tái tạo chi tiết từng ô', placeholders: false }).then(function (res) {
            var bad = res.filter(function (x) { return !x.ok; });
            if (bad.length) throw new Error('Có ' + bad.length + ' ô lỗi: ' + bad[0].error);
            var alpha = { high: 0.6, mid: 0.82, low: 1 }[o.fid] || 0.6;
            var out = document.createElement('canvas'); out.width = W; out.height = H;
            var og = out.getContext('2d'); og.drawImage(big, 0, 0);
            return rects.reduce(function (p, t, i) {
              return p.then(function () {
                return EAR.bitmap(res[i].blob).then(function (ab) {
                  var ac = document.createElement('canvas'); ac.width = t.w; ac.height = t.h;
                  var ag = ac.getContext('2d'); ag.imageSmoothingQuality = 'high'; ag.drawImage(ab, 0, 0, t.w, t.h); if (ab.close) ab.close();
                  var src = big.getContext('2d').getImageData(t.x, t.y, t.w, t.h), ai = ag.getImageData(0, 0, t.w, t.h), S = src.data, A = ai.data;
                  var ms = [0, 0, 0], ma = [0, 0, 0], n = S.length / 4;
                  for (var p2 = 0; p2 < S.length; p2 += 4) for (var k = 0; k < 3; k++) { ms[k] += S[p2 + k]; ma[k] += A[p2 + k]; }
                  var gain = [0, 1, 2].map(function (k) { var v = ma[k] > 0 ? ms[k] / ma[k] : 1; return Math.max(0.85, Math.min(1.15, v)); });
                  var fx = Math.round(t.w * ov * 0.5), fy = Math.round(t.h * ov * 0.5);
                  for (var yy = 0; yy < t.h; yy++) {
                    var wy = 1; if (t.r > 0 && yy < fy * 2) wy = Math.min(wy, yy / (fy * 2)); if (t.r < g - 1 && yy > t.h - fy * 2) wy = Math.min(wy, (t.h - yy) / (fy * 2));
                    for (var xx = 0; xx < t.w; xx++) {
                      var wx = 1; if (t.c > 0 && xx < fx * 2) wx = Math.min(wx, xx / (fx * 2)); if (t.c < g - 1 && xx > t.w - fx * 2) wx = Math.min(wx, (t.w - xx) / (fx * 2));
                      var w = Math.max(0, Math.min(1, wx * wy)) * alpha, q = (yy * t.w + xx) * 4;
                      for (var kk = 0; kk < 3; kk++) { var av = Math.max(0, Math.min(255, A[q + kk] * gain[kk])); S[q + kk] = S[q + kk] * (1 - w) + av * w; }
                    }
                  }
                  og.putImageData(src, t.x, t.y);
                });
              });
            }, Promise.resolve()).then(function () { return out; });
          });
        });
      });
    });
  }
  addTab('upscale', 'Upscale', function (pane) {
    uSlot = EAR.slot({ label: 'Chọn ảnh cần phóng to', hint: 'Ảnh render cần làm nét và phóng to.', max: 1 });
    setSlot('upscale', uSlot);
    var long = select('u_long', [['2048', '2K (cạnh dài 2048)'], ['3840', '4K (3840)'], ['7680', '8K (7680)']], '3840');
    var method = select('u_method', [['local', 'Phóng to + làm nét ngay trên máy (miễn phí, không dùng AI)'], ['ai', 'AI làm nét cả ảnh rồi phóng to'], ['tiles', 'AI chia ô (2x2, 3x3, 4x4) tái tạo chi tiết, bám hình cao']], 'local');
    var strength = select('u_strength', [['keep', 'Bám hình (chỉ làm nét)'], ['more', 'Tái tạo thêm chi tiết']], 'keep');
    var grid = select('u_grid', [['2', '2x2 (4 lượt AI)'], ['3', '3x3 (9 lượt AI)'], ['4', '4x4 (16 lượt AI)']], '2');
    var fid = select('u_fid', [['high', 'Bám hình cao (trộn 60% AI)'], ['mid', 'Cân bằng (82%)'], ['low', 'Ưu tiên chi tiết AI (100%)']], 'high');
    pane.appendChild(section('Ảnh nguồn', uSlot.root));
    pane.appendChild(section('Cách làm', el('div', null, field('Kích thước đích', long), field('Phương pháp', method), field('Mức tái tạo (AI)', strength), field('Số ô', grid, 'Nhiều ô hơn: mỗi ô nhỏ hơn nên chi tiết đúng hơn, nhưng tốn nhiều lượt dùng gói hơn.'), field('Độ bám hình', fid))));
    pane.appendChild(goBtn('Tăng độ phân giải', function () {
      if (!need(uSlot)) return;
      var m = method.value, L = +long.value;
      var ask = m === 'tiles' && +grid.value >= 3 ? EAR.ask('Chế độ ' + grid.value + '×' + grid.value + ' dùng ' + (grid.value * grid.value) + ' lượt tạo ảnh của gói bạn. Tiếp tục?', 'Tiếp tục') : Promise.resolve(true);
      ask.then(function (ok) { if (ok) go(); });
      function go() { exec('Đang phóng to…', function (signal) {
        var finish = function (canvas, label) { return EAR.canvasToBlob(canvas, 'image/jpeg', 0.95).then(function (b) { return [{ ok: true, blob: b, label: label, src: uSlot.first() }]; }); };
        if (m === 'local') { EAR.run.pending = 1; EAR.renderGallery(); } if (m === 'local') return localUp(uSlot.first(), L, 0.6).then(function (c) { return finish(c, 'Upscale ' + c.width + 'x' + c.height); });
        if (m === 'ai') {
          return EAR.runJobs([{ prompt: Q.enhance(strength.value), images: [uSlot.first()], label: 'AI làm nét', aspect: null }], { signal: signal, phase: 'AI đang làm nét' }).then(function (r) {
            if (!r[0].ok) return r;
            return localUp(r[0].blob, L, 0.3).then(function (c) { return finish(c, 'AI + Upscale ' + c.width + 'x' + c.height); });
          });
        }
        EAR.run.pending = 1; EAR.renderGallery();
        return tilesUp(uSlot.first(), { long: L, grid: +grid.value, fid: fid.value, strength: strength.value }, signal).then(function (c) { return finish(c, 'Chia ô ' + grid.value + '×' + grid.value + ' · ' + c.width + '×' + c.height); });
      }); }
    }));
  }, { icon: 'upscale', group: 'Hoàn thiện', fixed: 'Tăng độ phân giải giữ tỉ lệ ảnh gốc' });
  // ================================================================ CAI DAT
  addTab('settings', 'Cài đặt', function (pane) {
    var url = input('st_url', 'http://127.0.0.1:7788'); url.value = EAR.store.get('bridge', 'http://127.0.0.1:7788');
    url.addEventListener('input', function () { EAR.store.set('bridge', url.value.trim()); });
    var eff = select('st_eff', [['low', 'Nhanh (low)'], ['medium', 'Vừa (medium)'], ['high', 'Kỹ (high)']], EAR.store.get('effort', 'medium'));
    eff.addEventListener('change', function () { EAR.store.set('effort', eff.value); });
    var te = select('st_te', [['auto', 'Tự chọn (Codex, rồi Claude, rồi Antigravity)'], ['codex', 'Codex (ChatGPT)'], ['claude', 'Claude'], ['agy', 'Antigravity (Gemini)']], EAR.store.get('textengine', 'auto'));
    te.addEventListener('change', function () { EAR.store.set('textengine', te.value); });
    var ie = select('st_ie', [['codex', 'Codex (gói ChatGPT)'], ['agy', 'Antigravity (gói Google AI)']], EAR.store.get('imgengine', 'codex'));
    ie.addEventListener('change', function () { EAR.store.set('imgengine', ie.value); EAR.testBridge(); });
    var known = ['gpt-6.2-sol', 'gpt-6.3-astra', 'auto'], cm0 = EAR.cfg().codexModel;
    var cm = el('select', { id: 'st_cm' }, el('option', { value: 'gpt-6.2-sol', text: 'GPT-6.2 Sol (tiết kiệm hạn mức)' }), el('option', { value: 'gpt-6.3-astra', text: 'GPT-6.3 Astra (tốn hơn khoảng 2,5 lần)' }), el('option', { value: 'auto', text: 'Theo mặc định của Codex trên máy' }), el('option', { value: 'custom', text: 'Tên khác…' }));
    var cc = el('input', { type: 'text', id: 'st_cmc', placeholder: 'VD: gpt-6.4-sol', 'aria-label': 'Tên model Codex' });
    cm.value = known.indexOf(cm0) >= 0 ? cm0 : 'custom'; cc.value = cm.value === 'custom' ? cm0 : ''; cc.classList.toggle('hidden', cm.value !== 'custom');
    function saveCm() { cc.classList.toggle('hidden', cm.value !== 'custom'); EAR.store.set('codexmodel', cm.value === 'custom' ? (cc.value.trim() || 'auto') : cm.value); if (EAR.onQuota) EAR.onQuota(); }
    cm.addEventListener('change', saveCm); cc.addEventListener('input', saveCm);
    var clm = select('st_clm', [['sonnet', 'Sonnet'], ['opus', 'Opus (kỹ hơn, tốn hơn)'], ['haiku', 'Haiku (nhanh, nhẹ)']], EAR.store.get('claudemodel', 'sonnet'));
    clm.addEventListener('change', function () { EAR.store.set('claudemodel', clm.value); });
    var th = el('select', { id: 'st_theme', class: 'themesel' }, el('option', { value: 'light', text: 'Sáng' }), el('option', { value: 'dark', text: 'Tối' }), el('option', { value: 'system', text: 'Theo hệ thống' }));
    th.addEventListener('change', function () { EAR.applyTheme(th.value); });
    var st = el('div', { class: 'bstat', id: 'bstat', role: 'status' });
    var guide = el('div', { class: 'help', id: 'bguide' });
    EAR.testBridge = function () {
      st.className = 'bstat'; st.textContent = 'Đang kiểm tra…';
      return EAR.ping().then(function (b) {
        setBridgeBadge(); EAR.loadQuota();
        var ie2 = EAR.cfg().imgEngine, ready = EAR.imgReady();
        function yn(v) { return v ? 'có' : 'chưa có'; }
        st.className = 'bstat ' + (b.ok ? (ready ? 'ok' : 'warn') : 'bad');
        st.textContent = b.ok ? (ready ? 'Cầu nối đang chạy. Codex: ' + yn(b.codex) + ' · Claude: ' + yn(b.claude) + ' · Antigravity: ' + yn(b.agy) + '.' : 'Cầu nối đang chạy nhưng chưa tìm thấy ' + (ie2 === 'agy' ? 'Antigravity CLI (agy)' : 'Codex CLI') + '.') : 'Chưa nối được cầu nối tại ' + EAR.cfg().url + '.';
        guide.innerHTML = '';
        if (b.ok && b.old) guide.appendChild(el('p', {}, 'Cầu nối trên máy là bản cũ (' + b.version + '), chưa chọn được model và chưa xem được hạn mức. Tải lại ', el('a', { href: 'bridge/ecohome-bridge.js', download: 'ecohome-bridge.js', text: 'ecohome-bridge.js' }), ' và ', el('a', { href: 'bridge/start-bridge.bat', download: 'start-bridge.bat', text: 'start-bridge.bat' }), ', chép đè vào thư mục cũ rồi mở lại start-bridge.bat. Từ bản này, start-bridge.bat tự lấy bản mới mỗi lần mở.'));
        if (!b.ok) guide.appendChild(el('ol', null,
          el('li', { text: 'Cài Node.js (nodejs.org) nếu máy chưa có.' }),
          el('li', {}, 'Tải ', el('a', { href: 'bridge/ecohome-bridge.js', download: 'ecohome-bridge.js', text: 'ecohome-bridge.js' }), ' và ', el('a', { href: 'bridge/start-bridge.bat', download: 'start-bridge.bat', text: 'start-bridge.bat' }), ', đặt chung một thư mục.'),
          el('li', { text: 'Bấm đúp start-bridge.bat, giữ cửa sổ đen đó mở khi dùng web app.' }),
          el('li', { text: 'Bấm "Kiểm tra kết nối".' })));
        else if (!ready && ie2 === 'agy') guide.appendChild(el('ol', null,
          el('li', { text: 'Mở PowerShell, chạy: irm https://antigravity.google/cli/install.ps1 | iex' }),
          el('li', { text: 'Mở cửa sổ cmd mới, chạy: agy rồi chọn Google OAuth, đăng nhập tài khoản Google có gói AI. Đăng nhập xong gõ /quit.' }),
          el('li', { text: 'Tắt rồi mở lại start-bridge.bat (bản cầu nối mới, tải lại ở bước trên nếu cần), sau đó bấm "Kiểm tra kết nối".' })));
        else if (!ready) guide.appendChild(el('ol', null,
          el('li', { text: 'Mở cmd, chạy: npm install -g @openai/codex' }),
          el('li', { text: 'Chạy: codex login và đăng nhập tài khoản ChatGPT.' }),
          el('li', { text: 'Tắt rồi mở lại start-bridge.bat, sau đó bấm "Kiểm tra kết nối".' })));
        else guide.appendChild(el('p', { text: ie2 === 'agy' ? 'Sẵn sàng. Ảnh dùng hạn mức Antigravity của gói Google AI (gói Plus hạn mức rất thấp, có thể bị khoá theo tuần).' : 'Sẵn sàng. Mỗi ảnh tốn 1 lượt tạo ảnh của gói ChatGPT, không tính tiền token.' }));
      });
    };
    pane.appendChild(section('Trạng thái cầu nối', el('div', null, st, guide)));
    pane.appendChild(section('Kết nối', el('div', null, field('Địa chỉ cầu nối', url), field('AI tạo ảnh', ie), field('Mức suy nghĩ khi tạo ảnh (Codex)', eff), field('AI viết mô tả / phân tích ảnh', te, 'Chọn Claude hoặc Antigravity để dành lượt ChatGPT cho việc tạo ảnh.'), field('Model Claude', clm))));
    pane.appendChild(section('Model và hạn mức Codex', el('div', null, field('Model Codex (tạo ảnh và phân tích ảnh)', el('div', null, cm, cc), 'Model đọc yêu cầu và viết lệnh; ảnh vẫn do công cụ tạo ảnh của ChatGPT vẽ. Nên thử cùng một ảnh bằng hai model rồi chọn.'), el('div', { id: 'qbox' }), el('button', { class: 'sm', type: 'button', text: 'Xem lại hạn mức', onclick: function () { EAR.loadQuota(); } }))));
    if (EAR.moreSettings) EAR.moreSettings(pane);
    pane.appendChild(section('Giao diện', field('Chế độ giao diện', th)));
    pane.appendChild(section('Lưu ý', el('div', { class: 'help' },
      el('p', { text: 'Web dùng Codex CLI (gói ChatGPT), Claude CLI (gói Claude) và Antigravity CLI (gói Google AI) đã đăng nhập trên máy bạn, qua "cầu nối". Không cần API key.' }),
      el('p', { text: 'AI tự quyết kích thước ảnh; tỉ lệ bạn chọn được áp bằng cách cắt giữa cho đúng.' }),
      el('p', { text: 'Upscale "trên máy" miễn phí, không dùng AI. Chế độ chia ô tốn nhiều lượt (2×2 = 4, 4×4 = 16).' }))));
    var b = EAR.ibtn('retry', 'Kiểm tra kết nối', { class: 'primary go-main', 'data-label': 'Kiểm tra kết nối' });
    b.onclick = function () { EAR.testBridge(); };
    pane.appendChild(b);
    EAR.testBridge();
  }, { icon: 'settings', group: 'Cài đặt' });

  // ---------------------------------------------------------------- dung khung
  function setBridgeBadge() {
    var b = $('bridgebadge'); if (!b) return;
    var s = EAR.bridge.ok ? (EAR.imgReady() ? 'ok' : 'warn') : 'bad';
    if (s === 'ok' && EAR.bridge.old) s = 'warn';
    var tx = { ok: 'Sẵn sàng', warn: EAR.bridge.old && EAR.imgReady() ? 'Bản cũ' : 'Thiếu ' + (EAR.cfg().imgEngine === 'agy' ? 'agy' : 'Codex'), bad: 'Chưa chạy' }[s];
    b.className = 'badge ' + s;
    b.innerHTML = '';
    b.appendChild(el('span', { class: 'dot' }));
    b.appendChild(el('span', { text: 'Cầu nối · ' + tx }));
    b.title = s === 'ok' ? 'Xem chi tiết kết nối' : 'Mở hướng dẫn khởi động cầu nối';
    b.setAttribute('aria-label', 'Cầu nối: ' + tx + '. ' + b.title);
  }
  function boot() {
    var nav = $('nav'), main = $('panes'), rows = $('runrows'), grp = null;
    var ORD = ['render', 'concept', 'interior', 'angle', 'multi', 'room', 'photo', 'edit', 'site', 'elements', 'collage', 'upscale', 'settings'];
    order.sort(function (a, b) { return ORD.indexOf(a[0]) - ORD.indexOf(b[0]); });
    order.forEach(function (t) {
      var m = meta[t[0]];
      if (m.group !== grp) {
        grp = m.group;
        if (grp === 'Cài đặt') nav.appendChild(el('div', { class: 'nsep', role: 'separator' }));
        else nav.appendChild(el('div', { class: 'ngroup', text: grp }));
      }
      var b = el('button', { class: 'nitem', 'data-tab': t[0], title: t[1], 'aria-label': t[1], type: 'button' });
      b.appendChild(EAR.icon(m.icon)); b.appendChild(el('span', { text: t[1] }));
      b.onclick = function () { showTab(t[0]); };
      nav.appendChild(b);
      main.appendChild(tabs[t[0]]);
    });
    order.forEach(function (t) { t[2](tabs[t[0]]); });
    // dua phan "Xuat" + nut chay chinh cua moi man vao thanh chay co dinh
    order.forEach(function (t) {
      var pane = tabs[t[0]], m = meta[t[0]], rr = el('div', { class: 'runrow hidden', 'data-tab': t[0] }), fields = el('div', { class: 'rfields' });
      EAR.$$('.sec', pane).forEach(function (sec) {
        var h = sec.querySelector('h3');
        if (h && h.textContent === 'Xuất') { EAR.$$('.f', sec).forEach(function (f) { fields.appendChild(f); }); sec.remove(); }
      });
      if (m.fixed) fields.appendChild(el('div', { class: 'f ro' }, el('label', { text: 'Ghi chú' }), el('div', { class: 'rotext', text: m.fixed })));
      var btn = pane.querySelector('.go-main');
      rr.appendChild(fields);
      if (btn) rr.appendChild(btn);
      rows.appendChild(rr);
    });
    if (EAR.initShared) EAR.initShared();
    EAR.$$('.go').forEach(function (b) { if (!b.classList.contains('go-main') && !b.classList.contains('sm')) b.classList.add('sm'); });
    $('bridgebadge').addEventListener('click', function () { showTab('settings'); });
    $('themebtn').addEventListener('click', function () { var c = EAR.store.get('theme', 'system'); EAR.applyTheme(c === 'light' ? 'dark' : c === 'dark' ? 'system' : 'light'); });
    $('navbtn').addEventListener('click', function (e) { e.stopPropagation(); document.body.classList.toggle('navopen'); });
    document.addEventListener('click', function (e) { if (document.body.classList.contains('navopen') && !e.target.closest('#nav')) document.body.classList.remove('navopen'); });
    $('backdetail').addEventListener('click', function () { document.body.classList.remove('showres'); });
    EAR.$$('#viewsw button').forEach(function (b) { b.onclick = function () { document.body.dataset.view = b.dataset.view; EAR.$$('#viewsw button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    function send(slotFn, tab, pre) {
      return function (it) {
        var s = slotFn();
        var ok = s.first() && s.blobs.length >= 1 && (!s.root.classList.contains('multi')) ? EAR.ask('Màn "' + meta[tab].label + '" đã có ảnh đầu vào. Thay bằng ảnh này?', 'Thay ảnh') : Promise.resolve(true);
        ok.then(function (yes) {
          if (!yes) return;
          s.add(it.blob, (it.label || 'ket_qua') + '.jpg').then(function (r) {
            if (!r) { EAR.toast('Không chuyển được ảnh sang ' + meta[tab].label + '.', 'err'); return; }
            if (pre) pre(); showTab(tab); EAR.toast('Đã gửi ảnh sang ' + meta[tab].label + '.');
          });
        });
      };
    }
    EAR.sendTargets = [
      { id: 'render', label: 'Render (tinh chỉnh)', fn: send(function () { return renderSlot; }, 'render', function () { var r = $('r_refine'); if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change')); } }) },
      { id: 'concept', label: 'Ý tưởng ngoại thất', fn: send(function () { return conBase; }, 'concept') },
      { id: 'interior', label: 'Ý tưởng nội thất', fn: send(function () { return iSlot; }, 'interior') },
      { id: 'angle', label: 'Góc phát triển (thêm ảnh chốt)', again: 'Thêm vào ảnh chốt', fn: send(function () { return angSlot; }, 'angle') },
      { id: 'multi', label: 'Nhiều góc (thêm 1 góc)', fn: send(function () { return mSlot; }, 'multi') },
      { id: 'photo', label: 'Ảnh thật', fn: send(function () { return pSlot; }, 'photo') },
      { id: 'edit', label: 'Hậu kỳ', again: 'Hậu kỳ tiếp trên ảnh này', fn: send(function () { return editSlot; }, 'edit') },
      { id: 'upscale', label: 'Upscale', fn: send(function () { return uSlot; }, 'upscale') }
    ].concat((EAR.moreTargets || []).map(function (t) { return { id: t.tab, label: t.label, fn: send(t.slot, t.tab, t.pre) }; }));
    EAR.applyTheme();
    showTab(EAR.store.get('tab', 'render'));
    EAR.loadHistory();
    EAR.ping().then(setBridgeBadge).then(EAR.loadQuota);
    setInterval(function () { if (!EAR.run.busy) EAR.ping().then(setBridgeBadge); }, 15000);
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
