/* Ecohome AI Render Web - bo prompt (port tu plugin) */
(function () {
  'use strict';
  var P = window.EAR_PRESETS, EAR = window.EAR, Q = {};
  EAR.prompts = Q;
  var QH = 'Pay extreme attention to material realism, fine details, clean edges and accurate lighting.';
  function t(s) { return String(s === undefined || s === null ? '' : s).trim(); }
  function findId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function plural(n, a, b) { return n > 1 ? a : b; }

  // ---------------------------------------------------------------- Render
  // s: {sel:{groupId:optId}, brief, materials, extra, neg, edge, pins:n, refs:n, refine:bool, quality:bool}
  Q.render = function (s) {
    var R = P.render, L = [s.refine ? R.base_refine : R.base];
    var edgeOn = !!s.edge && !s.refine;
    if (edgeOn) L.push(R.edge);
    if (t(s.brief)) L.push('Project context: ' + t(s.brief));
    if (t(s.materials)) L.push('Main materials in this project: ' + t(s.materials) + '.');
    R.groups.forEach(function (g) {
      if (g.zone === 'ref') return;
      var o = findId(g.options, (s.sel || {})[g.id] || g['default']) || g.options[0];
      if (o && o.text) L.push(o.text);
    });
    var idx = 2 + (edgeOn ? 1 : 0), pn = s.refine ? 0 : (s.pins || 0), rn = s.refs || 0;
    if (pn > 0) {
      var pe = idx + pn - 1;
      L.push((pn > 1 ? 'Images ' + idx + '-' + pe + ' are approved renders' : 'Image ' + idx + ' is an approved render') + ' of this same project. Keep the same materials, colour palette, lighting mood, decor and overall look as in ' + (pn > 1 ? 'those images' : 'that image') + ', but follow the geometry and camera of image 1.');
      idx += pn;
    }
    if (rn > 0) {
      var g2 = findId(R.groups, 'refmode'), ro = findId(g2.options, (s.sel || {}).refmode || g2['default']) || g2.options[0];
      var en = idx + rn - 1;
      L.push((rn > 1 ? 'Images ' + idx + '-' + en + ' are' : 'Image ' + idx + ' is a') + ' reference image' + (rn > 1 ? 's' : '') + '. ' + (ro && ro.text ? ro.text : ''));
    }
    if (t(s.extra)) L.push('Additional requirements from the designer: ' + t(s.extra));
    if (t(s.neg)) L.push('Avoid: ' + t(s.neg) + '.');
    L.push(R.foot);
    if (s.quality) L.push(QH);
    return L.join('\n');
  };

  // ---------------------------------------------------------------- Hau ky
  function pct(v) { return Math.round(v * 100); }
  function regionLine(prefix, it, i, refIdx, kind) {
    var l = pct(it.x), r = pct(it.x + it.w), tp = pct(it.y), b = pct(it.y + it.h);
    var s = prefix + ' ' + (i + 1) + ' (from ' + l + '% to ' + r + '% of the image width, from ' + tp + '% to ' + b + '% of the image height)';
    var d = t(it.desc);
    if (d) s += ': ' + d + '.';
    if (refIdx) s += kind === 'add'
      ? ' Use reference image ' + refIdx + ' as the exact look of this object (shape, colour, material, proportions)' + (d ? '; the text above refines it.' : '.')
      : ' Use reference image ' + refIdx + ' as the target look (material, colour or appearance).';
    return s;
  }
  Q.compose = function (items, refIndex, note) {
    var L = [];
    L.push('TASK: photo-realistic object insertion into an existing photograph (image editing, not a new render).');
    L.push('Image 1 is the base photograph of the space. Image 2 is the SAME photograph with magenta numbered rectangles that only show WHERE each new object goes. Image 2 is a position guide: the final image must contain NO rectangles, numbers, labels or magenta marks.');
    L.push('Add exactly the following objects, each inside its marked rectangle:');
    items.forEach(function (it, i) { L.push((i + 1) + '. ' + regionLine('Marker', it, i, refIndex[i], 'add').replace(/^Marker (\d+) /, 'Marker $1 ')); });
    L.push('Rules:');
    L.push('- The rectangle is the footprint of the object. Fit the object to it; real-world size must be plausible for the room, and objects must stand on a floor/surface or hang on a wall in a physically correct way.');
    L.push('- Match the perspective, vanishing points, lens, exposure, white balance, colour temperature and image grain of the photograph. Cast soft contact shadows and ambient occlusion consistent with the existing light direction; add natural reflections on glossy floors, glass or metal nearby.');
    L.push('- Keep EVERYTHING else identical to image 1: layout, furniture, materials, walls, lighting, colours, camera framing, aspect ratio and resolution. Only touch pixels needed for the new objects, their shadows and reflections. Do not add any other object or text.');
    L.push('- Result must look like a real photograph: no outlines, no drawn contour lines, no CGI or illustration look.');
    if (t(note)) L.push('- Extra notes from the designer: ' + t(note));
    return L.join('\n');
  };
  var EDIT_RULES = {
    material: 'Change ONLY the material of the target surface/object. Keep its exact geometry, edges, proportions and position. Texture scale, grain direction and panel joints must be physically realistic for the new material, and gloss, reflections and shading must update to match it.',
    color: 'Change ONLY the colour of the target. Keep the material type, texture, grain, gloss and shading; the tone must still react naturally to the scene light and reflections.',
    light: 'Change the LIGHTING of the whole scene as described. Keep every object, layout and material identical; their appearance must adapt consistently to the new light: shadow direction and softness, window light, reflections, colour temperature, glow of lamps.',
    detail: 'Modify or fix the described details only. Keep the design intent, proportions and style of the rest of the scene.'
  };
  Q.EDIT_ACTIONS = [['material', 'Đổi vật liệu'], ['color', 'Đổi màu'], ['light', 'Đổi ánh sáng'], ['detail', 'Sửa chi tiết']];
  Q.edit = function (action, items, refIndex, note, globalText) {
    var L = [];
    L.push('TASK: photo-realistic retouching of an existing photograph (image editing, not a new render).');
    if (!items.length) L.push('Image 1 is the photograph. Apply the edit to the whole image.');
    else L.push('Image 1 is the photograph. Image 2 is the SAME photograph with magenta numbered rectangles that only show WHERE to edit. Image 2 is a position guide: the final image must contain NO rectangles, numbers, labels or magenta marks.');
    L.push(EDIT_RULES[action] || EDIT_RULES.detail);
    if (t(globalText)) L.push('Edit request: ' + t(globalText));
    items.forEach(function (it, i) { L.push(regionLine('Region', it, i, refIndex[i], 'edit')); });
    L.push('Rules: keep everything outside the edited area identical to image 1 (layout, camera, framing, aspect ratio, resolution). Result must look like a real photograph: no outlines, no CGI look, no halos or visible seams around the edited area.');
    if (t(note)) L.push('Extra notes from the designer: ' + t(note));
    return L.join('\n');
  };

  // ---------------------------------------------------------------- Goc phat trien
  Q.angle = function (desc, nExtra, focus, note, quality) {
    var L = [];
    L.push('TASK: create a NEW photograph of the same space/product from a different camera position, based on an approved render.');
    L.push('Image 1 is the approved render.' + (nExtra > 0 ? ' The other ' + nExtra + ' image' + (nExtra > 1 ? 's are' : ' is an') + ' additional approved render' + (nExtra > 1 ? 's' : '') + ' of the same project, to keep materials and style consistent.' : ''));
    L.push('Camera change: ' + desc);
    if (t(focus)) L.push('Focus on: ' + t(focus) + '.');
    L.push('Keep the design identical to the approved render(s): same furniture and built-ins, materials, colours, finishes, decor, lighting mood and time of day, and the same photographic style. Do not redesign anything. Where new areas become visible, extend them plausibly in the same style and do not add major new furniture that is not implied.');
    L.push('Result must look like a real photograph: no outlines, no CGI look, full-frame camera look.');
    if (t(note)) L.push('Extra notes from the designer: ' + t(note));
    if (quality) L.push(QH);
    return L.join('\n');
  };
  Q.magic = function (note, n) {
    var L = [];
    L.push('Bạn là đạo diễn hình ảnh kiến trúc và nhiếp ảnh gia công trình chuyên nghiệp, hỗ trợ một nhà thiết kế người Việt.');
    L.push('Đính kèm 1 ảnh render của một công trình (ngoại thất, nội thất hoặc sản phẩm). Hãy NHÌN KỸ ảnh để biết đó là loại công trình gì, vật liệu nào, chi tiết đặc trưng nào, bối cảnh và ánh sáng ra sao.');
    L.push('Nhiệm vụ: đề xuất đúng ' + n + ' góc camera nghệ thuật KHÁC NHAU để chụp lại chính công trình này, giữ nguyên thiết kế và vật liệu. Phải đa dạng:');
    L.push('- toàn cảnh (hero, chính diện đối xứng, chéo 3/4, tầm mắt người đi bộ, flycam, góc thấp dựng, góc cao);');
    L.push('- cận cảnh các chi tiết CÓ THẬT trong ảnh (nêu đúng tên vật liệu/chi tiết bạn thấy: lam gỗ, mặt đá, tay nắm, khung kính, cây xanh, bậc thềm, đèn…);');
    L.push('- nghệ thuật: qua tiền cảnh (cành cây, lan can, khung cửa), phản chiếu mặt kính hoặc mặt nước, ngược sáng, bóng đổ nổi bật, chạng vạng đèn bật, nét chụp tele nén phối cảnh, góc nhìn từ bên trong ra ngoài hoặc ngược lại;');
    L.push('- chi tiết tạo cảm xúc: cảnh sinh hoạt, ánh sáng len qua khe, texture macro.');
    L.push('Mỗi góc phải khả thi về hình học với công trình trong ảnh, không đòi hỏi thấy phần quá xa phần đã có trong ảnh.');
    if (t(note)) L.push('Ghi chú của nhà thiết kế: ' + t(note));
    L.push('Trả lời CHỈ bằng một đối tượng JSON, không thêm chữ nào khác, đúng dạng:');
    L.push('{"goc":[{"ten":"tên ngắn tiếng Việt, tối đa 6 từ","nhom":"toàn cảnh|cận cảnh|nghệ thuật","prompt":"mô tả bằng TIẾNG ANH, 1-2 câu, nói rõ vị trí máy, độ cao, hướng nhìn, tiêu cự (mm), khẩu độ/độ sâu trường ảnh, bố cục và đối tượng trong khung"}]}');
    return L.join('\n');
  };

  // ---------------------------------------------------------------- Nhieu goc
  // o: {nViews, names[], nRef, materials, brief, real}
  Q.describe = function (o) {
    var names = o.names.map(function (n, i) { return (i + 1) + ') ' + n; }).join('; ');
    var T = [];
    T.push('Bạn là chuyên gia dựng hình nội thất, hỗ trợ một nhà thiết kế nội thất/đồ gỗ người Việt.');
    T.push('Đính kèm gồm ' + o.names.length + ' ảnh của CÙNG một công trình, theo thứ tự ảnh 1..' + o.names.length + ', mỗi ảnh là một góc nhìn: ' + names + '.');
    if (o.nRef > 0) T.push('Tiếp theo là ' + o.nRef + ' ảnh tham khảo phong cách (KHÔNG phải ảnh của công trình, chỉ để lấy phong cách, tông màu, vật liệu, không khí, ánh sáng).');
    T.push('Vật liệu của dự án (chỉ tham khảo, có thể thiếu/sai): ' + (t(o.materials) || 'không có') + '.');
    T.push('Mô tả của nhà thiết kế (giữ ý chính): ' + (t(o.brief) || 'không có') + '.');
    if (o.real) T.push('Ảnh này sẽ được chuyển thành ẢNH CHỤP THẬT. Hãy mô tả vật liệu THẬT của từng bề mặt/đồ vật (vân, màu, độ bóng, độ cảm khi nhìn và chạm) và gợi ý bối cảnh thực tế phù hợp (không gian xung quanh, cửa sổ nhìn ra gì, thời điểm trong ngày). Trong "boi_canh" ghi bối cảnh thực tế đó.');
    T.push('Nhiệm vụ: tạo "bản khoá đồng bộ" để mọi góc khi render ra cùng một hướng sáng, cùng vật liệu, cùng bối cảnh. Không bịa vật thể không nhìn thấy trong ảnh.');
    T.push('Với "anh_sang": chọn MỘT phương án duy nhất cho cả công trình, nêu hướng nguồn sáng chính theo hướng trong không gian (ví dụ "từ cửa sổ bên trái khi nhìn từ góc 1"), loại ánh sáng, nhiệt độ màu, độ cứng của bóng đổ, thời điểm trong ngày. Nếu ảnh có bóng nắng thì bám theo bóng đó.');
    T.push('Với "goc_nhin": mỗi ảnh một mục, nói rõ nhìn về hướng nào so với không gian, góc máy (ngang tầm mắt/cao/thấp, ống kính rộng hay hẹp) và thấy những gì.');
    T.push('Chỉ trả về MỘT đối tượng JSON, không có lời dẫn, không bao trong khối code, đúng khuôn:');
    T.push('{"boi_canh":"<loại không gian, bố cục, phong cách chung, ngắn gọn>","anh_sang":"<như yêu cầu>","vat_lieu":[{"vi_tri":"<bề mặt/đồ vật>","vat_lieu":"<vật liệu + vân + màu + độ bóng>"}],"phong_cach_tham_chieu":"<tóm tắt phong cách rút ra từ ảnh tham khảo, để chuỗi rỗng nếu không có ảnh tham khảo>","goc_nhin":[{"anh":1,"huong_nhin":"","goc_may":"","thay_gi":""}]}');
    T.push('Tối đa 12 dòng trong "vat_lieu". Viết tiếng Việt có dấu, ngắn gọn, rõ ràng.');
    return T.join('\n');
  };
  Q.lockFields = function (h) {
    var mats = (Array.isArray(h.vat_lieu) ? h.vat_lieu : []).filter(function (m) { return m && typeof m === 'object'; }).map(function (m) { return '- ' + m.vi_tri + ': ' + m.vat_lieu; });
    var views = (Array.isArray(h.goc_nhin) ? h.goc_nhin : []).filter(function (g) { return g && typeof g === 'object'; }).map(function (g) { return g.anh + ') Nhìn ' + g.huong_nhin + '; góc máy: ' + g.goc_may + '; thấy: ' + g.thay_gi; });
    return { ctx: t(h.boi_canh), light: t(h.anh_sang), mats: mats.join('\n'), style: t(h.phong_cach_tham_chieu), views: views.join('\n') };
  };
  Q.lockText = function (lock, viewLine) {
    var L = [];
    L.push('PROJECT LOCK: the following is IDENTICAL in every view of this project. Do not vary it between views.');
    if (t(lock.ctx)) L.push('- Setting: ' + lock.ctx);
    if (t(lock.light)) L.push('- Lighting (one single light setup for all views; same direction, colour temperature, time of day and shadow softness): ' + lock.light);
    if (t(lock.mats)) L.push('- Materials (same finish, colour and grain everywhere):\n' + lock.mats);
    if (t(lock.style)) L.push('- Style taken from the reference images: ' + lock.style);
    if (t(viewLine)) L.push('THIS VIEW: ' + viewLine);
    return L.join('\n');
  };
  Q.viewLine = function (lock, i, name) {
    var lines = t(lock.views).split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var re = new RegExp('^' + (i + 1) + '\\s*[\\)\\.:]\\s*');
    var mine = lines.filter(function (x) { return re.test(x); })[0];
    return 'view "' + name + '"' + (mine ? ' - ' + mine.replace(re, '') : '');
  };
  // o: {name, hasMaster, pins, refs, core, quality}
  Q.multi = function (o, lock, i) {
    var idx = 2, L = [];
    L.push('Image 1 is the viewport screenshot of the view "' + o.name + '". Follow its geometry, camera position and framing exactly.');
    if (o.hasMaster) { L.push('Image ' + idx + ' is the MASTER render of this same project, already approved: copy its lighting direction, materials, colour palette, decor and mood exactly, but NOT its camera or composition.'); idx++; }
    if (o.pins > 0) {
      var e = idx + o.pins - 1;
      L.push((o.pins > 1 ? 'Images ' + idx + '-' + e + ' are approved renders' : 'Image ' + idx + ' is an approved render') + ' of this same project: keep the same lighting direction, materials, colour palette, decor and mood, but follow the geometry and camera of image 1.');
      idx += o.pins;
    }
    if (o.refs > 0) {
      var e2 = idx + o.refs - 1;
      L.push((o.refs > 1 ? 'Images ' + idx + '-' + e2 + ' are' : 'Image ' + idx + ' is a') + ' style reference' + (o.refs > 1 ? 's' : '') + ': take only style, palette and atmosphere, never the layout.');
    }
    if (t(o.core)) L.push(o.core);
    L.push(Q.lockText(lock, Q.viewLine(lock, i, o.name)));
    if (o.quality) L.push(QH);
    return L.join('\n');
  };

  // ---------------------------------------------------------------- Anh that
  Q.SKETCH = P.sketch;
  Q.sketch = function (style, note) {
    var L = [];
    L.push('TASK: redraw the attached image as ' + (P.sketch[style] || P.sketch.watercolor) + '.');
    L.push('Keep the exact composition, camera framing, proportions, layout and every object. Keep the main colour palette and the feel of each material in loose washes, but simplify texture.');
    L.push('Remove the 3D-render look completely: no CG shading, no texture mapping, no uniform-thickness outlines, no photographic detail. It must look hand painted. Do not add or remove objects.');
    if (t(note)) L.push('Notes: ' + t(note));
    return L.join('\n');
  };
  // o: {ctxPhoto:bool, pins:n, refs:n, ctxText, brief, materials, extra, neg, quality}
  Q.photo = function (o) {
    var idx = 2, L = [];
    L.push('TASK: turn the attached hand-drawn sketch into a real photograph of the finished, built space.');
    L.push('Image 1 is the sketch. Follow its composition, camera framing, geometry, proportions and layout exactly, but it is only a drawing: recreate everything as real physical objects and real materials, photographed with a full-frame camera (35mm lens, f/8), natural exposure, true colours, real light and soft shadows, subtle grain.');
    L.push('The output must contain no brush strokes, no pencil lines, no outlines and no paper texture. Seams between panels look like thin shadow gaps, never black lines.');
    if (o.ctxPhoto) { L.push('Image ' + idx + ' is a photograph of the real surroundings: use it as the actual environment (view through windows, outdoor setting, ambient light) and integrate it naturally with correct perspective and light.'); idx++; }
    if (o.pins > 0) {
      var e = idx + o.pins - 1;
      L.push((o.pins > 1 ? 'Images ' + idx + '-' + e + ' are approved photos' : 'Image ' + idx + ' is an approved photo') + ' of this project: match their materials, colours and lighting mood.');
      idx += o.pins;
    }
    if (o.refs > 0) {
      var e2 = idx + o.refs - 1;
      L.push((o.refs > 1 ? 'Images ' + idx + '-' + e2 + ' are' : 'Image ' + idx + ' is a') + ' style reference' + (o.refs > 1 ? 's' : '') + ': match their colour tone, material gloss and atmosphere; never copy their layout.');
    }
    if (t(o.ctxText)) L.push('Real-world setting: ' + t(o.ctxText) + '.');
    if (t(o.brief)) L.push('Project context: ' + t(o.brief));
    if (t(o.materials)) L.push('Materials (apply each to its matching surface, with its real grain, gloss and colour):\n' + t(o.materials));
    if (t(o.extra)) L.push('Additional requirements: ' + t(o.extra));
    if (t(o.neg)) L.push('Avoid: ' + t(o.neg) + '.');
    if (o.quality) L.push(QH);
    return L.join('\n');
  };

  // ---------------------------------------------------------------- Upscale
  Q.enhance = function (strength) {
    var L = [];
    L.push('TASK: enhance and upscale the attached photograph. Output the sharpest, highest-resolution version you can, with the same aspect ratio.');
    L.push('Keep composition, camera angle, objects, layout, proportions, colours, materials, lighting and any text exactly as in the source. Do not add, remove or move any object.');
    if (strength === 'more') L.push('Reconstruct plausible fine detail wherever the source is soft or smeared: wood grain and pores, fabric weave and fibres, stone and tile texture, grout lines, metal brushing, glass reflections, small hardware. Add natural photographic micro-contrast and subtle film grain. Detail must be consistent with the material that is already there.');
    else L.push('Be faithful: increase sharpness and clarity, remove blur, compression noise and AI artefacts, and crisp up fine texture that is already visible (wood grain, fabric, stone, metal). Do not invent new design elements.');
    L.push('The result must look like a real, high-quality photograph: no outlines, no illustration or CGI look, no halos from over-sharpening.');
    return L.join('\n');
  };
  function tilePos(r, c, g) {
    var v = g === 1 ? 'middle' : (r === 0 ? 'top' : (r === g - 1 ? 'bottom' : 'middle'));
    var h = g === 1 ? 'centre' : (c === 0 ? 'left' : (c === g - 1 ? 'right' : 'centre'));
    return v + '-' + h;
  }
  Q.tile = function (o, r, c) {
    var g = o.grid, L = [];
    L.push('TASK: restore and enhance image 1, which is a crop from the ' + tilePos(r, c, g) + ' part of a larger photograph (tile row ' + (r + 1) + ' of ' + g + ', column ' + (c + 1) + ' of ' + g + '). Image 2 shows the whole photograph for context only; never copy image 2 into the output.');
    L.push('Output the same crop, sharper and richer in fine detail, with the SAME framing and aspect ratio as image 1.');
    if (o.strength === 'more') L.push('Reconstruct plausible fine detail wherever the crop is soft or smeared: wood grain and pores, fabric weave, stone and tile texture, grout, brick and mortar joints, plaster grain, metal brushing, glass reflections, small hardware, foliage leaves, signage edges. Add natural photographic micro-contrast. Every new detail must be consistent with the material already there.');
    else L.push('Be faithful: remove blur, compression noise and AI artefacts, crisp up every edge and the texture that is already visible (wood grain, fabric, stone, metal, foliage). Do not invent new design elements.');
    L.push('Keep EXACTLY the same content: every object, edge, line, position, proportion, colour, white balance, exposure, shadow and highlight. Do not add, remove, move or restyle anything. Content at the borders of the crop must stay identical, because tiles are stitched back together.');
    L.push('The result must look like part of one real, high-quality photograph: no halos from over-sharpening, no painterly or plastic smoothing, no borders, no text, no watermark.');
    return L.join('\n');
  };

  // ---------------------------------------------------------------- Len y tuong (ngoai that)
  // o: {type,setting,light,camera,fid,note,neg,moodGen:bool,moods:n,pins:n,quality}; style = muc CON.styles
  Q.concept = function (o, style) {
    var C = P.con, type = findId(C.types, o.type) || C.types[0], set = findId(C.settings, o.setting), lit = findId(C.lights, o.light), cam = findId(C.cameras, o.camera), fid = findId(C.fidelity, o.fid) || C.fidelity[0];
    var idx = 2, L = [];
    L.push('TASK: design a finished architectural concept for ' + type.text + ', shown as a real exterior photograph.');
    L.push('Image 1 is a simple massing / block model of the building (plain volumes, no real materials). Treat it ONLY as the 3D massing and camera; it has no design yet.');
    L.push(fid.text);
    L.push('Architectural style: ' + style.text);
    L.push('Material palette to design with: ' + style.mood + '.');
    if (o.moodGen) { L.push('Image ' + idx + ' is a generated material moodboard for this style: take its materials, colours, textures and finishes and apply them to the matching parts of the building. Never copy its layout.'); idx++; }
    if (o.moods > 0) {
      var e = idx + o.moods - 1;
      L.push((o.moods > 1 ? 'Images ' + idx + '-' + e + ' are moodboards' : 'Image ' + idx + ' is a moodboard') + ' supplied by the architect: follow their colour tone, materials, finishes and atmosphere closely; never copy their composition.');
      idx += o.moods;
    }
    if (o.pins > 0) {
      var e2 = idx + o.pins - 1;
      L.push((o.pins > 1 ? 'Images ' + idx + '-' + e2 + ' are approved renders' : 'Image ' + idx + ' is an approved render') + ' of this project: keep the design language consistent with them.');
    }
    if (set) L.push('Surroundings: ' + set.text);
    if (lit) L.push('Lighting and sky: ' + lit.text);
    if (cam && o.fid !== 'strict') L.push('Camera: ' + cam.text);
    else L.push('Camera: keep exactly the camera position, angle and framing of image 1. Professional architectural photography: straight verticals, no exaggerated wide-angle distortion, deep focus at f/8-f/16.');
    L.push('Make the building the clear hero. Add believable human-scale details: entrance, signage zone, planters, lighting fixtures, a few people and vehicles where they fit the setting. Real materials with micro-texture, accurate reflections in glass, soft global illumination, subtle imperfections.');
    if (t(o.note)) L.push("Architect's notes: " + t(o.note));
    if (t(o.neg)) L.push('Avoid: ' + t(o.neg) + '.');
    L.push('Output exactly ONE image with the same aspect ratio as image 1. No text, no labels, no watermark, no borders. It must look like a photograph, not a CGI render, sketch or drawing.');
    if (o.quality) L.push(QH);
    return L.join('\n');
  };
  Q.mood = function (o, style) {
    var type = findId(P.con.types, o.type) || P.con.types[0], L = [];
    L.push('TASK: create a high-end architectural material moodboard for ' + style.label + ' style, for ' + type.text + '.');
    L.push('Image 1 only shows the building this board is for. Do NOT draw or copy that building.');
    L.push('Compose a clean flat-lay collage of realistic physical material samples with tactile realism: ' + style.mood + '. Add a few small swatches for colour harmony and one or two plant cuttings suitable for the landscape.');
    L.push('Soft neutral background, subtle shadows, precise alignment, layered geometric arrangement, every sample fully visible and not cropped. No text, no labels, no numbers, no logos, no buildings, no people.');
    L.push('Mood: ' + style.text);
    return L.join('\n');
  };

  // ---------------------------------------------------------------- Y tuong noi that
  // o: {room, fid, moodfid, zones[{color,name,mat}], map:bool, moodGen:bool, moods:n, pins:n, table, opts{}, note, neg, quality}
  Q.interior = function (o, style) {
    var I = P.int, room = findId(I.rooms, o.room) || I.rooms[0], fid = findId(I.fidelity, o.fid) || I.fidelity[0], mf = findId(I.moodfid, o.moodfid) || I.moodfid[0];
    var idx = 2, L = [];
    L.push('TASK: design a finished interior concept for ' + room.text + ', shown as a real interior photograph.');
    L.push('Image 1 is the view of the space: it defines the room geometry, the layout of every object and the camera. Its colours and materials are only placeholders.');
    if (o.map && o.zones.length) {
      L.push('Image ' + idx + ' is a colour zone map of the SAME view: each object or surface is filled with one flat colour. Use it only to know what each object is and exactly where it is. The final image must NOT show these flat colours. Zones:');
      o.zones.forEach(function (z) { L.push('- ' + z.color + ' = ' + z.name + (t(z.mat) ? ' (finish: ' + t(z.mat) + ')' : '')); });
      idx++;
    }
    L.push(fid.text);
    L.push('Interior style: ' + style.text);
    var hasMood = false;
    if (o.moodGen) { L.push('Image ' + idx + ' is a generated material moodboard for this style: apply its materials, colours and finishes to the matching surfaces and furniture. Never copy its layout.'); idx++; hasMood = true; }
    if (o.moods > 0) {
      var e = idx + o.moods - 1;
      L.push((o.moods > 1 ? 'Images ' + idx + '-' + e + " are the designer's moodboards" : 'Image ' + idx + " is the designer's moodboard") + '; never copy their composition.');
      idx += o.moods; hasMood = true;
    }
    if (hasMood) { L.push(mf.text); L.push('Base material palette of the style (use only where the moodboard does not specify): ' + style.mood + '.'); }
    else L.push('Material palette: ' + style.mood + '.');
    if (t(o.table)) L.push('Material schedule (apply each to its item exactly):\n' + t(o.table));
    if (o.pins > 0) {
      var e2 = idx + o.pins - 1;
      L.push((o.pins > 1 ? 'Images ' + idx + '-' + e2 + ' are approved renders' : 'Image ' + idx + ' is an approved render') + ' of this project: keep the design language consistent with them.');
    }
    I.groups.forEach(function (g) { var op = findId(g.options, (o.opts || {})[g.id]); if (op && op.text) L.push(op.text); });
    L.push('Interior photography: keep the camera of image 1, straight vertical lines, natural exposure, realistic global illumination with soft contact shadows, real material micro-texture (wood grain, fabric weave, stone veining), thin shadow gaps at joinery seams, styled but lived-in with a few tasteful accessories and plants.');
    if (t(o.note)) L.push("Designer's notes: " + t(o.note));
    if (t(o.neg)) L.push('Avoid: ' + t(o.neg) + '.');
    L.push('Output exactly ONE photograph with the same framing as image 1. No text, no labels, no flat zone colours, no outlines, no CGI look.');
    if (o.quality) L.push(QH);
    return L.join('\n');
  };
  Q.intMood = function (o, style) {
    var room = findId(P.int.rooms, o.room) || P.int.rooms[0], L = [];
    L.push('TASK: create a high-end interior material moodboard for ' + style.label + ' style, for ' + room.text + '.');
    L.push('Image 1 only shows the room this board is for. Do NOT draw or copy the room.');
    L.push('Compose a clean flat-lay collage of realistic physical samples with tactile realism: ' + style.mood + '. Include wood and stone samples, fabric swatches, a metal hardware piece, a paint chip strip and one small plant cutting.');
    L.push('Soft neutral background, gentle shadows, precise alignment, every sample fully visible. No text, no labels, no logos, no people, no furniture renders.');
    L.push('Mood: ' + style.text);
    return L.join('\n');
  };
  Q.zoneMap = function () {
    return ['TASK: produce a flat-colour segmentation map of the attached interior image, with EXACTLY the same framing, perspective and aspect ratio.',
      'Fill every distinct object or surface (each piece of furniture, each built-in cabinet, wall panel, TV unit, bed, sofa, table, curtain, door, window, lamp, and the floor, walls and ceiling) with ONE solid, fully saturated, flat colour. Every object gets a different colour; use pure black for empty background.',
      'No shading, no gradients, no textures, no outlines, no text, no labels. Object edges must follow the real object outlines precisely.'].join('\n');
  };
  Q.zoneNames = function (list) {
    return ['Bạn là kiến trúc sư nội thất người Việt.',
      'Ảnh 1 là góc nhìn một không gian nội thất. Ảnh 2 là CÙNG góc nhìn đó, mỗi đồ vật/bề mặt được tô một màu phẳng.',
      'Danh sách màu và tên tạm hiện có:\n' + list.map(function (z) { return '- ' + z.color + ': ' + z.name; }).join('\n'),
      'Với MỖI màu, nhìn vùng tương ứng ở ảnh 2 và hình dạng ở ảnh 1 để gọi đúng tên đồ vật bằng tiếng Việt ngắn gọn (ví dụ: tủ quần áo, giường, vách đầu giường, kệ tivi, sofa, bàn trà, tủ bếp dưới, tủ bếp trên, đảo bếp, bàn ăn, rèm, cửa sổ, cửa đi, đèn thả, tường, sàn, trần). Nếu tên tạm đã đúng thì giữ. Nếu màu không thấy trong ảnh 2 thì ghi "khong_thay": true.',
      'Trả về CHỈ một đối tượng JSON đúng dạng: {"vung":[{"mau":"#rrggbb","ten":"...","khong_thay":false}]}'].join('\n');
  };
  Q.moodTable = function (n, items) {
    return ['Bạn là chuyên gia vật liệu nội thất người Việt.',
      'Đính kèm ' + n + ' ảnh moodboard của cùng một phương án nội thất. Hãy đọc kỹ: bảng màu, loại vật liệu, vân, độ bóng, kim loại, vải, đá, gỗ, đèn.',
      'Các hạng mục cần gán vật liệu: ' + (items.length ? items : ['Tường', 'Sàn', 'Trần', 'Tủ', 'Cửa', 'Rèm', 'Đèn']).join(', ') + '.',
      'Lập bảng: mỗi hạng mục một dòng, chọn vật liệu PHÙ HỢP NHẤT lấy từ moodboard (không bịa vật liệu không có trong moodboard). Thêm "tong_the" tóm tắt bảng màu và không khí chung.',
      'Trả về CHỈ một đối tượng JSON đúng dạng: {"bang":[{"hang_muc":"","vat_lieu":"","mau":"","be_mat":"mờ/bóng/vân..."}],"tong_the":""}'].join('\n');
  };
})();
