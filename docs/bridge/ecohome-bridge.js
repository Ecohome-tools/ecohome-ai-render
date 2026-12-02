#!/usr/bin/env node
/* Ecohome AI Render - cau noi chay tren may ban (khong can API key).
 * Web app goi cau noi nay, cau noi goi Codex CLI (goi ChatGPT) hoac Claude CLI (goi Claude)
 * da dang nhap san tren may. Chi dung han muc cua goi dang ky, khong tinh tien token.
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
    var f = path.join(dir, 'in' + (i + 1) + '.jpg');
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

// ---- Tao anh bang Codex (ChatGPT)
function genImage(j, onKill) {
  if (!found.codex) { detect(); }
  if (!found.codex) return Promise.reject(new Error('Chưa cài Codex CLI. Chạy: npm install -g @openai/codex rồi codex login (đăng nhập bằng gói ChatGPT).'));
  var dir = tmpdir('img'), imgs = writeImages(dir, j.images), out = path.join(dir, 'render.png');
  var outF = out.replace(/\\/g, '/');
  var text = [
    'You are running inside a design tool. The attached images are, in order, as described in the brief (image 1 = base image).',
    'Use ONLY the imagegen skill / built-in image tool. Ignore every other skill and plugin: do not brainstorm, plan, ask questions or read other files. Generate the image immediately.',
    'Use your built-in image generation / image editing tool to create the image described below, using image 1 as the base.',
    j.aspect ? 'Required aspect ratio of the output image: ' + j.aspect + '.' : '',
    'Save the FINAL image as a PNG at exactly this path: ' + outF + '. If the tool saves it elsewhere, copy that file to that path byte-for-byte: do NOT resize, crop, re-encode or post-process it. Do not modify any other file. When finished reply only with DONE.',
    '', 'BRIEF:', j.prompt].filter(function (x) { return x !== ''; }).join('\n');
  var pf = path.join(dir, 'prompt.txt'), lf = path.join(dir, 'codex.log');
  fs.writeFileSync(pf, text, 'utf8');
  var effort = ['low', 'medium', 'high'].indexOf(j.effort) >= 0 ? j.effort : 'medium';
  var args = ['exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', q(dir), '-c', 'model_reasoning_effort=' + effort];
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
      var gd = path.join(os.homedir(), '.codex', 'generated_images'), best = null, bt = 0;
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
  var useCodex = (engine === 'codex' || engine === 'auto') && found.codex;
  var useClaude = !useCodex && found.claude;
  if (!useCodex && !useClaude) { detect(); useCodex = !!found.codex && engine !== 'claude'; useClaude = !useCodex && !!found.claude; }
  if (!useCodex && !useClaude) return Promise.reject(new Error('Chưa cài Codex CLI hoặc Claude CLI.'));
  var dir = tmpdir('txt'), imgs = writeImages(dir, j.images);
  var pf = path.join(dir, 'p.txt'), lf = path.join(dir, 'out.txt');
  var text = j.prompt + (j.json ? '\nQUAN TRỌNG: không dùng skill nào, không chạy lệnh, không ghi file. Trả lời NGAY bằng đúng một đối tượng JSON, không thêm chữ nào khác.' : '');
  var cmd;
  if (useCodex) {
    var args = ['exec', '--skip-git-repo-check', '-s', 'read-only', '-C', q(dir), '-c', 'model_reasoning_effort=low'];
    imgs.forEach(function (f) { args.push('-i', q(f)); });
    cmd = q(found.codex) + ' ' + args.join(' ');
  } else {
    if (imgs.length) text += '\nCác ảnh cần xem (dùng công cụ Read): ' + imgs.map(function (f) { return path.basename(f); }).join(', ');
    cmd = q(found.claude) + ' -p --output-format text --allowedTools Read --max-turns 8 --model ' + (/^[a-z0-9.\-]+$/i.test(j.claudeModel || '') ? j.claudeModel : 'sonnet');
  }
  fs.writeFileSync(pf, text, 'utf8');
  var fin = 0;
  var p = runProc(cmd, dir, pf, lf, TXT_TIMEOUT, useCodex ? function () { if (logFinished(lf)) { fin++; return fin >= 3; } return false; } : null);
  onKill(p.kill);
  return p.done.then(function (r) {
    if (r.timeout) throw new Error('Quá 3 phút, đã dừng.');
    var raw = readLog(lf);
    var out = useCodex ? extractTail(raw) : raw;
    cleanup(dir);
    if (!out.trim()) throw new Error('AI không trả kết quả.');
    return { text: out, engine: useCodex ? 'codex' : 'claude' };
  });
}

var server = http.createServer(function (req, res) {
  var okOrigin = cors(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(okOrigin ? 204 : 403); res.end(); return; }
  if (!okOrigin) { send(res, 403, { error: 'Nguồn không được phép.' }); return; }
  if (req.url === '/ping') {
    detect();
    return send(res, 200, { ok: true, name: 'ecohome-bridge', version: '1.0.0', codex: !!found.codex, claude: !!found.claude });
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
  console.log('Ecohome AI Render - cầu nối đang chạy tại http://127.0.0.1:' + PORT);
  console.log('Codex CLI : ' + (found.codex || 'CHƯA CÓ (npm install -g @openai/codex ; codex login)'));
  console.log('Claude CLI: ' + (found.claude || 'chưa có (không bắt buộc)'));
  console.log('Giữ cửa sổ này mở khi dùng web app. Đóng cửa sổ để tắt.');
});
