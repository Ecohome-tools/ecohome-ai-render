/* Ecohome AI Render Web 3 - prompt an dung chung, doi chieu tung chu voi plugin (sinh tu Ruby, khong sua tay phan than ham) */
(function () {
  'use strict';
  var Q = window.EAR.prompts;
  var REAL_MATERIALS = Q.REAL_MATERIALS = ["Wood / veneer: true species character, directional grain that follows the length of each board or panel, fine pores, natural tone variation between boards, satin sheen that changes with viewing angle; no repeated or stretched grain.", "Laminate / melamine / acrylic / lacquered panels: perfectly flat industrial surface, exact sheen (matt, satin or gloss) with matching reflections, crisp edge banding, even 2-3 mm shadow gaps between doors and drawers.", "Stone / marble / quartz / terrazzo: depth under the polish, irregular non-repeating veining or aggregate, veins continuing logically over edges, real slab thickness and joints.", "Tile / brick / concrete / plaster: real grout width and depth, slight tone shift between units, fine aggregate, trowel marks and pinholes, soft relief under raking light.", "Painted walls and ceilings: very fine roller texture, smooth light falloff and subtle colour bounce from nearby surfaces, never a flat digital fill.", "Metal: correct type (brushed, polished, powder-coated, brass, black steel), brushing direction, stretched anisotropic highlights, real reflections of the actual room.", "Glass / mirror: visible edge thickness and slight tint, Fresnel reflections that increase at grazing angles, physically correct reflections and refraction of the surrounding scene.", "Fabric / leather / rugs: readable weave, pile or grain at the right scale, seams and stitching, soft folds and compression where weight rests, light absorbed rather than shining.", "Plants / ground / water / roofing: individual irregular leaves with translucency, natural variation of soil, paving and grass, believable reflections and ripples."];
  var ROOM_GROUPS = Q.ROOM_GROUPS = ["Vật liệu", "Ánh sáng", "Ngoại cảnh", "Thời tiết / thời điểm", "Đồ rời & trang trí"];
  var ROOM_STYLE_LOCK = Q.ROOM_STYLE_LOCK = ["Ánh sáng", "Thời tiết / thời điểm"];
  var ROOM_STYLE_AMT = Q.ROOM_STYLE_AMT = {"light": "Apply the style subtly (about 30-40%): a gentle shift toward the reference look.", "mid": "Apply the style clearly (about 60-70%): the result should obviously share the reference look.", "strong": "Apply the style fully: match the reference colour grade and lighting mood as closely as possible."};
  var SITE_ROLES = Q.SITE_ROLES = ["base_left", "base_right", "top_left", "top_right"];
  var SITE_SPACE = Q.SITE_SPACE = {"living_room": "living room", "bedroom": "bedroom", "kitchen": "kitchen / dining", "bathroom": "bathroom", "office": "office", "shop": "shop / showroom", "facade": "building facade / exterior", "garden": "garden / outdoor", "other": "space"};
  var SITE_CONTACT = Q.SITE_CONTACT = {"floor": "the object stands on the floor", "floor_and_wall": "the object stands on the floor and touches the wall behind it", "wall": "the object is mounted on the wall", "ceiling": "the object hangs from / is mounted on the ceiling", "ground": "the building / object sits on the ground"};
  var SITE_FIDELITY = Q.SITE_FIDELITY = {"concept_presentation": "CONCEPT PRESENTATION: a clean, attractive design-review image; the site may be tidied (clutter removed) but its architecture, openings and materials must remain recognisable.", "site_accurate": "SITE ACCURATE: stay as close as possible to the real site photo (same clutter level, same imperfections, same colours); only re-project it to the new camera."};
  var COL_STYLES = Q.COL_STYLES = {"editorial": ["Tạp chí", "an interior design magazine editorial spread: generous white space, refined asymmetric layout, elegant serif headline, thin rules, small captions"], "moodboard": ["Moodboard", "an interior design moodboard: overlapping photo cut-outs on a soft neutral paper background, a row of 4-6 colour swatches sampled from the photos, small material chips, tidy but organic arrangement"], "grid": ["Lưới tối giản", "a clean minimal grid: photos in a precise grid with equal thin white gutters, calm and architectural, very restrained typography"], "hero": ["Poster 1 ảnh chính", "an exhibition-style poster: one dominant hero photo taking most of the canvas, 2-4 small inset photos aligned along one edge, strong bold headline"], "polaroid": ["Polaroid / scrapbook", "a warm scrapbook collage: photos as polaroid prints with white borders, slightly rotated, a few with tape pieces, on a textured paper background, handwritten-style accents"], "film": ["Dải phim điện ảnh", "a cinematic film strip / storyboard layout on a dark background: wide letterboxed frames in a sequence, subtle film grain, minimal light typography"], "social": ["Bài đăng mạng xã hội", "a bold social media post for an interior studio: punchy layout, large headline, high contrast, modern sans-serif, clear brand area, eye-catching on a phone screen"]};
  var COL_DENSITY = Q.COL_DENSITY = {"none": "No text at all anywhere in the image.", "low": "Very little text (about 5% of the canvas): only a short title, small and discreet.", "mid": "Moderate text (about 10-15% of the canvas): a title plus one or two short lines or captions.", "high": "Text-rich (about 25-30% of the canvas): a large headline, a short descriptive paragraph and small captions or labels, still well organised and readable."};
  var COL_CONTENT = Q.COL_CONTENT = {"title": "project title with a short tagline", "concept": "a short description of the design concept and style", "materials": "material and finish callouts (short labels naming the materials, placed near where they appear)", "quote": "a short inspirational quote about living spaces and design", "promo": "a promotional message for an interior design and furniture studio with a call to action"};
  var SPEC_GROUPS = Q.SPEC_GROUPS = ["Không gian", "Phong cách", "Bảng màu", "Ánh sáng", "Vật liệu", "Giữ nguyên", "Tránh"];
  var EL_KEEP = Q.EL_KEEP = "Use image 1 as the exact source: keep the identical camera, framing, perspective, geometry, object positions and proportions pixel-aligned with image 1. Output must have the same aspect ratio as image 1.";
  var EL_PASSES = Q.EL_PASSES = {"clay": ["Clay / AO", "Convert image 1 into a clay render pass: every surface becomes plain matte light-grey clay with no textures and no colours, keep the same lighting direction, soft ambient occlusion in corners and contact shadows."], "light": ["Ánh sáng (lightmap)", "Produce a lighting-only pass (lightmap) of image 1: remove all material colours and textures, show only the light and shadow intensity as a neutral grayscale image (bright = lit, dark = shadow), including light pools from lamps, window light and soft shadows."], "mat": ["Material ID", "Produce a material ID mask of image 1: fill every distinct material with one flat, fully saturated solid colour (no shading, no gradients, no textures, no lines, no anti-aliasing halos). Same material = same colour everywhere in the image. Use clearly different colours for neighbouring materials."], "obj": ["Object ID", "Produce an object ID segmentation mask of image 1: fill every separate object or furniture piece and every architectural surface (floor, each wall, ceiling, windows, doors) with its own flat, fully saturated solid colour. No shading, no gradients, no textures, no outlines."], "depth": ["Depth", "Produce a depth map of image 1: smooth grayscale where the nearest surfaces are white and the farthest are black, no textures, no lighting, no outlines, consistent gradients along floors and walls."], "normal": ["Normal", "Produce a world-space style surface normal map of image 1 using the standard purple-blue normal map colour convention (RGB encodes surface orientation), no textures, no lighting, no shadows."], "line": ["Nét (line art)", "Produce a clean architectural line drawing of image 1: thin black lines on a pure white background tracing all object edges and main material joints, no shading, no colour, no hatching."], "bg": ["Lớp nền (phòng trống)", "Produce the background layer of image 1: remove all loose furniture, decor, plants, rugs and people, and realistically fill in the walls, floor and ceiling that were hidden behind them. Keep built-in architecture, windows, doors and the lighting."], "fg": ["Lớp đồ nội thất", "Produce the furniture/object layer of image 1: keep all furniture, decor and loose objects exactly as they are, and replace everything else (walls, floor, ceiling, windows, sky) with a pure flat white background (#FFFFFF). Keep contact shadows very light."], "night": ["Ánh sáng đêm", "Relight image 1 as a night scene: dark outside the windows, interior lit only by its own lamps, downlights and LED strips with warm 2700-3000K light, realistic light falloff. Do not change any material or object."]};

  Q.realism_text = function (kind, furn) {
    if (!(kind)) return '';
    var t = [];
    t.push(`\nHIGHEST PRIORITY - PHOTOGRAPHIC REALISM (always active; it wins over any other wording about look, style or mood):`);
    t.push('The output must be indistinguishable from an unretouched photograph of a real, finished, built place, taken by a professional architectural photographer with a full-frame camera and a sharp prime lens. If any instruction or reference would make it look like a 3D render, illustration, painting or filtered image, keep the intent of that instruction but execute it photographically.');
    t.push('Division of roles: the source image, the brief and (when present) the moodboard override decide WHAT is there (geometry, layout, objects, which material and which colour); this block decides HOW REAL it looks. Never use realism as a reason to change the design, swap a material, shift a specified colour, or add or remove objects' + (furn ? ' (except the requested loose furniture).' : '.'));
    t.push('Reference images: when a reference is given for lighting, colour tone, mood or style, take only that aspect (including its photographic colour grading when that is requested). Never inherit its softness, blur, painterly or CGI look, noise, compression or low detail, and never let it reduce material accuracy. Light from the reference must be re-created as real light falling on the materials of this scene.');
    if (kind == 'edit') {
      t.push('This is an edit: every changed surface must reach this level of realism and blend with the rest under the same light. Surfaces that are not part of the edit keep their exact material, colour, pattern and existing sharp detail; do not smooth, re-invent or soften them.');
    }
    t.push('MATERIAL ACCURACY (apply to every visible material; each must be identifiable at a glance, at true real-world scale):');
    REAL_MATERIALS.forEach(function (m) { t.push(`- ${m}`); })
    t.push('LIGHT AND CAMERA: physically correct global illumination, soft multi-source shadows, tight contact shadows and ambient occlusion where objects touch, realistic exposure with detail kept in highlights and shadows, neutral believable white balance, natural depth of field, straight verticals.');
    t.push('DETAIL: crisp micro-texture at native resolution in foreground and midground, small natural bevels on edges that catch light, tiny real-life irregularities in the surfaces themselves.');
    t.push('FORBIDDEN: plastic, waxy, smeared or over-smoothed surfaces, denoised or airbrushed look, blurry or tiling textures, uniform flat colour on real materials, glowing or HDR-overprocessed light, over-sharpening halos, black outlines or model edge lines, game-engine or CGI look.');
    return t.join('\n');
  };

  Q.mb_text = function (mb, first, furn) {
    if (!(mb && (mb.files.length > 0))) return '';
    var last = first + mb.files.length - 1;
    var li = mb.mode != 'mat';
    var ma = mb.mode != 'light';
    var lo = mb.mode == 'all';
    var what = [li ? 'LIGHTING' : null, ma ? 'MATERIALS AND COLOURS' : null, lo ? 'PHOTOGRAPHIC LOOK' : null].filter(Boolean).join(' + ');
    var t = [];
    t.push(`\nMOODBOARD OVERRIDE (mandatory). ${last > first ? `Images ${first}-${last} are` : `Image ${first} is`} the designer's moodboard / reference. It is NOT part of the scene.`);
    t.push(`Take exactly these aspects from it: ${what}.`);
    t.push(`PRIORITY: for these aspects the moodboard wins over everything else: over image 1 (viewport, sketch or massing), over the option texts above, over any locked spec and over approved renders. Colours, textures, shading and light seen in image 1 are only placeholders for these aspects and must be replaced. Only an explicit designer instruction for a named surface (additional requirements, material schedule, designer's notes) can overrule the moodboard for that surface.`);
    if (li) {
      t.push('LIGHTING from the moodboard: reproduce its light type, time of day, direction and softness, colour temperature, contrast ratio, shadow density, glow of lamps and overall exposure mood, re-created physically with the real openings and light fixtures of this scene. Do not copy shadows or windows that do not exist here.');
      if (!(mb.light.trim().length === 0)) t.push(`Lighting notes read from the moodboard: ${mb.light.trim()}`);
    }
    if (ma) {
      t.push('MATERIALS from the moodboard: assign its materials to the matching surfaces and furniture of this scene (floor, walls, ceiling, cabinetry, counters, upholstery, metal, glass, facade...). Keep the exact species, colour, pattern, grain scale and sheen, and keep roughly the same proportion between main, secondary and accent materials. Every main surface must visibly use a moodboard material; do not leave model or sketch colours on them.');
      if (!(mb.mat.trim().length === 0)) t.push(`Material list read from the moodboard (surface: material):\n${mb.mat.trim()}`);
    }
    if (lo) {
      t.push('PHOTOGRAPHIC LOOK from the moodboard: match its colour grading, white balance, tonal curve, saturation, depth of field and lens character, while the result stays a sharp, real photograph.');
      if (!(mb.look.trim().length === 0)) t.push(`Look notes read from the moodboard: ${mb.look.trim()}`);
    }
    if (!(li)) t.push('LIGHTING is NOT taken from the moodboard: keep the lighting defined by the brief above.');
    if (!(ma)) t.push('MATERIALS AND COLOURS are NOT taken from the moodboard: keep every material and object colour defined by image 1 and the brief; they only react to the new light.');
    t.push('STILL FROM IMAGE 1 ONLY: camera, framing, geometry, proportions, layout, openings and the shape and number of existing objects. ' + (furn ? 'Apart from the loose furniture described below, never copy objects, architecture, collage layout, swatches, labels or text from the moodboard.' : 'Never copy objects, furniture shapes, architecture, collage layout, swatches, labels or text from the moodboard.'));
    if (mb.master) t.push('The MASTER render already applies this moodboard: follow the material assignment and lighting of the MASTER exactly; use the moodboard only to clarify their detail.');
    return t.join('\n');
  };

  Q.mb_prompt = function (n) {
    var t = [];
    t.push(`Bạn là chuyên gia vật liệu và ánh sáng kiến trúc, nội thất. Đính kèm ${n} ảnh moodboard / ảnh tham chiếu của cùng một phương án.`);
    t.push('Hãy đọc kỹ tất cả và tách thành 3 phần, chỉ ghi điều thật sự thấy trong ảnh:');
    t.push('- "anh_sang": MỘT phương án ánh sáng chung: thời điểm, nguồn sáng chính và hướng, độ mềm, nhiệt độ màu (K), tương phản, đèn nhân tạo. Tối đa 60 từ.');
    t.push('- "vat_lieu": mỗi loại bề mặt một dòng: "vi_tri" là nơi hợp để dùng (sàn, tường chính, tường nhấn, trần, tủ, mặt bàn, sofa, rèm, kim loại, mặt tiền...), "mo_ta" là vật liệu + màu + vân + độ bóng. Tối đa 14 dòng, xếp theo diện tích từ lớn tới nhỏ.');
    t.push('- "chat_anh": tông màu chung, độ bão hoà, đường tương phản, độ sâu trường ảnh, cảm giác ống kính. Tối đa 40 từ.');
    t.push('Nếu các ảnh khác nhau thì chọn hướng xuất hiện nhiều nhất. Viết tiếng Việt có dấu. Chỉ trả về MỘT đối tượng JSON, đúng khuôn:');
    t.push('{"anh_sang":"","vat_lieu":[{"vi_tri":"Sàn","mo_ta":"gỗ sồi sáng, vân thẳng, mờ"}],"chat_anh":""}');
    return t.join('\n');
  };

  Q.fu_text = function (fu, mood_rng, first, master) {
    if (!(fu)) return '';
    var t = [];
    t.push(`\nLOOSE FURNITURE (explicitly requested; this is the ONLY permitted exception to every 'do not add objects / keep the number of objects' rule in this brief):`);
    t.push('Image 1 may show only the room shell and built-in / wall-fixed joinery. Keep all of that exactly as it is, and furnish the empty floor area with suitable free-standing furniture.');
    if (master) {
      t.push('The MASTER render already contains the loose furniture: show the SAME pieces, same models, same sizes and same positions in the room, seen from this new angle. Add nothing else.');
    }
    t.push((fu.note.trim().length === 0 ? 'Pieces: choose what this type of room normally needs (for example sofa, coffee table and rug for a living area; dining table and chairs for a dining area; bed and bedside tables for a bedroom).' : `Pieces to add: ${fu.note.trim()}.`));
    fu.items.forEach(function (it, i) {
      t.push(`Image ${first + i} is a product photo of a piece to place${it.name.trim().length === 0 ? '' : ` (${it.name.trim()})`}: reproduce this exact product (same silhouette, proportions, legs, arms, seams, material and colour), re-posed in correct perspective and light. Ignore its background.`);
    });
    if (fu.src == 'mood' && mood_rng) {
      t.push(`Take the ${fu.items.length === 0 ? '' : 'remaining '}furniture from the moodboard (${mood_rng[0] == mood_rng[1] ? `image ${mood_rng[0]}` : `images ${mood_rng[0]}-${mood_rng[1]}`}): reproduce the same free-standing pieces seen there (same design, silhouette, proportions, material and colour), adapted to the size and perspective of this room. Do not copy its built-in cabinets, architecture or room layout.`);
    } else {
      t.push(`${fu.items.length === 0 ? 'Design of the pieces' : 'Any remaining pieces'}: match the style, palette and materials of this project.`);
    }
    t.push('PLACEMENT: true real-world dimensions, standing firmly on the floor with contact shadows, logical groupings and orientation, at least 70 cm clear circulation, never blocking doors, windows, drawers or cabinet fronts, and never covering the built-in joinery so much that its design cannot be read. If a similar loose piece already exists in image 1, keep it in its position and do not duplicate it.');
    return t.join('\n');
  };

  Q.ly_prompt_text = function (ly) {
    if (!(ly)) return '';
    var t = [];
    t.push(`\nSPATIAL CONTEXT (written notes about the same project, read from several viewpoints). Use it ONLY to understand the space.`);
    if (!(ly.ctx.length === 0)) t.push(`What this place is and what surrounds it: ${ly.ctx}`);
    if (!(ly.plan.length === 0)) t.push(`Overall layout: ${ly.plan}`);
    if (!(ly.arr.length === 0)) t.push(`Arrangement by zone:\n${ly.arr}`);
    if (!(ly.cams.length === 0)) t.push(`What each known viewpoint sees:\n${ly.cams}`);
    t.push('HOW TO USE IT: identify correctly what each shape in image 1 is, what lies behind openings, glass and mirrors, and how spaces connect at the frame edges, so this view agrees with the other views.');
    t.push('LIMITS: image 1 always decides camera, framing, geometry, position and number of objects. Never add, move or reveal something only because these notes mention it, and never change the viewpoint. These notes say nothing about materials, colours or lighting: take those only from the moodboard, approved images and the brief.');
    return t.join('\n');
  };

  Q.ly_ai_prompt = function (views, h) {
    var t = [];
    t.push('Bạn là kiến trúc sư đọc không gian. Đính kèm ' + `${views.length} ảnh của CÙNG một công trình, mỗi ảnh một góc nhìn, theo thứ tự: ` + views.map(function (v, i) { return `${i + 1}) ${v[0]}`; }).join('; ') + '.');
    t.push('Hãy đối chiếu các góc với nhau, dựng lại mặt bằng trong đầu rồi mô tả công trình như MỘT không gian thống nhất. Dùng mốc cố định (cửa, cửa sổ, tường, cột, cầu thang) để nói vị trí; tránh chỉ nói "bên trái ảnh".');
    t.push('TUYỆT ĐỐI KHÔNG nhắc tới vật liệu, màu sắc, vân, hoàn thiện, ánh sáng, giờ trong ngày hay phong cách trang trí. Ảnh có thể là model thô: màu trong ảnh không có ý nghĩa.');
    t.push('Chỉ ghi điều thấy được. Vật thấy ở nhiều góc chỉ tính một lần. Chỗ không góc nào thấy thì ghi "chưa rõ", không đoán. Các góc mâu thuẫn thì nói rõ mâu thuẫn.');
    t.push('- "boi_canh": loại công trình / phòng, công năng, quan hệ với phòng bên cạnh và bên ngoài, cửa sổ nhìn ra đâu. Tối đa 70 từ.');
    t.push('- "bo_cuc": hình dạng mặt bằng, tỉ lệ, vị trí tường, cửa, cửa sổ, cột, trần giật cấp, lối đi, trục chính. Tối đa 110 từ.');
    t.push('- "sap_xep": mỗi khu vực một dòng: "khu" là tên khu, "mo_ta" là các đồ, khối tủ và số lượng, hướng quay, vị trí so với mốc cố định. Tối đa 12 dòng.');
    t.push('- "goc_nhin": mỗi ảnh một dòng: "anh" là số thứ tự, "mo_ta" là đứng ở đâu, nhìn về đâu, thấy các khu nào. Tối đa 25 từ mỗi dòng.');
    if (Q.ly_has(h)) {
      var old = [h['ctx'], h['plan'], h['arr']].map(function (x) { return x.trim(); }).filter(Boolean).join('\n');
      if (!(old.length === 0)) t.push(`Mô tả đã có từ lần trước (nhà thiết kế có thể đã sửa tay): giữ các ý không trái với ảnh, bổ sung và sửa chỗ sai:\n${old}`);
    }
    t.push('Viết tiếng Việt có dấu. Chỉ trả về MỘT đối tượng JSON, đúng khuôn:');
    t.push('{"boi_canh":"","bo_cuc":"","sap_xep":[{"khu":"Bếp","mo_ta":""}],"goc_nhin":[{"anh":1,"mo_ta":""}]}');
    return t.join('\n');
  };

  Q.spec_prompt = function (sources, current) {
    var t = [];
    t.push('Bạn là trưởng nhóm thiết kế nội thất. Dưới đây là ghi chú phân tích của CÙNG một phương án từ nhiều nguồn (AI mô tả viewport, phân tích ảnh tham khảo, phân tích nhiều góc, ghi chú của nhà thiết kế). Nhiều chỗ trùng hoặc mâu thuẫn.');
    t.push('Nhiệm vụ: hợp nhất thành MỘT bảng chốt gọn, chỉ giữ các yếu tố quan trọng mà ảnh render bắt buộc phải theo.');
    t.push('Quy tắc:');
    t.push('- Gộp các dòng nói cùng một bề mặt/đồ vật thành 1 dòng. Không lặp ý.');
    t.push('- Khi mâu thuẫn, ưu tiên theo thứ tự: bảng chốt hiện tại (nhà thiết kế đã sửa tay) > ghi chú nhà thiết kế > phân tích viewport/model > phân tích ảnh tham khảo.');
    t.push('- Vật liệu: mỗi bề mặt/đồ vật 1 dòng, "k" là bề mặt (sàn, tường, trần, cánh tủ, mặt bếp, sofa...), "v" là vật liệu + màu + vân + độ bóng, cụ thể và ngắn.');
    t.push('- Ánh sáng: một phương án duy nhất (thời điểm, nguồn sáng chính, nhiệt độ màu, độ tương phản).');
    t.push('- Bảng màu: 3-6 màu chủ đạo, có thể kèm mã HEX nếu rõ.');
    t.push('- "Giữ nguyên": những điều không được đổi (bố cục, số lượng đồ, kích thước, góc máy...). "Tránh": những lỗi/điều không muốn.');
    t.push('- Mỗi giá trị tối đa khoảng 25 từ. Tổng tối đa 22 dòng. Viết tiếng Việt có dấu.');
    t.push(`- Trường "g" chỉ được là một trong: ${SPEC_GROUPS.join(', ')}.`);
    t.push('');
    t.push('BẢNG CHỐT HIỆN TẠI:');
    t.push((current.length === 0 ? '(chưa có)' : current.map(function (r) { return `[${r['g']}] ${r['k']}: ${r['v']}`; }).join('\n')));
    sources.forEach(function (sx) {
      var name = sx[0], text = sx[1];
      if (text.trim().length === 0) return;
      t.push('');
      t.push(`NGUỒN - ${name}:`);
      t.push(text.trim().slice(0, 2500));
    });
    t.push('');
    t.push('Chỉ trả về MỘT đối tượng JSON, không lời dẫn, không khối code, đúng khuôn:');
    t.push('{"bang":[{"g":"Vật liệu","k":"Sàn","v":"gỗ sồi tự nhiên vân thẳng, mờ"}]}');
    return t.join('\n');
  };

  Q.room_analyze_prompt = function (n, note) {
    var t = [];
    t.push(`Các ảnh đính kèm (ảnh 1 đến ảnh ${n}) là ${n} góc nhìn khác nhau của CÙNG MỘT căn phòng (ảnh render hoặc ảnh chụp).`);
    t.push('Hãy xem kỹ TẤT CẢ các ảnh để hiểu tuyệt đối bối cảnh: bố cục phòng, bề mặt nào là cùng một vật liệu ở các góc khác nhau, nguồn sáng, cửa sổ và cảnh bên ngoài.');
    t.push('Liệt kê các yếu tố nhà thiết kế có thể muốn thay khi hậu kỳ:');
    t.push('- Vật liệu / màu: sàn, từng mảng tường (tường chính, tường nhấn), trần, gỗ tủ / cánh tủ, khung tủ, mặt đá bếp / bàn, sofa / vải bọc, rèm, thảm, kim loại (tay nắm, chân bàn, đèn), kính, gạch ốp...');
    t.push('- Ánh sáng: thời điểm trong ngày, ánh sáng tự nhiên, đèn nhân tạo, nhiệt độ màu, độ tương phản.');
    t.push('- Ngoại cảnh: cảnh nhìn qua cửa sổ / background.');
    t.push('- Thời tiết / thời điểm: nắng, nhiều mây, mưa, hoàng hôn, đêm...');
    t.push('- Đồ rời & trang trí chính: đèn trang trí, cây, tranh, gối, đồ decor nổi bật.');
    t.push('Quy tắc:');
    t.push('- Một vật liệu xuất hiện ở nhiều ảnh chỉ ghi MỘT dòng, ghi các số ảnh có nó.');
    t.push('- "k": tên mục ngắn, cụ thể (VD "Sàn", "Tường sau sofa", "Cánh tủ bếp trên", "Mặt đá đảo bếp").');
    t.push('- "cur": mô tả hiện trạng ngắn gọn: màu, vân, độ bóng, chất liệu (tối đa 15 từ).');
    t.push('- "sug": MỘT gợi ý thay thế hợp phong cách (tối đa 12 từ).');
    t.push(`- "g" chỉ được là một trong: ${ROOM_GROUPS.join(', ')}.`);
    t.push('- "anh": mảng số ảnh có mục này. Tối đa 22 dòng, ưu tiên các mục chiếm diện tích lớn và dễ nhận thấy.');
    if (!(note.trim().length === 0)) t.push(`- Ghi chú của nhà thiết kế: ${note}`);
    t.push('Viết tiếng Việt có dấu. Chỉ trả về MỘT đối tượng JSON, đúng khuôn:');
    t.push('{"muc":[{"g":"Vật liệu","k":"Sàn","cur":"gỗ sồi sáng vân thẳng, mờ","anh":[1,2,3],"sug":"gỗ óc chó sẫm, vân rõ"}]}');
    return t.join('\n');
  };

  Q.room_prompt = function (o, roles) {
    var t = [];
    t.push(`You are editing a SET of ${o.imgs.length} images that show the SAME room from different camera angles. All edits must be identical and perfectly consistent across the whole set.`);
    t = t.concat(roles);
    t.push('Apply exactly these changes to image 1:');
    o.rows.forEach(function (r) {
      var line = `- ${r.k}`;
      if (!(r.cur.length === 0)) line += ` (currently: ${r.cur})`;
      if (!(r.to.length === 0)) line += ` -> ${r.to}`;
      if (r.ref) line += r.to.length === 0 ? ' -> match the reference sample image exactly' : '; match the reference sample image';
      t.push(line + '.');
    });
    if (!(o.general.length === 0)) t.push(`General request: ${o.general}`);
    if (o.style_ref) {
      t.push('Restyle image 1 so its colour tone and lighting match the STYLE reference image. ' + ROOM_STYLE_AMT[o.style_amt]);
      t.push('Materials not listed above stay the same materials (same identity, pattern and scale); they only look different because of the new light and colour grade. Do not add or remove light fixtures.');
    }
    t.push('Keep everything that is not listed IDENTICAL: same camera, framing, perspective, geometry, furniture, objects, layout and proportions. Only surfaces, colours, lighting or scenery named above' + (o.style_ref ? ' and the overall colour grade / lighting mood' : '') + ' may change.');
    t.push('A changed material must keep the real geometry and scale of the surface (plank size, tile grid, grain direction) and look exactly the same in every angle (same hue, tone, grain scale, gloss).');
    t.push('Keep realistic shadows and reflections consistent with the new materials and lighting. Output only the edited image 1, same framing and aspect ratio as image 1.');
    return t.join('\n');
  };

  Q.site_prompt = function (pl, note) {
    note = note || '';
    var ci = pl['context_inputs'];
    var an = pl['anchors'];
    var t = [];
    t.push('TASK: reverse perspective match. Compose a single photorealistic image in which the designed object/space of IMAGE 1 is placed into the real site of IMAGE 2. Instead of distorting the model to fit the photo, keep the model exactly as it is and RE-BUILD the site around it so that the site matches the camera of IMAGE 1.');
    t.push('IMAGE ROLES (strict, never swap):');
    t.push('- IMAGE 1 = ORIGINAL_MODEL = GEOMETRY TRUTH. Keep its camera, framing, field of view, vanishing points, horizon line, every shape, proportion, dimension, detail and position in the frame 100% unchanged. Transparent / empty areas of image 1 are where the site must appear. Do not redraw, simplify, restyle or move the model; only add realistic lighting, shadows and reflections onto it.');
    t.push('- IMAGE 2 = SITE_REFERENCE = CONTEXT AND MATERIAL REFERENCE. Take from it the real architecture (walls, floor, ceiling, openings, columns, facade), surface materials, colours, colour temperature, sun / light direction, atmosphere and photographic character (grain, sharpness, white balance).');
    t.push('- IMAGE 3 = PLACEMENT_GUIDE = SPATIAL ANCHORS ONLY. It is image 2 with a rough ghost of the model, a footprint frame, numbered pins, an arrow and possibly red occlusion marks drawn on top. Use it ONLY to understand where the model sits in the site. IGNORE the warping, scaling and blending of the ghost layer, ignore all drawn lines, numbers and colours; never copy any of them into the output.');
    t.push('METHOD: re-project, extend, crop or slightly rotate the site from image 2 so that its floor plane, wall lines, vanishing points, horizon and eye level agree with the camera of image 1. Invent missing site areas only by continuing the real architecture and materials of image 2 in a plausible way.');
    if (an.length === 0) {
      t.push('ANCHORS: none were given. Place the model where the footprint frame / ghost in image 3 shows it; if image 3 gives no clear position, place it naturally on the main contact surface, centred in the free area of the site.');
    } else if (an.length === 1 || an.length === 2) {
      t.push(`ANCHORS (${an.length} only, a base line): treat them as the main contact line of the model with the site; keep that line on the site's contact surface and infer the vertical scale from the room height and door / window sizes in image 2.`);
    } else {
      t.push(`ANCHORS (${an.length}): each pair links a point of the model (normalised to image 1) with the matching point of the real site (normalised to image 2). Make these correspondences true in the final composition.`);
    }
    an.forEach(function (a) {
      var line = `- ${a['id']} (${a['role']}): model (x=${a['model_norm']['x']}, y=${a['model_norm']['y']}) <-> site (x=${a['site_norm']['x']}, y=${a['site_norm']['y']})`;
      if (!(a['note'].length === 0)) line += ` - ${a['note']}`;
      t.push(line);
    });
    t.push('Coordinates are normalised: (0,0) = top-left, (1,1) = bottom-right of the respective image.');
    if (pl['front_direction']) {
      var f = pl['front_direction'];
      t.push(`FRONT DIRECTION: in image 2/3 the front of the model faces from (${f['from']['x']}, ${f['from']['y']}) toward (${f['to']['x']}, ${f['to']['y']}); keep the site oriented consistently with this.`);
    }
    if (pl['placement_quad']) t.push(`PLACEMENT FRAME (rough, image 2 coordinates, TL TR BR BL): the whole frame of image 1 was laid over the site at ${pl['placement_quad'].map(function (p) { return `(${p['x']}, ${p['y']})`; }).join(' ')}; use it only as a hint for position and size.`);
    t.push(`CONTEXT: ${SITE_SPACE[ci['space_type']]}; ${SITE_CONTACT[ci['contact_surface']]}.`);
    if (!(ci['lighting'].length === 0)) t.push(`LIGHTING: ${ci['lighting']}.`);
    if (pl['has_occlusion_mask'] || (ci['occlusions'].length > 0)) {
      t.push('OCCLUSION: ' + (pl['has_occlusion_mask'] ? 'areas painted red in image 3 are real foreground objects of the site that must stay IN FRONT of the model and partly cover it. ' : '') + ci['occlusions']);
    }
    t.push(`FIDELITY: ${SITE_FIDELITY[ci['fidelity']]}`);
    t.push('INTEGRATION: add correct contact shadows and ambient occlusion where the model touches the site, cast shadows consistent with the site light, reflections on glossy floors / glass, matching colour temperature, matching depth of field, noise / grain and sharpness across the whole frame, so nothing looks pasted.');
    if (!(note.trim().length === 0)) t.push(`Extra request from the designer: ${note.trim().slice(0, 400)}`);
    t.push('OUTPUT: one finished photo with exactly the same aspect ratio, framing and camera as image 1. No text, no pins, no lines, no guide marks.');
    return t.join('\n');
  };

  Q.col_prompt = function (p, k, n, total) {
    var style = COL_STYLES[p['style']] || COL_STYLES['editorial'];
    var dens = COL_DENSITY[p['density']] || COL_DENSITY['low'];
    var kinds = (Array.isArray(p['kinds']) ? p['kinds'] : []).map(function (x) { return COL_CONTENT[x]; }).filter(Boolean);
    var vi = p['lang'] != 'en';
    var t = [];
    t.push(`Design ONE finished artistic photo collage using the ${total} provided images (image 1 to image ${total}).`);
    t.push(`Style: ${style[1]}.`);
    t.push('Remix freely: choose which images to use, crop, scale, overlap and frame them to make the strongest composition. You do NOT need to use every image; leave out images that are weak, redundant or do not fit this layout.');
    t.push('Keep every photo you use faithful to the original: do not redraw or change the rooms, furniture, materials or colours inside the photos; only crop, scale, rotate slightly, frame and arrange them.');
    t.push(`Typography: ${dens}`);
    if (!(p['density'] == 'none')) {
      t.push(`Text content: ${kinds.length === 0 ? COL_CONTENT['title'] : kinds.join('; ')}.`);
      t.push((vi ? 'All text must be in Vietnamese with completely correct Vietnamese diacritics; spell every word carefully.' : 'All text must be in English, spelled correctly.'));
      if (!(p['title'].trim().length === 0)) t.push(`Use exactly this title: "${p['title'].trim().slice(0, 80)}".`);
      if (!(p['brand'].trim().length === 0)) t.push(`Include this brand / contact line exactly: "${p['brand'].trim().slice(0, 100)}".`);
      if (!(p['idea'].trim().length === 0)) t.push(`Key message to express in the text: ${p['idea'].trim().slice(0, 400)}.`);
      t.push('Keep text crisp and legible, never placed over busy parts of photos without a calm background behind it.');
    }
    if (!(p['note'].trim().length === 0)) t.push(`Extra request: ${p['note'].trim().slice(0, 300)}.`);
    if (n > 1) {
      t.push(`This is option ${k + 1} of ${n}: use a clearly different layout and a different main (hero) image and image selection from the other options.`);
    }
    t.push('Output a single finished, print-quality image.');
    return t.join('\n');
  };

  Q.magic_prompt = function (note, n, n_src) {
    var t = [];
    t.push('Bạn là đạo diễn hình ảnh kiến trúc và nhiếp ảnh gia công trình chuyên nghiệp, hỗ trợ một nhà thiết kế người Việt.');
    if (n_src > 1) {
      t.push(`Đính kèm ${n_src} ảnh render ĐÃ CHỐT của CÙNG một công trình, chụp từ các góc khác nhau. Hãy xem kỹ TẤT CẢ để hiểu đầy đủ không gian 3D: hình dạng phòng/công trình, vị trí từng món đồ so với nhau, vật liệu, chi tiết đặc trưng, ánh sáng.`);
      t.push('Chỉ đề xuất những góc mà nội dung trong khung đã được các ảnh này thể hiện; không đề xuất góc buộc phải bịa ra phần không gian chưa thấy trong ảnh nào.');
    } else {
      t.push('Đính kèm 1 ảnh render của một công trình (ngoại thất, nội thất hoặc sản phẩm). Hãy NHÌN KỸ ảnh để biết đó là loại công trình gì, vật liệu nào, chi tiết đặc trưng nào, bối cảnh và ánh sáng ra sao.');
    }
    t.push(`Nhiệm vụ: đề xuất đúng ${n} góc camera nghệ thuật KHÁC NHAU để chụp lại chính công trình này, giữ nguyên thiết kế và vật liệu. Phải đa dạng:`);
    t.push('- toàn cảnh (hero, chính diện đối xứng, chéo 3/4, tầm mắt người đi bộ, flycam, góc thấp dựng, góc cao);');
    t.push('- cận cảnh các chi tiết CÓ THẬT trong ảnh (nêu đúng tên vật liệu/chi tiết bạn thấy: lam gỗ, mặt đá, tay nắm, khung kính, cây xanh, bậc thềm, đèn…);');
    t.push('- nghệ thuật: qua tiền cảnh (cành cây, lan can, khung cửa), phản chiếu mặt kính hoặc mặt nước, ngược sáng, bóng đổ nổi bật, chạng vạng đèn bật, nét chụp tele nén phối cảnh, góc nhìn từ bên trong ra ngoài hoặc ngược lại;');
    t.push('- chi tiết tạo cảm xúc: cảnh sinh hoạt, ánh sáng len qua khe, texture macro.');
    t.push('Mỗi góc phải khả thi về hình học với công trình trong ảnh, không đòi hỏi thấy phần quá xa phần đã có trong ảnh.');
    if (!(note.trim().length === 0)) t.push(`Ghi chú của nhà thiết kế: ${note}`);
    t.push('Trả lời CHỈ bằng một đối tượng JSON, không thêm chữ nào khác, đúng dạng:');
    t.push('{"goc":[{"ten":"tên ngắn tiếng Việt, tối đa 6 từ","nhom":"toàn cảnh|cận cảnh|nghệ thuật","prompt":"mô tả bằng TIẾNG ANH, 1-2 câu, nói rõ vị trí máy, độ cao, hướng nhìn, tiêu cự (mm), khẩu độ/độ sâu trường ảnh, bố cục và đối tượng trong khung"}]}');
    return t.join('\n');
  };

  Q.angle_prompt = function (desc, n_src, n_pins, focus, note, opt) {
    focus = focus || ''; note = note || ''; opt = opt || {};
    var lines = [];
    lines.push('TASK: create a NEW photograph of the SAME, ALREADY APPROVED design from a new camera position. This is a re-shoot, not a redesign.');
    if (n_src > 1) {
      lines.push(`Images 1 to ${n_src} are APPROVED renders of the same space / product seen from different angles. Together they are the complete truth of the design. Image 1 is the main reference.`);
      lines.push('Before composing, study ALL of them and build a consistent mental 3D model of the space: room shape, walls, openings, every furniture piece and its exact position relative to the others, built-ins, ceiling and floor design.');
    } else {
      lines.push('Image 1 is the APPROVED render and the only truth of the design.');
    }
    if (n_pins > 0) lines.push(`Images ${n_src + 1} to ${n_src + n_pins} are other approved renders of the project, only to keep materials and style consistent.`);
    lines.push(`NEW CAMERA: ${desc}`);
    if (!(focus.trim().length === 0)) lines.push(`Focus on: ${focus}.`);
    lines.push('MUST STAY IDENTICAL (strict):');
    lines.push('- layout and floor plan: the same room shape, the same position, orientation and spacing of every object;');
    lines.push('- every furniture piece and built-in: same model, shape, proportions, size, count, legs, handles, edges, joints, profiles, trims and panel divisions;');
    lines.push('- architecture: walls, columns, windows, doors, ceiling design, steps, railings;');
    lines.push('- small details that already exist: lamps and their shapes, switches, artworks, books, vases, plants, cushions, rugs, hardware;');
    lines.push('- materials and colours of everything that already exists (same wood species and grain direction, same stone, same fabric, same metal finish).');
    lines.push('Do NOT add, remove, move, resize or restyle any existing object. Do NOT invent new rooms, openings or large furniture.');
    lines.push('Choose the new view so that what it shows is covered by the approved images; if a small unseen area becomes visible, continue it with the same architecture and materials, never with new design elements. If the requested camera would require inventing a lot of unseen space, move the camera the minimum needed to stay on what is known.');
    lines.push('ALLOWED TO CHANGE: camera position, height, direction, lens, depth of field and composition;' + (opt.light ? ' lighting mood, time of day and light effects;' : ' (keep the same lighting mood and time of day);') + ' rendering of material close-up detail (texture, grain, reflections) without changing the material itself' + (opt.decor ? '; a FEW small loose decor items (books, vase, flowers, tray, throw, small plant) placed naturally on existing surfaces, never replacing or hiding existing objects.' : '. Do not add decor.'));
    lines.push('Result must look like a real photograph: no outlines, no CGI look, full-frame camera look.');
    if (!(note.trim().length === 0)) lines.push(`Extra notes from the designer: ${note.trim()}`);
    return lines.join('\n');
  };

  Q.describe_prompt = function (o) {
    var prompt = [];
    prompt.push('Bạn là chuyên gia thiết kế nội thất và dựng hình kiến trúc, đang hỗ trợ một nhà thiết kế nội thất/đồ gỗ người Việt.');
    prompt.push(`Dùng công cụ Read để xem ảnh ${o.ctx_files.join(', ')} trong thư mục hiện tại. view.* là ảnh chụp viewport SketchUp; edge.* (nếu có) là ảnh nét viền của cùng góc nhìn.`);
    prompt.push(`Tên vật liệu đang gán trong model SketchUp (chỉ để tham khảo, có thể thiếu hoặc sai): ${o.materials.length === 0 ? 'không có' : o.materials}.`);
    prompt.push(`Mô tả hiện có của nhà thiết kế (nếu có, hãy giữ ý chính): ${o.brief.length === 0 ? 'không có' : o.brief}.`);
    prompt.push('Hãy PHÂN TÍCH ẢNH: nhận ra loại không gian, từng bề mặt/đồ vật chính và vật liệu thực tế phù hợp nhất (vân, màu, độ bóng). Không bịa vật thể không nhìn thấy trong ảnh.');
    prompt.push('Chỉ trả về MỘT đối tượng JSON, không có lời dẫn, không bao trong khối code, đúng khuôn:');
    prompt.push('{"khong_gian":"<loại không gian + bố cục chính, ngắn gọn>","phong_cach":"<phong cách + tông màu chủ đạo, ngắn gọn>","vat_lieu":[{"vi_tri":"<bề mặt/đồ vật>","vat_lieu":"<vật liệu + vân + màu + độ bóng>"}],"anh_sang":"<gợi ý ánh sáng phù hợp với góc nhìn, ngắn gọn>","luu_y":"<điểm cần giữ nguyên hoặc dễ sai khi render, ngắn gọn>"}');
    prompt.push('Tối đa 10 dòng trong "vat_lieu". Viết tiếng Việt có dấu, ngắn gọn, rõ ràng.');
    return prompt.join('\n');
  };


  Q.ly_has = function (h) { return !!h && ['ctx', 'plan', 'arr', 'cams'].some(function (k) { return String(h[k] || '').trim(); }); };
  // Bang chot -> doan prompt bat buoc. edit = dang sua anh co san
  Q.spec_text = function (spec, edit) {
    if (!spec || !spec.on) return '';
    var rows = spec.rows.filter(function (r) { return !r.off && String(r.v || '').trim(); });
    if (!rows.length) return '';
    var out = [edit ? '\nLOCKED DESIGN SPEC (keep everything that the edit instruction above does NOT explicitly change consistent with this spec; the edit instruction wins where it asks for a change):' :
      '\nLOCKED DESIGN SPEC (mandatory; follow exactly; it overrides any conflicting description above; keep everything else as instructed):'];
    var LB = { 'Không gian': 'Space', 'Phong cách': 'Style', 'Bảng màu': 'Colour palette', 'Ánh sáng': 'Lighting', 'Vật liệu': 'Materials (surface: material)', 'Giữ nguyên': 'Must keep', 'Tránh': 'Avoid' };
    SPEC_GROUPS.forEach(function (g) {
      var rs = rows.filter(function (r) { return r.g === g; });
      if (rs.length) out.push('- ' + LB[g] + ': ' + rs.map(function (r) { return r.k ? r.k + ': ' + r.v : r.v; }).join('; '));
    });
    return out.join('\n');
  };
  // Anh gui cho goc i khi dong bo phong: [anh can sua, (anh chuan), goc khac, anh mau, (anh style)] + vai tro tung anh
  Q.room_inputs = function (o, i, anchor) {
    var list = [o.imgs[i]], roles = ['Image 1: the photo to edit (angle ' + (i + 1) + ' of ' + o.imgs.length + ').'];
    if (anchor) { list.push(anchor); roles.push('Image ' + list.length + ': the APPROVED edited version of angle 1 of this same room. Match its new materials, colours, finishes and lighting exactly.'); }
    o.imgs.map(function (x, j) { return j; }).filter(function (j) { return j !== i && !(anchor && j === 0); }).slice(0, 3).forEach(function (j) {
      list.push(o.imgs[j]);
      roles.push('Image ' + list.length + ': angle ' + (j + 1) + ' of the same room, BEFORE editing, for context only (layout, which surfaces are the same material, light sources). Do not copy its framing.');
    });
    o.rows.forEach(function (r) { if (r.ref) { list.push(r.ref); roles.push('Image ' + list.length + ': reference sample for "' + r.k + '".'); } });
    if (o.style_ref) {
      list.push(o.style_ref);
      roles.push('Image ' + list.length + ': STYLE reference. Take ONLY its colour grading (palette, white balance, contrast, saturation, tonal mood) and its way of lighting (light direction, softness, time-of-day feel, ratio of light to shadow, glow of lamps). Do NOT take any material, colour of specific objects, furniture, decor, architecture, view or layout from it.');
    }
    return { list: list, roles: roles };
  };
})();
