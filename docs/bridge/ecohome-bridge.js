#!/usr/bin/env node
/* Ecohome AI Render - cau noi chay tren may ban (khong can API key).
 * Web app goi cau noi nay, cau noi goi Codex CLI (goi ChatGPT), Claude CLI (goi Claude)
 * hoac Antigravity CLI - agy (goi Google AI) da dang nhap san tren may. Chi dung han muc cua goi dang ky, khong tinh tien token.
 * Chay: node ecohome-bridge.js   (hoac bam file start-bridge.bat)
 */
'use strict';
var http = require('http');
var fs = require('fs');
var os = require('os');
var path = require('path');
var cp = require('child_process');

var PORT = parseInt(process.env.EAR_PORT || '7788', 10);
var WIN = process.platform === 'win32';
var IMG_TIMEOUT = 7 * 60 * 1000, TXT_TIMEOUT = 3 * 60 * 1000;
var VERSION = '1.2.0';
var WORK = path.join(os.tmpdir(), 'ecohome_bridge');
var ALLOW = /^https:\/\/([a-z0-9-]+\.)?(github\.io)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
var extraOrigin = process.env.EAR_ORIGIN || '';
try { fs.mkdirSync(WORK, { recursive: true }); } catch (e) { /* da co */ }

function log() { console.log.apply(console, [new Date().toLocaleTimeString()].concat([].slice.call(arguments))); }
function q(s) { return '"' + String(s).replace(/"/g, '\\"') + '"'; }

// ---- tim CLI
var found = {};
function which(names) {
  var dirs = (process.env.PATH || '').split(path.delimiter);
  if (WIN && process.env.APPDATA) dirs.push(path.join(process.env.APPDATA, 'npm'));
  if (WIN && process.env.LOCALAPPDATA) dirs.push(path.join(process.env.LOCALAPPDATA, 'agy', 'bin'));
  dirs.push(path.join(os.homedir(), '.local', 'bin'), path.join(os.homedir(), '.npm-global', 'bin'), '/usr/local/bin');
  for (var i = 0; i < dirs.length; i++) for (var j = 0; j < names.length; j++) {
    var f = path.join(dirs[i], names[j]);
    try { if (fs.statSync(f).isFile()) return f; } catch (e) { /* tiep */ }
  }
  return null;
}
function detect() {
  found.codex = process.env.EAR_CODEX || which(WIN ? ['codex.cmd', 'codex.exe', 'codex'] : ['codex']);
  found.claude = process.env.EAR_CLAUDE || which(WIN ? ['claude.cmd', 'claude.exe', 'claude'] : ['claude']);
  found.agy = process.env.EAR_AGY || which(WIN ? ['agy.exe', 'agy.cmd', 'agy'] : ['agy']);
}
detect();

function cors(req, res) {
  var o = req.headers.origin || '';
  if (o && (ALLOW.test(o) || (extraOrigin && o === extraOrigin))) {
    res.setHeader('Access-Control-Allow-Origin', o);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    return true;
  }
  return !o; // khong co Origin (curl) cho qua
}
function send(res, code, obj) {
  var b = Buffer.from(JSON.stringify(obj));
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': b.length });
  res.end(b);
}
function body(req, limit) {
  return new Promise(function (ok, bad) {
    var chunks = [], n = 0;
    req.on('data', function (c) { n += c.length; if (n > limit) { bad(new Error('Dữ liệu quá lớn.')); req.destroy(); } else chunks.push(c); });
    req.on('end', function () { ok(Buffer.concat(chunks).toString('utf8')); });
    req.on('error', bad);
  });
}

// ---- chay tien trinh, tra ve {kill, done:Promise}
function runProc(cmdline, cwd, stdinFile, logFile, timeout, onTick) {
  var full = cmdline + (stdinFile ? ' < ' + q(stdinFile) : '') + ' > ' + q(logFile) + ' 2>&1';
  var child = cp.spawn(full, [], { cwd: cwd, shell: true, windowsHide: true, stdio: 'ignore', detached: !WIN });
  var dead = false, exited = false, t0 = Date.now();
  function kill() {
    if (dead) return; dead = true;
    try {
      if (WIN) cp.spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
      else process.kill(-child.pid, 'SIGKILL');
    } catch (e) { try { child.kill('SIGKILL'); } catch (e2) { /* thoi */ } }
  }
  var done = new Promise(function (res) {
    child.on('exit', function () { exited = true; res({ timeout: false }); });
    var iv = setInterval(function () {
      if (exited) { clearInterval(iv); return; }
      if (onTick && onTick()) { clearInterval(iv); kill(); res({ early: true }); return; }
      if (Date.now() - t0 > timeout) { clearInterval(iv); kill(); res({ timeout: true }); }
    }, 700);
  });
  return { kill: kill, done: done };
}
function readLog(f) { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } }
function logFinished(f) {
  var t = readLog(f);
  return /\ntokens used/i.test(t) && /\nDONE\s*$|\ntokens used\s*[\d,.]*\s*$/i.test(t.replace(/\s+$/, '') + '\n');
}
function writeImages(dir, images) {
  return (images || []).map(function (b64, i) {
    var f = path.join(dir, 'in' + (i + 1) + (/^iVBOR/.test(b64) ? '.png' : '.jpg')); // PNG giu nen trong suot
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    return f;
  });
}
function tmpdir(tag) {
  var d = path.join(WORK, tag + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6));
  fs.mkdirSync(d, { recursive: true });
  return d;
}
function cleanup(d) { setTimeout(function () { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { /* bo qua */ } }, 20000); }

