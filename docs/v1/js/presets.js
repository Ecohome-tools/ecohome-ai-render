// Tu dong xuat tu preset cua plugin. Sua tay thoai mai.
window.EAR_PRESETS = {
  "render": {
    "base": "Image 1 is a screenshot of a SketchUp 3D model viewport. Turn it into a real photograph of the finished, built space, as if taken with a professional camera: real materials with micro-texture, soft natural light, subtle imperfections and natural shadow falloff. It must NOT look like a 3D render, a CGI image or a drawing. Photographic qualities: shot on a full-frame camera with a 35mm lens at f/8, natural white balance, true-to-life colours, gentle contrast, a touch of sensor grain, real-world surface wear, soft ambient occlusion in corners, and seams between panels that look like real thin shadow gaps (no black lines).",
    "foot": "Output exactly ONE image with the same aspect ratio and framing as image 1. No text, labels, watermark, logos, UI elements or borders. Photographic look: no outlines or contour lines anywhere.",
    "base_refine": "Image 1 is an existing AI-generated render. Refine and modify it according to the brief below while keeping the same composition, camera and layout. Output a finished photorealistic image.",
    "edge": "Image 2 is a hidden-line edge map of exactly the same view as image 1. Use it ONLY as a guide for where object edges and panel gaps are located. The final photograph must contain NO black outlines, NO contour lines and NO sketch lines: in a real photo, edges are defined only by light, shading, tiny bevels and shadow gaps. Do not copy the white background of the edge map.",
    "neg": "black outlines, drawn contour lines, sketch lines, CGI look, plastic look, flat shading, distorted or warped geometry, bent straight lines, extra or missing objects, blurry, low resolution, cartoon look, text, watermark",
    "groups": [
      {
        "id": "fidelity",
        "label": "Độ bám nét / hình khối",
        "zone": "main",
        "default": "high",
        "options": [
          {
            "id": "strict",
            "label": "Tuyệt đối - giữ y nguyên hình khối",
            "text": "Preserve the geometry EXACTLY: identical camera angle, framing, proportions, edges, panel lines, door gaps, handles and every object position. Do not add, remove, move, resize or restyle any object. Only upgrade materials, textures, lighting and reflections on the existing surfaces."
          },
          {
            "id": "high",
            "label": "Cao - giữ hình khối, chỉnh vật liệu",
            "text": "Keep the geometry, camera, proportions and layout faithful to the screenshot. Minor realistic details (edge bevels, subtle shadows, material variation) are allowed, but no structural changes."
          },
          {
            "id": "medium",
            "label": "Vừa - cho thêm decor nhỏ",
            "text": "Follow the main geometry and layout of the screenshot, but small decorative objects may be added in empty spaces. Keep all furniture, cabinets and openings in place."
          },
          {
            "id": "low",
            "label": "Thấp - sáng tạo thêm",
            "text": "Use the screenshot as a loose composition guide. You may refine proportions and add design details, but keep the camera and overall layout recognizable."
          }
        ]
      },
      {
        "id": "room",
        "label": "Loại không gian",
        "zone": "main",
        "default": "auto",
        "options": [
          {
            "id": "auto",
            "label": "Tự nhận biết theo model",
            "text": ""
          },
          {
            "id": "living",
            "label": "Phòng khách",
            "text": "The space is a residential living room."
          },
          {
            "id": "bedroom",
            "label": "Phòng ngủ",
            "text": "The space is a bedroom."
          },
          {
            "id": "kitchen",
            "label": "Bếp / tủ bếp",
            "text": "The space is a kitchen with built-in cabinetry; show realistic cabinet door finishes, countertop reflections and appliances if present."
          },
          {
            "id": "wardrobe",
            "label": "Phòng thay đồ / tủ quần áo",
            "text": "The space is a walk-in wardrobe / closet with built-in cabinetry."
          },
          {
            "id": "dining",
            "label": "Phòng ăn",
            "text": "The space is a dining room."
          },
          {
            "id": "bath",
            "label": "Phòng tắm / WC",
            "text": "The space is a bathroom."
          },
          {
            "id": "office",
            "label": "Phòng làm việc",
            "text": "The space is a home office / working space."
          },
          {
            "id": "commercial",
            "label": "Cửa hàng / cafe / showroom",
            "text": "The space is a commercial interior (shop, cafe or showroom)."
          },
          {
            "id": "cabinet",
            "label": "Tủ / đồ rời (ảnh sản phẩm)",
            "text": "The subject is a furniture piece or built-in cabinet shown as a product photograph in a clean setting."
          },
          {
            "id": "exterior",
            "label": "Ngoại thất nhà ở",
            "text": "The subject is a residential building exterior with realistic landscaping, ground and sky around it."
          }
        ]
      },
      {
        "id": "style",
        "label": "Phong cách",
        "zone": "main",
        "default": "keep",
        "options": [
          {
            "id": "keep",
            "label": "Giữ vật liệu trong model",
            "text": "Respect the materials, colors and textures already assigned in the model; just make them photorealistic."
          },
          {
            "id": "modern",
            "label": "Hiện đại",
            "text": "Contemporary modern interior design: clean lines, neutral palette, refined finishes."
          },
          {
            "id": "minimalist",
            "label": "Tối giản",
            "text": "Minimalist design: very restrained palette, uncluttered surfaces, quiet and calm."
          },
          {
            "id": "japandi",
            "label": "Japandi",
            "text": "Japandi style: warm light oak, soft beige and off-white, natural textures, low-profile furniture, calm mood."
          },
          {
            "id": "scandinavian",
            "label": "Bắc Âu (Scandinavian)",
            "text": "Scandinavian style: bright white walls, light wood, soft textiles, cozy and airy."
          },
          {
            "id": "indochine",
            "label": "Indochine",
            "text": "Indochine style: rattan, dark teak wood, patterned cement tiles, tropical plants, warm vintage accents."
          },
          {
            "id": "neoclassic",
            "label": "Tân cổ điển",
            "text": "Neoclassical style: symmetrical composition, wall moldings, elegant profiles, refined cream and gold accents."
          },
          {
            "id": "luxury",
            "label": "Luxury hiện đại",
            "text": "Modern luxury: marble, brushed brass accents, velvet, high-gloss lacquer, rich contrast."
          },
          {
            "id": "industrial",
            "label": "Industrial",
            "text": "Industrial loft style: exposed concrete, black metal, aged wood, warm filament lighting."
          },
          {
            "id": "wabi",
            "label": "Wabi-sabi",
            "text": "Wabi-sabi style: imperfect natural textures, plaster walls, raw timber, muted earthy tones."
          },
          {
            "id": "midcentury",
            "label": "Mid-century",
            "text": "Mid-century modern style: tapered legs, walnut wood, organic curves, muted retro colors."
          },
          {
            "id": "tropical",
            "label": "Resort nhiệt đới",
            "text": "Tropical resort style: natural stone, timber, lush greenery, open airy feel."
          }
        ]
      },
      {
        "id": "material",
        "label": "Tông vật liệu / màu",
        "zone": "main",
        "default": "keep",
        "options": [
          {
            "id": "keep",
            "label": "Giữ màu trong model",
            "text": ""
          },
          {
            "id": "light_wood",
            "label": "Gỗ sồi sáng + trắng",
            "text": "Dominant palette: light oak wood veneer with matte white surfaces."
          },
          {
            "id": "walnut",
            "label": "Gỗ óc chó đậm",
            "text": "Dominant palette: rich walnut wood, warm dark tones, soft contrast."
          },
          {
            "id": "white_wood",
            "label": "Trắng sứ + vân gỗ",
            "text": "Dominant palette: porcelain white lacquer combined with natural wood grain accents."
          },
          {
            "id": "stone",
            "label": "Đá / marble",
            "text": "Dominant palette: natural marble and stone surfaces with subtle veining."
          },
          {
            "id": "concrete",
            "label": "Bê tông + kim loại đen",
            "text": "Dominant palette: micro-concrete finish with black metal details."
          },
          {
            "id": "earthy",
            "label": "Tông đất ấm (be, nâu, terracotta)",
            "text": "Dominant palette: warm earthy tones - beige, clay brown and terracotta."
          },
          {
            "id": "grey_navy",
            "label": "Xám + xanh navy",
            "text": "Dominant palette: soft greys with deep navy blue accents."
          }
        ]
      },
      {
        "id": "lighting",
        "label": "Ánh sáng",
        "zone": "main",
        "default": "natural_soft",
        "options": [
          {
            "id": "natural_soft",
            "label": "Tự nhiên dịu",
            "text": "Soft natural daylight entering through the windows, gentle shadows, balanced exposure."
          },
          {
            "id": "sunny",
            "label": "Nắng rọi (vệt nắng)",
            "text": "Direct sunlight casting crisp sun patches and soft-edged shadows across floor and walls."
          },
          {
            "id": "overcast",
            "label": "Trời âm u, khuếch tán",
            "text": "Overcast diffused light, very soft shadows, even exposure."
          },
          {
            "id": "golden",
            "label": "Giờ vàng (golden hour)",
            "text": "Warm golden-hour light, low sun angle, warm highlights and long shadows."
          },
          {
            "id": "blue_hour",
            "label": "Hoàng hôn xanh (blue hour)",
            "text": "Blue-hour ambience with warm interior lights glowing against the cool dusk sky."
          },
          {
            "id": "night_warm",
            "label": "Ban đêm, đèn vàng ấm",
            "text": "Night scene lit by warm 2700K artificial lighting: ceiling downlights, table and floor lamps, soft pools of light."
          },
          {
            "id": "led",
            "label": "Đèn LED hắt trần / tủ",
            "text": "Warm LED cove lighting and under-cabinet strip lights as accents, layered lighting design."
          },
          {
            "id": "studio",
            "label": "Studio softbox trung tính",
            "text": "Neutral studio softbox lighting, clean even exposure, soft shadows, true-to-life color."
          },
          {
            "id": "dramatic",
            "label": "Điện ảnh, tương phản cao",
            "text": "Cinematic dramatic lighting with strong contrast and moody highlights."
          }
        ]
      },
      {
        "id": "time",
        "label": "Thời gian",
        "zone": "main",
        "default": "auto",
        "options": [
          {
            "id": "auto",
            "label": "Tự động theo ánh sáng",
            "text": ""
          },
          {
            "id": "dawn",
            "label": "Sáng sớm",
            "text": "Time of day: early morning, soft light."
          },
          {
            "id": "morning",
            "label": "Buổi sáng",
            "text": "Time of day: morning, fresh bright light."
          },
          {
            "id": "noon",
            "label": "Trưa nắng",
            "text": "Time of day: midday, high sun."
          },
          {
            "id": "afternoon",
            "label": "Chiều",
            "text": "Time of day: late afternoon, warm angled light."
          },
          {
            "id": "sunset",
            "label": "Hoàng hôn",
            "text": "Time of day: sunset, warm orange glow."
          },
          {
            "id": "night",
            "label": "Đêm",
            "text": "Time of day: night."
          }
        ]
      },
      {
        "id": "weather",
        "label": "Thời tiết / bầu trời",
        "zone": "main",
        "default": "auto",
        "options": [
          {
            "id": "auto",
            "label": "Tự động",
            "text": ""
          },
          {
            "id": "clear",
            "label": "Trời quang",
            "text": "Clear blue sky visible through windows and openings."
          },
          {
            "id": "cloudy",
            "label": "Nhiều mây",
            "text": "Cloudy sky with soft clouds visible outside."
          },
          {
            "id": "rain",
            "label": "Mưa nhẹ",
            "text": "Light rain outside, wet surfaces and soft moody atmosphere."
          },
          {
            "id": "fog",
            "label": "Sương mù",
            "text": "Misty, foggy atmosphere outside."
          }
        ]
      },
      {
        "id": "dof",
        "label": "Góc chụp / chiều sâu ảnh",
        "zone": "main",
        "default": "deep",
        "options": [
          {
            "id": "deep",
            "label": "Nét toàn cảnh",
            "text": "Deep depth of field, everything sharp from foreground to background."
          },
          {
            "id": "shallow",
            "label": "Xoá phông nhẹ",
            "text": "Subtle shallow depth of field with gentle background falloff while the main subject stays sharp."
          },
          {
            "id": "wide",
            "label": "Ống kính góc rộng 24mm",
            "text": "Wide-angle 24mm architectural photography look with corrected vertical lines."
          }
        ]
      },
      {
        "id": "decor",
        "label": "Mức decor thêm",
        "zone": "main",
        "default": "minimal",
        "options": [
          {
            "id": "none",
            "label": "Không thêm gì",
            "text": "Do not add any objects that are not in the model."
          },
          {
            "id": "minimal",
            "label": "Tối thiểu (cây nhỏ, sách)",
            "text": "Add only a few minimal accessories such as a small plant or books, where space allows."
          },
          {
            "id": "moderate",
            "label": "Vừa (rèm, thảm, tranh)",
            "text": "Add moderate styling: curtains, a rug, wall art, a few accessories and plants."
          },
          {
            "id": "rich",
            "label": "Nhiều (lived-in)",
            "text": "Add rich lived-in styling: layered textiles, books, plants, lamps and personal accessories."
          }
        ]
      },
      {
        "id": "look",
        "label": "Kiểu ảnh",
        "zone": "main",
        "default": "photoreal",
        "options": [
          {
            "id": "photoreal",
            "label": "Ảnh thật (photoreal)",
            "text": "Photorealistic architectural photograph with physically accurate materials, reflections and global illumination, high detail."
          },
          {
            "id": "magazine",
            "label": "Tạp chí nội thất cao cấp",
            "text": "High-end interior design magazine photography, styled and polished, extremely detailed."
          },
          {
            "id": "archviz",
            "label": "Archviz sạch, dịu màu",
            "text": "Clean archviz render with soft, slightly desaturated colors and gentle contrast."
          },
          {
            "id": "clay",
            "label": "Mô hình trắng (clay)",
            "text": "Clean white clay model render with soft ambient occlusion and no colored materials."
          },
          {
            "id": "sketch",
            "label": "Phác thảo marker",
            "text": "Architectural marker-and-ink concept sketch with soft color wash."
          }
        ]
      },
      {
        "id": "refmode",
        "label": "Cách dùng ảnh tham chiếu",
        "zone": "ref",
        "default": "style",
        "options": [
          {
            "id": "style",
            "label": "Phong cách + không khí",
            "text": "Borrow their overall design style, mood, color grading and atmosphere, but NOT their layout or objects."
          },
          {
            "id": "materials",
            "label": "Vật liệu + màu",
            "text": "Use their materials, finishes and color palette for the corresponding surfaces; keep the layout of image 1."
          },
          {
            "id": "lighting",
            "label": "Chỉ ánh sáng",
            "text": "Match only their lighting, time of day and color temperature; keep everything else from image 1."
          },
          {
            "id": "full",
            "label": "Giống nhất có thể",
            "text": "Match their style, materials, color palette and lighting as closely as possible while keeping the layout of image 1."
          }
        ]
      }
    ]
  },
  "angles": [
    {
      "id": "zoom_in",
      "label": "Zoom in (cận cảnh)",
      "text": "Move the camera about 2x closer with a tighter framing on the main focal area of the scene. Same viewing direction."
    },
    {
      "id": "zoom_out",
      "label": "Zoom out (rộng hơn)",
      "text": "Pull the camera back to a wider framing (about 1.6x wider) so more of the surrounding space is visible, same viewing direction. Extend the surroundings plausibly and consistently with the visible style, architecture and materials."
    },
    {
      "id": "material",
      "label": "Cận cảnh vật liệu",
      "text": "Macro close-up of the most important material surface(s) in the scene (wood grain, stone, fabric, metal), at a slight angle with shallow depth of field, showing real texture, edge details and how light falls on the material."
    },
    {
      "id": "hardware",
      "label": "Chi tiết phụ kiện",
      "text": "Tight close-up of a key construction or hardware detail (handles, hinges, panel edges and joints, lighting fixtures, transitions between materials) at about 45 degrees."
    },
    {
      "id": "left",
      "label": "Góc nhìn từ trái",
      "text": "Rotate the camera about 30 degrees to the left around the scene centre, same camera height and lens, showing the space from that side."
    },
    {
      "id": "right",
      "label": "Góc nhìn từ phải",
      "text": "Rotate the camera about 30 degrees to the right around the scene centre, same camera height and lens, showing the space from that side."
    },
    {
      "id": "high",
      "label": "Góc cao",
      "text": "Raise the camera to a high vantage point about 2 m above eye level, looking down at about 30 degrees, to show the layout from above."
    },
    {
      "id": "low",
      "label": "Góc thấp",
      "text": "Lower the camera to about 0.5 m above the floor with a slight upward tilt for a dramatic hero perspective."
    },
    {
      "id": "decor",
      "label": "Cận cảnh decor",
      "text": "Intimate close-up vignette of the styling: decor items, plants, lamps and small objects, with shallow depth of field."
    },
    {
      "id": "hero",
      "label": "Ảnh chủ đạo (hero)",
      "text": "A polished hero shot with an ideal composition (rule of thirds, eye level) as in a magazine or catalogue."
    }
  ],
  "sketch": {
    "watercolor": "a loose architectural watercolour sketch: transparent washes, soft colour bleeds, light pencil under-drawing, visible paper grain and unpainted white paper in the highlights",
    "pencil": "a pencil and marker interior design sketch: confident pencil construction lines, soft marker colour fills, light shading and paper grain",
    "ink": "an ink line drawing with watercolour wash: fine varied-weight pen lines, loose colour washes, paper grain"
  },
  "quick": {
    "ext": [
      {
        "ten": "Chính diện đối xứng",
        "nhom": "toàn cảnh",
        "prompt": "Front elevation at eye level, camera perpendicular to the facade, 35mm tilt-shift look, f/11, perfectly vertical lines, symmetrical composition."
      },
      {
        "ten": "Chéo 3/4 tầm mắt",
        "nhom": "toàn cảnh",
        "prompt": "Three-quarter view from street level showing the front and one side, 28mm, f/8, natural perspective."
      },
      {
        "ten": "Flycam toàn cảnh",
        "nhom": "toàn cảnh",
        "prompt": "Drone shot from about 30 m high at 40 degrees looking down at the whole building and its surroundings, 24mm, deep focus."
      },
      {
        "ten": "Góc thấp dựng đứng",
        "nhom": "toàn cảnh",
        "prompt": "Low hero angle from near the ground looking up, 24mm, strong vertical perspective, dramatic sky behind the building."
      },
      {
        "ten": "Từ bên kia đường",
        "nhom": "toàn cảnh",
        "prompt": "Eye-level shot from the opposite side of the street, 35mm, f/8, including the road, pavement and trees in the foreground."
      },
      {
        "ten": "Tele nén phối cảnh",
        "nhom": "nghệ thuật",
        "prompt": "Telephoto 135mm shot from far away compressing the perspective, the building layered against the background, f/5.6."
      },
      {
        "ten": "Qua tán cây tiền cảnh",
        "nhom": "nghệ thuật",
        "prompt": "Shot framed through out-of-focus leaves and branches in the foreground, 85mm, f/2.8, the building sharp in the middle ground."
      },
      {
        "ten": "Ngược sáng viền sáng",
        "nhom": "nghệ thuật",
        "prompt": "Backlit golden-hour shot with the sun behind the building, rim light on edges and soft lens flare, 50mm, f/5.6."
      },
      {
        "ten": "Chạng vạng đèn bật",
        "nhom": "nghệ thuật",
        "prompt": "Blue-hour shot with all facade and interior lights on, glowing windows against a deep blue sky, tripod long-exposure look, 28mm, f/8."
      },
      {
        "ten": "Phản chiếu mặt đường ướt",
        "nhom": "nghệ thuật",
        "prompt": "Low camera close to a wet reflective surface capturing the building mirrored in it, 24mm, f/8."
      },
      {
        "ten": "Phản chiếu trên mặt kính",
        "nhom": "nghệ thuật",
        "prompt": "Angled shot emphasising reflections of the sky and surroundings on the glass facade, 50mm, f/8."
      },
      {
        "ten": "Bóng đổ nổi khối",
        "nhom": "nghệ thuật",
        "prompt": "Raking sunlight from the side creating long defined shadows that emphasise volumes and depth of the facade, 35mm, f/8."
      },
      {
        "ten": "Một điểm tụ dọc phố",
        "nhom": "nghệ thuật",
        "prompt": "One-point perspective looking along the street towards the building, 35mm, f/8, strong leading lines."
      },
      {
        "ten": "Cận cảnh vật liệu mặt tiền",
        "nhom": "cận cảnh",
        "prompt": "Close-up of the main facade material (texture, joints, finish), 85mm, f/4, raking light, shallow depth of field."
      },
      {
        "ten": "Cận cảnh lối vào",
        "nhom": "cận cảnh",
        "prompt": "Medium close shot of the entrance: door, canopy, steps and lighting, 50mm, f/5.6, eye level."
      },
      {
        "ten": "Chi tiết lam, lan can, ban công",
        "nhom": "cận cảnh",
        "prompt": "Detail shot of balcony railings, louvres or screens with a strong rhythm of lines and shadows, 70mm, f/5.6."
      },
      {
        "ten": "Chi tiết khung cửa kính",
        "nhom": "cận cảnh",
        "prompt": "Close-up of window frames and glass edges with sky reflections, 85mm, f/4."
      },
      {
        "ten": "Cận cảnh cây xanh và chậu",
        "nhom": "cận cảnh",
        "prompt": "Close view of planters and greenery against the facade material, 85mm, f/2.8, soft background."
      },
      {
        "ten": "Đèn và bảng hiệu",
        "nhom": "cận cảnh",
        "prompt": "Close-up of lighting fixtures and signage glowing in the evening, 85mm, f/2.8."
      },
      {
        "ten": "Mái và đường diềm",
        "nhom": "cận cảnh",
        "prompt": "Upward close shot of the roof edge, eaves and parapet against the sky, 50mm, f/8."
      },
      {
        "ten": "Nhìn từ sân ra",
        "nhom": "nghệ thuật",
        "prompt": "View from inside the garden or yard looking at the building through plants, 35mm, f/5.6, layered depth."
      },
      {
        "ten": "Người đi bộ trước nhà",
        "nhom": "nghệ thuật",
        "prompt": "Street-life shot with a few people walking past the building and soft motion blur, 35mm, f/5.6."
      },
      {
        "ten": "Góc cao từ tòa nhà đối diện",
        "nhom": "toàn cảnh",
        "prompt": "Elevated view from the second floor of a building across the street looking down at the facade, 35mm, f/8."
      },
      {
        "ten": "Toàn cảnh góc rộng ngang tầm mắt",
        "nhom": "toàn cảnh",
        "prompt": "Wide establishing shot including neighbouring context, 24mm, f/8, eye level."
      },
      {
        "ten": "Ảnh bìa tạp chí",
        "nhom": "nghệ thuật",
        "prompt": "Magazine-cover composition with the building in the lower two thirds and open sky above, 40mm, f/8, perfect light."
      }
    ],
    "int": [
      {
        "ten": "Toàn cảnh góc phòng",
        "nhom": "toàn cảnh",
        "prompt": "Wide shot from a corner of the room showing the whole space, 20mm, f/8, vertical lines straight."
      },
      {
        "ten": "Chính diện đối xứng",
        "nhom": "toàn cảnh",
        "prompt": "One-point perspective facing the main wall, centred, 24mm, f/8, symmetrical composition."
      },
      {
        "ten": "Chéo 3/4 tầm mắt",
        "nhom": "toàn cảnh",
        "prompt": "Three-quarter view from eye height of about 1.2 m, 28mm, f/8."
      },
      {
        "ten": "Góc cao nhìn xuống",
        "nhom": "toàn cảnh",
        "prompt": "High corner view looking down into the room from near the ceiling, 24mm, f/8."
      },
      {
        "ten": "Góc thấp tôn trần",
        "nhom": "toàn cảnh",
        "prompt": "Low camera at 0.5 m with a slight upward tilt emphasising ceiling and tall elements, 24mm, f/8."
      },
      {
        "ten": "Từ cửa nhìn vào",
        "nhom": "toàn cảnh",
        "prompt": "View from the doorway into the room, 24mm, f/8, door frame visible at the edge."
      },
      {
        "ten": "Qua khung cửa / hành lang",
        "nhom": "nghệ thuật",
        "prompt": "Shot framed through a doorway or opening in the foreground, 35mm, f/4."
      },
      {
        "ten": "Ánh sáng cửa sổ len vào",
        "nhom": "nghệ thuật",
        "prompt": "Window light streaming in with soft sun patches on floor and furniture, 35mm, f/5.6."
      },
      {
        "ten": "Ngược sáng cửa sổ",
        "nhom": "nghệ thuật",
        "prompt": "Backlit shot facing the window with glowing curtains and silhouettes of furniture, 35mm, f/5.6."
      },
      {
        "ten": "Đèn tối ấm cúng",
        "nhom": "nghệ thuật",
        "prompt": "Evening mood with only warm lamps and cove lighting on, 35mm, f/2.8."
      },
      {
        "ten": "Phản chiếu gương / kính",
        "nhom": "nghệ thuật",
        "prompt": "Shot capturing a reflection in a mirror or glass surface, 35mm, f/5.6."
      },
      {
        "ten": "Tele nén không gian",
        "nhom": "nghệ thuật",
        "prompt": "Telephoto 85mm shot compressing furniture layers across the room, f/4."
      },
      {
        "ten": "Cận cảnh vật liệu chính",
        "nhom": "cận cảnh",
        "prompt": "Macro close-up of the main surface material (wood grain, stone, fabric), 100mm, f/4, raking light."
      },
      {
        "ten": "Cận cảnh mặt bàn / mặt đá",
        "nhom": "cận cảnh",
        "prompt": "Close view of a countertop or table surface with a few styled objects, 70mm, f/2.8."
      },
      {
        "ten": "Tay nắm và phụ kiện",
        "nhom": "cận cảnh",
        "prompt": "Close-up of handles, hinges and hardware details, 100mm, f/4."
      },
      {
        "ten": "Góc tủ và khe hở",
        "nhom": "cận cảnh",
        "prompt": "Close detail of cabinet corners, edges and shadow gaps, 85mm, f/5.6."
      },
      {
        "ten": "Decor và cây xanh",
        "nhom": "cận cảnh",
        "prompt": "Intimate vignette of decor, plants, lamps and small objects with soft background, 85mm, f/2.0."
      },
      {
        "ten": "Ghế / sofa chi tiết",
        "nhom": "cận cảnh",
        "prompt": "Close-up of the seating with fabric texture and cushions, 70mm, f/2.8."
      },
      {
        "ten": "Đèn trang trí",
        "nhom": "cận cảnh",
        "prompt": "Close view of a pendant or floor lamp glowing, 85mm, f/2.0."
      },
      {
        "ten": "Rèm và cửa sổ",
        "nhom": "cận cảnh",
        "prompt": "Detail of curtains and window light, 70mm, f/4."
      },
      {
        "ten": "Sàn và chân đồ",
        "nhom": "cận cảnh",
        "prompt": "Low close shot of the floor material and furniture legs with reflections, 50mm, f/4."
      },
      {
        "ten": "Trần và hệ đèn",
        "nhom": "cận cảnh",
        "prompt": "Upward shot of the ceiling, cove lighting and downlights, 24mm, f/8."
      },
      {
        "ten": "Khu vực làm việc / ăn",
        "nhom": "toàn cảnh",
        "prompt": "Medium shot of the main functional zone (dining, desk or kitchen island), 35mm, f/5.6."
      },
      {
        "ten": "Ảnh bìa tạp chí",
        "nhom": "nghệ thuật",
        "prompt": "Magazine-cover composition, styled and balanced, 35mm, f/8, perfect natural light."
      },
      {
        "ten": "Chi tiết sinh hoạt",
        "nhom": "nghệ thuật",
        "prompt": "Lifestyle detail shot with a cup, book or throw suggesting everyday use, 85mm, f/2.0."
      }
    ]
  },
  "int": {
    "rooms": [
      {
        "id": "living",
        "label": "Phòng khách",
        "text": "a living room"
      },
      {
        "id": "kitchen",
        "label": "Bếp",
        "text": "a kitchen"
      },
      {
        "id": "kitchen_dining",
        "label": "Bếp + phòng ăn liền khối",
        "text": "an open-plan kitchen and dining room"
      },
      {
        "id": "dining",
        "label": "Phòng ăn",
        "text": "a dining room"
      },
      {
        "id": "master",
        "label": "Phòng ngủ master",
        "text": "a master bedroom"
      },
      {
        "id": "kids",
        "label": "Phòng ngủ trẻ em",
        "text": "a child's bedroom"
      },
      {
        "id": "bath",
        "label": "Phòng tắm / WC",
        "text": "a bathroom"
      },
      {
        "id": "walkin",
        "label": "Phòng thay đồ",
        "text": "a walk-in wardrobe / dressing room"
      },
      {
        "id": "study",
        "label": "Phòng làm việc",
        "text": "a home office / study"
      },
      {
        "id": "altar",
        "label": "Phòng thờ",
        "text": "a Vietnamese ancestral altar room"
      },
      {
        "id": "lobby",
        "label": "Sảnh căn hộ / lối vào",
        "text": "an apartment entrance hall"
      },
      {
        "id": "office",
        "label": "Văn phòng",
        "text": "an office workspace"
      },
      {
        "id": "cafe",
        "label": "Quán cà phê",
        "text": "a cafe interior"
      },
      {
        "id": "shop",
        "label": "Showroom / cửa hàng",
        "text": "a retail showroom"
      },
      {
        "id": "hotel",
        "label": "Phòng khách sạn",
        "text": "a hotel guest room"
      },
      {
        "id": "spa",
        "label": "Spa / salon",
        "text": "a spa or beauty salon"
      }
    ],
    "styles": [
      {
        "id": "modern",
        "label": "Hiện đại tối giản",
        "text": "Modern minimalist interior: clean lines, flush handle-less joinery, calm neutral palette, hidden storage, nothing superfluous.",
        "mood": "warm white and greige walls, light oak veneer, matte white lacquer, large-format light grey porcelain, brushed black metal details, linen fabrics"
      },
      {
        "id": "japandi",
        "label": "Japandi",
        "text": "Japandi interior: Japanese restraint with Scandinavian warmth, low furniture, natural textures, soft diffused light, quiet and balanced.",
        "mood": "light ash and white oak, rice-paper and linen textures, limewash walls in warm beige, matte black accents, rattan, stone-grey ceramic, cotton and wool in oatmeal tones"
      },
      {
        "id": "indochine",
        "label": "Indochine",
        "text": "Indochine interior: French colonial elegance meets Vietnamese craft, wooden louvres, patterned cement tiles, arched details, rattan and lacquer.",
        "mood": "dark walnut and teak wood, rattan cane panels, encaustic cement tiles with floral motifs, cream plaster, brass fittings, emerald and mustard silk, lacquer art"
      },
      {
        "id": "scandi",
        "label": "Bắc Âu (Scandinavian)",
        "text": "Scandinavian interior: bright, airy, functional, white walls, pale wood, cosy textiles and simple forms.",
        "mood": "white walls, pale birch and beech, light grey felt and wool, soft pastel accents, white matte tiles, black thin-frame details, sheepskin"
      },
      {
        "id": "wabisabi",
        "label": "Wabi-sabi",
        "text": "Wabi-sabi interior: imperfect natural beauty, raw textured surfaces, organic forms, muted earthy palette, handmade objects.",
        "mood": "textured clay and microcement walls, raw travertine, reclaimed timber, hand-thrown ceramics, natural linen, jute, warm sand and taupe tones"
      },
      {
        "id": "neoclassic",
        "label": "Tân cổ điển",
        "text": "Neoclassical interior: symmetrical layout, wall mouldings and cornices, elegant panelled joinery, refined furniture with curved legs.",
        "mood": "white and ivory panelled walls with mouldings, white Carrara marble, gold-leaf and polished brass trims, herringbone oak parquet, velvet in champagne and dusty blue, crystal chandelier"
      },
      {
        "id": "luxury",
        "label": "Hiện đại sang trọng",
        "text": "Luxury modern interior: bold veneers, statement stone, metal inlays, layered lighting, high-end hotel feel.",
        "mood": "book-matched dark marble, smoked oak and walnut veneer, champagne bronze trims, leather, tinted glass, deep taupe and charcoal palette, silk carpets"
      },
      {
        "id": "industrial",
        "label": "Industrial",
        "text": "Industrial loft interior: exposed structure, raw concrete and brick, black steel, utilitarian lighting.",
        "mood": "polished concrete floor, exposed red brick, black steel frames, aged leather, reclaimed wood, Edison bulbs, raw galvanised metal"
      },
      {
        "id": "midcentury",
        "label": "Mid-century modern",
        "text": "Mid-century modern interior: tapered legs, organic curves, warm teak, graphic accents and a retro yet timeless feel.",
        "mood": "teak and walnut, mustard and teal upholstery, terrazzo, brass, white walls, globe pendant lights, graphic wool rugs"
      },
      {
        "id": "warm_contemp",
        "label": "Đương đại ấm",
        "text": "Warm contemporary interior: soft curved shapes, tone-on-tone warm palette, textured finishes and cosy ambient light.",
        "mood": "warm beige limewash, honey oak, bouclé fabric, travertine, terracotta accents, bronze, cream curtains"
      },
      {
        "id": "tropical",
        "label": "Nhiệt đới",
        "text": "Tropical modern interior: open and breezy, lush indoor plants, natural materials, shaded daylight.",
        "mood": "teak, rattan, woven bamboo, white plaster, green terrazzo, linen, palm and monstera foliage, terracotta tiles"
      },
      {
        "id": "muji",
        "label": "Muji",
        "text": "Muji-style interior: simple, practical, soft natural wood and white, no decoration, very calm.",
        "mood": "light beech and oak plywood, white matte surfaces, cotton and linen in off-white and grey, paper lamps"
      },
      {
        "id": "coastal",
        "label": "Coastal",
        "text": "Coastal interior: light, relaxed, seaside freshness, whitewashed wood, blue and sand tones.",
        "mood": "whitewashed oak, white shiplap, sand linen, soft blue and seafoam accents, jute rugs, rattan, light stone"
      },
      {
        "id": "artdeco",
        "label": "Art Deco",
        "text": "Art Deco interior: geometric patterns, glamorous curves, rich contrasts and polished metal.",
        "mood": "black and white marble, emerald velvet, polished brass, fluted panels, lacquered walnut, geometric terrazzo"
      },
      {
        "id": "boho",
        "label": "Bohemian",
        "text": "Bohemian interior: layered textiles, collected objects, plants, warm earthy and relaxed.",
        "mood": "terracotta, rattan, macrame, kilim rugs, warm wood, rust and ochre textiles, many plants"
      },
      {
        "id": "viet_wood",
        "label": "Gỗ Việt truyền thống",
        "text": "Traditional Vietnamese wooden interior: carved timber, symmetrical altar-centred composition, warm and solemn.",
        "mood": "dark lim and gu wood, red lacquer with gold leaf, carved panels, Bat Trang ceramic, terracotta tiles, silk lanterns"
      }
    ],
    "groups": [
      {
        "id": "ceiling",
        "label": "Trần",
        "options": [
          {
            "id": "auto",
            "label": "Theo moodboard / phong cách",
            "text": ""
          },
          {
            "id": "flat",
            "label": "Trần phẳng thạch cao trắng",
            "text": "Ceiling: flat white gypsum ceiling with recessed downlights."
          },
          {
            "id": "cove",
            "label": "Trần giật cấp có hắt sáng",
            "text": "Ceiling: stepped gypsum ceiling with a concealed warm LED cove around the perimeter."
          },
          {
            "id": "wood_slat",
            "label": "Trần lam gỗ",
            "text": "Ceiling: warm timber slat ceiling with thin shadow gaps."
          },
          {
            "id": "wood_panel",
            "label": "Trần ốp gỗ phẳng",
            "text": "Ceiling: flush wood veneer panelled ceiling."
          },
          {
            "id": "moulding",
            "label": "Trần phào chỉ cổ điển",
            "text": "Ceiling: classic ceiling with cornices and decorative mouldings and a central medallion."
          },
          {
            "id": "exposed",
            "label": "Trần mộc / bê tông lộ",
            "text": "Ceiling: exposed concrete ceiling with visible services painted dark."
          },
          {
            "id": "linear",
            "label": "Trần đèn ray / khe đèn line",
            "text": "Ceiling: minimalist ceiling with recessed linear LED slots and magnetic track lights."
          }
        ]
      },
      {
        "id": "wall",
        "label": "Tường",
        "options": [
          {
            "id": "auto",
            "label": "Theo moodboard / phong cách",
            "text": ""
          },
          {
            "id": "paint",
            "label": "Sơn trơn màu ấm",
            "text": "Walls: smooth matte paint in a warm neutral tone."
          },
          {
            "id": "limewash",
            "label": "Sơn hiệu ứng limewash / microcement",
            "text": "Walls: textured limewash / microcement finish with soft tonal variation."
          },
          {
            "id": "wood_panel",
            "label": "Ốp gỗ / lam gỗ",
            "text": "Walls: wood veneer panelling or vertical timber slats on feature walls."
          },
          {
            "id": "stone",
            "label": "Ốp đá tấm lớn",
            "text": "Walls: large-format book-matched stone slabs on the feature wall."
          },
          {
            "id": "moulding",
            "label": "Phào chỉ tân cổ điển",
            "text": "Walls: panelled walls with classic mouldings painted in one tone."
          },
          {
            "id": "wallpaper",
            "label": "Giấy dán tường hoa văn nhẹ",
            "text": "Walls: subtle textured wallpaper with a fine pattern."
          },
          {
            "id": "fabric",
            "label": "Bọc nỉ / da đầu giường, vách",
            "text": "Walls: upholstered fabric or leather wall panels with soft seams."
          },
          {
            "id": "brick",
            "label": "Gạch thẻ / gạch trần",
            "text": "Walls: exposed brick or thin brick cladding."
          },
          {
            "id": "tile",
            "label": "Ốp gạch men",
            "text": "Walls: ceramic wall tiles with fine grout lines."
          }
        ]
      },
      {
        "id": "floor",
        "label": "Sàn",
        "options": [
          {
            "id": "auto",
            "label": "Theo moodboard / phong cách",
            "text": ""
          },
          {
            "id": "oak",
            "label": "Sàn gỗ sồi sáng",
            "text": "Floor: light oak engineered wood planks."
          },
          {
            "id": "walnut",
            "label": "Sàn gỗ óc chó / tối",
            "text": "Floor: dark walnut wood planks."
          },
          {
            "id": "herringbone",
            "label": "Sàn gỗ xương cá",
            "text": "Floor: oak herringbone parquet."
          },
          {
            "id": "porcelain",
            "label": "Gạch porcelain khổ lớn sáng",
            "text": "Floor: large-format light porcelain tiles with tight joints."
          },
          {
            "id": "marble",
            "label": "Đá marble bóng",
            "text": "Floor: polished marble slabs with natural veining."
          },
          {
            "id": "terrazzo",
            "label": "Terrazzo",
            "text": "Floor: terrazzo with fine aggregate."
          },
          {
            "id": "concrete",
            "label": "Bê tông mài / microcement",
            "text": "Floor: seamless polished concrete / microcement."
          },
          {
            "id": "cement_tile",
            "label": "Gạch bông",
            "text": "Floor: patterned encaustic cement tiles."
          },
          {
            "id": "carpet",
            "label": "Thảm trải sàn",
            "text": "Floor: wall-to-wall soft carpet in a neutral tone."
          }
        ]
      },
      {
        "id": "door",
        "label": "Cửa",
        "options": [
          {
            "id": "auto",
            "label": "Theo moodboard / phong cách",
            "text": ""
          },
          {
            "id": "flush",
            "label": "Cửa phẳng âm tường",
            "text": "Doors: flush handle-less doors concealed in the wall, same finish as the wall."
          },
          {
            "id": "wood",
            "label": "Cửa gỗ veneer",
            "text": "Doors: solid-core wood veneer doors with slim modern handles."
          },
          {
            "id": "classic",
            "label": "Cửa pano cổ điển",
            "text": "Doors: panelled classic doors with mouldings and brass handles."
          },
          {
            "id": "glass_frame",
            "label": "Cửa kính khung đen mảnh",
            "text": "Doors: slim black metal-framed glass doors."
          },
          {
            "id": "sliding",
            "label": "Cửa lùa",
            "text": "Doors: sliding doors on concealed tracks."
          },
          {
            "id": "arched",
            "label": "Cửa vòm",
            "text": "Doors: arched openings and arched doors."
          }
        ]
      },
      {
        "id": "curtain",
        "label": "Rèm",
        "options": [
          {
            "id": "auto",
            "label": "Theo moodboard / phong cách",
            "text": ""
          },
          {
            "id": "sheer",
            "label": "Rèm voan trắng mỏng",
            "text": "Curtains: floor-to-ceiling white sheer curtains diffusing daylight."
          },
          {
            "id": "double",
            "label": "Rèm 2 lớp voan + vải",
            "text": "Curtains: double layer, sheer voile plus heavier linen drapes in a warm neutral."
          },
          {
            "id": "blackout",
            "label": "Rèm vải dày chống nắng",
            "text": "Curtains: heavy blackout drapes in a muted colour, wave fold."
          },
          {
            "id": "roman",
            "label": "Rèm roman",
            "text": "Curtains: fabric roman blinds."
          },
          {
            "id": "bamboo",
            "label": "Mành tre / gỗ",
            "text": "Curtains: natural bamboo or wooden blinds."
          },
          {
            "id": "none",
            "label": "Không rèm",
            "text": "Curtains: no curtains, clean bare windows."
          }
        ]
      },
      {
        "id": "lamp",
        "label": "Đèn trang trí",
        "options": [
          {
            "id": "auto",
            "label": "Theo moodboard / phong cách",
            "text": ""
          },
          {
            "id": "hidden",
            "label": "Chủ yếu đèn hắt, đèn âm trần",
            "text": "Light fixtures: mostly concealed LED strips and recessed downlights, no visible decorative lamps."
          },
          {
            "id": "pendant",
            "label": "Đèn thả trang trí",
            "text": "Light fixtures: sculptural pendant lights as focal points."
          },
          {
            "id": "chandelier",
            "label": "Đèn chùm pha lê",
            "text": "Light fixtures: a crystal chandelier with matching wall sconces."
          },
          {
            "id": "paper",
            "label": "Đèn giấy / mây tre",
            "text": "Light fixtures: paper and rattan lanterns."
          },
          {
            "id": "track",
            "label": "Đèn ray nam châm",
            "text": "Light fixtures: black magnetic track lights and linear lights."
          },
          {
            "id": "floor_lamp",
            "label": "Đèn cây, đèn bàn",
            "text": "Light fixtures: floor lamps and table lamps creating warm pools of light."
          },
          {
            "id": "industrial",
            "label": "Đèn công nghiệp kim loại",
            "text": "Light fixtures: metal industrial pendants and Edison bulbs."
          }
        ]
      },
      {
        "id": "light",
        "label": "Ánh sáng",
        "options": [
          {
            "id": "auto",
            "label": "Theo moodboard / phong cách",
            "text": ""
          },
          {
            "id": "day_soft",
            "label": "Ban ngày, nắng dịu qua cửa",
            "text": "Lighting mood: soft daylight through the windows, gentle shadows, around 5000K, bright and airy."
          },
          {
            "id": "day_sun",
            "label": "Nắng chiếu vệt rõ",
            "text": "Lighting mood: direct sunlight casting crisp patterns of light and shadow across floor and walls."
          },
          {
            "id": "golden",
            "label": "Hoàng hôn ấm",
            "text": "Lighting mood: low golden-hour sunlight, warm 3200K tones, long soft shadows."
          },
          {
            "id": "evening",
            "label": "Buổi tối đèn ấm",
            "text": "Lighting mood: evening, all artificial lights on at 2700-3000K, cosy layered lighting, dark windows with city lights."
          },
          {
            "id": "overcast",
            "label": "Trời râm, sáng đều",
            "text": "Lighting mood: overcast diffused daylight, even soft illumination, almost no hard shadows."
          },
          {
            "id": "dramatic",
            "label": "Tương phản mạnh, sang trọng",
            "text": "Lighting mood: dramatic low-key lighting with accent spotlights and strong contrast."
          },
          {
            "id": "cool",
            "label": "Ánh sáng trắng trung tính",
            "text": "Lighting mood: neutral 4000K artificial lighting, clean and even, commercial look."
          }
        ]
      }
    ],
    "fidelity": [
      {
        "id": "strict",
        "label": "Giữ y nguyên vị trí và hình khối đồ",
        "text": "Keep every object EXACTLY where it is in image 1 and in its colour zone: same position, footprint, height, proportions and openings, and the same camera. Do not add, remove, move or resize furniture or built-ins. Only design materials, finishes, details, decor and lighting."
      },
      {
        "id": "detail",
        "label": "Giữ vị trí, được thêm chi tiết",
        "text": "Keep the position, footprint and size of every object and its zone. You may refine shapes, add handles, profiles, lighting details, styling objects, plants and soft furnishings that fit the design."
      },
      {
        "id": "free",
        "label": "Phát triển tự do theo bố cục",
        "text": "Use the layout of image 1 as a guide: keep the room shape, camera and the location of each major object, but you may redesign the forms of furniture freely to fit the style."
      }
    ],
    "moodfid": [
      {
        "id": "high",
        "label": "Bám sát moodboard",
        "text": "Follow the moodboard images VERY closely: same colour palette, tone values, material types, textures, grain direction and gloss level. Do not introduce colours or materials that are not in the moodboard."
      },
      {
        "id": "mid",
        "label": "Bám vừa",
        "text": "Follow the colour palette and main materials of the moodboard; small additional accents are allowed."
      },
      {
        "id": "low",
        "label": "Lấy cảm hứng",
        "text": "Use the moodboard as inspiration for mood and palette only."
      }
    ],
    "packs": [
      {
        "id": "p_living_modern",
        "label": "Phòng khách hiện đại sáng",
        "ids": [
          "living",
          "modern",
          "cove",
          "paint",
          "porcelain",
          "flush",
          "double",
          "hidden",
          "day_soft"
        ]
      },
      {
        "id": "p_living_japandi",
        "label": "Phòng khách Japandi",
        "ids": [
          "living",
          "japandi",
          "wood_slat",
          "limewash",
          "oak",
          "flush",
          "sheer",
          "paper",
          "day_soft"
        ]
      },
      {
        "id": "p_living_lux",
        "label": "Phòng khách sang trọng tối",
        "ids": [
          "living",
          "luxury",
          "linear",
          "stone",
          "walnut",
          "flush",
          "blackout",
          "pendant",
          "evening"
        ]
      },
      {
        "id": "p_living_neo",
        "label": "Phòng khách tân cổ điển",
        "ids": [
          "living",
          "neoclassic",
          "moulding",
          "moulding",
          "herringbone",
          "classic",
          "double",
          "chandelier",
          "golden"
        ]
      },
      {
        "id": "p_kitchen_modern",
        "label": "Bếp hiện đại trắng gỗ",
        "ids": [
          "kitchen_dining",
          "modern",
          "flat",
          "paint",
          "porcelain",
          "flush",
          "roman",
          "pendant",
          "day_soft"
        ]
      },
      {
        "id": "p_kitchen_indo",
        "label": "Bếp Indochine",
        "ids": [
          "kitchen_dining",
          "indochine",
          "wood_slat",
          "paint",
          "cement_tile",
          "wood",
          "bamboo",
          "pendant",
          "golden"
        ]
      },
      {
        "id": "p_master_warm",
        "label": "Phòng ngủ đương đại ấm",
        "ids": [
          "master",
          "warm_contemp",
          "cove",
          "fabric",
          "oak",
          "flush",
          "double",
          "floor_lamp",
          "evening"
        ]
      },
      {
        "id": "p_master_wabi",
        "label": "Phòng ngủ Wabi-sabi",
        "ids": [
          "master",
          "wabisabi",
          "flat",
          "limewash",
          "concrete",
          "wood",
          "sheer",
          "paper",
          "overcast"
        ]
      },
      {
        "id": "p_kids_scandi",
        "label": "Phòng trẻ em Bắc Âu",
        "ids": [
          "kids",
          "scandi",
          "flat",
          "paint",
          "oak",
          "wood",
          "double",
          "pendant",
          "day_soft"
        ]
      },
      {
        "id": "p_bath_spa",
        "label": "Phòng tắm kiểu spa",
        "ids": [
          "bath",
          "wabisabi",
          "flat",
          "stone",
          "concrete",
          "glass_frame",
          "none",
          "hidden",
          "overcast"
        ]
      },
      {
        "id": "p_office_ind",
        "label": "Văn phòng industrial",
        "ids": [
          "office",
          "industrial",
          "exposed",
          "brick",
          "concrete",
          "glass_frame",
          "blackout",
          "industrial",
          "cool"
        ]
      },
      {
        "id": "p_cafe_tropical",
        "label": "Cà phê nhiệt đới",
        "ids": [
          "cafe",
          "tropical",
          "wood_slat",
          "limewash",
          "terrazzo",
          "arched",
          "bamboo",
          "paper",
          "day_sun"
        ]
      },
      {
        "id": "p_altar_viet",
        "label": "Phòng thờ gỗ Việt",
        "ids": [
          "altar",
          "viet_wood",
          "wood_panel",
          "wood_panel",
          "herringbone",
          "classic",
          "double",
          "chandelier",
          "evening"
        ]
      },
      {
        "id": "p_hotel_lux",
        "label": "Phòng khách sạn 5 sao",
        "ids": [
          "hotel",
          "luxury",
          "cove",
          "fabric",
          "carpet",
          "wood",
          "blackout",
          "floor_lamp",
          "evening"
        ]
      }
    ]
  },
  "con": {
    "types": [
      {
        "id": "townhouse",
        "label": "Nhà phố",
        "text": "a Vietnamese tube-house townhouse: narrow street frontage, 3 to 5 storeys, party walls on both sides, ground-floor entrance and parking, balconies or a recessed terrace, rooftop terrace or pitched roof"
      },
      {
        "id": "villa",
        "label": "Biệt thự",
        "text": "a detached private villa with generous garden setbacks, 2 to 3 storeys, a clear main entrance, terraces and large openings"
      },
      {
        "id": "garden_house",
        "label": "Nhà vườn / nhà cấp 4",
        "text": "a single-storey or two-storey garden house with a wide roof, deep eaves, a veranda and an open yard around it"
      },
      {
        "id": "resort_villa",
        "label": "Villa nghỉ dưỡng / resort",
        "text": "a resort villa with a private pool, deep shaded terraces, sliding glass walls and lush landscaping"
      },
      {
        "id": "apartment",
        "label": "Chung cư / tòa nhà ở",
        "text": "a multi-storey residential apartment building with a podium base, repeated balconies, a rhythmic facade and a landscaped ground floor"
      },
      {
        "id": "office",
        "label": "Tòa nhà văn phòng",
        "text": "a mid-rise office building with a clean curtain-wall or louvred facade, a double-height lobby and a street-level plaza"
      },
      {
        "id": "highrise",
        "label": "Cao ốc / tháp",
        "text": "a high-rise tower with a podium, a slender shaft, an articulated crown and a strong skyline presence"
      },
      {
        "id": "mall",
        "label": "Trung tâm thương mại",
        "text": "a shopping mall / retail complex with large glazed entrances, a bold canopy, signage zones and an active plaza"
      },
      {
        "id": "hotel",
        "label": "Khách sạn",
        "text": "a hotel building with a grand arrival porte-cochère, a well-lit lobby, a rhythmic room facade and a rooftop amenity level"
      },
      {
        "id": "cafe",
        "label": "Quán cafe / nhà hàng (F&B)",
        "text": "a cafe / restaurant building with an inviting street frontage, large openings, outdoor seating, signage and warm interior glow"
      },
      {
        "id": "school",
        "label": "Trường học",
        "text": "a school building with simple repeated classroom blocks, shaded corridors, a central courtyard and playful but calm facade elements"
      },
      {
        "id": "factory",
        "label": "Nhà xưởng / công nghiệp",
        "text": "an industrial factory building with long clear spans, a profiled metal-clad envelope, an office block at the front and loading bays"
      },
      {
        "id": "showroom",
        "label": "Showroom / cửa hàng",
        "text": "a showroom / retail pavilion with a transparent ground floor, a strong brand-colour facade and generous street presence"
      },
      {
        "id": "temple",
        "label": "Nhà thờ họ / công trình tín ngưỡng",
        "text": "a traditional Vietnamese ancestral hall / temple with a layered tiled roof, upturned eave corners, timber columns and a front courtyard"
      },
      {
        "id": "homestay",
        "label": "Homestay / bungalow",
        "text": "a small homestay or bungalow cluster with timber and bamboo character, cosy terraces and generous planting between buildings"
      },
      {
        "id": "pavilion",
        "label": "Công trình công cộng / nhà văn hoá",
        "text": "a civic pavilion / cultural building with a landmark roof, open public ground floor and generous shaded gathering space"
      }
    ],
    "styles": [
      {
        "id": "modern",
        "label": "Hiện đại",
        "text": "Contemporary modern architecture: clean volumes, crisp horizontal and vertical planes, large glazing, restrained detailing.",
        "mood": "smooth white and light-grey render, black powder-coated aluminium frames, clear low-iron glass, fine timber-look cladding, slim concrete edges"
      },
      {
        "id": "minimalist",
        "label": "Tối giản",
        "text": "Minimalist architecture: pure geometric volumes, flush details, hidden gutters, very few materials, calm and silent mood.",
        "mood": "off-white micro-cement, board-formed pale concrete, large frameless glass, a single warm timber accent, no ornament"
      },
      {
        "id": "tropical",
        "label": "Modern tropical",
        "text": "Modern tropical architecture: deep overhangs, breathable screens, vertical greenery, cross-ventilation, shaded terraces, strong indoor-outdoor connection.",
        "mood": "natural timber louvres, exposed concrete, rough stone base, clay roof tiles, perforated screens, planter boxes with tropical plants, warm earth tones"
      },
      {
        "id": "indochine",
        "label": "Indochine",
        "text": "Indochine architecture: symmetrical facade, arched openings, shutters, patterned cement tiles, ochre walls, balustrades and verandas.",
        "mood": "ochre and cream lime plaster, dark green and teal wooden shutters, patterned encaustic cement tiles, terracotta roof tiles, wrought-iron balustrades, aged brass"
      },
      {
        "id": "neoclassic",
        "label": "Tân cổ điển",
        "text": "Neoclassical architecture: symmetrical composition, columns or pilasters, cornices, moulded window surrounds, a clear base-middle-top hierarchy.",
        "mood": "cream and ivory plaster mouldings, natural limestone, honed marble, gold-bronze metal details, dark slate roof, wrought-iron railings"
      },
      {
        "id": "luxury",
        "label": "Luxury hiện đại",
        "text": "Modern luxury architecture: monumental scale, refined proportions, layered stone and glass, precise lighting, a grand entrance.",
        "mood": "large-format travertine and dark marble, bronze and brushed brass trims, bronze-tinted glass, fluted stone panels, warm concealed lighting"
      },
      {
        "id": "industrial",
        "label": "Công nghiệp (Industrial)",
        "text": "Industrial-style architecture: exposed structure, honest materials, steel frames, large factory-style windows, raw and robust.",
        "mood": "red-brown brick, black steel frames and trusses, weathered corrugated metal, raw concrete, factory-pane glazing, aged timber"
      },
      {
        "id": "wabi",
        "label": "Wabi-sabi",
        "text": "Wabi-sabi architecture: imperfect natural textures, soft irregular surfaces, muted earthy tones, quiet and humble.",
        "mood": "hand-troweled lime plaster in sand and clay tones, rammed earth, charred timber, rough stone, aged bamboo, soft matte finishes"
      },
      {
        "id": "japandi",
        "label": "Japandi",
        "text": "Japandi architecture: calm proportions, warm light timber, soft off-white walls, low pitched roofs, quiet courtyards.",
        "mood": "light ash and oak timber, soft white plaster, pale grey stone, black thin metal accents, paper-like translucent screens"
      },
      {
        "id": "vn_traditional",
        "label": "Truyền thống Việt Nam",
        "text": "Traditional Vietnamese architecture: layered tiled roofs, timber structure, carved details, courtyards and shaded verandas, human scale.",
        "mood": "terracotta (ngói) roof tiles, dark jackfruit-wood columns and carved panels, handmade brick, lime plaster, bat trang ceramic details, bamboo"
      },
      {
        "id": "vn_modern_trad",
        "label": "Việt Nam hiện đại (tân truyền thống)",
        "text": "Contemporary Vietnamese architecture rooted in tradition: modern forms with tiled pitched roofs, breeze-block screens, courtyards and shaded verandas.",
        "mood": "hand-made brick, breeze-block (gạch bông gió) screens, clay roof tiles, pale lime plaster, timber lattice, patterned cement tiles, lush planting"
      },
      {
        "id": "mediterranean",
        "label": "Địa Trung Hải / Resort",
        "text": "Mediterranean resort architecture: whitewashed volumes, curved arches, terracotta roofs, bougainvillea-covered pergolas, sunlit terraces.",
        "mood": "whitewashed lime render, terracotta barrel tiles, natural stone paving, blue-and-white ceramic accents, timber pergolas, olive and bougainvillea planting"
      },
      {
        "id": "scandi",
        "label": "Bắc Âu (Scandinavian)",
        "text": "Scandinavian architecture: simple gabled forms, light timber cladding, big windows, cosy and bright, a strong link with the landscape.",
        "mood": "vertical light timber cladding, white-painted boards, black standing-seam metal roof, large glazing, pale stone paving, birch and pine planting"
      },
      {
        "id": "biophilic",
        "label": "Xanh / Biophilic",
        "text": "Biophilic architecture: green terraces, vertical gardens, trees integrated into the building, layered planting on every level, a cool and breathing facade.",
        "mood": "planted terraces and green walls, pale concrete, natural timber, stone, mesh trellises, water features, a rich variety of tropical foliage"
      },
      {
        "id": "parametric",
        "label": "Parametric / Hiện đại cách điệu",
        "text": "Parametric contemporary architecture: flowing curved forms, a rhythmic fin or louvre facade, sculptural geometry and soft light.",
        "mood": "white and champagne-metal fins, curved glass, GRC panels, perforated metal skin, concealed LED washes, polished stone base"
      },
      {
        "id": "brutalist",
        "label": "Bê tông thô (Brutalist)",
        "text": "Contemporary brutalist architecture: massive raw concrete forms, deep reveals, strong shadows, sculptural openings.",
        "mood": "board-marked raw concrete, deep-set glazing, dark steel, rough stone, moss and low planting softening the mass"
      }
    ],
    "settings": [
      {
        "id": "hn_street",
        "label": "Phố nhà ống — Hà Nội",
        "text": "The building stands in a busy Hanoi street between neighbouring tube-houses with no gaps, a tree-lined pavement with large-canopy trees, overhead utility cables, slightly worn asphalt and parked motorbikes, camera on the opposite side of the street."
      },
      {
        "id": "sg_street",
        "label": "Phố — TP. Hồ Chí Minh",
        "text": "The building stands on a lively Ho Chi Minh City street: wide road, neighbouring mid-rise buildings, flame trees along the pavement, scooters passing, shop signage, warm humid atmosphere."
      },
      {
        "id": "sg_alley",
        "label": "Hẻm / ngõ nhỏ",
        "text": "The building stands on a narrow Vietnamese alley with neighbouring houses close on both sides, a concrete lane, potted plants, hanging wires and a sliver of sky above."
      },
      {
        "id": "urban_villa",
        "label": "Khu biệt thự đô thị cao cấp",
        "text": "The building stands in an upscale gated villa community: wide clean road with lane markings, a neat pavement with shade trees, matching modern villas on both sides, manicured tropical landscaping."
      },
      {
        "id": "new_urban",
        "label": "Khu đô thị mới",
        "text": "The building stands in a new urban district: broad avenues, young street trees, modern mid-rise neighbours, tidy paving and a dramatic open sky."
      },
      {
        "id": "seaside",
        "label": "Ven biển (Đà Nẵng / Nha Trang)",
        "text": "The building stands near the sea: coastal road, palms, agave and succulents, pale sand-coloured paving, a hint of the ocean horizon and strong blue sky."
      },
      {
        "id": "highland",
        "label": "Đồi núi (Đà Lạt / Sa Pa)",
        "text": "The building stands on a hillside in the highlands: pine trees, terraced slopes, soft mist in the valley behind, cool air and layered mountains in the distance."
      },
      {
        "id": "north_village",
        "label": "Nông thôn Bắc Bộ",
        "text": "The building stands in a northern Vietnamese countryside setting: green rice fields, a village brick lane, bamboo groves, banana trees and a wide cloudy sky."
      },
      {
        "id": "mekong",
        "label": "Miền Tây / sông nước",
        "text": "The building stands in the Mekong Delta: a canal with small boats, coconut palms, lush riverbank vegetation, a timber jetty and a soft hazy sky."
      },
      {
        "id": "private_garden",
        "label": "Sân vườn riêng tư",
        "text": "The building stands in a private landscaped garden: trimmed lawn, stepping-stone paths, sculpted trees, low shrubs, natural boulders and a few flowering clusters, low planting that never hides the facade."
      },
      {
        "id": "lake_resort",
        "label": "Resort ven hồ / hồ bơi",
        "text": "The building stands at a resort beside a calm lake or large pool: reflective water, timber deck, loungers, palms and a calm sky mirrored in the water."
      },
      {
        "id": "forest",
        "label": "Rừng thông / thiên nhiên",
        "text": "The building is embedded in natural forest: tall trunks, dappled light, ferns and moss, a timber boardwalk and a quiet atmosphere."
      },
      {
        "id": "downtown",
        "label": "Trung tâm đô thị / cao tầng",
        "text": "The building stands in a dense city centre: neighbouring towers, a wide boulevard, pedestrians, buses and taxis, glass facades reflecting the surroundings, light motion blur."
      },
      {
        "id": "industrial_park",
        "label": "Khu công nghiệp",
        "text": "The building stands in an industrial park: wide paved yard, truck access, neat green verges, other warehouses in the distance and big open sky."
      },
      {
        "id": "campus",
        "label": "Khuôn viên (trường / công sở)",
        "text": "The building stands on a landscaped campus: a central lawn, shaded walkways, benches, mature trees and a few people walking."
      },
      {
        "id": "plain",
        "label": "Nền trung tính (chỉ để duyệt khối)",
        "text": "The building stands on a clean simple ground plane with a few trees and a soft gradient sky; no neighbouring buildings and no distracting surroundings."
      }
    ],
    "lights": [
      {
        "id": "noon_clear",
        "label": "Trưa nắng — trời xanh",
        "text": "Clear blue sky, midday sun around 5400K, crisp shadows, medium-high contrast, soft skylight fill in the shadows."
      },
      {
        "id": "morning",
        "label": "Sáng sớm dịu",
        "text": "Early morning light, low sun, cool-warm gradient sky, long soft shadows and fresh air."
      },
      {
        "id": "golden",
        "label": "Nắng chiều vàng (16h30)",
        "text": "Warm golden light around 16:30, long defined shadows that emphasise material texture, a warm and calm mood."
      },
      {
        "id": "overcast",
        "label": "Nhiều mây, ánh sáng khuếch tán",
        "text": "Bright overcast sky, soft diffused light around 6200K, very soft shadows, low-to-medium contrast, clean professional architectural-photography look."
      },
      {
        "id": "after_rain",
        "label": "Sau mưa",
        "text": "Just after rain: wet reflective ground, saturated greenery, moody cloudy sky with a bright break, soft light."
      },
      {
        "id": "blue_hour",
        "label": "Chạng vạng xanh — đèn bật",
        "text": "Blue hour just after sunset: deep blue gradient sky, cool ambient light about 7500K, interior and facade lighting glowing warm 2700K, wet road reflections, premium real-estate photography mood."
      },
      {
        "id": "sunset",
        "label": "Hoàng hôn",
        "text": "Sunset: sky shifting from blue to orange, warm sunlight raking across the facade and through the trees, warm interior lights switched on."
      },
      {
        "id": "night",
        "label": "Ban đêm",
        "text": "Night scene: dark sky, facade and landscape lighting, warm glowing windows, light reflections on the road, a few passing lights."
      },
      {
        "id": "spring",
        "label": "Mùa xuân — tươi sáng",
        "text": "Spring daylight around 5500K, fresh young leaves, a few blossoms, bright and energetic mood."
      },
      {
        "id": "mist",
        "label": "Sương sớm",
        "text": "Misty morning: light fog, soft glowing sun, silhouettes of distant trees, quiet and ethereal."
      }
    ],
    "cameras": [
      {
        "id": "front",
        "label": "Chính diện mặt đứng",
        "text": "Front elevation view, camera perpendicular to the facade, horizontal axis parallel to the ground, balanced symmetrical perspective, the building is the main subject."
      },
      {
        "id": "three_quarter",
        "label": "Chéo 3/4",
        "text": "Three-quarter view showing the front and one side of the building to give depth."
      },
      {
        "id": "street_eye",
        "label": "Tầm mắt người đi bộ",
        "text": "Eye-level street view from the pavement across the road, natural human perspective, slight upward look."
      },
      {
        "id": "bird",
        "label": "Từ trên cao (bird-eye)",
        "text": "Elevated bird-eye view, camera tilted 35 to 60 degrees, showing the building and its surroundings."
      },
      {
        "id": "drone_wide",
        "label": "Flycam toàn cảnh",
        "text": "Drone wide shot from about 30 m high showing the whole plot, the access road and the neighbourhood."
      },
      {
        "id": "low_hero",
        "label": "Góc thấp hero",
        "text": "Low hero angle looking up at the building, strong perspective, dramatic sky."
      },
      {
        "id": "layered",
        "label": "Nhiều lớp tiền–trung–hậu cảnh",
        "text": "Layered depth composition with a clear foreground (planting or fence), middle ground (the building) and background (sky or trees)."
      },
      {
        "id": "top_down",
        "label": "Vuông góc từ trên xuống",
        "text": "Top-down orthographic-style view emphasising site layout and roof plan."
      }
    ],
    "fidelity": [
      {
        "id": "strict",
        "label": "Giữ y nguyên khối",
        "text": "Keep the massing EXACTLY as in image 1: same silhouette, proportions, floor heights, setbacks, roof shape, openings and camera. Do not add, remove or reshape any volume. Design only the materials, facade details, window frames, railings, lighting fixtures, signage and surroundings on those existing volumes."
      },
      {
        "id": "detail",
        "label": "Giữ khối, được thêm chi tiết mặt đứng",
        "text": "Keep the overall massing, silhouette and camera of image 1. You may refine the facade: add louvres, screens, balcony railings, planters, canopies and window subdivisions, but do not change the volumes or heights."
      },
      {
        "id": "free",
        "label": "Khối làm gợi ý, được sáng tạo",
        "text": "Use image 1 as a loose massing guide. Keep the general footprint, number of floors and camera, but you may reshape facade modules, roof forms and openings to make the best design."
      }
    ],
    "packs": [
      {
        "id": "p_hn_modern",
        "label": "Nhà phố Hà Nội hiện đại",
        "ids": [
          "townhouse",
          "modern",
          "hn_street",
          "overcast",
          "front"
        ]
      },
      {
        "id": "p_sg_tropical",
        "label": "Nhà phố Sài Gòn tropical xanh",
        "ids": [
          "townhouse",
          "tropical",
          "sg_street",
          "noon_clear",
          "three_quarter"
        ]
      },
      {
        "id": "p_hn_neo",
        "label": "Nhà phố tân cổ điển",
        "ids": [
          "townhouse",
          "neoclassic",
          "hn_street",
          "golden",
          "front"
        ]
      },
      {
        "id": "p_villa_luxury",
        "label": "Biệt thự luxury khu cao cấp",
        "ids": [
          "villa",
          "luxury",
          "urban_villa",
          "blue_hour",
          "three_quarter"
        ]
      },
      {
        "id": "p_villa_garden",
        "label": "Biệt thự sân vườn Japandi",
        "ids": [
          "villa",
          "japandi",
          "private_garden",
          "overcast",
          "front"
        ]
      },
      {
        "id": "p_resort_sea",
        "label": "Villa nghỉ dưỡng ven biển",
        "ids": [
          "resort_villa",
          "tropical",
          "seaside",
          "golden",
          "three_quarter"
        ]
      },
      {
        "id": "p_highland_cafe",
        "label": "Cafe view đồi Đà Lạt",
        "ids": [
          "cafe",
          "wabi",
          "highland",
          "mist",
          "street_eye"
        ]
      },
      {
        "id": "p_north_house",
        "label": "Nhà vườn Bắc Bộ hiện đại",
        "ids": [
          "garden_house",
          "vn_modern_trad",
          "north_village",
          "morning",
          "front"
        ]
      },
      {
        "id": "p_hotel_city",
        "label": "Khách sạn trung tâm đô thị",
        "ids": [
          "hotel",
          "modern",
          "downtown",
          "blue_hour",
          "low_hero"
        ]
      },
      {
        "id": "p_office_tower",
        "label": "Tòa văn phòng kính–nhôm",
        "ids": [
          "office",
          "parametric",
          "downtown",
          "noon_clear",
          "low_hero"
        ]
      },
      {
        "id": "p_apartment_green",
        "label": "Chung cư xanh biophilic",
        "ids": [
          "apartment",
          "biophilic",
          "new_urban",
          "after_rain",
          "bird"
        ]
      },
      {
        "id": "p_factory",
        "label": "Nhà xưởng hiện đại",
        "ids": [
          "factory",
          "industrial",
          "industrial_park",
          "noon_clear",
          "drone_wide"
        ]
      },
      {
        "id": "p_homestay",
        "label": "Homestay gỗ giữa rừng thông",
        "ids": [
          "homestay",
          "scandi",
          "forest",
          "morning",
          "three_quarter"
        ]
      },
      {
        "id": "p_temple",
        "label": "Nhà thờ họ truyền thống",
        "ids": [
          "temple",
          "vn_traditional",
          "north_village",
          "golden",
          "front"
        ]
      }
    ]
  }
};
