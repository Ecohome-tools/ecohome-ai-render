/* Ecohome AI Render Web 3 - tab chuyen tu plugin: Dong bo phong, Ghep hien trang, Anh thanh phan, Ghep anh */
(function () {
  'use strict';
  var EAR = window.EAR, Q = EAR.prompts, U = EAR.ui, el = EAR.el;
  function opts(o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }); }
  function raw(prompt, images, label, a, x) { return U.mk(prompt, images, label, a, x); }
  EAR.moreTargets = [];
  function target(tab, label, slot) { EAR.moreTargets.push({ tab: tab, label: label, slot: slot }); }

  // ================================================================ DONG BO PHONG
  var rSlot, rows = [];
  target('room', 'Đồng bộ phòng (thêm 1 góc)', function () { return rSlot; });
  U.addTab('room', 'Đồng bộ phòng', function (pane) {
    rSlot = EAR.slot({ hint: '2–8 góc của CÙNG một phòng (ảnh render hoặc ảnh chụp).', max: 8 });
    U.setSlot('room', rSlot);
    var note = U.input('h_note', 'VD: phân biệt gỗ cánh tủ và gỗ khung tủ'), box = el('div', { class: 'rmrows' });
    var general = U.textarea('h_general', 2, 'VD: chuyển sang buổi tối, bật đèn hắt trần 3000K'), anchor = U.check('h_anchor', 'Đồng bộ chặt: sửa góc 1 trước, các góc sau bám theo góc 1 (chậm hơn)', true);
    var styleOn = U.check('h_styleon', 'Đổi tông màu và cách làm ánh sáng theo ảnh tham chiếu', false), styleSlot = EAR.slot({ hint: 'Chỉ lấy tông màu và ánh sáng, không lấy vật liệu hay đồ đạc.', max: 1 });
    var amt = U.select('h_amt', [['light', 'Nhẹ'], ['mid', 'Vừa'], ['strong', 'Mạnh']], 'mid'), mode = U.modeSel('h_mode');
    var sbox = el('div', null, styleSlot.root, U.field('Mức áp dụng', amt));
    function locked(r) { return styleOn.input.checked && Q.ROOM_STYLE_LOCK.indexOf(r.g) >= 0; }
    function draw() {
      box.innerHTML = ''; sbox.classList.toggle('hidden', !styleOn.input.checked);
      if (!rows.length) { box.appendChild(el('div', { class: 'hint', text: 'Chưa có mục nào. Bấm "AI đọc các ảnh" hoặc tự thêm mục.' })); return; }
      Q.ROOM_GROUPS.forEach(function (g) {
        var rs = rows.filter(function (r) { return r.g === g; }); if (!rs.length) return;
        box.appendChild(el('div', { class: 'rmg', text: g + (styleOn.input.checked && Q.ROOM_STYLE_LOCK.indexOf(g) >= 0 ? ' (khoá: lấy theo ảnh tham chiếu)' : '') }));
        rs.forEach(function (r) {
          var k = el('input', { type: 'text', 'aria-label': 'Tên mục', placeholder: 'Tên mục (VD: Sàn)' }); k.value = r.k; k.addEventListener('input', function () { r.k = k.value; });
          var to = el('input', { type: 'text', 'aria-label': 'Thay bằng', placeholder: r.sug ? 'Gợi ý: ' + r.sug : 'Thay bằng… (trống = giữ nguyên)' }); to.value = r.to; to.addEventListener('input', function () { r.to = to.value; });
          var x = EAR.ibtn('trash', '', { class: 'sm icon', type: 'button', 'aria-label': 'Xoá mục' }); x.onclick = function () { rows.splice(rows.indexOf(r), 1); draw(); };
          var f = el('input', { type: 'file', accept: 'image/*', class: 'hidden' }), acts = el('div', { class: 'rmacts' });
          f.onchange = function () { var b = f.files[0]; f.value = ''; if (!b) return; EAR.bitmap(b).then(function () { r.ref = b; draw(); }).catch(function () { EAR.toast('Không đọc được ảnh mẫu.', 'err'); }); };
          if (r.sug) acts.appendChild(el('button', { class: 'sm', type: 'button', text: 'Dùng gợi ý', onclick: function () { r.to = to.value = r.sug; } }));
          if (r.ref) { var u = URL.createObjectURL(r.ref), im = el('img', { src: u, alt: 'Ảnh mẫu ' + r.k, class: 'rmref' }); im.onload = function () { URL.revokeObjectURL(u); }; acts.appendChild(im); acts.appendChild(el('button', { class: 'sm', type: 'button', text: 'Bỏ ảnh mẫu', onclick: function () { r.ref = null; draw(); } })); }
          else acts.appendChild(el('button', { class: 'sm', type: 'button', text: 'Ảnh mẫu', onclick: function () { f.click(); } }));
          var c = el('div', { class: 'rmrow' }, el('div', { class: 'rmh' }, k, x), r.cur ? el('div', { class: 'hint', text: 'Hiện tại: ' + r.cur + (r.anh.length ? ' (góc ' + r.anh.join(', ') + ')' : '') }) : null, to, acts, f);
          if (locked(r)) { c.classList.add('off'); EAR.$$('input,button', c).forEach(function (n) { n.disabled = true; }); }
          box.appendChild(c);
        });
      });
    }
    styleOn.input._onchange = draw;
    var ng = el('select', { 'aria-label': 'Nhóm của mục mới' }); Q.ROOM_GROUPS.forEach(function (g) { ng.appendChild(el('option', { value: g, text: g })); });
    pane.appendChild(U.section('Ảnh của phòng', rSlot.root));
    pane.appendChild(U.section('AI đọc và phân tích', el('div', null, U.field('Ghi chú cho AI', note), el('button', { class: 'go sm', type: 'button', text: 'AI đọc các ảnh và lập bảng', onclick: function () {
      if (!U.need(rSlot, 'Hãy thêm ảnh của phòng trước.')) return;
      U.exec('AI đang đọc ' + rSlot.blobs.length + ' góc', function (signal) {
        return EAR.genText({ prompt: Q.room_analyze_prompt(rSlot.blobs.length, note.value.trim()), images: rSlot.blobs, maxLong: 1280, json: true, signal: signal }).then(function (h) {
          var l = (Array.isArray(h.muc) ? h.muc : []).filter(function (r) { return r && String(r.k || '').trim(); }).slice(0, 30).map(function (r) {
            return { g: Q.ROOM_GROUPS.indexOf(r.g) >= 0 ? r.g : 'Vật liệu', k: String(r.k).trim().slice(0, 60), cur: String(r.cur || '').trim().slice(0, 160), sug: String(r.sug || '').trim().slice(0, 120), anh: (Array.isArray(r.anh) ? r.anh : []).map(Number).filter(function (n) { return n > 0; }), to: '', ref: null };
          });
          if (!l.length) throw new Error('AI không trả về mục nào.');
          l.forEach(function (r) { var o = rows.filter(function (q) { return q.g === r.g && q.k.toLowerCase() === r.k.toLowerCase(); })[0]; if (o) { r.to = o.to; r.ref = o.ref; } }); // giu phan da dien
          rows = l; draw(); EAR.toast('Đã lập bảng ' + l.length + ' mục. Điền ô thay thế rồi bấm Sửa đồng bộ.'); return [];
        });
      });
    } }))));
    pane.appendChild(U.section('Bảng thay thế', el('div', null, box, U.row(ng, el('button', { class: 'sm', type: 'button', text: 'Thêm mục', onclick: function () { rows.push({ g: ng.value, k: '', cur: '', sug: '', anh: [], to: '', ref: null }); draw(); } }), el('button', { class: 'sm', type: 'button', text: 'Xoá các ô thay thế', onclick: function () { rows.forEach(function (r) { r.to = ''; r.ref = null; }); draw(); } })))));
    pane.appendChild(U.section('Style theo ảnh tham chiếu', el('div', null, styleOn, sbox)));
    pane.appendChild(U.section('Tuỳ chọn', el('div', null, U.field('Yêu cầu chung', general), anchor)));
    pane.appendChild(U.section('Xuất', U.row(U.field('Chế độ', mode))));
    pane.appendChild(U.goBtn('Sửa đồng bộ các góc', function () {
      if (!U.need(rSlot, 'Hãy thêm ảnh của phòng trước.')) return;
      var sref = styleOn.input.checked ? styleSlot.first() : null;
      if (styleOn.input.checked && !sref) { EAR.toast('Đã bật đổi style nhưng chưa có ảnh tham chiếu.', 'err'); return; }
      var use = rows.filter(function (r) { return !locked(r) && r.k.trim() && (r.to.trim() || r.ref); }).map(function (r) { return { k: r.k.trim(), cur: r.cur, to: r.to.trim().slice(0, 200), ref: r.ref }; });
      var o = { imgs: rSlot.blobs.slice(), rows: use, general: general.value.trim().slice(0, 500), style_ref: sref, style_amt: amt.value };
      if (!use.length && !o.general && !sref) { EAR.toast('Chưa điền thay thế nào.', 'err'); return; }
      U.exec('Đang sửa đồng bộ', function (signal) {
        return Promise.all(o.imgs.map(function (b) { return EAR.aspectFor('auto', b); })).then(function (as) {
          function job(i, an) { var x = Q.room_inputs(o, i, an); return raw(Q.room_prompt(o, x.roles) + (mode.value === 'quality' ? '\n' + EAR.QUALITY_HINT : ''), x.list, 'Góc ' + (i + 1), as[i], EAR.extras('edit')); }
          var all = o.imgs.map(function (b, i) { return i; });
          if (!(anchor.input.checked && all.length > 1)) return EAR.runJobs(all.map(function (i) { return job(i, null); }), { signal: signal });
          return EAR.runJobs([job(0, null)], { signal: signal, phase: 'Đang sửa góc 1 (làm ảnh chuẩn)' }).then(function (r) {
            if (signal.aborted) return r;
            if (!r[0].ok) EAR.toast('Góc 1 lỗi nên các góc sau sửa không có ảnh chuẩn để bám.', 'err');
            return EAR.runJobs(all.slice(1).map(function (i) { return job(i, r[0].ok ? r[0].blob : null); }), { signal: signal, phase: 'Đang sửa các góc còn lại theo góc 1' }).then(function (r2) { return r.concat(r2); });
          });
        });
      });
    }));
    draw();
  }, { icon: 'room', group: 'Biến thể', fixed: '1 ảnh cho mỗi góc' });

  // ================================================================ GHEP HIEN TRANG
  var sModel, sSite, modelPng = null;
  target('site', 'Ghép hiện trạng (làm ảnh hiện trạng)', function () { return sSite; });
  U.addTab('site', 'Ghép hiện trạng', function (pane) {
    var cp = U.canvasPane(pane, null, 'Ảnh và bối cảnh'), t = document.createElement('div');
    t.id = 'sTools';
    t.innerHTML = '<button type="button" class="sm tool" data-t="move">Di chuyển</button><button type="button" class="sm tool" data-t="distort">Bẻ 4 góc</button><button type="button" class="sm tool" id="sMinus" aria-label="Thu nhỏ model">−</button><button type="button" class="sm tool" id="sPlus" aria-label="Phóng to model">+</button><button type="button" class="sm tool" id="sRotL" aria-label="Xoay trái">⟲</button><button type="button" class="sm tool" id="sRotR" aria-label="Xoay phải">⟳</button><button type="button" class="sm tool" id="sFit">Đặt lại</button><button type="button" class="sm tool" data-t="pin">Ghim điểm</button><button type="button" class="sm tool" data-t="arrow">Mũi tên mặt tiền</button><button type="button" class="sm tool" data-t="mask">Tô vật cản</button><button type="button" class="sm tool" data-t="erase">Tẩy</button>' +
      '<label class="srange">Độ mờ model <input type="range" id="sOp" min="0" max="100" value="60"><span id="sOpV" class="num">60%</span></label><label id="sBrushBox" class="srange hidden">Cọ <input type="range" id="sBrush" min="5" max="150" value="40"></label>';
    cp.tb.insertBefore(t, cp.tb.firstChild);
    var w = el('div', { id: 'sWrap', class: 'cvwrap' }, el('canvas', { id: 'sCanvas' })), msg = el('div', { class: 'hint', id: 'sMsg', role: 'status' });
    cp.col.appendChild(msg); cp.col.appendChild(w);
    sModel = EAR.slot({ hint: 'PNG nền trong suốt xuất từ SketchUp, đúng góc muốn ra ảnh. Nền một màu cũng được, web tự tách.', max: 1 });
    sSite = EAR.slot({ hint: 'Ảnh chụp thực tế phòng / công trình.', max: 1 });
    U.setSlot('site', sModel);
    var B = cp.body, S = window.EARSITE;
    function show(b) { return b ? { image: URL.createObjectURL(b) } : null; }
    sModel.onchange = (function (old) { return function () {
      if (old) old();
      var b = sModel.first(); modelPng = null; if (!b) { S.onModel(null); return; }
      EAR.bitmap(b).then(function (bm) {
        var c = document.createElement('canvas'), k = Math.min(1, 400 / Math.max(bm.width, bm.height)); c.width = Math.max(1, bm.width * k | 0); c.height = Math.max(1, bm.height * k | 0);
        var g = c.getContext('2d'); g.drawImage(bm, 0, 0, c.width, c.height); var D = g.getImageData(0, 0, c.width, c.height).data, clear = false;
        for (var i = 3; i < D.length; i += 4) if (D[i] < 128) { clear = true; break; }
        return clear ? EAR.cutBg(bm, false, 2048) : EAR.ask('Ảnh model chưa có nền trong suốt. Tách nền một màu tự động?', 'Tách nền', 'Giữ nguyên').then(function (y) { return EAR.cutBg(bm, y, 2048, 36); });
      }).then(function (p) { if (sModel.first() !== b) return; modelPng = p; S.onModel(show(p)); }).catch(function (e) { EAR.toast('Không đọc được ảnh model: ' + e.message, 'err'); });
    }; })(sModel.onchange);
    sSite.onchange = function () { S.onRef(show(sSite.first())); };
    function sel(id, l, d) { return U.select(id, l, d); }
    B.appendChild(U.section('Ảnh model', sModel.root)); B.appendChild(U.section('Ảnh hiện trạng', sSite.root));
    B.appendChild(U.section('Điểm neo', el('div', null, el('div', { class: 'hint', id: 'sPinNum' }), el('div', { id: 'sPins' }),
      U.row(el('button', { class: 'sm', type: 'button', id: 'sClrPins', text: 'Xoá các điểm' }), el('button', { class: 'sm', type: 'button', id: 'sClrArrow', text: 'Xoá mũi tên' }), el('button', { class: 'sm', type: 'button', id: 'sClrMask', text: 'Xoá vùng vật cản' }), el('button', { class: 'sm', type: 'button', id: 'sPreview', text: 'Xem ảnh dẫn' })),
      el('div', { class: 'hint', text: 'Lớp model méo chỉ để hình dung. AI nhận ảnh model gốc, rồi dựng lại hiện trạng cho khớp góc model.' }))));
    var note = U.input('s_note', 'VD: bỏ bớt đồ lặt vặt trên sàn'), cnt = U.numSel('s_count', 3, 1), mode = U.modeSel('s_mode');
    B.appendChild(U.section('Bối cảnh', el('div', null, el('div', { class: 'grid2' },
      U.field('Loại không gian', sel('sSpace', [['living_room', 'Phòng khách'], ['bedroom', 'Phòng ngủ'], ['kitchen', 'Bếp / ăn'], ['bathroom', 'Phòng tắm'], ['office', 'Văn phòng'], ['shop', 'Cửa hàng / showroom'], ['facade', 'Mặt tiền / ngoại thất'], ['garden', 'Sân vườn'], ['other', 'Khác']])),
      U.field('Mặt tiếp xúc', sel('sContact', [['floor', 'Sàn'], ['floor_and_wall', 'Sàn + tường'], ['wall', 'Treo tường'], ['ceiling', 'Trần'], ['ground', 'Mặt đất (công trình)']], 'floor_and_wall')),
      U.field('Hướng nắng / ánh sáng', U.input('sSunDir', 'VD: cửa sổ bên trái')), U.field('Nhiệt độ màu (K)', U.input('sKelvin', 'VD: 4000'))),
      U.field('Vật cản / che khuất', U.input('sOcc', 'VD: bàn trà phía trước che chân tủ')),
      U.field('Mức bám hiện trường', sel('sFid', [['concept_presentation', 'Duyệt phương án (gọn, đẹp, vẫn nhận ra hiện trạng)'], ['site_accurate', 'Bám sát thực tế (chỉ chiếu lại góc)']])), U.field('Yêu cầu thêm', note))));
    B.appendChild(U.section('Xuất', U.row(U.field('Số phương án', cnt), U.field('Chế độ', mode))));
    B.appendChild(U.goBtn('Ghép vào hiện trạng', function () {
      if (!modelPng) { EAR.toast('Cần ảnh model (PNG nền trong suốt).', 'err'); return; }
      if (!sSite.first()) { EAR.toast('Cần ảnh hiện trạng.', 'err'); return; }
      if (S.state().pend) { EAR.toast('Đang ghim dở một điểm: bấm điểm trên ảnh hiện trạng hoặc Esc để huỷ.', 'err'); return; }
      var pl = S.payload(), n = +cnt.value, f = pl.front_direction;
      function c1(v) { return Math.min(1, Math.max(0, +(+v).toFixed(4))); }
      if (f && Math.abs(f.from.x - f.to.x) + Math.abs(f.from.y - f.to.y) < 0.01) f = null;
      pl.front_direction = f ? { from: { x: c1(f.from.x), y: c1(f.from.y) }, to: { x: c1(f.to.x), y: c1(f.to.y) } } : null;
      if (pl.placement_quad) pl.placement_quad = pl.placement_quad.map(function (p) { return { x: c1(p.x), y: c1(p.y) }; });
      pl.anchors.forEach(function (a) { a.note = String(a.note || '').trim().slice(0, 120); });
      var gd = S.guide(), src = modelPng;
      U.exec('AI đang dựng lại hiện trạng theo góc model', function (signal) {
        return Promise.all([fetch(gd).then(function (r) { return r.blob(); }), EAR.aspectFor('auto', src)]).then(function (r) {
          var p = Q.site_prompt(pl, note.value), jobs = [];
          for (var i = 0; i < n; i++) { var j = raw(n > 1 ? p + '\nVariation ' + (i + 1) + ' of ' + n + ': keep the same placement; vary only small site details and light nuances.' : p, [src, sSite.first(), r[0]], 'Hiện trạng ' + (i + 1), r[1], { real: 'new', spec: '' }); j.alpha = 0; if (mode.value === 'quality') j.prompt += '\n' + EAR.QUALITY_HINT; jobs.push(j); }
          return EAR.runJobs(jobs, { signal: signal });
        });
      });
    }));
    S.init();
  }, { icon: 'site', group: 'Hoàn thiện', kind: 'canvas' });

  // ================================================================ ANH THANH PHAN
  var eSlot;
  target('elements', 'Ảnh thành phần', function () { return eSlot; });
  U.addTab('elements', 'Ảnh thành phần', function (pane) {
    eSlot = EAR.slot({ hint: 'Ảnh render cần tách thành các lớp để ghép trong Photoshop.', max: 1 });
    U.setSlot('elements', eSlot);
    var chips = el('div', { class: 'chips' }), ck = {};
    Object.keys(Q.EL_PASSES).forEach(function (k) { var c = el('input', { type: 'checkbox', value: k }); ck[k] = c; chips.appendChild(el('label', { class: 'chip' }, c, el('span', { text: Q.EL_PASSES[k][0] }))); });
    var iso = U.input('l_iso', 'VD: sofa (tạo ảnh tách và mask)'), note = U.input('l_note', 'Ghi chú thêm'), mode = U.modeSel('l_mode');
    pane.appendChild(U.section('Ảnh nguồn', eSlot.root));
    pane.appendChild(U.section('Loại ảnh thành phần', el('div', null, chips, el('div', { class: 'hint', text: 'Mỗi loại tốn 1 lượt tạo ảnh. AI vẽ lại nên có thể lệch nhẹ so với ảnh gốc, không chính xác như render engine.' }))));
    pane.appendChild(U.section('Tách riêng một vật', el('div', null, U.field('Tên vật', iso), U.field('Ghi chú', note))));
    pane.appendChild(U.section('Xuất', U.row(U.field('Chế độ', mode))));
    pane.appendChild(U.goBtn('Tạo ảnh thành phần', function () {
      if (!U.need(eSlot)) return;
      var ks = Object.keys(ck).filter(function (k) { return ck[k].checked; }), v = iso.value.trim().slice(0, 120), nt = note.value.trim(), L = [];
      ks.forEach(function (k) { L.push([Q.EL_PASSES[k][1] + '\n' + Q.EL_KEEP + (nt ? '\nExtra note: ' + nt : ''), Q.EL_PASSES[k][0]]); });
      if (v) {
        L.push(['Isolate only this object from image 1: ' + v + '. Keep it exactly as it looks (same shape, material, colour, lighting) at the same position and size, and replace everything else with pure flat white (#FFFFFF).\n' + Q.EL_KEEP, 'Tách: ' + v.slice(0, 24)]);
        L.push(['Produce a black and white mask of this object in image 1: ' + v + '. The object is pure white (#FFFFFF), everything else is pure black (#000000), hard clean edges, no grey.\n' + Q.EL_KEEP, 'Mask: ' + v.slice(0, 24)]);
      }
      if (!L.length) { EAR.toast('Hãy chọn ít nhất một loại ảnh thành phần.', 'err'); return; }
      U.exec('Đang tạo ảnh thành phần', function (signal) {
        return EAR.aspectFor('auto', eSlot.first()).then(function (a) { return EAR.runJobs(L.map(function (x) { return raw(x[0], [eSlot.first()], x[1], a); }), { signal: signal }); });
      });
    }));
  }, { icon: 'elem', group: 'Hoàn thiện', fixed: 'Số ảnh = số loại đã chọn' });

  // ================================================================ GHEP ANH
  var cSlot;
  target('collage', 'Ghép ảnh (thêm 1 ảnh)', function () { return cSlot; });
  U.addTab('collage', 'Ghép ảnh', function (pane) {
    cSlot = EAR.slot({ hint: '2–8 ảnh. AI tự remix nên có thể không dùng hết các ảnh.', max: 8 });
    U.setSlot('collage', cSlot);
    var style = U.select('c_style', opts(Q.COL_STYLES).map(function (o) { return [o[0], o[1][0]]; }), 'editorial');
    var dens = U.select('c_dens', [['none', 'Không có chữ'], ['low', 'Ít (chỉ tiêu đề nhỏ)'], ['mid', 'Vừa (tiêu đề + 1–2 dòng)'], ['high', 'Nhiều (tiêu đề lớn + đoạn mô tả)']], 'low');
    var kinds = [['title', 'Tên dự án + slogan'], ['concept', 'Mô tả ý tưởng, phong cách'], ['materials', 'Chú thích vật liệu'], ['quote', 'Câu trích cảm hứng'], ['promo', 'Quảng bá + kêu gọi liên hệ']].map(function (k) { return [k[0], U.check('c_k_' + k[0], k[1], k[0] === 'title')]; });
    var lang = U.select('c_lang', [['vi', 'Tiếng Việt'], ['en', 'English']]), title = U.input('c_title', 'VD: Căn hộ Japandi 70m²'), brand = U.input('c_brand', 'VD: ECOHOME Interior · 09xx xxx xxx'), idea = U.textarea('c_idea', 2, 'VD: không gian ấm, gỗ sồi tự nhiên'), note = U.input('c_note', 'VD: tông màu kem, ảnh phòng khách làm ảnh chính');
    var asp = EAR.aspectSelect('c_aspect'), cnt = U.numSel('c_count', 3, 2), mode = U.modeSel('c_mode');
    var tb = el('div', null, el('div', null), U.field('Ngôn ngữ', lang), U.field('Tiêu đề (trống = AI tự đặt)', title), U.field('Thương hiệu / liên hệ', brand), U.field('Ý chính muốn nói', idea), el('div', { class: 'hint', text: 'AI viết chữ tiếng Việt đôi khi sai dấu: nên ghi sẵn tiêu đề và để ít chữ nếu cần chắc chắn.' }));
    kinds.forEach(function (k) { tb.firstChild.appendChild(k[1]); });
    function upd() { tb.classList.toggle('hidden', dens.value === 'none'); } dens.addEventListener('change', upd); upd();
    pane.appendChild(U.section('Ảnh để ghép', cSlot.root)); pane.appendChild(U.section('Phong cách ghép', U.field('Kiểu bố cục', style)));
    pane.appendChild(U.section('Chữ trên ảnh', el('div', null, U.field('Mật độ chữ', dens), tb))); pane.appendChild(U.section('Yêu cầu thêm', U.field('Ghi chú', note)));
    pane.appendChild(U.section('Xuất', U.row(U.field('Tỉ lệ ảnh', asp), U.field('Số phương án', cnt), U.field('Chế độ', mode))));
    pane.appendChild(U.goBtn('Tạo ảnh ghép', function () {
      if (cSlot.blobs.length < 2) { EAR.toast('Hãy thêm ít nhất 2 ảnh để ghép.', 'err'); return; }
      var p = { style: style.value, density: dens.value, kinds: kinds.filter(function (k) { return k[1].input.checked; }).map(function (k) { return k[0]; }), lang: lang.value, title: title.value, brand: brand.value, idea: idea.value, note: note.value };
      U.exec('AI đang ghép ảnh', function (signal) {
        return U.aspectOf('c_aspect', cSlot.first()).then(function (a) {
          var n = +cnt.value, jobs = [];
          for (var i = 0; i < n; i++) jobs.push(raw(Q.col_prompt(p, i, n, cSlot.blobs.length), cSlot.blobs, 'Ghép ' + (i + 1), a));
          return EAR.runJobs(jobs, { signal: signal });
        });
      });
    }));
  }, { icon: 'collage', group: 'Hoàn thiện' });
})();