// ---- Codex: model va han muc (doc nhat ky phien cua Codex tren may, khong gui di dau)
function modelArgs(m) { m = String(m || '').trim(); return m && m !== 'auto' && /^[A-Za-z0-9][A-Za-z0-9._\-]{0,60}$/.test(m) ? ['-m', m] : []; }
function codexHome() { return process.env.CODEX_HOME || path.join(os.homedir(), '.codex'); }
function tailOf(f, n) {
  var fd = fs.openSync(f, 'r');
  try { var sz = fs.fstatSync(fd).size, len = Math.min(sz, n), b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, sz - len); return b.toString('utf8'); } finally { fs.closeSync(fd); }
}
function two(n) { return (n < 10 ? '0' : '') + n; }
// => {left5, reset5, leftw, resetw, at, hit} (phan tram CON LAI, thoi gian = ms) hoac null
function quota() {
  var files = [];
  for (var i = 0; i < 4 && files.length < 12; i++) {
    var d = new Date(Date.now() - i * 86400000), dir = path.join(codexHome(), 'sessions', String(d.getFullYear()), two(d.getMonth() + 1), two(d.getDate())), ls = [];
    try { ls = fs.readdirSync(dir); } catch (e) { continue; }
    ls.forEach(function (n) { if (!/^rollout-.*\.jsonl$/.test(n)) return; try { files.push([path.join(dir, n), fs.statSync(path.join(dir, n)).mtimeMs]); } catch (e) { /* bo qua */ } });
  }
  files.sort(function (a, b) { return b[1] - a[1]; });
  var hit = false, now = Date.now();
  for (var k = 0; k < Math.min(12, files.length); k++) {
    var lines; try { lines = tailOf(files[k][0], 300000).split('\n').filter(Boolean); } catch (e) { continue; }
    if (lines.slice(-6).some(function (l) { return l.indexOf('usage_limit_exceeded') >= 0; })) hit = true;
    for (var j = lines.length - 1; j >= 0; j--) {
      if (lines[j].indexOf('"token_count"') < 0 || lines[j].indexOf('"rate_limits"') < 0) continue;
      var h = null; try { h = JSON.parse(lines[j]); } catch (e) { continue; }
      var rl = h.payload && h.payload.rate_limits, ws = rl ? [rl.primary, rl.secondary].filter(function (w) { return w && w.used_percent !== undefined && w.used_percent !== null; }) : [];
      if (!ws.length) continue;
      var r = { at: files[k][1], hit: false };
      ws.forEach(function (w) {
        var s = w.window_minutes > 1440 ? 'w' : '5', end = (w.resets_at || 0) * 1000, past = end > 0 && end <= now;
        r['left' + s] = past ? 100 : Math.max(0, 100 - w.used_percent);
        r['reset' + s] = past ? null : end;
      });
      if (hit) {
        var key = r.leftw !== undefined && r.leftw <= 3 ? 'leftw' : r.left5 !== undefined ? 'left5' : 'leftw';
        if (r[key] < 100) { r[key] = 0; r.hit = true; }
      }
      return r;
    }
  }
  return null;
}
function limitError(lg) {
  if (!/hit your usage limit|usage_limit_exceeded/i.test(lg.slice(-6000))) return null;
  var r = null; try { r = quota(); } catch (e) { /* bo qua */ }
  var t = r && (r.leftw !== undefined && r.leftw <= 3 ? r.resetw : r.reset5), s = '';
  if (t && t > Date.now()) { var d = new Date(t); s = two(d.getHours()) + ':' + two(d.getMinutes()) + (d.toDateString() === new Date().toDateString() ? '' : ' ' + two(d.getDate()) + '/' + two(d.getMonth() + 1)); }
  else { var m = lg.match(/try again at ([^.\r\n]+)/i); s = m ? m[1].trim() : ''; }
  return 'Đã hết hạn mức Codex của gói ChatGPT.' + (s ? ' Dùng lại được lúc ' + s + '.' : '');
}

