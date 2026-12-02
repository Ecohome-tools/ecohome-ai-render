/* Ecohome AI Render Web - loi: tien ich, anh, cau noi Codex/Claude, hang doi, lich su, viewer, chup man hinh */
(function () {
  'use strict';
  var EAR = window.EAR = { version: '1.0.0' };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  EAR.$ = $; EAR.$$ = $$;

  EAR.el = function (tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined) continue;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return e;
  };
  var el = EAR.el;

  EAR.store = {
    get: function (k, d) { try { var v = localStorage.getItem('ear_' + k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ear_' + k, v); } catch (e) { /* bo qua */ } }
  };

  EAR.toast = function (msg, kind) {
    var box = $('#toasts');
    if (!box) return;
    var t = el('div', { class: 'toast ' + (kind || ''), text: msg });
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, kind === 'err' ? 9000 : 3500);
  };

  // ---------------------------------------------------------------- ti le anh
  EAR.ASPECTS = [
    ['auto', 'Theo ảnh gốc'], ['16:9', '16:9 (ngang)'], ['3:2', '3:2'], ['4:3', '4:3'], ['5:4', '5:4'], ['1:1', '1:1 (vuông)'],
    ['4:5', '4:5'], ['3:4', '3:4 (dọc)'], ['2:3', '2:3'], ['9:16', '9:16 (dọc)'], ['21:9', '21:9 (siêu rộng)']
  ];
  EAR.nearestRatio = function (w, h) {
    var best = null, bd = 1e9, r = w / h;
    EAR.ASPECTS.forEach(function (a) {
      if (a[0] === 'auto') return;
      var p = a[0].split(':'), d = Math.abs(Math.log((p[0] / p[1]) / r));
      if (d < bd) { bd = d; best = a[0]; }
    });
    return best;
  };
  // value: 'auto' | '16:9'...; firstBlob: anh dau vao de suy ra ti le khi 'auto'
  EAR.aspectInfo = function (value, size) {
    var v = value;
    if (!v || v === 'auto') {
      if (!size) return { api: null, w: 0, h: 0, exact: null };
      return { api: EAR.nearestRatio(size.w, size.h), w: size.w, h: size.h, exact: size.w / size.h, auto: true };
    }
    var p = v.split(':');
    return { api: v, w: +p[0], h: +p[1], exact: p[0] / p[1] };
  };
  EAR.aspectSelect = function (id) {
    var s = el('select', { id: id });
    EAR.ASPECTS.forEach(function (a) { s.appendChild(el('option', { value: a[0], text: a[1] })); });
    s.value = EAR.store.get('aspect', 'auto');
    s.addEventListener('change', function () { EAR.store.set('aspect', s.value); EAR.$$('.aspect-mirror').forEach(function (o) { if (o !== s) o.value = s.value; }); });
    s.className = 'aspect-mirror';
    return s;
  };

  // ---------------------------------------------------------------- anh
  EAR.bitmap = function (blob) {
    if (window.createImageBitmap) return createImageBitmap(blob);
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(blob), im = new Image();
      im.onload = function () { URL.revokeObjectURL(u); res(im); };
      im.onerror = function () { rej(new Error('Không đọc được ảnh.')); };
      im.src = u;
    });
  };
  EAR.size = function (blob) {
    return EAR.bitmap(blob).then(function (b) { var s = { w: b.width || b.naturalWidth, h: b.height || b.naturalHeight }; if (b.close) b.close(); return s; });
  };
  EAR.canvasToBlob = function (c, type, q) {
    return new Promise(function (res, rej) {
      c.toBlob(function (b) { b ? res(b) : rej(new Error('Không xuất được ảnh (có thể quá lớn).')); }, type || 'image/jpeg', q === undefined ? 0.95 : q);
    });
  };
  EAR.blobB64 = function (blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1]); };
      r.onerror = function () { rej(new Error('Không đọc được dữ liệu ảnh.')); };
      r.readAsDataURL(blob);
    });
  };
  // Thu nho de gui (giu ti le), tra ve {mime, data}
  EAR.prepare = function (blob, maxLong) {
    maxLong = maxLong || 2048;
    return EAR.bitmap(blob).then(function (bm) {
      var w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight, s = Math.min(1, maxLong / Math.max(w, h));
      var tw = Math.round(w * s), th = Math.round(h * s);
      var c = document.createElement('canvas'); c.width = tw; c.height = th;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, tw, th);
      g.imageSmoothingQuality = 'high'; g.drawImage(bm, 0, 0, tw, th);
      if (bm.close) bm.close();
      return EAR.canvasToBlob(c, 'image/jpeg', 0.92);
    }).then(function (b) { return EAR.blobB64(b).then(function (d) { return { mime: 'image/jpeg', data: d }; }); });
  };
  // Cat giua cho dung ti le (khong keo gian)
  EAR.fitAspect = function (blob, ratio) {
    if (!ratio) return Promise.resolve(blob);
    return EAR.bitmap(blob).then(function (bm) {
      var w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight, r = w / h;
      if (Math.abs(r / ratio - 1) < 0.012) { if (bm.close) bm.close(); return blob; }
      var cw = w, ch = h;
      if (r > ratio) cw = Math.round(h * ratio); else ch = Math.round(w / ratio);
      var c = document.createElement('canvas'); c.width = cw; c.height = ch;
      c.getContext('2d').drawImage(bm, Math.round((w - cw) / 2), Math.round((h - ch) / 2), cw, ch, 0, 0, cw, ch);
      if (bm.close) bm.close();
      return EAR.canvasToBlob(c, 'image/jpeg', 0.95);
    });
  };
  EAR.download = function (blob, name) {
    var u = URL.createObjectURL(blob), a = el('a', { href: u, download: name });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
  };

  // ---------------------------------------------------------------- cau noi (Codex / Claude CLI, dung han muc goi dang ky)
  EAR.cfg = function () {
    return {
      url: (EAR.store.get('bridge', 'http://127.0.0.1:7788') || '').trim().replace(/\/+$/, ''),
      effort: EAR.store.get('effort', 'medium'),
      textEngine: EAR.store.get('textengine', 'auto')
    };
  };
  EAR.bridge = { ok: false, codex: false, claude: false };
  EAR.ping = function () {
    return fetch(EAR.cfg().url + '/ping', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      EAR.bridge = { ok: !!j.ok, codex: !!j.codex, claude: !!j.claude };
      return EAR.bridge;
    }).catch(function () { EAR.bridge = { ok: false, codex: false, claude: false }; return EAR.bridge; });
  };
  function bpost(path, body, signal) {
    return fetch(EAR.cfg().url + path, { method: 'POST', signal: signal, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) })
      .catch(function (e) {
        if (e && e.name === 'AbortError') throw e;
        throw new Error('Không nối được cầu nối trên máy bạn. Hãy chạy file start-bridge.bat (xem hướng dẫn ở mục Cài đặt).');
      })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = JSON.parse(t); } catch (e) { /* khong phai JSON */ }
          if (!r.ok) throw new Error((j && j.error) || ('Cầu nối lỗi ' + r.status));
          return j;
        });
      });
  }
  function parts(images, maxLong) {
    return Promise.all((images || []).map(function (b) { return EAR.prepare(b, maxLong || 1792); })).then(function (l) { return l.map(function (p) { return p.data; }); });
  }
  function b64Blob(d) {
    var bin = atob(d.data), arr = new Uint8Array(bin.length);
    for (var k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
    return new Blob([arr], { type: d.mime || 'image/png' });
  }
  // Tao anh bang Codex (goi ChatGPT): tra ve Blob
  EAR.genImage = function (o) {
    return parts(o.images).then(function (ims) {
      return bpost('/image', { prompt: o.prompt, images: ims, aspect: o.aspect || null, effort: EAR.cfg().effort }, o.signal);
    }).then(b64Blob);
  };
  // Van ban (co the kem anh), json=true -> parse JSON
  EAR.genText = function (o) {
    return parts(o.images, 1536).then(function (ims) {
      return bpost('/text', { prompt: o.prompt, images: ims, json: !!o.json, engine: o.engine || EAR.cfg().textEngine }, o.signal);
    }).then(function (r) {
      if (!o.json) return r.text;
      var h = EAR.parseJson(r.text);
      if (!h) throw new Error('AI không trả về JSON đúng dạng: ' + String(r.text).slice(-160));
      return h;
    });
  };
  EAR.parseJson = function (t) {
    t = String(t || '').replace(/^```(?:json)?/i, '').replace(/```\s*$/, '').trim();
    try { return JSON.parse(t); } catch (e) { /* thu cat */ }
    var a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e2) { /* het */ } }
    return null;
  };

  // ---------------------------------------------------------------- chay nhieu job
  EAR.run = { ctl: null, busy: false };
  function setStatus(msg, pct) {
    var s = $('#runstatus'), bar = $('#runbar'), box = $('#runbox');
    if (!box) return;
    box.classList.toggle('hidden', !msg);
    if (s) s.textContent = msg || '';
    if (bar) bar.style.width = (pct || 0) + '%';
  }
  EAR.setStatus = setStatus;
  EAR.cancel = function () { if (EAR.run.ctl) EAR.run.ctl.abort(); };
  EAR.begin = function (phase) {
    if (EAR.run.busy) { EAR.toast('Đang có một lượt chạy, hãy chờ hoặc bấm Dừng.', 'err'); return null; }
    EAR.run.busy = true; EAR.run.ctl = new AbortController();
    EAR.run.t0 = Date.now(); EAR.run.phase = phase || 'Đang chạy…';
    setStatus(EAR.run.phase, 2);
    EAR.$$('button.go').forEach(function (b) { b.disabled = true; });
    return EAR.run.ctl.signal;
  };
  EAR.end = function () {
    EAR.run.busy = false; EAR.run.ctl = null;
    setStatus('', 0);
    EAR.$$('button.go').forEach(function (b) { b.disabled = false; });
  };
  // jobs: [{prompt, images:[Blob], label, aspect, model, size, fit}] -> [{ok, blob, error, label, prompt}]
  EAR.runJobs = function (jobs, o) {
    o = o || {};
    var signal = o.signal, conc = o.concurrency || 2, done = 0, results = new Array(jobs.length), next = 0;
    return new Promise(function (resolve) {
      function tick() {
        var pct = 5 + 90 * done / jobs.length;
        setStatus((o.phase || EAR.run.phase) + ' (' + done + '/' + jobs.length + ')', pct);
      }
      tick();
      function worker() {
        if (signal && signal.aborted) return Promise.resolve();
        var i = next++;
        if (i >= jobs.length) return Promise.resolve();
        var j = jobs[i];
        return EAR.genImage({ prompt: j.prompt, images: j.images, aspect: j.aspect, signal: signal })
          .then(function (blob) { return j.fit ? EAR.fitAspect(blob, j.fit) : blob; })
          .then(function (blob) { results[i] = { ok: true, blob: blob, label: j.label, prompt: j.prompt }; })
          .catch(function (e) {
            results[i] = { ok: false, error: (e && e.name === 'AbortError') ? 'Đã dừng.' : (e && e.message) || String(e), label: j.label, prompt: j.prompt };
          })
          .then(function () { done++; tick(); return worker(); });
      }
      var ws = []; for (var k = 0; k < Math.min(conc, jobs.length); k++) ws.push(worker());
      Promise.all(ws).then(function () { resolve(results); });
    });
  };
  // Ti le cho 1 lan chay: tra {api, fit}
  EAR.aspectFor = function (value, firstImage) {
    if (!value || value === 'auto') {
      return firstImage ? EAR.size(firstImage).then(function (s) { var i = EAR.aspectInfo('auto', s); return { api: i.api, fit: i.exact }; }) : Promise.resolve({ api: null, fit: null });
    }
    var i = EAR.aspectInfo(value);
    return Promise.resolve({ api: i.api, fit: i.exact });
  };
  EAR.QUALITY_HINT = 'Pay extreme attention to material realism, fine details, clean edges and accurate lighting.';

  // ---------------------------------------------------------------- lich su (IndexedDB)
  var DBN = 'ear_web', STORE = 'results', MAXH = 60;
  function db() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DBN, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE, { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(STORE, mode), s = t.objectStore(STORE), out = fn(s);
        t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  EAR.hist = {
    add: function (e) { return tx('readwrite', function (s) { return s.put(e); }); },
    all: function () { return tx('readonly', function (s) { return s.getAll(); }); },
    del: function (id) { return tx('readwrite', function (s) { return s.delete(id); }); },
    patch: function (id, p) {
      return db().then(function (d) {
        return new Promise(function (res) {
          var t = d.transaction(STORE, 'readwrite'), s = t.objectStore(STORE), g = s.get(id);
          g.onsuccess = function () { if (g.result) { Object.keys(p).forEach(function (k) { g.result[k] = p[k]; }); s.put(g.result); } };
          t.oncomplete = function () { res(); };
        });
      });
    }
  };

  // ---------------------------------------------------------------- thu vien ket qua
  EAR.items = [];    // moi nhat truoc
  EAR.pins = function () { return EAR.items.filter(function (x) { return x.pin; }).slice(0, 4); };
  EAR.actions = [];  // {label, fn(item)}
  function url(it) { if (!it._url) it._url = URL.createObjectURL(it.blob); return it._url; }
  EAR.itemUrl = url;
  EAR.loadHistory = function () {
    return EAR.hist.all().then(function (all) {
      all.sort(function (a, b) { return b.ts - a.ts; });
      EAR.items = all.slice(0, MAXH);
      all.slice(MAXH).forEach(function (x) { EAR.hist.del(x.id); });
      renderGallery();
    }).catch(function () { renderGallery(); });
  };
  EAR.addResults = function (results) {
    var added = [];
    results.forEach(function (r, i) {
      if (!r.ok) return;
      var it = { id: Date.now().toString(36) + '_' + i + Math.random().toString(36).slice(2, 5), ts: Date.now() + i, blob: r.blob, label: r.label || '', prompt: r.prompt || '', pin: false };
      added.push(it);
    });
    added.reverse().forEach(function (it) { EAR.items.unshift(it); EAR.hist.add({ id: it.id, ts: it.ts, blob: it.blob, label: it.label, prompt: it.prompt, pin: false }); });
    while (EAR.items.length > MAXH) { var o = EAR.items.pop(); EAR.hist.del(o.id); if (o._url) URL.revokeObjectURL(o._url); }
    renderGallery();
    var errs = results.filter(function (r) { return !r.ok; });
    errs.forEach(function (r) { if (r.error !== 'Đã dừng.') EAR.toast((r.label ? r.label + ': ' : '') + r.error, 'err'); });
    return added;
  };
  function renderGallery() {
    var g = $('#gallery'); if (!g) return;
    g.innerHTML = '';
    $('#gcount').textContent = EAR.items.length ? '(' + EAR.items.length + ')' : '';
    if (!EAR.items.length) { g.appendChild(el('div', { class: 'hint', text: 'Chưa có ảnh nào. Kết quả render sẽ hiện ở đây và được lưu trong trình duyệt.' })); return; }
    EAR.items.forEach(function (it, idx) {
      var card = el('div', { class: 'card' + (it.pin ? ' pinned' : '') });
      var im = el('img', { src: url(it), alt: it.label, onclick: function () { EAR.viewer(EAR.items, idx); } });
      card.appendChild(im);
      if (it.label) card.appendChild(el('div', { class: 'lab', text: it.label }));
      var bs = el('div', { class: 'cbtns' });
      bs.appendChild(el('button', { text: 'Xem', onclick: function () { EAR.viewer(EAR.items, idx); } }));
      bs.appendChild(el('button', { text: it.pin ? 'Bỏ chốt' : 'Chốt', title: 'Chốt làm ảnh chuẩn để các lần render sau bám theo', onclick: function () {
        if (!it.pin && EAR.pins().length >= 4) { EAR.toast('Tối đa 4 ảnh chuẩn.', 'err'); return; }
        it.pin = !it.pin; EAR.hist.patch(it.id, { pin: it.pin }); renderGallery(); if (EAR.onPinsChange) EAR.onPinsChange();
      } }));
      bs.appendChild(el('button', { text: 'Lưu', onclick: function () { EAR.download(it.blob, 'ecohome_' + it.id + '.jpg'); } }));
      bs.appendChild(el('button', { text: 'Xoá', onclick: function () {
        EAR.hist.del(it.id); EAR.items.splice(EAR.items.indexOf(it), 1); renderGallery(); if (EAR.onPinsChange) EAR.onPinsChange();
      } }));
      card.appendChild(bs);
      var as = el('div', { class: 'cbtns act' });
      EAR.actions.forEach(function (a) { as.appendChild(el('button', { text: a.label, onclick: function () { a.fn(it); } })); });
      card.appendChild(as);
      g.appendChild(card);
    });
  }
  EAR.renderGallery = renderGallery;

  // ---------------------------------------------------------------- cua so xem anh (zoom, pan, chuyen anh)
  EAR.viewer = function (list, start) {
    var idx = start, scale = 1, tx0 = 0, ty0 = 0, drag = null;
    var img = el('img', { class: 'vimg', draggable: 'false' });
    var info = el('div', { class: 'vinfo' });
    var stage = el('div', { class: 'vstage' }, img);
    var root = el('div', { class: 'viewer' });
    function apply() { img.style.transform = 'translate(' + tx0 + 'px,' + ty0 + 'px) scale(' + scale + ')'; zl.textContent = Math.round(scale * 100) + '%'; }
    function fit() { scale = 1; tx0 = 0; ty0 = 0; apply(); }
    function show(i) {
      idx = (i + list.length) % list.length;
      img.src = url(list[idx]); fit();
      var l = list[idx];
      info.textContent = (idx + 1) + ' / ' + list.length + (l.label ? '  ·  ' + l.label : '');
      img.onload = function () { info.textContent += '  ·  ' + img.naturalWidth + ' x ' + img.naturalHeight + ' px'; };
    }
    function zoomAt(f, cx, cy) {
      var r = stage.getBoundingClientRect(), px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2;
      var ns = Math.max(0.1, Math.min(16, scale * f)), k = ns / scale;
      tx0 = px - (px - tx0) * k; ty0 = py - (py - ty0) * k; scale = ns; apply();
    }
    function close() { document.removeEventListener('keydown', key, true); if (root.parentNode) root.parentNode.removeChild(root); }
    function key(e) {
      if (e.key === 'Escape') { close(); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { show(idx + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { show(idx - 1); e.preventDefault(); }
      else if (e.key === '+' || e.key === '=') { var r = stage.getBoundingClientRect(); zoomAt(1.25, r.left + r.width / 2, r.top + r.height / 2); }
      else if (e.key === '-') { var r2 = stage.getBoundingClientRect(); zoomAt(0.8, r2.left + r2.width / 2, r2.top + r2.height / 2); }
      else if (e.key === '0') { fit(); }
      else if (e.key === '1') { scale = 1 / (img.clientWidth ? img.clientWidth / img.naturalWidth : 1); tx0 = 0; ty0 = 0; apply(); }
    }
    var zl = el('span', { class: 'vzoom', text: '100%' });
    var bar = el('div', { class: 'vbar' },
      el('button', { text: '‹ Trước', onclick: function () { show(idx - 1); } }),
      el('button', { text: 'Sau ›', onclick: function () { show(idx + 1); } }),
      el('button', { text: '−', onclick: function () { var r = stage.getBoundingClientRect(); zoomAt(0.8, r.left + r.width / 2, r.top + r.height / 2); } }),
      zl,
      el('button', { text: '+', onclick: function () { var r = stage.getBoundingClientRect(); zoomAt(1.25, r.left + r.width / 2, r.top + r.height / 2); } }),
      el('button', { text: 'Vừa khung', onclick: fit }),
      el('button', { text: '100%', onclick: function () { scale = img.naturalWidth ? img.naturalWidth / img.clientWidth * (img.clientWidth / img.naturalWidth) : 1; var k = img.clientWidth ? img.naturalWidth / img.clientWidth : 1; scale = k; tx0 = 0; ty0 = 0; apply(); } }),
      el('button', { text: 'Lưu', onclick: function () { EAR.download(list[idx].blob, 'ecohome_' + list[idx].id + '.jpg'); } }),
      el('button', { text: 'Đóng ✕', onclick: close }));
    stage.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
    stage.addEventListener('mousedown', function (e) { drag = { x: e.clientX, y: e.clientY, tx: tx0, ty: ty0 }; stage.classList.add('grab'); });
    window.addEventListener('mousemove', function mv(e) {
      if (!root.parentNode) { window.removeEventListener('mousemove', mv); return; }
      if (drag) { tx0 = drag.tx + e.clientX - drag.x; ty0 = drag.ty + e.clientY - drag.y; apply(); }
    });
    window.addEventListener('mouseup', function () { drag = null; stage.classList.remove('grab'); });
    stage.addEventListener('dblclick', function (e) { if (scale > 1.05 || scale < 0.95) fit(); else zoomAt(2.5, e.clientX, e.clientY); });
    // cham: keo 1 ngon, zoom 2 ngon
    var tch = null;
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) tch = { x: e.touches[0].clientX, y: e.touches[0].clientY, tx: tx0, ty: ty0 };
      else if (e.touches.length === 2) tch = { d: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY), s: scale };
    }, { passive: true });
    stage.addEventListener('touchmove', function (e) {
      if (!tch) return; e.preventDefault();
      if (e.touches.length === 1 && tch.x !== undefined) { tx0 = tch.tx + e.touches[0].clientX - tch.x; ty0 = tch.ty + e.touches[0].clientY - tch.y; apply(); }
      else if (e.touches.length === 2 && tch.d) {
        var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        scale = Math.max(0.1, Math.min(16, tch.s * d / tch.d)); apply();
      }
    }, { passive: false });
    root.appendChild(el('div', { class: 'vtop' }, info, bar));
    root.appendChild(stage);
    root.appendChild(el('button', { class: 'vnav l', text: '‹', onclick: function () { show(idx - 1); } }));
    root.appendChild(el('button', { class: 'vnav r', text: '›', onclick: function () { show(idx + 1); } }));
    var strip = el('div', { class: 'vstrip' });
    list.forEach(function (it, i) { strip.appendChild(el('img', { src: url(it), onclick: function () { show(i); } })); });
    root.appendChild(strip);
    document.body.appendChild(root);
    document.addEventListener('keydown', key, true);
    show(start);
  };

  // ---------------------------------------------------------------- o nhap anh (chon / keo tha / dan / chup man hinh)
  EAR.slots = [];
  EAR.activeSlot = null;
  // opts: {label, hint, multi:false, max}
  EAR.slot = function (opts) {
    opts = opts || {};
    var self = { blobs: [], names: [], onchange: null };
    var root = el('div', { class: 'slot' });
    var thumbs = el('div', { class: 'sthumbs' });
    var file = el('input', { type: 'file', accept: 'image/*', multiple: opts.max > 1 ? 'multiple' : null, class: 'hidden' });
    var max = opts.max || 1;
    function render() {
      thumbs.innerHTML = '';
      self.blobs.forEach(function (b, i) {
        var w = el('div', { class: 'sth' });
        var im = el('img', { src: URL.createObjectURL(b), onclick: function () { EAR.viewer(self.blobs.map(function (x, k) { return { blob: x, id: 'in' + k, label: self.names[k] || '' }; }), i); } });
        w.appendChild(im);
        w.appendChild(el('button', { class: 'x', text: '×', title: 'Bỏ ảnh', onclick: function () { self.blobs.splice(i, 1); self.names.splice(i, 1); render(); if (self.onchange) self.onchange(); } }));
        thumbs.appendChild(w);
      });
      if (!self.blobs.length) thumbs.appendChild(el('div', { class: 'hint', text: opts.hint || 'Chưa có ảnh. Chọn, kéo thả, dán (Ctrl+V) hoặc chụp màn hình.' }));
    }
    self.add = function (blob, name) {
      if (!blob) return;
      if (max === 1) { self.blobs = [blob]; self.names = [name || '']; }
      else { if (self.blobs.length >= max) { EAR.toast('Tối đa ' + max + ' ảnh.', 'err'); return; } self.blobs.push(blob); self.names.push(name || ''); }
      render(); if (self.onchange) self.onchange();
    };
    self.clear = function () { self.blobs = []; self.names = []; render(); if (self.onchange) self.onchange(); };
    self.first = function () { return self.blobs[0] || null; };
    file.addEventListener('change', function () {
      Array.prototype.forEach.call(file.files, function (f) { self.add(f, f.name); });
      file.value = '';
    });
    var bar = el('div', { class: 'row' },
      el('button', { text: opts.label || 'Chọn ảnh', onclick: function () { EAR.activeSlot = self; file.click(); } }),
      el('button', { text: 'Chụp màn hình', title: 'Chọn cửa sổ hoặc màn hình rồi kéo khung vùng cần lấy', onclick: function () { EAR.activeSlot = self; EAR.capture().then(function (b) { if (b) self.add(b, 'chup_man_hinh.jpg'); }); } }),
      el('button', { text: 'Dán', title: 'Dán ảnh từ clipboard (hoặc nhấn Ctrl+V)', onclick: function () { EAR.activeSlot = self; EAR.pasteFromClipboard(self); } }),
      el('button', { text: 'Xoá hết', onclick: function () { self.clear(); } }));
    root.appendChild(bar); root.appendChild(thumbs); root.appendChild(file);
    ['dragenter', 'dragover'].forEach(function (ev) { root.addEventListener(ev, function (e) { e.preventDefault(); root.classList.add('drop'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { root.addEventListener(ev, function (e) { e.preventDefault(); root.classList.remove('drop'); }); });
    root.addEventListener('drop', function (e) {
      Array.prototype.forEach.call(e.dataTransfer.files || [], function (f) { if (/^image\//.test(f.type)) self.add(f, f.name); });
    });
    root.addEventListener('mouseenter', function () { EAR.activeSlot = self; });
    root.addEventListener('focusin', function () { EAR.activeSlot = self; });
    self.root = root;
    render();
    EAR.slots.push(self);
    return self;
  };
  EAR.pasteFromClipboard = function (slot) {
    if (!navigator.clipboard || !navigator.clipboard.read) { EAR.toast('Trình duyệt không cho đọc clipboard, hãy nhấn Ctrl+V.', 'err'); return; }
    navigator.clipboard.read().then(function (items) {
      var done = false;
      return Promise.all(items.map(function (it) {
        var t = it.types.filter(function (x) { return /^image\//.test(x); })[0];
        if (!t) return null;
        return it.getType(t).then(function (b) { slot.add(b, 'clipboard.png'); done = true; });
      })).then(function () { if (!done) EAR.toast('Clipboard không có ảnh.', 'err'); });
    }).catch(function () { EAR.toast('Không đọc được clipboard, hãy nhấn Ctrl+V.', 'err'); });
  };
  document.addEventListener('paste', function (e) {
    var tgt = e.target && e.target.tagName;
    if (tgt === 'TEXTAREA' || tgt === 'INPUT') { var any = Array.prototype.some.call((e.clipboardData && e.clipboardData.items) || [], function (i) { return /^image\//.test(i.type); }); if (!any) return; }
    var s = EAR.activeSlot; if (!s) return;
    Array.prototype.forEach.call((e.clipboardData && e.clipboardData.items) || [], function (it) {
      if (/^image\//.test(it.type)) { var f = it.getAsFile(); if (f) s.add(f, 'clipboard.png'); }
    });
  });

  // ---------------------------------------------------------------- chup man hinh kieu Zalo
  EAR.capture = function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      EAR.toast('Trình duyệt này không hỗ trợ chụp màn hình. Hãy dùng Chrome hoặc Edge trên máy tính.', 'err');
      return Promise.resolve(null);
    }
    return navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }).then(function (stream) {
      var v = document.createElement('video'); v.srcObject = stream; v.muted = true;
      return v.play().then(function () { return new Promise(function (r) { setTimeout(r, 450); }); }).then(function () {
        var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
        c.getContext('2d').drawImage(v, 0, 0);
        stream.getTracks().forEach(function (t) { t.stop(); });
        return c;
      });
    }).then(function (full) { return regionPicker(full); }).catch(function (e) {
      if (e && e.name !== 'NotAllowedError' && e.name !== 'AbortError') EAR.toast('Không chụp được: ' + (e.message || e), 'err');
      return null;
    });
  };
  function regionPicker(full) {
    return new Promise(function (resolve) {
      var root = el('div', { class: 'capture' });
      var cv = el('canvas', { class: 'capcv' });
      var help = el('div', { class: 'caphelp', text: 'Kéo chuột để chọn vùng cần lấy. Enter hoặc nhấp đúp để xác nhận, Esc để huỷ.' });
      var bar = el('div', { class: 'capbar' });
      var sel = null, drag = null;
      var maxW = window.innerWidth, maxH = window.innerHeight - 56;
      var s = Math.min(maxW / full.width, maxH / full.height, 1);
      cv.width = Math.round(full.width * s); cv.height = Math.round(full.height * s);
      var g = cv.getContext('2d');
      function draw() {
        g.drawImage(full, 0, 0, cv.width, cv.height);
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, cv.width, cv.height);
        if (sel && sel.w > 2 && sel.h > 2) {
          g.drawImage(full, sel.x / s, sel.y / s, sel.w / s, sel.h / s, sel.x, sel.y, sel.w, sel.h);
          g.strokeStyle = '#00a3ff'; g.lineWidth = 2; g.strokeRect(sel.x, sel.y, sel.w, sel.h);
          g.fillStyle = '#00a3ff'; g.font = '12px sans-serif';
          g.fillText(Math.round(sel.w / s) + ' x ' + Math.round(sel.h / s), sel.x + 4, Math.max(12, sel.y - 5));
        }
      }
      function pos(e) { var r = cv.getBoundingClientRect(); return { x: Math.max(0, Math.min(cv.width, e.clientX - r.left)), y: Math.max(0, Math.min(cv.height, e.clientY - r.top)) }; }
      cv.addEventListener('mousedown', function (e) { var p = pos(e); drag = p; sel = { x: p.x, y: p.y, w: 0, h: 0 }; });
      window.addEventListener('mousemove', mm);
      window.addEventListener('mouseup', mu);
      function mm(e) { if (!drag) return; var p = pos(e); sel = { x: Math.min(drag.x, p.x), y: Math.min(drag.y, p.y), w: Math.abs(p.x - drag.x), h: Math.abs(p.y - drag.y) }; draw(); }
      function mu() { drag = null; }
      function finish(all) {
        cleanup();
        var rx = 0, ry = 0, rw = full.width, rh = full.height;
        if (!all && sel && sel.w > 4 && sel.h > 4) { rx = Math.round(sel.x / s); ry = Math.round(sel.y / s); rw = Math.round(sel.w / s); rh = Math.round(sel.h / s); }
        var out = document.createElement('canvas'); out.width = rw; out.height = rh;
        out.getContext('2d').drawImage(full, rx, ry, rw, rh, 0, 0, rw, rh);
        EAR.canvasToBlob(out, 'image/png').then(resolve);
      }
      function cleanup() { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); document.removeEventListener('keydown', kd, true); if (root.parentNode) root.parentNode.removeChild(root); }
      function kd(e) { if (e.key === 'Escape') { cleanup(); resolve(null); } else if (e.key === 'Enter') { finish(false); } }
      document.addEventListener('keydown', kd, true);
      cv.addEventListener('dblclick', function () { finish(false); });
      bar.appendChild(help);
      bar.appendChild(el('button', { text: 'Lấy vùng đã chọn', onclick: function () { finish(false); } }));
      bar.appendChild(el('button', { text: 'Lấy toàn bộ', onclick: function () { finish(true); } }));
      bar.appendChild(el('button', { text: 'Huỷ', onclick: function () { cleanup(); resolve(null); } }));
      root.appendChild(bar); root.appendChild(cv);
      document.body.appendChild(root);
      draw();
    });
  }
})();
