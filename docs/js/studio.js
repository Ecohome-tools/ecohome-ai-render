/* Ecohome AI Render Web 3 - du an va cac khoi dung chung: moodboard, do roi, boi canh bo cuc, bang chot; Claude tro ly; watermark; han muc */
(function () {
  'use strict';
  var EAR = window.EAR, Q = EAR.prompts, U = EAR.ui, el = EAR.el;
  function $(id) { return document.getElementById(id); }
  function btn(t, fn, c) { return el('button', { class: c || 'sm', type: 'button', text: t, onclick: fn }); }
  function shrink(blob, m, q) {
    return EAR.bitmap(blob).then(function (b) {
      var k = Math.min(1, m / Math.max(b.width, b.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); if (b.close) b.close();
      return EAR.canvasToBlob(c, 'image/jpeg', q || 0.88);
    });
  }

  // ================================================================ DU AN (thay cho file .skp cua plugin)
  function fresh(name) {
    return { id: 'p' + Date.now().toString(36), name: name, spec: { on: false, rows: [] }, ly: { on: true, auto: true, ctx: '', plan: '', arr: '', cams: '', views: [], stale: false },
      mb: { mode: 'all', light: '', mat: '', look: '', files: [], names: [] }, fu: { on: false, src: 'style', note: '', files: [], names: [] } };
  }
  var P = fresh('Dự án 1'), list = [{ id: P.id, name: P.name }], st = null, dirty = false;
  function save() { dirty = true; clearTimeout(st); st = setTimeout(flush, 500); }
  function flush() {
    clearTimeout(st); if (!dirty) return Promise.resolve(); dirty = false;
    return EAR.kv.set('proj_' + P.id, P).then(function () { return EAR.kv.set('projects', list); }).catch(function () { EAR.toast('Không lưu được dự án vào trình duyệt (hết chỗ hoặc đang ở chế độ ẩn danh).', 'err'); });
  }
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  function open(id) {
    return EAR.kv.get('proj_' + id).then(function (v) {
      if (v) { P = v; var f = fresh(''); ['spec', 'ly', 'mb', 'fu'].forEach(function (k) { P[k] = Object.assign(f[k], P[k]); }); }
      EAR.store.set('proj', P.id); load();
    });
  }

  // ================================================================ NGU CANH GAN VAO PROMPT (thu tu giong plugin)
  EAR.moodFiles = function () { return P.mb.files.slice(); };
  EAR.moodMat = function () { return P.mb.files.length > 0 && P.mb.mode !== 'off' && P.mb.mode !== 'light'; };
  // kind: 'new' (mac dinh) | 'concept' | 'angle' | 'edit'
  EAR.extras = function (kind, master) {
    if (kind === 'edit' || kind === 'angle') return { real: kind === 'edit' ? 'edit' : 'new', spec: Q.spec_text(P.spec, kind === 'edit') };
    var mb = P.mb.files.length && P.mb.mode !== 'off' ? { mode: P.mb.mode, files: P.mb.files.slice(), light: P.mb.light, mat: P.mb.mat, look: P.mb.look, master: master } : null;
    var fu = P.fu.on && kind !== 'concept' ? { src: P.fu.src, note: P.fu.note, items: P.fu.files.map(function (b, i) { return { name: P.fu.names[i] || '', file: b }; }), mood: P.fu.src === 'mood' ? P.mb.files.slice() : [] } : null;
    var ly = P.ly.on && Q.ly_has(P.ly) ? { ctx: P.ly.ctx.trim(), plan: P.ly.plan.trim(), arr: P.ly.arr.trim(), cams: P.ly.cams.trim() } : null;
    return { real: 'new', spec: Q.spec_text(P.spec, false), mb: mb, fu: fu, ly: ly, master: master };
  };
  EAR.decorate = function (prompt, images, x) {
    var imgs = images.slice(), mood = '';
    if (x.mb || x.fu) {
      var mf = x.mb ? x.mb.files : x.fu.mood, rng = mf.length ? [imgs.length + 1, imgs.length + mf.length] : null;
      if (x.mb) mood = Q.mb_text(x.mb, imgs.length + 1, !!x.fu);
      imgs = imgs.concat(mf);
      if (x.fu) { mood += Q.fu_text(x.fu, rng, imgs.length + 1, x.master); imgs = imgs.concat(x.fu.items.map(function (i) { return i.file; })); }
    }
    return { prompt: prompt + (x.spec || '') + Q.ly_prompt_text(x.ly) + mood + Q.realism_text(x.real, !!x.fu), images: imgs };
  };

  // ================================================================ KHOI DUNG CHUNG
  var root, mbSlot, fuSlot, lySlot, T = {}, viewMeta = new Map();
  function bind(a, o, k, fn) { a.addEventListener('input', function () { o()[k] = a.value; save(); if (fn) fn(); }); return a; }
  function ta(rows, ph) { return el('textarea', { rows: rows, placeholder: ph || '' }); }
  function names(slot, box, ph, onset) {
    box.innerHTML = '';
    slot.blobs.forEach(function (b, i) {
      var inp = el('input', { type: 'text', placeholder: ph, 'aria-label': ph + ' ' + (i + 1) }); inp.value = slot.names[i] || '';
      inp.addEventListener('input', function () { slot.names[i] = inp.value; onset(); });
      box.appendChild(el('div', { class: 'nrow' }, el('span', { class: 'num', text: String(i + 1) }), inp));
    });
  }
  function counts() {
    T.mbN.textContent = P.mb.files.length ? P.mb.files.length + ' ảnh' + (P.mb.mode === 'off' ? ' · đang tắt' : '') : '';
    T.fuN.textContent = P.fu.on ? 'bật' + (P.fu.files.length ? ' · ' + P.fu.files.length + ' món' : '') : '';
    T.lyN.textContent = P.ly.views.length ? P.ly.views.length + ' góc' + (Q.ly_has(P.ly) ? (P.ly.on ? ' · đang dùng' : ' · đang tắt') : '') : '';
    var n = P.spec.rows.filter(function (r) { return !r.off && String(r.v || '').trim(); }).length;
    T.spN.textContent = n ? n + ' dòng' + (P.spec.on ? ' · bắt buộc' : ' · đang tắt') : '';
    T.lyHint.textContent = P.ly.views.length < 2 ? 'Cần ít nhất 2 góc. Thêm một góc nhìn từ trên xuống thì AI nắm mặt bằng chắc hơn.' : !Q.ly_has(P.ly) ? 'Đã có ' + P.ly.views.length + ' góc: bấm để AI tổng hợp.' : P.ly.stale ? 'Các góc đã thay đổi: nên bấm AI mô tả lại.' : '';
    T.lyText.classList.toggle('hidden', !Q.ly_has(P.ly) && !T.lyOpen);
    T.mbText.classList.toggle('hidden', !(P.mb.light || P.mb.mat || P.mb.look));
  }
  function foldN(title, key, body, open) {
    var n = el('span', { class: 'fnum' }), d = U.fold(title, body, open, key); d.querySelector('summary').appendChild(n); T[key + 'N'] = n; return d;
  }
  function modeBtns() { EAR.$$('button', T.mbModes).forEach(function (b) { var on = b.dataset.m === P.mb.mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }

  function buildMood() {
    mbSlot = EAR.slot({ hint: 'Tối đa 6 ảnh. Màu, vật liệu, ánh sáng lấy ở đây được ưu tiên hơn ảnh nguồn.', max: 6 });
    mbSlot.onchange = function () { P.mb.files = mbSlot.blobs.slice(); P.mb.names = mbSlot.names.slice(); if (!P.mb.files.length) { P.mb.light = P.mb.mat = P.mb.look = ''; loadMbText(); } save(); counts(); };
    T.mbModes = el('div', { class: 'chips', role: 'group', 'aria-label': 'Lấy gì từ moodboard' });
    [['light', 'Chỉ ánh sáng'], ['mat', 'Chỉ vật liệu'], ['all', 'Ánh sáng + vật liệu + chất ảnh'], ['off', 'Tắt']].forEach(function (m) {
      var b = el('button', { class: 'chip', type: 'button', 'data-m': m[0], text: m[1] }); b.onclick = function () { P.mb.mode = m[0]; save(); modeBtns(); counts(); }; T.mbModes.appendChild(b);
    });
    T.mbL = bind(ta(2), function () { return P.mb; }, 'light'); T.mbM = bind(ta(4), function () { return P.mb; }, 'mat'); T.mbK = bind(ta(2), function () { return P.mb; }, 'look');
    T.mbText = el('div', { class: 'hidden' }, U.field('Ánh sáng đọc được', T.mbL), U.field('Vật liệu đọc được', T.mbM), U.field('Chất ảnh', T.mbK));
    return foldN('Moodboard / ảnh tham chiếu', 'mb', el('div', null, mbSlot.root, T.mbModes,
      btn('AI phân tích moodboard', function () {
        if (!P.mb.files.length) { EAR.toast('Hãy thêm ảnh moodboard trước.', 'err'); return; }
        var p0 = P;
        U.exec('AI đang đọc moodboard', function (signal) {
          return EAR.genText({ prompt: Q.mb_prompt(p0.mb.files.length), images: p0.mb.files, maxLong: 1024, json: true, signal: signal }).then(function (h) {
            p0.mb.light = String(h.anh_sang || '').trim(); p0.mb.look = String(h.chat_anh || '').trim();
            p0.mb.mat = arr(h.vat_lieu).map(function (r) { return '- ' + r.vi_tri + ': ' + r.mo_ta; }).join('\n');
            save(); loadMbText(); counts(); EAR.toast('Đã đọc moodboard. Bạn sửa lại nếu cần.'); return [];
          });
        });
      }, 'go sm'), el('div', { class: 'hint', text: 'Không bắt buộc: khi render, AI vẫn đọc thẳng ảnh moodboard.' }), T.mbText), true);
  }
  function arr(a) { return (Array.isArray(a) ? a : []).filter(function (r) { return r && typeof r === 'object'; }); }
  function loadMbText() { T.mbL.value = P.mb.light; T.mbM.value = P.mb.mat; T.mbK.value = P.mb.look; }

  function buildFurn() {
    T.fuOn = el('input', { type: 'checkbox', id: 'fu_on' }); T.fuOn.addEventListener('change', function () { P.fu.on = T.fuOn.checked; save(); counts(); });
    T.fuSrc = el('select', null, el('option', { value: 'style', text: 'AI chọn theo phong cách phương án' }), el('option', { value: 'mood', text: 'Lấy nguyên mẫu đồ trong ảnh moodboard' }));
    T.fuSrc.addEventListener('change', function () { P.fu.src = T.fuSrc.value; save(); });
    T.fuNote = bind(el('input', { type: 'text', placeholder: 'VD: sofa góc 3 chỗ, bàn trà tròn, thảm, 6 ghế ăn' }), function () { return P.fu; }, 'note');
    fuSlot = EAR.slot({ hint: 'Ảnh từng món muốn dùng đúng mẫu (tối đa 5, không bắt buộc).', max: 5 });
    T.fuNames = el('div');
    function sync() { P.fu.files = fuSlot.blobs.slice(); P.fu.names = fuSlot.names.slice(); save(); counts(); }
    fuSlot.onchange = function () { sync(); names(fuSlot, T.fuNames, 'Tên món (VD: sofa)', sync); };
    T.fuFold = foldN('Đồ nội thất rời', 'fu', el('div', null, el('label', { class: 'chk', for: 'fu_on' }, T.fuOn, el('span', { text: 'Tự thêm đồ rời vào ảnh (sofa, bàn trà, bàn ăn…)' })),
      el('div', { class: 'hint', text: 'Dùng khi ảnh nguồn chỉ có khối và đồ liền tường. Đồ liền tường được giữ nguyên.' }), U.field('Nguồn mẫu', T.fuSrc), U.field('Muốn thêm món gì', T.fuNote), fuSlot.root, T.fuNames), false);
    return T.fuFold;
  }

  function lyPull() {
    P.ly.views = lySlot.blobs.map(function (b, i) { var m = viewMeta.get(b) || {}; return { b: b, n: lySlot.names[i] || '', a: !!m.a, s: m.s || '' }; });
  }
  function lyShow() { P.ly.views.forEach(function (v) { viewMeta.set(v.b, { a: v.a, s: v.s }); }); lySlot.set(P.ly.views.map(function (v) { return v.b; }), P.ly.views.map(function (v) { return v.n; })); lyNames(); }
  function lyNames() { names(lySlot, T.lyNames, 'Tên góc', function () { lyPull(); save(); }); }
  // Gop goc vua dem di render (tab Render, Nhieu goc). Trung thi thay, day thi bo goc tu gop cu nhat.
  EAR.noteView = function (blob, name) {
    if (!P.ly.auto || !blob) return;
    var s = blob.size + ':' + blob.type; if (P.ly.views.some(function (v) { return v.s === s; })) return;
    var p0 = P;
    shrink(blob, 1280).then(function (sm) {
      if (p0.ly.views.some(function (v) { return v.s === s; })) return;
      if (p0.ly.views.length >= 8) { var i = p0.ly.views.findIndex(function (v) { return v.a; }); if (i < 0) return; p0.ly.views.splice(i, 1); }
      p0.ly.views.push({ b: sm, n: String(name || 'Góc đã render').replace(/\.[^.]+$/, ''), a: true, s: s });
      if (Q.ly_has(p0.ly)) p0.ly.stale = true;
      if (p0 === P) { lyShow(); counts(); } save();
    }).catch(function () { /* khong lam hong viec render */ });
  };
  function buildLayout() {
    lySlot = EAR.slot({ hint: 'Nhiều góc của CÙNG công trình (tối đa 8).', max: 8 });
    lySlot.onchange = function () { lyPull(); if (Q.ly_has(P.ly)) P.ly.stale = true; lyNames(); save(); counts(); };
    T.lyNames = el('div');
    T.lyOn = el('input', { type: 'checkbox', id: 'ly_on' }); T.lyOn.addEventListener('change', function () { P.ly.on = T.lyOn.checked; save(); counts(); });
    T.lyAuto = el('input', { type: 'checkbox', id: 'ly_auto' }); T.lyAuto.addEventListener('change', function () { P.ly.auto = T.lyAuto.checked; save(); });
    T.lyHint = el('div', { class: 'hint' });
    function f(k, l, r) { T['ly_' + k] = bind(ta(r), function () { return P.ly; }, k, counts); return U.field(l, T['ly_' + k]); }
    T.lyText = el('div', { class: 'hidden' }, f('ctx', 'Bối cảnh, công năng', 2), f('plan', 'Bố cục mặt bằng', 3), f('arr', 'Sắp xếp theo khu', 4), f('cams', 'Các góc nhìn', 3));
    return foldN('Bối cảnh và bố cục công trình', 'ly', el('div', null, el('label', { class: 'chk', for: 'ly_on' }, T.lyOn, el('span', { text: 'Dùng khi tạo ảnh' })),
      el('div', { class: 'hint', text: 'AI đọc nhiều góc để hiểu mặt bằng và cách sắp xếp. Không lấy vật liệu, ánh sáng.' }), lySlot.root, T.lyNames,
      el('label', { class: 'chk', for: 'ly_auto' }, T.lyAuto, el('span', { text: 'Tự góp các góc đã render (Render và Nhiều góc)' })),
      btn('AI mô tả bối cảnh, bố cục', function () {
        if (P.ly.views.length < 2) { EAR.toast('Cần ít nhất 2 góc để AI hiểu được bố cục.', 'err'); return; }
        var p0 = P, vs = P.ly.views.slice(), nm = vs.map(function (v, i) { return [v.n || 'Góc ' + (i + 1)]; });
        U.exec('AI đang đối chiếu ' + vs.length + ' góc', function (signal) {
          return EAR.genText({ prompt: Q.ly_ai_prompt(nm, p0.ly), images: vs.map(function (v) { return v.b; }), maxLong: 1280, json: true, signal: signal }).then(function (h) {
            p0.ly.ctx = String(h.boi_canh || '').trim(); p0.ly.plan = String(h.bo_cuc || '').trim();
            p0.ly.arr = arr(h.sap_xep).map(function (r) { return '- ' + r.khu + ': ' + r.mo_ta; }).join('\n');
            p0.ly.cams = arr(h.goc_nhin).map(function (r) { var v = nm[+r.anh - 1]; return '- ' + (v ? v[0] : 'Góc ' + r.anh) + ': ' + r.mo_ta; }).join('\n');
            p0.ly.stale = p0.ly.views.map(function (v) { return v.b; }).some(function (b, i) { return !vs[i] || vs[i].b !== b; });
            save(); if (p0 === P) { loadLyText(); counts(); } EAR.toast('Đã tổng hợp ' + vs.length + ' góc. Bạn sửa lại nếu cần.'); return [];
          });
        });
      }, 'go sm'), T.lyHint, T.lyText), false);
  }
  function loadLyText() { ['ctx', 'plan', 'arr', 'cams'].forEach(function (k) { T['ly_' + k].value = P.ly[k]; }); }

  function specUi() {
    T.spRows.innerHTML = '';
    P.spec.rows.forEach(function (r, i) {
      var g = el('select', { 'aria-label': 'Nhóm' }); Q.SPEC_GROUPS.forEach(function (x) { g.appendChild(el('option', { value: x, text: x })); }); g.value = r.g; g.addEventListener('change', function () { r.g = g.value; save(); });
      var k = el('input', { type: 'text', placeholder: 'Mục (VD: Sàn)', 'aria-label': 'Mục' }); k.value = r.k; k.addEventListener('input', function () { r.k = k.value; save(); });
      var v = el('input', { type: 'text', placeholder: 'Giá trị', 'aria-label': 'Giá trị' }); v.value = r.v; v.addEventListener('input', function () { r.v = v.value; save(); counts(); });
      var on = el('input', { type: 'checkbox', 'aria-label': 'Dùng dòng này' }); on.checked = !r.off; on.addEventListener('change', function () { r.off = !on.checked; row.classList.toggle('off', r.off); save(); counts(); });
      var x = EAR.ibtn('trash', '', { class: 'sm icon', type: 'button', 'aria-label': 'Xoá dòng' }); x.onclick = function () { P.spec.rows.splice(i, 1); specUi(); save(); counts(); };
      var row = el('div', { class: 'sprow' + (r.off ? ' off' : '') }, on, g, x, k, v); T.spRows.appendChild(row);
    });
  }
  function clean(rows) { return arr(rows).map(function (r) { var g = String(r.g || '').trim(); return { g: Q.SPEC_GROUPS.indexOf(g) >= 0 ? g : 'Vật liệu', k: String(r.k || '').trim().slice(0, 80), v: String(r.v || '').trim().slice(0, 300), off: !!r.off }; }).filter(function (r) { return r.k || r.v; }).slice(0, 30); }
  function buildSpec() {
    T.spOn = el('input', { type: 'checkbox', id: 'sp_on' }); T.spOn.addEventListener('change', function () { P.spec.on = T.spOn.checked; save(); counts(); });
    T.spRows = el('div');
    function val(id) { var e = $(id); return e ? e.value : ''; }
    return foldN('Bảng chốt', 'sp', el('div', null, el('label', { class: 'chk', for: 'sp_on' }, T.spOn, el('span', { text: 'Bắt buộc theo ở mọi lần tạo và sửa ảnh' })), T.spRows,
      U.row(btn('Thêm dòng', function () { if (P.spec.rows.length >= 30) { EAR.toast('Tối đa 30 dòng.', 'err'); return; } P.spec.rows.push({ g: 'Vật liệu', k: '', v: '', off: false }); specUi(); save(); }),
        btn('AI tổng hợp bảng chốt', function () {
          var src = [['Mô tả dự án và vật liệu (tab Render)', [val('r_brief'), val('r_mats')].filter(Boolean).join('\n')], ['Ghi chú của nhà thiết kế', [val('r_extra'), val('i_note'), val('k_note')].filter(Boolean).join('\n')],
            ['Phân tích moodboard', [P.mb.light, P.mb.mat, P.mb.look].filter(Boolean).join('\n')], ['Bối cảnh, bố cục', P.ly.on ? [P.ly.ctx, P.ly.plan].filter(Boolean).join('\n') : ''],
            ['Phân tích nhiều góc', [val('m_ctx'), val('m_light'), val('m_mats')].filter(Boolean).join('\n')], ['Bảng vật liệu nội thất', val('i_table')]].filter(function (s) { return s[1].trim(); });
          var cur = clean(P.spec.rows), p0 = P;
          if (!src.length && !cur.length) { EAR.toast('Chưa có gì để tổng hợp: hãy điền mô tả hoặc chạy AI phân tích trước.', 'err'); return; }
          U.exec('AI đang tổng hợp bảng chốt', function (signal) {
            return EAR.genText({ prompt: Q.spec_prompt(src, cur), images: [], json: true, signal: signal }).then(function (h) {
              var rows = clean(h.bang); if (!rows.length) throw new Error('AI không trả về dòng nào.');
              p0.spec.rows = rows; p0.spec.on = true; save(); if (p0 === P) { T.spOn.checked = true; specUi(); counts(); } EAR.toast('Đã lập bảng chốt ' + rows.length + ' dòng và bật bắt buộc.'); return [];
            });
          });
        }, 'go sm'))), false);
  }

  function projUi() {
    T.pj.innerHTML = ''; list.forEach(function (p) { T.pj.appendChild(el('option', { value: p.id, text: p.name })); }); T.pj.value = P.id;
  }
  function askName(title, v) {
    return new Promise(function (res) {
      var i = el('input', { type: 'text', 'aria-label': title }); i.value = v || '';
      var ok = el('button', { class: 'primary', type: 'button', text: 'Lưu' }), no = el('button', { type: 'button', text: 'Huỷ' });
      var d = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('div', { class: 'mbox' }, el('h3', { text: title }), i, el('div', { class: 'mrow', style: 'margin-top:12px' }, no, ok)));
      function done(x) { d.remove(); res(x); }
      ok.onclick = function () { done(i.value.trim() || null); }; no.onclick = function () { done(null); };
      d.addEventListener('keydown', function (e) { if (e.key === 'Enter') ok.onclick(); else if (e.key === 'Escape') done(null); });
      document.body.appendChild(d); i.focus(); i.select();
    });
  }
  function buildProj() {
    T.pj = el('select', { id: 'pj_sel', 'aria-label': 'Dự án' });
    T.pj.addEventListener('change', function () { var id = T.pj.value; if (EAR.run.busy) { T.pj.value = P.id; EAR.toast('Chờ lượt chạy hiện tại xong rồi đổi dự án.', 'err'); return; } flush().then(function () { return open(id); }); });
    var more = EAR.ibtn('dots', '', { class: 'icon', type: 'button', 'aria-label': 'Quản lý dự án', 'aria-haspopup': 'menu' });
    more.onclick = function () {
      EAR.menu(more, [
        { label: 'Dự án mới', fn: function () { if (EAR.run.busy) { EAR.toast('Chờ lượt chạy hiện tại xong.', 'err'); return; } askName('Tên dự án mới', 'Dự án ' + (list.length + 1)).then(function (n) { if (!n) return; flush().then(function () { P = fresh(n); list.push({ id: P.id, name: n }); EAR.store.set('proj', P.id); load(); dirty = true; return flush(); }); }); } },
        { label: 'Đổi tên', fn: function () { askName('Đổi tên dự án', P.name).then(function (n) { if (!n) return; P.name = n; list.forEach(function (x) { if (x.id === P.id) x.name = n; }); projUi(); save(); }); } },
        { label: 'Xoá dự án này', danger: true, fn: function () {
          if (EAR.run.busy) { EAR.toast('Chờ lượt chạy hiện tại xong.', 'err'); return; }
          EAR.ask('Xoá dự án "' + P.name + '" (moodboard, bối cảnh, bảng chốt)? Ảnh kết quả vẫn còn.', 'Xoá').then(function (ok) {
            if (!ok) return; clearTimeout(st); dirty = false; var id = P.id; list = list.filter(function (x) { return x.id !== id; });
            EAR.kv.del('proj_' + id).then(function () { if (list.length) return EAR.kv.set('projects', list).then(function () { return open(list[0].id); }); P = fresh('Dự án 1'); list = [{ id: P.id, name: P.name }]; EAR.store.set('proj', P.id); load(); dirty = true; return flush(); });
          });
        } }
      ]);
    };
    return el('div', { class: 'pjrow' }, el('label', { for: 'pj_sel', text: 'Dự án' }), T.pj, more);
  }
  function load() {
    projUi(); mbSlot.set(P.mb.files, P.mb.names); loadMbText(); modeBtns();
    T.fuOn.checked = P.fu.on; T.fuSrc.value = P.fu.src; T.fuNote.value = P.fu.note; fuSlot.set(P.fu.files, P.fu.names);
    names(fuSlot, T.fuNames, 'Tên món (VD: sofa)', function () { P.fu.names = fuSlot.names.slice(); save(); });
    T.lyOn.checked = P.ly.on; T.lyAuto.checked = P.ly.auto; lyShow(); loadLyText();
    T.spOn.checked = P.spec.on; specUi(); counts();
  }
  EAR.initShared = function () {
    root = el('div', { id: 'shared' }, buildProj(), buildMood(), buildFurn(), buildLayout(), buildSpec());
    load();
    EAR.kv.get('projects').then(function (l) {
      if (Array.isArray(l) && l.length) { list = l; var id = EAR.store.get('proj', l[0].id); return open(l.some(function (x) { return x.id === id; }) ? id : l[0].id); }
      dirty = true; return flush();
    }).catch(function () { /* trinh duyet chan IndexedDB: van dung duoc trong phien */ });
    EAR.kv.get('wm_logo').then(function (b) { EAR.wm.logo = b; if (EAR.wmPreview) EAR.wmPreview(); }).catch(function () {});
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  };
  EAR.placeShared = function (id) {
    if (!root) return;
    var s = document.querySelector('#pane_' + id + ' .shared-slot');
    if (s) { s.appendChild(root); T.fuFold.classList.toggle('hidden', id === 'concept'); }
  };

  // ================================================================ CLAUDE TRO LY + AI MO TA
  EAR.describeScene = function (blob, mats, brief, signal) {
    var pr = Q.describe_prompt({ ctx_files: ['view.jpg'], materials: mats || '', brief: brief || '' }).replace('Dùng công cụ Read để xem ảnh view.jpg trong thư mục hiện tại.', 'Xem ảnh đính kèm.');
    return EAR.genText({ prompt: pr, images: [blob], maxLong: 1280, json: true, signal: signal }).then(function (h) {
      var o = [], ml = arr(h.vat_lieu).map(function (m) { return m.vi_tri + ': ' + m.vat_lieu; });
      if (h.khong_gian) o.push('1. Không gian: ' + h.khong_gian);
      if (h.phong_cach) o.push('2. Phong cách: ' + h.phong_cach);
      if (h.anh_sang) o.push('3. Ánh sáng: ' + h.anh_sang);
      if (h.luu_y) o.push('4. Lưu ý: ' + h.luu_y);
      return { text: o.join('\n'), mats: ml.join('; ') };
    });
  };
  function directorPrompt(o) {
    return ['You are an architectural visualization art director for a furniture / interior designer.',
      'Look at the attached image: it is the source view (viewport screenshot, massing or sketch) that will be rendered.',
      'Existing project context: ' + (o.brief.trim() || 'none') + '.', 'Material names given by the designer: ' + (o.mats.trim() || 'unknown') + '.',
      'Return ONLY one JSON object, no prose, no code fences, in this exact shape:',
      '{"notes":"<max 90 words, English: materials, finishes, light direction and framing visible in the image, to guide the renderer; do not invent objects that are not visible>"}'].join('\n');
  }
  function judgePrompt(n) {
    return ['You are a strict QA reviewer of AI-generated architectural renders.',
      'Image 1 is the source view. Images 2 to ' + (n + 1) + ' are candidate renders of it, numbered 1 to ' + n + ' in the order listed.',
      'Score each candidate from 0 to 10 for "fidelity" (same geometry, camera, proportions; nothing added, missing or warped compared with the source, except changes the designer asked for) and "realism" (photographic quality, materials, light).',
      'Return ONLY one JSON object, no prose, no code fences, in this exact shape:',
      '{"scores":[{"image":1,"fidelity":0,"realism":0,"issues":"<max 20 words, Vietnamese>"}],"best":1,"summary":"<max 30 words, Vietnamese>","fix_prompt":"<max 40 words, English instructions to correct the best candidate flaws, or empty string if it is good>"}'].join('\n');
  }
  function soft(p, what) { return p.catch(function (e) { if (e && e.name === 'AbortError') throw e; EAR.toast('Claude (' + what + ') lỗi: ' + String(e.message).slice(0, 140), 'err'); return null; }); }
  // Render thuong, co the kem Claude phan tich truoc / cham sau / tu sua 1 anh
  EAR.assistRender = function (o) {
    var has = EAR.bridge.claude, pr = o.prompt;
    if ((o.director || o.judge) && !has) EAR.toast('Chưa có Claude CLI trên máy: bỏ qua phần Claude trợ lý.', 'err');
    var p1 = o.director && has ? (EAR.setStatus('Claude đang phân tích cảnh'), soft(EAR.genText({ engine: 'claude', prompt: directorPrompt(o), images: [o.src], maxLong: 1280, json: true, signal: o.signal }), 'phân tích')) : Promise.resolve(null);
    return p1.then(function (h) {
      if (h && h.notes) pr += "\nArt director's scene notes (from analysing the source view): " + String(h.notes).trim();
      return EAR.runJobs(o.jobs(pr, o.count), { signal: o.signal });
    }).then(function (res) {
      var ok = res.filter(function (r) { return r.ok; });
      if (!(o.judge && has && ok.length)) return res;
      EAR.setStatus('Claude đang chấm ảnh');
      return soft(EAR.genText({ engine: 'claude', prompt: judgePrompt(ok.length), images: [o.src].concat(ok.map(function (r) { return r.blob; })), maxLong: 1280, json: true, signal: o.signal }), 'chấm ảnh').then(function (h) {
        if (!h || !Array.isArray(h.scores)) return res;
        h.scores.forEach(function (s) { var r = ok[+s.image - 1]; if (r) { r.fid = +s.fidelity; r.label += ' · hình ' + s.fidelity + ' · thật ' + s.realism; } });
        var b = ok[+h.best - 1]; if (b && ok.length > 1) b.label = '★ ' + b.label;
        if (h.summary) EAR.toast('Claude: ' + h.summary);
        if (!(o.fix && b && b.fid < 7 && String(h.fix_prompt || '').trim())) return res;
        return EAR.runJobs(o.jobs(pr + '\nCorrection: ' + String(h.fix_prompt).trim(), 1, 'Bản sửa'), { signal: o.signal, phase: 'Đang render lại bản sửa lỗi' }).then(function (r2) { return res.concat(r2); });
      });
    });
  };

  // ================================================================ HAN MUC CODEX
  function modelName() { var m = EAR.cfg().codexModel; return { 'gpt-6.2-sol': 'GPT-6.2 Sol', 'gpt-6.3-astra': 'GPT-6.3 Astra', auto: 'model mặc định' }[m] || m; }
  EAR.onQuota = function () {
    var q = EAR.quota, line = $('qline'), box = $('qbox'), use = EAR.cfg().imgEngine === 'codex';
    if (line) {
      line.classList.toggle('hidden', !q || !use);
      if (q && use) {
        var t = 'Codex ' + modelName();
        if (q.hit) t += ': đã hết hạn mức, dùng lại lúc ' + EAR.hm(q.left5 === 0 ? q.reset5 : q.resetw);
        else { if (q.left5 !== undefined) t += ': còn ' + Math.round(q.left5) + '%' + (q.reset5 ? ', làm mới ' + EAR.hm(q.reset5) : ''); if (q.leftw !== undefined) t += ' · tuần còn ' + Math.round(q.leftw) + '%'; if (EAR.run.used) t += ' · lượt này ' + EAR.run.used + '%'; }
        line.textContent = t; line.classList.toggle('low', q.hit || Math.min(q.left5 === undefined ? 100 : q.left5, q.leftw === undefined ? 100 : q.leftw) <= 10);
      }
    }
    if (box) {
      box.innerHTML = '';
      if (!q) { box.appendChild(el('div', { class: 'hint', text: EAR.bridge.old && EAR.bridge.ok ? 'Cần cầu nối bản mới để xem hạn mức.' : 'Chưa có số liệu: chạy Codex một lần sẽ có.' })); return; }
      [['5 giờ', q.left5, q.reset5], ['Tuần', q.leftw, q.resetw]].forEach(function (r) {
        if (r[1] === undefined) return;
        box.appendChild(el('div', { class: 'qrow' }, el('span', { text: r[0] }), el('div', { class: 'qbar' }, el('i', { class: r[1] <= 10 ? 'low' : r[1] <= 30 ? 'mid' : '', style: 'width:' + r[1] + '%' })), el('b', { class: 'num', text: Math.round(r[1]) + '%' + (r[2] ? ' · làm mới ' + EAR.hm(r[2]) : '') })));
      });
      box.appendChild(el('div', { class: 'hint', text: 'Theo lần chạy Codex gần nhất trên máy chạy cầu nối, lúc ' + EAR.hm(q.at) + '.' }));
    }
  };

  // ================================================================ CAI DAT THEM: lich su, watermark
  EAR.moreSettings = function (pane) {
    var hm = el('select', { id: 'st_hist' }); ['60', '150', '300', '600', '1000'].forEach(function (v) { hm.appendChild(el('option', { value: v, text: v + ' ảnh' })); }); hm.value = EAR.store.get('histmax', '300');
    var used = el('div', { class: 'hint' });
    hm.addEventListener('change', function () {
      var n = +hm.value, over = EAR.items.length - n;
      (over > 0 ? EAR.ask('Giảm xuống ' + n + ' ảnh sẽ xoá ' + over + ' ảnh cũ nhất. Tiếp tục?', 'Xoá bớt') : Promise.resolve(true)).then(function (ok) { if (!ok) { hm.value = EAR.store.get('histmax', '300'); return; } EAR.store.set('histmax', hm.value); EAR.loadHistory(); });
    });
    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) { used.textContent = 'Đang dùng khoảng ' + Math.round((e.usage || 0) / 1048576) + ' MB trong trình duyệt này. Xoá dữ liệu trình duyệt sẽ mất ảnh, nên lưu ảnh quan trọng ra máy.'; }).catch(function () {});
    pane.appendChild(U.section('Lịch sử ảnh', el('div', null, U.field('Số ảnh giữ lại', hm), used)));

    var G = EAR.store.get, file = el('input', { type: 'file', accept: 'image/*', class: 'hidden' }), pv = el('canvas', { class: 'wmpv', width: 640, height: 360 });
    function s(k, node, ev) { node.addEventListener(ev || 'change', function () { EAR.store.set(k, node.type === 'checkbox' ? (node.checked ? '1' : '0') : node.value); draw(); }); return node; }
    var on = s('wm_on', el('input', { type: 'checkbox', id: 'wm_on' })), mono = s('wm_mono', el('input', { type: 'checkbox', id: 'wm_mono' })); on.checked = G('wm_on', '0') === '1'; mono.checked = G('wm_mono', '0') === '1';
    var pos = s('wm_pos', el('select', { id: 'wm_pos' })); [['br', 'Dưới phải'], ['bc', 'Dưới giữa'], ['bl', 'Dưới trái'], ['mr', 'Giữa phải'], ['mc', 'Chính giữa'], ['ml', 'Giữa trái'], ['tr', 'Trên phải'], ['tc', 'Trên giữa'], ['tl', 'Trên trái']].forEach(function (p) { pos.appendChild(el('option', { value: p[0], text: p[1] })); }); pos.value = G('wm_pos', 'br');
    function range(k, a, b, d) { var r = s(k, el('input', { type: 'range', id: k, min: a, max: b }), 'input'); r.value = G(k, d); return r; }
    var op = range('wm_op', 5, 100, '80'), sz = range('wm_size', 3, 60, '15'), col = s('wm_color', el('input', { type: 'color', id: 'wm_color', 'aria-label': 'Màu logo' }), 'input'); col.value = G('wm_color', '#808080');
    var bg = el('input', { type: 'checkbox', id: 'wm_bgc' }); bg.checked = true;
    file.addEventListener('change', function () {
      var f = file.files[0]; file.value = ''; if (!f) return;
      EAR.bitmap(f).then(function (b) { return EAR.cutBg(b, bg.checked, 1200); }).then(function (o) { EAR.wm.logo = o; return EAR.kv.set('wm_logo', o); }).then(function () { if (!on.checked) { on.checked = true; EAR.store.set('wm_on', '1'); } draw(); EAR.toast('Đã lưu logo và bật watermark.'); }).catch(function (e) { EAR.toast('Không đọc được logo: ' + e.message, 'err'); });
    });
    function draw() {
      var c = document.createElement('canvas'); c.width = 640; c.height = 360; var g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 640, 360); l.addColorStop(0, '#e9e4da'); l.addColorStop(1, '#8f8a80'); g.fillStyle = l; g.fillRect(0, 0, 640, 360);
      var x = pv.getContext('2d'), it = EAR.items[0];
      (it ? EAR.bitmap(it.blob).then(function (b) { var k = Math.max(640 / b.width, 360 / b.height); g.drawImage(b, (640 - b.width * k) / 2, (360 - b.height * k) / 2, b.width * k, b.height * k); }) : Promise.resolve()).then(function () { return EAR.canvasToBlob(c); }).then(function (b) { return EAR.stamp(b, true); }).then(EAR.bitmap).then(function (b) { x.drawImage(b, 0, 0, 640, 360); }).catch(function () {});
    }
    EAR.wmPreview = draw;
    pane.appendChild(U.section('Watermark (đóng dấu logo)', el('div', null,
      el('label', { class: 'chk', for: 'wm_on' }, on, el('span', { text: 'Đóng dấu logo khi lưu ảnh' })), el('div', { class: 'hint', text: 'Ảnh trong web giữ sạch để AI sửa tiếp không dính logo.' }),
      U.row(btn('Chọn ảnh logo', function () { file.click(); }), btn('Xoá logo', function () { EAR.wm.logo = null; EAR.kv.del('wm_logo'); draw(); })), file,
      el('label', { class: 'chk', for: 'wm_bgc' }, bg, el('span', { text: 'Tự tách nền một màu khi chọn logo' })),
      el('div', { class: 'grid2' }, U.field('Vị trí', pos), U.field('Độ đậm', op), U.field('Cỡ logo', sz)),
      el('label', { class: 'chk', for: 'wm_mono' }, mono, el('span', { text: 'Chuyển logo sang một màu' })), U.field('Màu logo', col), pv)));
    draw();
  };
  // Tach nen mot mau tu vien anh vao (giu mau giong nen nam ben trong). Tra ve PNG.
  EAR.cutBg = function (bm, cut, max, tol) {
    var k = Math.min(1, (max || 2048) / Math.max(bm.width, bm.height)), c = document.createElement('canvas'), W = c.width = Math.round(bm.width * k), H = c.height = Math.round(bm.height * k), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(bm, 0, 0, W, H);
    if (cut) {
      var im = g.getImageData(0, 0, W, H), D = im.data, a0 = false, i, n = W * H;
      for (i = 3; i < D.length; i += 4) if (D[i] < 250) { a0 = true; break; }
      if (!a0) {
        var cr = [0, W - 1, (H - 1) * W, n - 1].map(function (p) { return [D[p * 4], D[p * 4 + 1], D[p * 4 + 2]]; }), ref = cr[0], seen = new Uint8Array(n), stack = new Int32Array(n), sp = 0; tol = tol || 40;
        var near = function (p) { return Math.abs(D[p * 4] - ref[0]) + Math.abs(D[p * 4 + 1] - ref[1]) + Math.abs(D[p * 4 + 2] - ref[2]) <= tol; }, put = function (p) { if (!seen[p] && near(p)) { seen[p] = 1; stack[sp++] = p; } };
        cr.forEach(function (q) { ref = q; for (i = 0; i < W; i++) { put(i); put((H - 1) * W + i); } for (i = 0; i < H; i++) { put(i * W); put(i * W + W - 1); }
          while (sp) { var p = stack[--sp], x = p % W; if (x) put(p - 1); if (x < W - 1) put(p + 1); if (p >= W) put(p - W); if (p < n - W) put(p + W); } });
        for (i = 0; i < n; i++) if (seen[i]) D[i * 4 + 3] = 0;
        g.putImageData(im, 0, 0);
      }
    }
    return EAR.canvasToBlob(c, 'image/png');
  };
})();