// ---- Tao anh: chon bo may
function genImage(j, onKill) {
  if (j.engine === 'agy') return genImageAgy(j, onKill);
  return genImageCodex(j, onKill);
}
var IMG_RE = /\.(png|jpe?g|webp)$/i;
function mimeOf(f) { return /\.jpe?g$/i.test(f) ? 'image/jpeg' : /\.webp$/i.test(f) ? 'image/webp' : 'image/png'; }
// tim anh moi nhat (sau moc thoi gian) trong cay thu muc
function newestImage(root, since, skip, depth) {
  var best = null, bt = 0;
  (function walk(d, lv) {
    if (lv > (depth || 6)) return;
    var ls = []; try { ls = fs.readdirSync(d); } catch (e) { return; }
    ls.forEach(function (n) {
      var f = path.join(d, n), st; try { st = fs.statSync(f); } catch (e) { return; }
      if (st.isDirectory()) { if (n !== 'node_modules' && n !== '.git') walk(f, lv + 1); }
      else if (IMG_RE.test(n) && st.size > 0 && st.mtimeMs >= since - 2000 && st.mtimeMs > bt && !(skip && skip(f))) { best = f; bt = st.mtimeMs; }
    });
  })(root, 0);
  return best;
}

// ---- Tao anh bang Antigravity CLI (agy, goi Google AI)
function genImageAgy(j, onKill) {
  if (!found.agy) { detect(); }
  if (!found.agy) return Promise.reject(new Error('Chưa cài Antigravity CLI. Mở PowerShell chạy: irm https://antigravity.google/cli/install.ps1 | iex, rồi chạy agy một lần để đăng nhập Google.'));
  var dir = tmpdir('agy'), imgs = writeImages(dir, j.images), out = path.join(dir, 'render.png');
  var names = imgs.map(function (f) { return path.basename(f); });
  var text = [
    'You are running inside a design tool, in a temporary folder. Work only inside this folder.',
    names.length ? 'Input images in this folder, in order: ' + names.join(', ') + ' (image 1 = ' + names[0] + ' = base image). Look at them before generating.' : '',
    'Use your built-in image generation / image editing capability (Nano Banana) to create the image described in the BRIEF below' + (names.length ? ', using ' + names[0] + ' as the base image and keeping its composition.' : '.'),
    'Do not write code, do not build an app, do not plan, do not ask questions. Generate the image immediately.',
    j.aspect ? 'Required aspect ratio of the output image: ' + j.aspect + '.' : '',
    'Save the FINAL image as a PNG file named render.png in this folder (full path: ' + out.replace(/\\/g, '/') + '). If the image tool saves it elsewhere, copy that file to render.png byte-for-byte without resizing or re-encoding. Do not modify any other file. When finished reply only with DONE.',
    '', 'BRIEF:', j.prompt].filter(function (x) { return x !== ''; }).join('\n');
  var pf = path.join(dir, 'prompt.txt'), lf = path.join(dir, 'agy.log');
  fs.writeFileSync(pf, text, 'utf8');
  var cmd = q(found.agy) + ' -p ' + q('Read the file prompt.txt in the current folder and follow its instructions exactly.') +
    ' --output-format text --dangerously-skip-permissions --print-timeout 7m';
  var last = 0, stable = 0, started = Date.now();
  var p = runProc(cmd, dir, null, lf, IMG_TIMEOUT, function () {
    var sz = 0; try { sz = fs.statSync(out).size; } catch (e) { /* chua co */ }
    if (sz > 0 && sz === last) stable++; else stable = 0;
    last = sz;
    return stable >= 3;
  });
  onKill(p.kill);
  return p.done.then(function (r) {
    if (r.timeout) throw new Error('Antigravity chạy quá 7 phút, đã dừng.');
    var file = null, lg = readLog(lf);
    try { if (fs.statSync(out).size > 0) file = out; } catch (e) { /* khong co */ }
    // anh moi khac trong thu muc tam
    if (!file) file = newestImage(dir, started, function (f) { return names.indexOf(path.basename(f)) >= 0; }, 3);
    // duong dan anh in ra trong log
    if (!file) {
      var m = lg.match(/[A-Za-z]:[\\\/][^\s"'<>|*?]+?\.(?:png|jpe?g|webp)|\/[^\s"'<>|*?]+?\.(?:png|jpe?g|webp)/gi) || [];
      for (var i = m.length - 1; i >= 0 && !file; i--) { try { if (fs.statSync(m[i]).mtimeMs >= started - 2000) file = m[i]; } catch (e) { /* khong ton tai */ } }
    }
    // thu muc du lieu cua Antigravity
    if (!file) {
      var roots = [path.join(os.homedir(), '.gemini'), path.join(os.homedir(), '.antigravity')];
      for (var k = 0; k < roots.length && !file; k++) file = newestImage(roots[k], started, null, 7);
    }
    if (!file) {
      var tail = lg.replace(/\s+/g, ' ').slice(-300);
      if (/authentication required|not authenticated|login/i.test(lg)) throw new Error('Antigravity chưa đăng nhập. Mở cmd chạy agy, chọn Google OAuth để đăng nhập, rồi thử lại.');
      if (/generate_image|image-generator/i.test(lg) && /HTTP 500|INTERNAL|Internal error/i.test(lg)) throw new Error('Máy tạo ảnh của Google (Antigravity) báo lỗi 500. Có thể máy chủ Google đang lỗi tạm thời, hoặc gói hiện tại (Starter Quota) chưa được tạo ảnh. Thử lại sau, hoặc chuyển AI tạo ảnh về Codex trong Cài đặt.');
      if (/quota|rate limit|RESOURCE_EXHAUSTED|baseline/i.test(lg)) throw new Error('Antigravity báo hết hạn mức của gói Google. Log: ' + tail);
      throw new Error('Antigravity chạy xong nhưng không tạo ra ảnh (có thể gói hiện tại không cho tạo ảnh trong CLI). Log: ' + tail);
    }
    var buf = fs.readFileSync(file);
    cleanup(dir);
    return { mime: mimeOf(file), data: buf.toString('base64'), engine: 'agy' };
  });
}

// ---- Tao anh bang Codex (ChatGPT)
function genImageCodex(j, onKill) {
  if (!found.codex) { detect(); }
  if (!found.codex) return Promise.reject(new Error('Chưa cài Codex CLI. Chạy: npm install -g @openai/codex rồi codex login (đăng nhập bằng gói ChatGPT).'));
  var dir = tmpdir('img'), imgs = writeImages(dir, j.images), out = path.join(dir, 'render.png');
  var outF = out.replace(/\\/g, '/');
  var text = [
    'You are running inside a design tool. The attached images are, in order, as described in the brief (image 1 = base image).',
    'Call the built-in image generation tool directly in your first step; its schema is already available, so do NOT open SKILL.md or any other file. Ignore every other skill and plugin: do not brainstorm, plan, ask questions or read other files. Generate the image immediately.',
    'Use your built-in image generation / image editing tool to create the image described below, using image 1 as the base.',
    j.aspect ? 'Required aspect ratio of the output image: ' + j.aspect + '.' : '',
    'Save the FINAL image as a PNG at exactly this path: ' + outF + '. If the tool saves it elsewhere, copy that file to that path once, byte-for-byte, without verifying hashes: do NOT resize, crop, re-encode or post-process it. Do not modify any other file. When finished reply only with DONE.',
    '', 'BRIEF:', j.prompt].filter(function (x) { return x !== ''; }).join('\n');
  var pf = path.join(dir, 'prompt.txt'), lf = path.join(dir, 'codex.log');
  fs.writeFileSync(pf, text, 'utf8');
  var effort = ['low', 'medium', 'high'].indexOf(j.effort) >= 0 ? j.effort : 'medium';
  var args = ['exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', q(dir), '-c', 'model_reasoning_effort=' + effort].concat(modelArgs(j.model));
  imgs.forEach(function (f) { args.push('-i', q(f)); });
  var last = 0, stable = 0, fin = 0;
  var p = runProc(q(found.codex) + ' ' + args.join(' '), dir, pf, lf, IMG_TIMEOUT, function () {
    var sz = 0; try { sz = fs.statSync(out).size; } catch (e) { /* chua co */ }
    if (sz > 0 && sz === last) stable++; else stable = 0;
    last = sz;
    if (stable >= 3) return true;
    if (logFinished(lf)) { fin++; if (fin >= 4) return true; }
    return false;
  });
  onKill(p.kill);
  var started = Date.now();
  return p.done.then(function (r) {
    if (r.timeout) throw new Error('Codex chạy quá 7 phút, đã dừng.');
    var file = null;
    try { if (fs.statSync(out).size > 0) file = out; } catch (e) { /* khong co */ }
    if (!file) {
      var gd = path.join(codexHome(), 'generated_images'), best = null, bt = 0;
      (function walk(d) {
        var ls = []; try { ls = fs.readdirSync(d); } catch (e) { return; }
        ls.forEach(function (n) {
          var f = path.join(d, n), st; try { st = fs.statSync(f); } catch (e) { return; }
          if (st.isDirectory()) walk(f);
          else if (/\.(png|jpe?g|webp)$/i.test(n) && st.mtimeMs >= started - 2000 && st.mtimeMs > bt) { best = f; bt = st.mtimeMs; }
        });
      })(gd);
      file = best;
    }
    if (!file) {
      var lim = limitError(readLog(lf));
      if (lim) throw new Error(lim);
      var lg = readLog(lf).replace(/\s+/g, ' ').slice(-300);
      throw new Error('Codex chạy xong nhưng không tạo ra ảnh. Kiểm tra đã codex login và còn hạn mức tạo ảnh. Log: ' + lg);
    }
    var buf = fs.readFileSync(file);
    cleanup(dir);
    return { mime: /\.jpe?g$/i.test(file) ? 'image/jpeg' : /\.webp$/i.test(file) ? 'image/webp' : 'image/png', data: buf.toString('base64') };
  });
}

// ---- Van ban / JSON bang Codex hoac Claude
function extractTail(raw) { var i = raw.lastIndexOf('\ncodex\n'); return i >= 0 ? raw.slice(i + 7) : raw; }
function genText(j, onKill) {
  var engine = j.engine || 'auto';
  detect();
  var pick = null;
  if (engine === 'codex' || engine === 'claude' || engine === 'agy') pick = found[engine] ? engine : null;
  if (!pick) pick = ['codex', 'claude', 'agy'].filter(function (e) { return found[e]; })[0] || null;
  if (!pick) return Promise.reject(new Error('Chưa cài Codex CLI, Claude CLI hoặc Antigravity CLI.'));
  var useCodex = pick === 'codex', useAgy = pick === 'agy';
  var dir = tmpdir('txt'), imgs = writeImages(dir, j.images);
  var pf = path.join(dir, 'p.txt'), lf = path.join(dir, 'out.txt');
  var text = j.prompt + (j.json ? '\nQUAN TRỌNG: không dùng skill nào, không chạy lệnh, không ghi file. Trả lời NGAY bằng đúng một đối tượng JSON, không thêm chữ nào khác.' : '');
  var cmd;
  if (useCodex) {
    var args = ['exec', '--skip-git-repo-check', '-s', 'read-only', '-C', q(dir), '-c', 'model_reasoning_effort=low'].concat(modelArgs(j.model));
    imgs.forEach(function (f) { args.push('-i', q(f)); });
    cmd = q(found.codex) + ' ' + args.join(' ');
  } else if (useAgy) {
    if (imgs.length) text += '\nCác ảnh cần xem (trong thư mục hiện tại): ' + imgs.map(function (f) { return path.basename(f); }).join(', ');
    text += '\nChỉ đọc file, không sửa hay tạo file nào.';
    cmd = q(found.agy) + ' -p ' + q('Read the file p.txt in the current folder and answer it exactly as instructed. Do not modify any file.') +
      ' --output-format text --dangerously-skip-permissions --print-timeout 3m';
    pf = path.join(dir, 'p.txt');
  } else {
    if (imgs.length) text += '\nCác ảnh cần xem (dùng công cụ Read): ' + imgs.map(function (f) { return path.basename(f); }).join(', ');
    cmd = q(found.claude) + ' -p --output-format text --allowedTools Read --max-turns 8 --model ' + (/^[a-z0-9.\-]+$/i.test(j.claudeModel || '') ? j.claudeModel : 'sonnet');
  }
  fs.writeFileSync(pf, text, 'utf8');
  var fin = 0;
  var p = runProc(cmd, dir, useAgy ? null : pf, lf, TXT_TIMEOUT, useCodex ? function () { if (logFinished(lf)) { fin++; return fin >= 3; } return false; } : null);
  onKill(p.kill);
  return p.done.then(function (r) {
    if (r.timeout) throw new Error('Quá 3 phút, đã dừng.');
    var raw = readLog(lf).replace(/\r\n/g, '\n');
    if (useCodex) { var lim = limitError(raw); if (lim) throw new Error(lim); }
    var out = useCodex ? extractTail(raw) : raw;
    cleanup(dir);
    if (!out.trim()) throw new Error('AI không trả kết quả.');
    return { text: out, engine: pick };
  });
}

var server = http.createServer(function (req, res) {
  var okOrigin = cors(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(okOrigin ? 204 : 403); res.end(); return; }
  if (!okOrigin) { send(res, 403, { error: 'Nguồn không được phép.' }); return; }
  if (req.url === '/ping') {
    detect();
    return send(res, 200, { ok: true, name: 'ecohome-bridge', version: VERSION, codex: !!found.codex, claude: !!found.claude, agy: !!found.agy });
  }
  if (req.url === '/quota') {
    var qt = null; try { qt = quota(); } catch (e) { log('quota loi', e.message); }
    return send(res, 200, qt || { none: true });
  }
  if (req.method === 'POST' && (req.url === '/image' || req.url === '/text')) {
    var killer = null, gone = false;
    res.on('close', function () { if (!res.writableEnded) { gone = true; if (killer) killer(); } });
    body(req, 120 * 1024 * 1024).then(function (s) {
      var j = JSON.parse(s);
      var p = req.url === '/image' ? genImage(j, function (k) { killer = k; if (gone) k(); }) : genText(j, function (k) { killer = k; if (gone) k(); });
      return p;
    }).then(function (r) { if (!gone) send(res, 200, r); })
      .catch(function (e) { log('loi', e.message); if (!gone) send(res, 500, { error: e.message || String(e) }); });
    return;
  }
  send(res, 404, { error: 'Không có đường dẫn này.' });
});
server.on('error', function (e) { console.error(e.code === 'EADDRINUSE' ? 'Cổng ' + PORT + ' đang được dùng, có thể cầu nối đã chạy sẵn.' : e.message); process.exit(1); });
server.listen(PORT, '127.0.0.1', function () {
  console.log('Ecohome AI Render - cầu nối ' + VERSION + ' đang chạy tại http://127.0.0.1:' + PORT);
  console.log('Codex CLI : ' + (found.codex || 'CHƯA CÓ (npm install -g @openai/codex ; codex login)'));
  console.log('Claude CLI: ' + (found.claude || 'chưa có (không bắt buộc)'));
  console.log('Antigravity CLI (agy): ' + (found.agy || 'chưa có (không bắt buộc)'));
  console.log('Giữ cửa sổ này mở khi dùng web app. Đóng cửa sổ để tắt.');
});
