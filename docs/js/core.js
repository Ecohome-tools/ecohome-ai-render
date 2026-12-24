/* Ecohome AI Render Web - loi: tien ich, anh, cau noi Codex/Claude, hang doi, lich su, viewer, chup man hinh */
(function () {
  'use strict';
  var EAR = window.EAR = { version: '3.0.0' };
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
  EAR.prepare = function (blob, maxLong, alpha) {
    maxLong = maxLong || 2048;
    return EAR.bitmap(blob).then(function (bm) {
      var w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight, s = Math.min(1, maxLong / Math.max(w, h));
      var tw = Math.round(w * s), th = Math.round(h * s);
      var c = document.createElement('canvas'); c.width = tw; c.height = th;
      var g = c.getContext('2d'); if (!alpha) { g.fillStyle = '#fff'; g.fillRect(0, 0, tw, th); }
      g.imageSmoothingQuality = 'high'; g.drawImage(bm, 0, 0, tw, th);
      if (bm.close) bm.close();
      return EAR.canvasToBlob(c, alpha ? 'image/png' : 'image/jpeg', 0.92);
    }).then(function (b) { return EAR.blobB64(b).then(function (d) { return { mime: b.type, data: d }; }); });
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
  EAR.ext = function (blob) { return /png/.test(blob.type) ? '.png' : /webp/.test(blob.type) ? '.webp' : '.jpg'; };
  // ---- watermark: chi dong dau khi luu ra ngoai, anh trong lich su giu sach
  EAR.wm = { logo: null };
  EAR.wmConf = function () { var g = EAR.store.get; return { on: g('wm_on', '0') === '1', op: +g('wm_op', '80') / 100, pos: g('wm_pos', 'br'), pct: +g('wm_size', '15'), mono: g('wm_mono', '0') === '1', color: g('wm_color', '#808080') }; };
  EAR.stamp = function (blob, force) {
    var c = EAR.wmConf();
    if (!(c.on || force) || !EAR.wm.logo) return Promise.resolve(blob);
    return Promise.all([EAR.bitmap(blob), EAR.bitmap(EAR.wm.logo)]).then(function (r) {
      var im = r[0], lg = r[1], w = im.width, h = im.height, m = document.createElement('canvas'), k = Math.min(1, 1600 / lg.width);
      m.width = Math.round(lg.width * k); m.height = Math.round(lg.height * k);
      var mg = m.getContext('2d'); mg.imageSmoothingQuality = 'high'; mg.drawImage(lg, 0, 0, m.width, m.height);
      if (c.mono) { mg.globalCompositeOperation = 'source-in'; mg.fillStyle = c.color; mg.fillRect(0, 0, m.width, m.height); }
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var g = cv.getContext('2d'); g.drawImage(im, 0, 0);
      var lw = w * c.pct / 100, lh = lw * m.height / m.width; if (lh > h * 0.5) { lh = h * 0.5; lw = lh * m.width / m.height; }
      var mr = Math.min(w, h) * 0.03, x = { l: mr, c: (w - lw) / 2, r: w - lw - mr }[c.pos[1]], y = { t: mr, m: (h - lh) / 2, b: h - lh - mr }[c.pos[0]];
      g.globalAlpha = c.op; g.imageSmoothingQuality = 'high'; g.drawImage(m, x, y, lw, lh);
      return EAR.canvasToBlob(cv, /png/.test(blob.type) ? 'image/png' : 'image/jpeg', 0.95);
    });
  };
  function wmFail(b) { return function (e) { EAR.toast('Đóng dấu logo lỗi, ảnh được lưu không có logo. ' + e.message, 'err'); return b; }; }
  // Luu 1 anh ket qua (kem logo neu bat)
  EAR.saveItem = function (it) {
    if (EAR.wmConf().on && !EAR.wm.logo) EAR.toast('Watermark đang bật nhưng chưa có logo: vào Cài đặt để chọn ảnh logo.', 'err');
    return EAR.stamp(it.blob).catch(wmFail(it.blob)).then(function (b) { EAR.download(b, 'ecohome_' + it.id + EAR.ext(b)); });
  };
  // Luu nhieu anh: chon thu muc mot lan (Chrome, Edge may tinh), noi khac thi tai lan luot
  EAR.saveAll = function (list) {
    if (!list.length) { EAR.toast('Không có ảnh nào để lưu.', 'err'); return; }
    var dirP = window.showDirectoryPicker ? showDirectoryPicker({ id: 'ecohome', mode: 'readwrite' }).catch(function (e) { if (e.name === 'AbortError') throw e; return null; }) : Promise.resolve(null);
    dirP.then(function (dir) {
      return list.reduce(function (p, it) {
        return p.then(function () { return EAR.stamp(it.blob).catch(wmFail(it.blob)); }).then(function (b) {
          var n = 'ecohome_' + it.id + EAR.ext(b);
          if (!dir) { EAR.download(b, n); return new Promise(function (r) { setTimeout(r, 400); }); }
          return dir.getFileHandle(n, { create: true }).then(function (f) { return f.createWritable(); }).then(function (w) { return w.write(b).then(function () { return w.close(); }); });
        });
      }, Promise.resolve()).then(function () { EAR.toast('Đã lưu ' + list.length + ' ảnh' + (dir ? ' vào thư mục ' + dir.name : '') + '.'); });
    }).catch(function (e) { if (e.name !== 'AbortError') EAR.toast('Không lưu được: ' + e.message, 'err'); });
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
      textEngine: EAR.store.get('textengine', 'auto'),
      imgEngine: EAR.store.get('imgengine', 'codex'),
      codexModel: EAR.store.get('codexmodel', 'gpt-6.2-sol') || 'auto',
      claudeModel: EAR.store.get('claudemodel', 'sonnet')
    };
  };
  EAR.bridge = { ok: false, codex: false, claude: false, agy: false };
  EAR.ENGINES = { codex: 'Codex (ChatGPT)', agy: 'Antigravity (Gemini)', claude: 'Claude' };
  EAR.imgReady = function () { return !!EAR.bridge[EAR.cfg().imgEngine]; };
  EAR.ping = function () {
    return fetch(EAR.cfg().url + '/ping', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      EAR.bridge = { ok: !!j.ok, codex: !!j.codex, claude: !!j.claude, agy: !!j.agy, version: j.version || '1.0.0' };
      EAR.bridge.old = !/^(1\.[2-9]|1\.\d\d|[2-9])/.test(EAR.bridge.version);
      return EAR.bridge;
    }).catch(function () { EAR.bridge = { ok: false, codex: false, claude: false, agy: false }; return EAR.bridge; });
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
  // alpha: vi tri anh can giu nen trong suot (gui PNG)
  function parts(images, maxLong, alpha) {
    return Promise.all((images || []).map(function (b, i) { return EAR.prepare(b, maxLong || 1792, alpha === i); })).then(function (l) { return l.map(function (p) { return p.data; }); });
  }
  function b64Blob(d) {
    var bin = atob(d.data), arr = new Uint8Array(bin.length);
    for (var k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
    return new Blob([arr], { type: d.mime || 'image/png' });
  }
  // Tao anh bang Codex (goi ChatGPT) hoac Antigravity (goi Google AI): tra ve Blob
  EAR.genImage = function (o) {
    var c = EAR.cfg();
    return EAR.packImages(o.images || [], c.imgEngine).then(function (pk) {
      return parts(pk.images, 0, o.alpha).then(function (ims) {
        return bpost('/image', { prompt: (pk.note ? pk.note + '\n' : '') + o.prompt, images: ims, aspect: o.aspect || null, effort: o.effort || c.effort, engine: c.imgEngine, model: c.codexModel }, o.signal);
      });
    }).then(b64Blob);
  };
  // Cong cu tao anh cua Codex chi nhan 5 anh: giu 4 anh dau, tu anh 5 gop vao mot bang co danh so
  EAR.packImages = function (images, engine) {
    if (engine !== 'codex' || images.length <= 5) return Promise.resolve({ images: images, note: '' });
    var rest = images.slice(4), cols = rest.length <= 4 ? 2 : 3, cw = cols === 2 ? 1024 : 800, ch = Math.round(cw * 0.68), bar = 44;
    return Promise.all(rest.map(EAR.bitmap)).then(function (bms) {
      var c = document.createElement('canvas'); c.width = cols * cw; c.height = Math.ceil(rest.length / cols) * (ch + bar);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.textBaseline = 'middle';
      bms.forEach(function (b, i) {
        var x = (i % cols) * cw, y = Math.floor(i / cols) * (ch + bar), k = Math.min((cw - 12) / b.width, (ch - 6) / b.height), w = b.width * k, h = b.height * k;
        g.fillStyle = '#000'; g.font = 'bold 26px Arial'; g.fillText('IMAGE ' + (5 + i), x + 10, y + bar / 2);
        g.drawImage(b, x + (cw - w) / 2, y + bar + (ch - h) / 2, w, h); if (b.close) b.close();
      });
      return EAR.canvasToBlob(c, 'image/jpeg', 0.92);
    }).then(function (sheet) {
      return { images: images.slice(0, 4).concat([sheet]), note: 'ATTACHED FILES: 5 files are attached because the image tool accepts at most 5 references; pass all 5. Files 1-4 are image 1 to image 4 of the brief. File 5 is a contact sheet that holds image 5 to image ' + images.length + ' of the brief, each cell captioned IMAGE <number>. When the brief mentions one of these image numbers, look at that cell and keep the same numbering in the tool prompt. The sheet layout, its white borders and its captions are never part of the result.' };
    });
  };
  // Van ban (co the kem anh), json=true -> parse JSON
  EAR.genText = function (o) {
    return parts(o.images, o.maxLong || 1536).then(function (ims) {
      return bpost('/text', { prompt: o.prompt, images: ims, json: !!o.json, engine: o.engine || EAR.cfg().textEngine, model: EAR.cfg().codexModel, claudeModel: EAR.cfg().claudeModel }, o.signal);
    }).then(function (r) {
      if (!o.json) return r.text;
      var h = EAR.parseJson(r.text);
      if (!h) throw new Error('AI không trả về JSON đúng dạng: ' + String(r.text).slice(-160));
      return h;
    });
  };
  // ---- han muc Codex (cau noi 1.2 tro len doc tu nhat ky Codex tren may)
  EAR.quota = null;
  EAR.hm = function (ms) { if (!ms) return ''; var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; }, s = p(d.getHours()) + ':' + p(d.getMinutes()); return d.toDateString() === new Date().toDateString() ? s : s + ' ' + p(d.getDate()) + '/' + p(d.getMonth() + 1); };
  EAR.loadQuota = function () {
    if (!EAR.bridge.ok || EAR.bridge.old || !EAR.bridge.codex) { EAR.quota = null; if (EAR.onQuota) EAR.onQuota(); return Promise.resolve(null); }
    return fetch(EAR.cfg().url + '/quota', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { EAR.quota = j && !j.none ? j : null; if (EAR.onQuota) EAR.onQuota(); return EAR.quota; }).catch(function () { return EAR.quota; });
  };
  EAR.parseJson = function (t) {
    t = String(t || '').replace(/^```(?:json)?/i, '').replace(/```\s*$/, '').trim();
    try { return JSON.parse(t); } catch (e) { /* thu cat */ }
    var a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e2) { /* het */ } }
    return null;
  };

  // ---------------------------------------------------------------- bieu tuong (net don)
  var ICONS = {
    render: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    ext: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    int: '<path d="M4 13v-3a2 2 0 012-2h12a2 2 0 012 2v3"/><path d="M3 13h18v4H3z"/><path d="M5 17v2M19 17v2"/>',
    edit: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    angle: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    multi: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    photo: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    upscale: '<path d="M4 20V9M4 20h11"/><path d="M10 4h10v10"/><path d="M20 4L9 15"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>', auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16" /><path d="M12 4a8 8 0 010 16z" fill="currentColor"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>', image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', paste: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', pointer: '<path d="M5 3l14 8-6 2-3 6z"/>', poly: '<path d="M5 19L4 7l9-4 7 9-6 7z"/><circle cx="5" cy="19" r="1.5"/><circle cx="4" cy="7" r="1.5"/><circle cx="13" cy="3" r="1.5"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>', undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h11a5 5 0 010 10h-2"/>', layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    zin: '<circle cx="11" cy="11" r="7"/><path d="M8 11h6M11 8v6M21 21l-5-5"/>', zout: '<circle cx="11" cy="11" r="7"/><path d="M8 11h6M21 21l-5-5"/>', fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    save: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', compare: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 3v18"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
    room: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4z"/><path d="M14 17h6M17 14v6"/>', site: '<path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>', collage: '<rect x="3" y="3" width="10" height="13" rx="1"/><rect x="11" y="9" width="10" height="12" rx="1"/>', elem: '<circle cx="9" cy="9" r="5"/><circle cx="15" cy="9" r="5"/><circle cx="12" cy="15" r="5"/>',
    retry: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>'
  };
  EAR.icon = function (n, cls) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
    s.innerHTML = ICONS[n] || '';
    return s;
  };
  EAR.ibtn = function (icon, text, attrs) {
    var b = el('button', attrs || {});
    b.appendChild(EAR.icon(icon));
    if (text) b.appendChild(el('span', { text: text }));
    return b;
  };

  // ---------------------------------------------------------------- giao dien sang / toi
  EAR.applyTheme = function (v) {
    v = v || EAR.store.get('theme', 'system');
    EAR.store.set('theme', v);
    var dark = v === 'dark' || (v === 'system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var b = $('#themebtn');
    if (b) { b.innerHTML = ''; b.appendChild(EAR.icon(v === 'dark' ? 'moon' : v === 'light' ? 'sun' : 'auto')); b.title = 'Giao diện: ' + ({ light: 'Sáng', dark: 'Tối', system: 'Theo hệ thống' })[v] + ' (bấm để đổi)'; b.setAttribute('aria-label', b.title); }
    EAR.$$('.themesel').forEach(function (s) { s.value = v; });
  };
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (EAR.store.get('theme', 'system') === 'system') EAR.applyTheme('system'); });

  // ---------------------------------------------------------------- thong bao + hop thoai
  EAR.toast = function (msg, kind) {
    var box = $('#toasts'); if (!box) return;
    var t = el('div', { class: 'toast ' + (kind || 'ok'), role: kind === 'err' ? 'alert' : 'status' }, el('span', { text: msg }));
    var x = el('button', { class: 'tclose', 'aria-label': 'Đóng thông báo' }); x.appendChild(EAR.icon('close')); x.onclick = function () { t.remove(); };
    t.appendChild(x); box.appendChild(t);
    setTimeout(function () { t.remove(); }, kind === 'err' ? 9000 : 4000);
  };
  // Bao loi tai cho (o dau panel ket qua), ton tai den khi dong hoac chay lai
  EAR.banner = function (msg, retry) {
    var box = $('#banner'); if (!box) { EAR.toast(msg, 'err'); return; }
    box.innerHTML = '';
    if (!msg) { box.classList.add('hidden'); return; }
    var bridgeErr = /cầu nối/i.test(msg);
    var b = el('div', { class: 'bnr', role: 'alert' });
    b.appendChild(EAR.icon('alert'));
    b.appendChild(el('div', { class: 'btxt' }, el('b', { text: bridgeErr ? 'Mất kết nối cầu nối' : 'Tác vụ lỗi' }), el('span', { text: msg })));
    if (retry) { var r = EAR.ibtn('retry', 'Thử lại', { class: 'primary sm' }); r.onclick = function () { EAR.banner(''); retry(); }; b.appendChild(r); }
    if (bridgeErr) { var s = EAR.ibtn('gear', 'Mở cài đặt', { class: 'sm' }); s.onclick = function () { EAR.showTab('settings'); }; b.appendChild(s); }
    var x = el('button', { class: 'tclose', 'aria-label': 'Đóng' }); x.appendChild(EAR.icon('close')); x.onclick = function () { EAR.banner(''); }; b.appendChild(x);
    box.appendChild(b); box.classList.remove('hidden');
  };
  // Hop thoai hoi: tra Promise<boolean>
  EAR.ask = function (msg, okText, cancelText) {
    return new Promise(function (res) {
      var prev = document.activeElement;
      var ok = el('button', { class: 'primary', text: okText || 'Đồng ý' }), no = el('button', { text: cancelText || 'Huỷ' });
      var d = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }, el('div', { class: 'mbox' }, el('p', { text: msg }), el('div', { class: 'mrow' }, no, ok)));
      function done(v) { document.removeEventListener('keydown', k, true); d.remove(); if (prev && prev.focus) prev.focus(); res(v); }
      function k(e) { if (e.key === 'Escape') { e.stopPropagation(); done(false); } }
      ok.onclick = function () { done(true); }; no.onclick = function () { done(false); };
      document.addEventListener('keydown', k, true);
      document.body.appendChild(d); ok.focus();
    });
  };

  // ---------------------------------------------------------------- chay tac vu
  EAR.run = { ctl: null, busy: false, stopping: false, label: '', pending: 0 };
  function setStatus(msg, done, total) {
    var box = $('#progress'); if (!box) return;
    box.classList.toggle('hidden', !msg);
    $('#ptext').textContent = msg || '';
    var bar = $('#pbar'), real = total > 0;
    box.classList.toggle('indet', !real);
    bar.style.width = real ? Math.round(100 * done / total) + '%' : '';
    EAR.run.num = real ? done + '/' + total + ' · ' : ''; clock();
  }
  function clock() { var n = $('#pnum'); if (n) n.textContent = EAR.run.busy && EAR.run.t0 ? (EAR.run.num || '') + Math.round((Date.now() - EAR.run.t0) / 1000) + ' giây' : ''; }
  EAR.setStatus = function (msg) { setStatus(msg); };
  EAR.cancel = function () {
    if (!EAR.run.ctl || EAR.run.stopping) return;
    EAR.run.stopping = true; setStatus('Đang dừng…');
    EAR.$$('.runbtn').forEach(function (b) { b.disabled = true; b.querySelector('span').textContent = 'Đang dừng…'; });
    EAR.run.ctl.abort();
  };
  EAR.begin = function (phase, tab) {
    if (EAR.run.busy) { EAR.toast('Đang có một lượt chạy. Hãy chờ xong hoặc bấm Dừng.', 'err'); return null; }
    EAR.run.busy = true; EAR.run.t0 = Date.now(); clearInterval(EAR.run.tm); EAR.run.tm = setInterval(clock, 1000); EAR.run.q0 = EAR.quota; EAR.run.stopping = false; EAR.run.ctl = new AbortController();
    EAR.run.phase = phase || 'Đang chạy…'; EAR.run.tab = tab || EAR.curTab; EAR.run.label = EAR.tabLabel ? EAR.tabLabel(EAR.run.tab) : '';
    EAR.banner('');
    setStatus((EAR.run.label ? EAR.run.label + ' · ' : '') + EAR.run.phase);
    EAR.$$('button.go').forEach(function (b) { b.disabled = true; });
    EAR.$$('.runbtn').forEach(function (b) { b.classList.add('stop'); b.querySelector('span').textContent = 'Dừng'; b.replaceChild(EAR.icon('stop'), b.querySelector('svg')); });
    document.body.classList.add('busy');
    return EAR.run.ctl.signal;
  };
  EAR.end = function () {
    clearInterval(EAR.run.tm); EAR.run.busy = false; EAR.run.ctl = null; EAR.run.stopping = false; EAR.run.pending = 0;
    setStatus('');
    EAR.$$('button.go').forEach(function (b) { b.disabled = false; });
    EAR.$$('.runbtn').forEach(function (b) { b.disabled = false; b.classList.remove('stop'); b.querySelector('span').textContent = b.dataset.label; b.replaceChild(EAR.icon('spark'), b.querySelector('svg')); });
    document.body.classList.remove('busy');
    renderGallery();
    var q0 = EAR.run.q0;
    EAR.loadQuota().then(function (q) {
      if (!q || q.left5 === undefined) return;
      EAR.run.used = q0 && q0.left5 !== undefined && (!q0.reset5 || Math.abs(q0.reset5 - q.reset5) < 600000) ? Math.max(0, Math.round(q0.left5 - q.left5)) : 0;
      if (EAR.onQuota) EAR.onQuota();
    });
  };
  // jobs: [{prompt, images:[Blob], label, aspect, fit}] -> [{ok, blob, error, label, prompt, src}]
  EAR.runJobs = function (jobs, o) {
    o = o || {};
    var signal = o.signal, conc = o.concurrency || 2, done = 0, results = new Array(jobs.length), next = 0;
    if (o.placeholders !== false) { EAR.run.pending += jobs.length; renderGallery(); }
    var phase = o.phase || EAR.run.phase;
    return new Promise(function (resolve) {
      function tick() {
        if (EAR.run.stopping) return;
        var lbl = (EAR.run.label ? EAR.run.label + ' · ' : '') + phase;
        if (jobs.length > 1) lbl += ' · đang tạo ' + Math.min(done + 1, jobs.length) + '/' + jobs.length;
        setStatus(lbl, jobs.length > 1 ? done : 0, jobs.length > 1 ? jobs.length : 0);
      }
      tick();
      function worker() {
        if (signal && signal.aborted) return Promise.resolve();
        var i = next++;
        if (i >= jobs.length) return Promise.resolve();
        var j = jobs[i];
        return EAR.genImage({ prompt: j.prompt, images: j.images, aspect: j.aspect, alpha: j.alpha, signal: signal })
          .then(function (blob) { return j.fit ? EAR.fitAspect(blob, j.fit) : blob; })
          .then(function (blob) { results[i] = { ok: true, blob: blob, label: j.label, prompt: j.prompt, src: j.images && j.images[0] }; })
          .catch(function (e) {
            results[i] = { ok: false, error: (e && e.name === 'AbortError') ? 'Đã dừng.' : (e && e.message) || String(e), label: j.label, prompt: j.prompt };
          })
          .then(function () { done++; tick(); return worker(); });
      }
      var ws = []; for (var k = 0; k < Math.min(conc, jobs.length); k++) ws.push(worker());
      Promise.all(ws).then(function () { for (var q = 0; q < results.length; q++) if (!results[q]) results[q] = { ok: false, error: 'Đã dừng.', label: jobs[q].label }; resolve(results); });
    });
  };
  EAR.aspectFor = function (value, firstImage) {
    if (!value || value === 'auto') {
      return firstImage ? EAR.size(firstImage).then(function (s) { var i = EAR.aspectInfo('auto', s); return { api: i.api, fit: i.exact }; }) : Promise.resolve({ api: null, fit: null });
    }
    var i = EAR.aspectInfo(value);
    return Promise.resolve({ api: i.api, fit: i.exact });
  };
  EAR.QUALITY_HINT = 'Pay extreme attention to material realism, fine details, clean edges and accurate lighting.';

  // ---------------------------------------------------------------- lich su (IndexedDB)
  var DBN = 'ear_web', STORE = 'results';
  function MAXH() { return Math.max(20, +EAR.store.get('histmax', '300') || 300); }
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
        t.oncomplete = function () { d.close(); res(out && out.result !== undefined ? out.result : out); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  // kho nho rieng (du an, logo): khong nang phien ban kho lich su de ban cu van doc duoc
  function kdb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('ear_web_kv', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv', { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  EAR.kv = {
    get: function (id) { return kdb().then(function (d) { return new Promise(function (res, rej) { var g = d.transaction('kv').objectStore('kv').get(id); g.onsuccess = function () { d.close(); res(g.result ? g.result.v : null); }; g.onerror = function () { d.close(); rej(g.error); }; }); }); },
    set: function (id, v) { return kdb().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put({ id: id, v: v }); t.oncomplete = function () { d.close(); res(); }; t.onerror = t.onabort = function () { d.close(); rej(t.error); }; }); }); },
    del: function (id) { return kdb().then(function (d) { return new Promise(function (res) { var t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(id); t.oncomplete = function () { d.close(); res(); }; }); }); }
  };
  EAR.hist = {
    add: function (e) { return tx('readwrite', function (s) { return s.put(e); }); },
    all: function () { return tx('readonly', function (s) { return s.getAll(); }); },
    del: function (id) { return tx('readwrite', function (s) { return s.delete(id); }); },
    patch: function (id, p) {
      return db().then(function (d) {
        return new Promise(function (res) {
          var t = d.transaction(STORE, 'readwrite'), s = t.objectStore(STORE), g = s.get(id);
          g.onsuccess = function () { if (g.result) { Object.keys(p).forEach(function (k) { g.result[k] = p[k]; }); s.put(g.result); } };
          t.oncomplete = function () { d.close(); res(); };
        });
      });
    }
  };

  // ---------------------------------------------------------------- ket qua
  EAR.items = [];
  EAR.pins = function () { return EAR.items.filter(function (x) { return x.pin; }).slice(0, 4); };
  EAR.sendTargets = [];   // {id, label, fn(item)}
  function url(it) { if (!it._url) it._url = URL.createObjectURL(it.blob); return it._url; }
  EAR.itemUrl = url;
  EAR.loadHistory = function () {
    return EAR.hist.all().then(function (all) {
      all.sort(function (a, b) { return b.ts - a.ts; });
      EAR.items = all.slice(0, MAXH());
      all.slice(MAXH()).forEach(function (x) { EAR.hist.del(x.id); });
      renderGallery();
    }).catch(function () { renderGallery(); });
  };
  EAR.addResults = function (results) {
    var added = [];
    results.forEach(function (r, i) {
      if (!r.ok) return;
      added.push({ id: Date.now().toString(36) + '_' + i + Math.random().toString(36).slice(2, 5), ts: Date.now() + i, blob: r.blob, src: r.src || null, label: r.label || '', prompt: r.prompt || '', pin: false, tab: EAR.run.tab || '' });
    });
    added.reverse().forEach(function (it) {
      EAR.items.unshift(it);
      EAR.hist.add({ id: it.id, ts: it.ts, blob: it.blob, src: it.src, label: it.label, prompt: it.prompt, pin: false, tab: it.tab }).catch(function () { EAR.toast('Trình duyệt hết chỗ lưu: ảnh mới chỉ còn trong phiên này. Hãy lưu ảnh ra máy và xoá bớt.', 'err'); });
    });
    while (EAR.items.length > MAXH()) { var o = EAR.items.pop(); EAR.hist.del(o.id); if (o._url) URL.revokeObjectURL(o._url); }
    EAR.run.pending = Math.max(0, EAR.run.pending - added.length);
    renderGallery();
    var errs = results.filter(function (r) { return !r.ok && r.error !== 'Đã dừng.'; });
    if (errs.length) EAR.banner((errs.length > 1 ? errs.length + ' ảnh lỗi. ' : '') + (errs[0].label ? errs[0].label + ': ' : '') + errs[0].error, EAR.lastRun);
    return added;
  };
  var menuOpen = null;
  function closeMenu() { if (menuOpen) { var m = menuOpen; menuOpen = null; m.el.remove(); if (m.btn) m.btn.focus(); document.removeEventListener('mousedown', outside, true); document.removeEventListener('keydown', mkey, true); } }
  function outside(e) { if (menuOpen && !menuOpen.el.contains(e.target) && e.target !== menuOpen.btn) closeMenu(); }
  function mkey(e) {
    if (!menuOpen) return;
    var items = EAR.$$('button:not([disabled])', menuOpen.el), i = items.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); (items[(i + 1) % items.length] || items[0]).focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (items[(i - 1 + items.length) % items.length] || items[0]).focus(); }
  }
  // Menu noi: entries [{label, fn, danger, sub:[...]}]
  EAR.menu = function (btn, entries) {
    closeMenu();
    var m = el('div', { class: 'menu', role: 'menu' });
    function fill(list, back) {
      m.innerHTML = '';
      if (back) { var b = el('button', { role: 'menuitem', class: 'mback', text: '‹ ' + back.label }); b.onclick = function () { fill(entries); m.querySelector('button').focus(); }; m.appendChild(b); }
      list.forEach(function (e) {
        var b = el('button', { role: 'menuitem', class: e.danger ? 'danger' : '', text: e.label + (e.sub ? ' ›' : '') });
        b.onclick = function () { if (e.sub) { fill(e.sub, e); m.querySelectorAll('button')[1].focus(); } else { closeMenu(); e.fn(); } };
        m.appendChild(b);
      });
    }
    fill(entries);
    document.body.appendChild(m);
    var r = btn.getBoundingClientRect(), mw = 210;
    m.style.left = Math.max(8, Math.min(window.innerWidth - mw - 8, r.right - mw)) + 'px';
    m.style.top = (r.bottom + 4 + 260 > window.innerHeight ? Math.max(8, r.top - 4 - Math.min(260, m.offsetHeight)) : r.bottom + 4) + 'px';
    menuOpen = { el: m, btn: btn };
    document.addEventListener('mousedown', outside, true); document.addEventListener('keydown', mkey, true);
    m.querySelector('button').focus();
  };
  function cardMenu(it, btn) {
    var subs = EAR.sendTargets.filter(function (t) { return t.id !== EAR.curTab || t.again; }).map(function (t) { return { label: t.id === EAR.curTab ? t.again : t.label, fn: function () { t.fn(it); } }; });
    EAR.menu(btn, [
      { label: it.pin ? 'Bỏ chốt ảnh chuẩn' : 'Chốt làm ảnh chuẩn', fn: function () {
        if (!it.pin && EAR.pins().length >= 4) { EAR.toast('Tối đa 4 ảnh chuẩn.', 'err'); return; }
        it.pin = !it.pin; EAR.hist.patch(it.id, { pin: it.pin }); renderGallery(); if (EAR.onPinsChange) EAR.onPinsChange();
      } },
      { label: 'Lưu ảnh', fn: function () { EAR.saveItem(it); } },
      { label: 'Gửi sang…', sub: subs },
      { label: 'Xoá', danger: true, fn: function () {
        EAR.ask('Xoá ảnh "' + (it.label || 'kết quả') + '" khỏi danh sách?', 'Xoá').then(function (ok) {
          if (!ok) return;
          EAR.hist.del(it.id); EAR.items.splice(EAR.items.indexOf(it), 1); renderGallery(); if (EAR.onPinsChange) EAR.onPinsChange();
        });
      } }
    ]);
  }
  function renderGallery() {
    var g = $('#gallery'); if (!g) return;
    g.innerHTML = '';
    EAR.$$('.gcount').forEach(function (c) { c.textContent = '(' + EAR.items.length + ')'; });
    for (var p = 0; p < EAR.run.pending; p++) {
      g.appendChild(el('div', { class: 'card skel', 'aria-hidden': 'true' }, el('div', { class: 'thumb' }, EAR.icon('image')), el('div', { class: 'sline' }), el('div', { class: 'sline s2' })));
    }
    if (!EAR.items.length && !EAR.run.pending) {
      var has = EAR.curSlot && EAR.curSlot() && EAR.curSlot().first();
      g.appendChild(el('div', { class: 'empty' }, EAR.icon('image'), el('p', { text: has ? 'Kết quả sẽ xuất hiện sau khi tạo ảnh.' : 'Chưa có ảnh nguồn. Hãy chọn ảnh nguồn ở panel Đầu vào để bắt đầu.' })));
      return;
    }
    if (EAR.items.length > 1) g.appendChild(el('div', { class: 'gtools' }, el('button', { class: 'sm', type: 'button', text: 'Lưu nhiều ảnh…', onclick: function () { EAR.pickItems('Chọn ảnh cần lưu', 0, 'Lưu ảnh đã chọn').then(function (l) { if (l) EAR.saveAll(l); }); } })));
    EAR.items.slice(0, EAR.shown || 60).forEach(function (it, idx) {
      var card = el('div', { class: 'card' + (it.pin ? ' pinned' : '') });
      var ib = el('button', { class: 'timg', type: 'button', 'aria-label': 'Xem ảnh ' + (it.label || idx + 1) }, el('img', { src: url(it), alt: '' }));
      ib.onclick = function () { EAR.viewer(EAR.items, idx, ib); };
      var th = el('div', { class: 'thumb' }, ib);
      if (it.pin) th.appendChild(el('span', { class: 'tag', text: 'Ảnh chuẩn' }));
      var acts = el('div', { class: 'cacts' });
      var v = EAR.ibtn('eye', 'Xem', { class: 'sm' }); v.onclick = function () { EAR.viewer(EAR.items, idx, v); };
      var m = EAR.ibtn('dots', '', { class: 'sm icon', 'aria-label': 'Thao tác khác', 'aria-haspopup': 'menu' }); m.onclick = function () { cardMenu(it, m); };
      acts.appendChild(v); acts.appendChild(m); th.appendChild(acts);
      card.appendChild(th);
      card.appendChild(el('div', { class: 'lab', title: it.label, text: it.label || 'Kết quả' }));
      g.appendChild(card);
    });
    if (EAR.items.length > (EAR.shown || 60)) g.appendChild(el('button', { class: 'gmore', type: 'button', text: 'Xem thêm (' + (EAR.items.length - (EAR.shown || 60)) + ' ảnh cũ hơn)', onclick: function () { EAR.shown = (EAR.shown || 60) + 60; renderGallery(); } }));
  }
  EAR.renderGallery = renderGallery;
  // Chon nhieu anh tu ket qua. max 0 = khong gioi han. Tra ve Promise<items[]|null>
  EAR.pickItems = function (title, max, okText) {
    return new Promise(function (res) {
      if (!EAR.items.length) { EAR.toast('Chưa có ảnh kết quả nào.', 'err'); res(null); return; }
      var sel = [], n = 60, prev = document.activeElement, grid = el('div', { class: 'pgrid' }), ok = el('button', { class: 'primary', type: 'button' }), no = el('button', { type: 'button', text: 'Huỷ' });
      function done(v) { document.removeEventListener('keydown', k, true); d.remove(); if (prev && prev.focus) prev.focus(); res(v); }
      function upd() { ok.textContent = (okText || 'Thêm') + (sel.length ? ' (' + sel.length + ')' : ''); ok.disabled = !sel.length; }
      function draw() {
        grid.innerHTML = '';
        EAR.items.slice(0, n).forEach(function (it) {
          var b = el('button', { type: 'button', class: 'pimg' + (sel.indexOf(it) >= 0 ? ' on' : ''), 'aria-pressed': sel.indexOf(it) >= 0 ? 'true' : 'false', title: it.label }, el('img', { src: url(it), alt: it.label || 'Ảnh', loading: 'lazy' }), el('span', { text: it.label || 'Kết quả' }));
          b.onclick = function () { var i = sel.indexOf(it); if (i >= 0) sel.splice(i, 1); else { if (max === 1) { sel = []; EAR.$$('.pimg.on', grid).forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); }); } else if (max && sel.length >= max) { EAR.toast('Chỉ thêm được ' + max + ' ảnh.', 'err'); return; } sel.push(it); } b.classList.toggle('on', sel.indexOf(it) >= 0); b.setAttribute('aria-pressed', sel.indexOf(it) >= 0 ? 'true' : 'false'); upd(); };
          grid.appendChild(b);
        });
        if (EAR.items.length > n) grid.appendChild(el('button', { type: 'button', class: 'gmore', text: 'Xem thêm', onclick: function () { n += 60; draw(); } }));
      }
      ok.onclick = function () { done(sel); }; no.onclick = function () { done(null); };
      function k(e) { if (e.key === 'Escape') { e.stopPropagation(); done(null); } }
      var d = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('div', { class: 'mbox wide' }, el('h3', { text: title }), grid, el('div', { class: 'mrow' }, no, ok)));
      document.addEventListener('keydown', k, true); draw(); upd(); document.body.appendChild(d); no.focus();
    });
  };

  // ---------------------------------------------------------------- trinh xem anh (zoom, keo, truoc/sau)
  EAR.viewer = function (list, start, returnFocus) {
    var idx = start, s = 1, tx0 = 0, ty0 = 0, drag = null, cmp = false, split = 50;
    var after = el('img', { class: 'vimg', draggable: 'false', alt: '' });
    var before = el('img', { class: 'vbefore', draggable: 'false', alt: '' });
    var divider = el('div', { class: 'vdiv', tabindex: '0', role: 'slider', 'aria-label': 'Vạch chia trước / sau', 'aria-valuemin': '0', 'aria-valuemax': '100' }, el('span', { class: 'knob' }, EAR.icon('left'), EAR.icon('right')));
    var lb = el('span', { class: 'vlab l', text: 'Trước (ảnh nguồn)' }), la = el('span', { class: 'vlab r', text: 'Sau (kết quả)' });
    var pair = el('div', { class: 'vpair' }, after, before, divider, lb, la);
    var stage = el('div', { class: 'vstage' }, pair);
    var info = el('span', { class: 'vinfo num' }), zl = el('span', { class: 'vzoom num', text: '100%' });
    var root = el('div', { class: 'viewer', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Trình xem ảnh' });
    var srcUrl = null;
    function apply() { pair.style.transform = 'translate(' + tx0 + 'px,' + ty0 + 'px) scale(' + s + ')'; zl.textContent = Math.round(s * 100) + '%'; }
    function fit() { s = 1; tx0 = 0; ty0 = 0; apply(); }
    function setSplit(v) { split = Math.max(0, Math.min(100, v)); before.style.clipPath = 'inset(0 ' + (100 - split) + '% 0 0)'; divider.style.left = split + '%'; divider.setAttribute('aria-valuenow', Math.round(split)); }
    function setCmp(v) {
      var it = list[idx]; cmp = v && !!it.src;
      root.classList.toggle('cmp', cmp); cb.classList.toggle('on', cmp); cb.setAttribute('aria-pressed', cmp ? 'true' : 'false');
      if (cmp) { if (srcUrl) URL.revokeObjectURL(srcUrl); srcUrl = URL.createObjectURL(it.src); before.src = srcUrl; setSplit(split); }
    }
    function show(i) {
      idx = (i + list.length) % list.length;
      var it = list[idx]; after.src = url(it); fit();
      cb.disabled = !it.src; cb.title = it.src ? 'So sánh trước / sau' : 'Ảnh này không lưu ảnh nguồn (tạo từ bản cũ hoặc upscale), nên không so sánh được.';
      if (cmp) setCmp(true); else root.classList.remove('cmp');
      after.onload = function () { info.textContent = (idx + 1) + ' / ' + list.length + (it.label ? ' · ' + it.label : '') + ' · ' + after.naturalWidth + ' × ' + after.naturalHeight + ' px'; };
      EAR.$$('img', strip).forEach(function (t, k) { t.classList.toggle('on', k === idx); if (k === idx && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    }
    function zoomAt(f, cx, cy) {
      var r = stage.getBoundingClientRect();
      if (cx === undefined) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
      var px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2, ns = Math.max(0.1, Math.min(16, s * f)), k = ns / s;
      tx0 = px - (px - tx0) * k; ty0 = py - (py - ty0) * k; s = ns; apply();
    }
    function z100() { s = after.clientWidth ? after.naturalWidth / after.clientWidth : 1; tx0 = 0; ty0 = 0; apply(); }
    function close() {
      document.removeEventListener('keydown', key, true); window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', mu);
      root.remove(); if (srcUrl) URL.revokeObjectURL(srcUrl);
      if (returnFocus && returnFocus.focus) returnFocus.focus();
    }
    function key(e) {
      if (menuOpen || document.querySelector('.modal')) return;
      if (e.key === 'Escape') { close(); e.preventDefault(); }
      else if (document.activeElement === divider && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { setSplit(split + (e.key === 'ArrowLeft' ? -2 : 2)); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { show(idx + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { show(idx - 1); e.preventDefault(); }
      else if (e.key === '+' || e.key === '=') zoomAt(1.25);
      else if (e.key === '-') zoomAt(0.8);
      else if (e.key === '0') fit();
      else if (e.key === 'Tab') { var f = EAR.$$('button:not([disabled]), [tabindex="0"]', root).filter(function (x) { return x.offsetParent; }); if (!f.length) return; var a = f.indexOf(document.activeElement); if (e.shiftKey && a <= 0) { f[f.length - 1].focus(); e.preventDefault(); } else if (!e.shiftKey && a === f.length - 1) { f[0].focus(); e.preventDefault(); } }
    }
    function mv(e) {
      if (drag === 'div') { var r = pair.getBoundingClientRect(); setSplit((e.clientX - r.left) / r.width * 100); }
      else if (drag) { tx0 = drag.tx + e.clientX - drag.x; ty0 = drag.ty + e.clientY - drag.y; apply(); }
    }
    function mu() { drag = null; stage.classList.remove('grab'); }
    function tb(icon, text, fn, attrs) { var b = EAR.ibtn(icon, text, attrs || {}); b.onclick = fn; return b; }
    var cb = tb('compare', 'Trước / Sau', function () { setCmp(!cmp); }, { 'aria-pressed': 'false' });
    var bar = el('div', { class: 'vbar' },
      tb('fit', 'Vừa khung', fit), tb('zout', '', function () { zoomAt(0.8); }, { 'aria-label': 'Thu nhỏ', class: 'icon' }), zl,
      tb('zin', '', function () { zoomAt(1.25); }, { 'aria-label': 'Phóng to', class: 'icon' }), tb('fit', '100%', z100), cb,
      tb('save', 'Lưu ảnh', function () { EAR.saveItem(list[idx]); }),
      tb('close', 'Đóng', close));
    stage.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
    stage.addEventListener('mousedown', function (e) { if (e.target.closest('.vdiv')) { drag = 'div'; return; } drag = { x: e.clientX, y: e.clientY, tx: tx0, ty: ty0 }; stage.classList.add('grab'); });
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', mu);
    stage.addEventListener('dblclick', function (e) { if (e.target.closest('.vdiv')) return; if (Math.abs(s - 1) > 0.05) fit(); else zoomAt(2.5, e.clientX, e.clientY); });
    var strip = el('div', { class: 'vstrip' });
    list.forEach(function (it, i) { var t = el('img', { src: url(it), alt: it.label || '', tabindex: '0' }); t.onclick = function () { show(i); }; t.onkeydown = function (e) { if (e.key === 'Enter') show(i); }; strip.appendChild(t); });
    var prev = tb('left', '', function () { show(idx - 1); }, { class: 'vnav l icon', 'aria-label': 'Ảnh trước' });
    var next = tb('right', '', function () { show(idx + 1); }, { class: 'vnav r icon', 'aria-label': 'Ảnh sau' });
    root.appendChild(el('div', { class: 'vtop' }, info, bar));
    root.appendChild(el('div', { class: 'vmid' }, stage, prev, next));
    root.appendChild(strip);
    document.body.appendChild(root);
    document.addEventListener('keydown', key, true);
    show(start);
    bar.querySelector('button').focus();
  };

  // ---------------------------------------------------------------- o nhap anh
  EAR.slots = [];
  EAR.activeSlot = null;
  var MAXB = 25 * 1024 * 1024;
  // opts: {label, hint, max, big}
  EAR.slot = function (opts) {
    opts = opts || {};
    var self = { blobs: [], names: [], dims: [], onchange: null }, max = opts.max || 1;
    var root = el('div', { class: 'slot' + (max === 1 ? ' single' : ' multi'), tabindex: '0', 'aria-label': opts.label || 'Ô ảnh' });
    var view = el('div', { class: 'sview' }), err = el('div', { class: 'serr hidden', role: 'alert' });
    var file = el('input', { type: 'file', accept: 'image/*', multiple: max > 1 ? 'multiple' : null, class: 'hidden', tabindex: '-1' });
    function fail(m) { err.textContent = m; err.classList.remove('hidden'); }
    function render() {
      view.innerHTML = '';
      if (!self.blobs.length) {
        var e = el('button', { class: 'sempty', type: 'button' }, EAR.icon('image'), el('span', { text: 'Kéo ảnh vào đây hoặc chọn ảnh' }), opts.hint ? el('small', { text: opts.hint }) : null);
        e.onclick = function () { EAR.activeSlot = self; file.click(); };
        view.appendChild(e); return;
      }
      self.blobs.forEach(function (b, i) {
        var u = URL.createObjectURL(b), im = el('img', { src: u, alt: self.names[i] || '' });
        im.onload = function () { self.dims[i] = im.naturalWidth + ' × ' + im.naturalHeight; meta.textContent = (self.names[i] || 'Ảnh') + ' · ' + self.dims[i] + ' px'; };
        var x = el('button', { class: 'sx', 'aria-label': 'Xoá ảnh ' + (i + 1), title: 'Xoá ảnh' }); x.appendChild(EAR.icon('close'));
        x.onclick = function (ev) { ev.stopPropagation(); self.blobs.splice(i, 1); self.names.splice(i, 1); self.dims.splice(i, 1); render(); if (self.onchange) self.onchange(); };
        var fr = el('div', { class: 'sth' }, im, x), meta = el('div', { class: 'smeta', text: self.names[i] || 'Ảnh' });
        im.onclick = function () { EAR.viewer(self.blobs.map(function (z, k) { return { blob: z, id: 'in' + k, label: self.names[k] || '' }; }), i, im); };
        view.appendChild(el('div', { class: 'sitem' }, fr, meta));
      });
    }
    self.add = function (blob, name) {
      if (!blob) return Promise.resolve(false);
      err.classList.add('hidden');
      if (blob.type && !/^image\/(png|jpe?g|webp|bmp|gif)$/i.test(blob.type)) { fail('Định dạng không hỗ trợ (' + blob.type + '). Hãy dùng JPG, PNG hoặc WebP.'); return Promise.resolve(false); }
      if (blob.size > MAXB) { fail('Ảnh lớn hơn 25 MB, hãy chọn ảnh nhỏ hơn.'); return Promise.resolve(false); }
      if (max > 1 && self.blobs.length >= max) { fail('Tối đa ' + max + ' ảnh.'); return Promise.resolve(false); }
      return EAR.bitmap(blob).then(function (bm) {
        if (bm.close) bm.close();
        if (max === 1) { self.blobs = [blob]; self.names = [name || '']; self.dims = []; }
        else { self.blobs.push(blob); self.names.push(name || ''); }
        render(); if (self.onchange) self.onchange(); return true;
      }).catch(function () { fail('Không đọc được ảnh này. Ảnh trước đó được giữ nguyên.'); return false; });
    };
    // Dat lai toan bo khong goi onchange (nap tu du an)
    self.set = function (blobs, names) { self.blobs = blobs.slice(0, max); self.names = (names || []).slice(0, max); self.dims = []; render(); };
    self.max = max;
    self.clear = function () { self.blobs = []; self.names = []; self.dims = []; render(); if (self.onchange) self.onchange(); };
    self.first = function () { return self.blobs[0] || null; };
    // them lan luot de giu dung thu tu va gioi han
    function addList(fs) { Array.prototype.slice.call(fs).reduce(function (p, f) { return p.then(function () { return self.add(f, f.name); }); }, Promise.resolve()); }
    file.addEventListener('change', function () { addList(file.files); file.value = ''; });
    function b(icon, t, fn) { var x = EAR.ibtn(icon, t, { class: 'sm', type: 'button' }); x.onclick = function () { EAR.activeSlot = self; fn(); }; return x; }
    var bar = el('div', { class: 'sbar' },
      b('image', 'Chọn ảnh', function () { file.click(); }),
      b('camera', 'Chụp màn hình', function () { EAR.capture().then(function (bl) { if (bl) self.add(bl, 'chup_man_hinh.png'); }); }),
      b('paste', 'Dán ảnh', function () { EAR.pasteFromClipboard(self); }),
      b('layers', 'Từ kết quả', function () { EAR.pickItems('Chọn ảnh từ kết quả', max === 1 ? 1 : Math.max(1, max - self.blobs.length), 'Dùng ảnh').then(function (l) { if (l) l.reduce(function (p, it) { return p.then(function () { return self.add(it.blob, it.label || 'Kết quả'); }); }, Promise.resolve()); }); }));
    if (opts.label) root.appendChild(el('div', { class: 'slabel', text: opts.label }));
    root.appendChild(view); root.appendChild(bar); root.appendChild(err); root.appendChild(file);
    ['dragenter', 'dragover'].forEach(function (ev) { root.addEventListener(ev, function (e) { e.preventDefault(); root.classList.add('drop'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { root.addEventListener(ev, function (e) { e.preventDefault(); if (ev === 'drop' || !root.contains(e.relatedTarget)) root.classList.remove('drop'); }); });
    root.addEventListener('drop', function (e) {
      var fs = Array.prototype.slice.call(e.dataTransfer.files || []);
      if (!fs.length) return;
      addList(fs);
    });
    root.addEventListener('mouseenter', function () { EAR.activeSlot = self; });
    root.addEventListener('focusin', function () { EAR.activeSlot = self; EAR.$$('.slot.cur').forEach(function (x) { x.classList.remove('cur'); }); root.classList.add('cur'); });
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
    var items = Array.prototype.slice.call((e.clipboardData && e.clipboardData.items) || []);
    var img = items.filter(function (i) { return /^image\//.test(i.type); })[0];
    if (!img) return; // van ban: de trinh duyet dan binh thuong
    var s = EAR.activeSlot && EAR.activeSlot.root.offsetParent ? EAR.activeSlot : (EAR.curSlot && EAR.curSlot());
    if (!s) return;
    e.preventDefault();
    var f = img.getAsFile(); if (f) s.add(f, 'clipboard.png');
  });

  // ---------------------------------------------------------------- chup man hinh kieu Zalo
  EAR.capture = function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      EAR.toast('Trình duyệt này không hỗ trợ chụp màn hình. Hãy dùng Chrome hoặc Edge trên máy tính, hoặc dán ảnh (Ctrl+V).', 'err');
      return Promise.resolve(null);
    }
    var stream = null;
    return navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }).then(function (st) {
      stream = st;
      var v = document.createElement('video'); v.srcObject = st; v.muted = true;
      return v.play().then(function () { return new Promise(function (r) { setTimeout(r, 450); }); }).then(function () {
        var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
        c.getContext('2d').drawImage(v, 0, 0);
        return c;
      });
    }).then(function (full) {
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      return regionPicker(full);
    }).catch(function (e) {
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      EAR.toast('Chưa lấy được ảnh chụp. Bạn có thể dán ảnh (Ctrl+V).', 'err');
      return null;
    });
  };
  function regionPicker(full) {
    return new Promise(function (resolve) {
      var root = el('div', { class: 'capture', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Chọn vùng ảnh chụp' });
      var cv = el('canvas', { class: 'capcv' });
      var dim = el('span', { class: 'num capdim', text: 'Kéo để chọn vùng' });
      var useB = EAR.ibtn('spark', 'Dùng ảnh', { class: 'primary' }), allB = el('button', { text: 'Lấy toàn bộ' }), noB = el('button', { text: 'Huỷ' });
      var bar = el('div', { class: 'capbar' }, el('span', { text: 'Kéo khung để chọn, kéo tay nắm để chỉnh. Enter: dùng ảnh · Esc: huỷ.' }), dim, allB, noB, useB);
      var sc = Math.min((window.innerWidth - 40) / full.width, (window.innerHeight - 90) / full.height, 1);
      cv.width = Math.round(full.width * sc); cv.height = Math.round(full.height * sc);
      var g = cv.getContext('2d'), sel = null, op = null;
      var H = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
      function hpos(r) { return { nw: [r.x, r.y], n: [r.x + r.w / 2, r.y], ne: [r.x + r.w, r.y], e: [r.x + r.w, r.y + r.h / 2], se: [r.x + r.w, r.y + r.h], s: [r.x + r.w / 2, r.y + r.h], sw: [r.x, r.y + r.h], w: [r.x, r.y + r.h / 2] }; }
      function draw() {
        g.drawImage(full, 0, 0, cv.width, cv.height);
        g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, cv.width, cv.height);
        if (sel && sel.w > 1 && sel.h > 1) {
          g.drawImage(full, sel.x / sc, sel.y / sc, sel.w / sc, sel.h / sc, sel.x, sel.y, sel.w, sel.h);
          g.strokeStyle = '#7BC59B'; g.lineWidth = 2; g.strokeRect(sel.x, sel.y, sel.w, sel.h);
          var hp = hpos(sel); g.fillStyle = '#fff';
          H.forEach(function (k) { g.fillRect(hp[k][0] - 4, hp[k][1] - 4, 8, 8); g.strokeRect(hp[k][0] - 4, hp[k][1] - 4, 8, 8); });
          dim.textContent = Math.round(sel.w / sc) + ' × ' + Math.round(sel.h / sc) + ' px';
        }
        useB.disabled = !(sel && sel.w > 4 && sel.h > 4);
      }
      function pos(e) { var r = cv.getBoundingClientRect(); return { x: Math.max(0, Math.min(cv.width, e.clientX - r.left)), y: Math.max(0, Math.min(cv.height, e.clientY - r.top)) }; }
      cv.addEventListener('mousedown', function (e) {
        var p = pos(e);
        if (sel) {
          var hp = hpos(sel), hit = H.filter(function (k) { return Math.abs(hp[k][0] - p.x) < 8 && Math.abs(hp[k][1] - p.y) < 8; })[0];
          if (hit) { op = { t: 'h', h: hit, r: Object.assign({}, sel) }; return; }
          if (p.x > sel.x && p.x < sel.x + sel.w && p.y > sel.y && p.y < sel.y + sel.h) { op = { t: 'm', p: p, r: Object.assign({}, sel) }; return; }
        }
        op = { t: 'n', p: p }; sel = { x: p.x, y: p.y, w: 0, h: 0 };
      });
      function mm(e) {
        if (!op) return; var p = pos(e);
        if (op.t === 'n') sel = { x: Math.min(op.p.x, p.x), y: Math.min(op.p.y, p.y), w: Math.abs(p.x - op.p.x), h: Math.abs(p.y - op.p.y) };
        else if (op.t === 'm') { sel.x = Math.max(0, Math.min(cv.width - sel.w, op.r.x + p.x - op.p.x)); sel.y = Math.max(0, Math.min(cv.height - sel.h, op.r.y + p.y - op.p.y)); }
        else {
          var r = op.r, x1 = r.x, y1 = r.y, x2 = r.x + r.w, y2 = r.y + r.h, h = op.h;
          if (h.indexOf('w') >= 0) x1 = p.x; if (h.indexOf('e') >= 0) x2 = p.x; if (h.indexOf('n') >= 0) y1 = p.y; if (h.indexOf('s') >= 0) y2 = p.y;
          sel = { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
        }
        draw();
      }
      function mu() { op = null; }
      window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
      function cleanup() { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); document.removeEventListener('keydown', kd, true); root.remove(); }
      function finish(all) {
        if (!all && !(sel && sel.w > 4 && sel.h > 4)) return;
        cleanup();
        var rx = 0, ry = 0, rw = full.width, rh = full.height;
        if (!all) { rx = Math.round(sel.x / sc); ry = Math.round(sel.y / sc); rw = Math.round(sel.w / sc); rh = Math.round(sel.h / sc); }
        var out = document.createElement('canvas'); out.width = rw; out.height = rh;
        out.getContext('2d').drawImage(full, rx, ry, rw, rh, 0, 0, rw, rh);
        EAR.canvasToBlob(out, 'image/png').then(resolve);
      }
      function kd(e) { if (e.key === 'Escape') { e.preventDefault(); cleanup(); resolve(null); } else if (e.key === 'Enter') { e.preventDefault(); finish(false); } }
      document.addEventListener('keydown', kd, true);
      useB.onclick = function () { finish(false); }; allB.onclick = function () { finish(true); }; noB.onclick = function () { cleanup(); resolve(null); };
      root.appendChild(bar); root.appendChild(el('div', { class: 'capwrap' }, cv));
      document.body.appendChild(root);
      draw(); noB.focus();
    });
  }

  // ---------------------------------------------------------------- canvas co zoom / keo (toa do theo pixel anh goc)
  // opts: {onDraw(g, v), onDown(p,e)->bool, onMove(p,e), onUp(p,e), onClick(p,e), onDbl(p,e)}
  EAR.canvasView = function (opts) {
    var wrap = el('div', { class: 'cvwrap' }), cv = el('canvas', { class: 'cv' }), empty = el('div', { class: 'cvempty' });
    wrap.appendChild(cv); wrap.appendChild(empty);
    var v = { img: null, w: 0, h: 0, s: 1, ox: 0, oy: 0, cv: cv, wrap: wrap, empty: empty }, pan = null, space = false;
    function size() {
      var r = wrap.getBoundingClientRect(), d = window.devicePixelRatio || 1;
      cv.width = Math.max(10, Math.round(r.width * d)); cv.height = Math.max(10, Math.round(r.height * d));
      cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    }
    v.fit = function () {
      if (!v.img) return; size();
      var d = window.devicePixelRatio || 1, cw = cv.width / d, ch = cv.height / d;
      v.s = Math.min((cw - 24) / v.w, (ch - 24) / v.h); v.ox = (cw - v.w * v.s) / 2; v.oy = (ch - v.h * v.s) / 2; v.draw();
    };
    v.setImage = function (img) { v._sized = false; v.img = img; v.w = img ? img.width : 0; v.h = img ? img.height : 0; wrap.classList.toggle('noimg', !img); v.fit(); if (!img) v.draw(); };
    v.draw = function () {
      var g = cv.getContext('2d'), d = window.devicePixelRatio || 1;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      if (!v.img) return;
      g.setTransform(d * v.s, 0, 0, d * v.s, d * v.ox, d * v.oy);
      g.imageSmoothingQuality = 'high'; g.drawImage(v.img, 0, 0, v.w, v.h);
      if (opts.onDraw) opts.onDraw(g, v);
      if (v.onZoom) v.onZoom(v.s);
    };
    v.toImg = function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left - v.ox) / v.s, (e.clientY - r.top - v.oy) / v.s]; };
    v.px = function (n) { return n / v.s; }; // n pixel man hinh -> don vi anh
    v.zoomAt = function (f, cx, cy) {
      var r = cv.getBoundingClientRect(); if (cx === undefined) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
      var px = cx - r.left, py = cy - r.top, ns = Math.max(0.05, Math.min(20, v.s * f));
      v.ox = px - (px - v.ox) * ns / v.s; v.oy = py - (py - v.oy) * ns / v.s; v.s = ns; v.draw();
    };
    cv.addEventListener('wheel', function (e) { if (!v.img) return; e.preventDefault(); v.zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
    cv.addEventListener('mousedown', function (e) {
      if (!v.img) return;
      if (e.button === 1 || space || (opts.onDown && !opts.onDown(v.toImg(e), e))) { pan = { x: e.clientX, y: e.clientY, ox: v.ox, oy: v.oy }; wrap.classList.add('panning'); e.preventDefault(); }
    });
    window.addEventListener('mousemove', function (e) {
      if (pan) { v.ox = pan.ox + e.clientX - pan.x; v.oy = pan.oy + e.clientY - pan.y; v.draw(); return; }
      if (v.img && opts.onMove) opts.onMove(v.toImg(e), e);
    });
    window.addEventListener('mouseup', function (e) { if (pan) { pan = null; wrap.classList.remove('panning'); return; } if (v.img && opts.onUp) opts.onUp(v.toImg(e), e); });
    cv.addEventListener('dblclick', function (e) { if (v.img && opts.onDbl) opts.onDbl(v.toImg(e), e); });
    document.addEventListener('keydown', function (e) { if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) && wrap.offsetParent) { space = true; wrap.classList.add('canpan'); e.preventDefault(); } });
    document.addEventListener('keyup', function (e) { if (e.code === 'Space') { space = false; wrap.classList.remove('canpan'); } });
    if (window.ResizeObserver) new ResizeObserver(function () { if (!wrap.offsetParent) return; var keep = v.img && v._sized; if (!keep) v.fit(); else { size(); v.draw(); } v._sized = !!v.img; }).observe(wrap);
    wrap.classList.add('noimg');
    return v;
  };
})();
