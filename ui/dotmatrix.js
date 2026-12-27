/* FocusPane v3.0 — Offline Custom SVG Display Numeral Renderers
 *   1. DotMatrix  — Nothing Phone 5x7 LED dot-matrix (NDot style)
 *   2. Pixel      — Blocky Cyber Pixel Matrix (matches pixel reference sheet)
 *   3. Fearica    — Futuristic Geometric Cut-Bar Stencil (matches FEARICA reference)
 *   4. DigitalSeg — Crisp modern 7-segment retro LCD display
 */
(function () {
  // 1. Nothing OS 5x7 LED Dot Matrix
  const DOT_GLYPHS = {
    "0": ["01110","10001","10011","10101","11001","10001","01110"],
    "1": ["00100","01100","00100","00100","00100","00100","01110"],
    "2": ["01110","10001","00001","00110","01000","10000","11111"],
    "3": ["11110","00001","00001","01110","00001","00001","11110"],
    "4": ["00010","00110","01010","10010","11111","00010","00010"],
    "5": ["11111","10000","11110","00001","00001","10001","01110"],
    "6": ["00110","01000","10000","11110","10001","10001","01110"],
    "7": ["11111","00001","00010","00100","01000","01000","01000"],
    "8": ["01110","10001","10001","01110","10001","10001","01110"],
    "9": ["01110","10001","10001","01111","00001","00010","01100"],
    ":": ["00","01","00","00","00","01","00"],
    "+": ["000","000","010","111","010","000","000"],
    "-": ["000","000","000","111","000","000","000"],
    ".": ["00","00","00","00","00","00","01"],
    " ": ["00","00","00","00","00","00","00"],
  };

  // 2. Architectural Blocky Cyber Pixel Font (matches uploaded 0123456789 pixel sheet!)
  const PIXEL_GLYPHS = {
    "0": ["011110","100001","100001","100001","100001","011110"],
    "1": ["00110","01110","00010","00010","00010","01111"],
    "2": ["111110","000001","011110","100000","100000","111111"],
    "3": ["111110","000001","011110","000001","000001","111110"],
    "4": ["100010","100010","111111","000010","000010","000010"],
    "5": ["111111","100000","111110","000001","000001","111110"],
    "6": ["011110","100000","111110","100001","100001","011110"],
    "7": ["111111","000001","000010","000100","001000","001000"],
    "8": ["011110","100001","011110","100001","100001","011110"],
    "9": ["011110","100001","011111","000001","000010","011100"],
    ":": ["00","01","00","00","01","00"],
    "+": ["000","010","111","010","000","000"],
    "-": ["000","000","111","000","000","000"],
    ".": ["00","00","00","00","00","01"],
    " ": ["00","00","00","00","00","00"],
  };

  function buildDotChar(ch) {
    const pattern = DOT_GLYPHS[ch] || DOT_GLYPHS[" "];
    const rows = pattern.length, cols = pattern[0].length, step = 10;
    const r = ch === ":" || ch === "." ? 3.9 : 3.55;
    let dots = "";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const on = pattern[y][x] === "1";
        dots += `<circle cx="${x * step + 5}" cy="${y * step + 5}" r="${on ? r : r * 0.52}" class="${on ? "dm-on" : "dm-off"}"/>`;
      }
    }
    return `<svg viewBox="0 0 ${cols * step} ${rows * step}" class="dm-char${ch === ":" ? " dm-colon" : ""}" aria-hidden="true">${dots}</svg>`;
  }

  function buildPixelChar(ch) {
    const pattern = PIXEL_GLYPHS[ch] || PIXEL_GLYPHS[" "];
    const rows = pattern.length, cols = pattern[0].length, step = 10;
    let body = "";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const on = pattern[y][x] === "1";
        body += `<rect x="${x * step + 0.7}" y="${y * step + 0.7}" width="8.6" height="8.6" rx="0.8" class="${on ? "dm-on" : "dm-off"}"/>`;
      }
    }
    return `<svg viewBox="0 0 ${cols * step} ${rows * step}" class="dm-char${ch === ":" ? " dm-colon" : ""}" aria-hidden="true">${body}</svg>`;
  }

  // 3. FEARICA Futuristic Geometric Stencil Numerals (clean crisp cut-bars!)
  const FEARICA_PATHS = {
    "0": '<path d="M22 8 H12 A6 6 0 0 0 6 14 V70 A6 6 0 0 0 12 76 H22" fill="none" stroke-width="6.5" class="dm-stroke"/><path d="M34 8 H42 A6 6 0 0 1 48 14 V70 A6 6 0 0 1 42 76 H34" fill="none" stroke-width="6.5" class="dm-stroke"/>',
    "1": '<path d="M16 18 L31 8 V76" fill="none" stroke-width="6.5" stroke-linejoin="miter" class="dm-stroke"/>',
    "2": '<path d="M8 22 V14 A6 6 0 0 1 14 8 H42 A6 6 0 0 1 48 14 V32 A6 6 0 0 1 42 38 H18" fill="none" stroke-width="6.5" class="dm-stroke"/><path d="M48 76 H8 V46 A6 6 0 0 1 14 40 H18" fill="none" stroke-width="6.5" class="dm-stroke"/>',
    "3": '<path d="M8 8 H42 A6 6 0 0 1 48 14 V35 A5 5 0 0 1 43 40 H19" fill="none" stroke-width="6.5" class="dm-stroke"/><path d="M19 44 H43 A5 5 0 0 1 48 49 V70 A6 6 0 0 1 42 76 H8" fill="none" stroke-width="6.5" class="dm-stroke"/>',
    "4": '<path d="M8 8 V38 A6 6 0 0 0 14 44 H48" fill="none" stroke-width="6.5" class="dm-stroke"/><path d="M42 8 V76" fill="none" stroke-width="6.5" class="dm-stroke"/>',
    "5": '<path d="M48 8 H14 A6 6 0 0 0 8 14 V36 H42 A6 6 0 0 1 48 42 V70 A6 6 0 0 1 42 76 H8" fill="none" stroke-width="6.5" class="dm-stroke"/>',
    "6": '<path d="M46 8 H14 A6 6 0 0 0 8 14 V70 A6 6 0 0 0 14 76 H42 A6 6 0 0 0 48 70 V44 A6 6 0 0 0 42 38 H18" fill="none" stroke-width="6.5" class="dm-stroke"/>',
    "7": '<path d="M8 8 H48 L22 76" fill="none" stroke-width="6.5" stroke-linejoin="miter" class="dm-stroke"/>',
    "8": '<path d="M14 8 H42 A6 6 0 0 1 48 14 V34 A5 5 0 0 1 43 39 H13 A5 5 0 0 1 8 34 V14 A6 6 0 0 1 14 8 Z" fill="none" stroke-width="6.5" class="dm-stroke"/><path d="M14 45 H42 A6 6 0 0 1 48 51 V70 A6 6 0 0 1 42 76 H14 A6 6 0 0 1 8 70 V51 A6 6 0 0 1 14 45 Z" fill="none" stroke-width="6.5" class="dm-stroke"/>',
    "9": '<path d="M10 76 H42 A6 6 0 0 0 48 70 V14 A6 6 0 0 0 42 8 H14 A6 6 0 0 0 8 14 V38 A6 6 0 0 0 14 44 H38" fill="none" stroke-width="6.5" class="dm-stroke"/>',
  };

  function buildFearicaChar(ch) {
    if (ch === ":") return `<svg viewBox="0 0 18 84" class="dm-char dm-colon" aria-hidden="true"><rect x="6" y="23" width="6" height="10" class="dm-on"/><rect x="6" y="51" width="6" height="10" class="dm-on"/></svg>`;
    if (ch === ".") return `<svg viewBox="0 0 18 84" class="dm-char" aria-hidden="true"><rect x="6" y="68" width="6" height="8" class="dm-on"/></svg>`;
    if (ch === "+") return `<svg viewBox="0 0 34 84" class="dm-char" aria-hidden="true"><path d="M6 42 H28 M17 31 V53" fill="none" stroke-width="6" class="dm-stroke"/></svg>`;
    if (ch === "-") return `<svg viewBox="0 0 34 84" class="dm-char" aria-hidden="true"><path d="M6 42 H28" fill="none" stroke-width="6" class="dm-stroke"/></svg>`;
    const inner = FEARICA_PATHS[ch] || "";
    return `<svg viewBox="0 0 56 84" class="dm-char dm-fearica" aria-hidden="true">${inner}</svg>`;
  }

  // 4. 7-Segment Retro LCD
  const SEG_MAP = {
    "0": [1,1,1,1,1,1,0], "1": [0,1,1,0,0,0,0], "2": [1,1,0,1,1,0,1],
    "3": [1,1,1,1,0,0,1], "4": [0,1,1,0,0,1,1], "5": [1,0,1,1,0,1,1],
    "6": [1,0,1,1,1,1,1], "7": [1,1,1,0,0,0,0], "8": [1,1,1,1,1,1,1],
    "9": [1,1,1,1,0,1,1], "-": [0,0,0,0,0,0,1],
  };
  const SEG_POLYS = [
    "10,4 40,4 35,10 15,10", "42,6 42,39 36,34 36,12", "42,45 42,78 36,72 36,50",
    "10,80 40,80 35,74 15,74", "8,45 8,78 14,72 14,50", "8,6 8,39 14,34 14,12",
    "10,42 15,38 35,38 40,42 35,46 15,46",
  ];
  function buildSegChar(ch) {
    if (ch === ":") return `<svg viewBox="0 0 18 84" class="dm-char dm-colon" aria-hidden="true"><circle cx="9" cy="27" r="4.6" class="dm-on"/><circle cx="9" cy="57" r="4.6" class="dm-on"/></svg>`;
    if (ch === "+") return `<svg viewBox="0 0 34 84" class="dm-char" aria-hidden="true"><rect x="6" y="38" width="22" height="7" rx="3.5" class="dm-on"/><rect x="13.5" y="30" width="7" height="23" rx="3.5" class="dm-on"/></svg>`;
    if (ch === ".") return `<svg viewBox="0 0 18 84" class="dm-char" aria-hidden="true"><circle cx="9" cy="75" r="4.6" class="dm-on"/></svg>`;
    const mask = SEG_MAP[ch] || [0,0,0,0,0,0,0];
    let body = "";
    for (let i = 0; i < 7; i++) body += `<polygon points="${SEG_POLYS[i]}" class="${mask[i] ? "dm-on" : "dm-off"}"/>`;
    return `<svg viewBox="0 0 50 84" class="dm-char" aria-hidden="true">${body}</svg>`;
  }

  function renderInto(container, text, kind) {
    if (!container) return;
    const str = String(text);
    const key = `${kind}:${str}`;
    if (container._fpKey === key) return;
    const builder = kind === "seg" ? buildSegChar : kind === "pixel" ? buildPixelChar : kind === "fearica" ? buildFearicaChar : buildDotChar;

    if (container.children.length !== str.length || container._fpKind !== kind) {
      let html = "";
      for (let i = 0; i < str.length; i++) {
        html += `<span class="dm-slot" data-ch="${str[i]}">${builder(str[i])}</span>`;
      }
      container.innerHTML = html;
      container._fpKey = key;
      container._fpKind = kind;
      return;
    }

    for (let i = 0; i < str.length; i++) {
      const slot = container.children[i];
      if (slot.getAttribute("data-ch") !== str[i]) {
        slot.setAttribute("data-ch", str[i]);
        slot.innerHTML = builder(str[i]);
        slot.classList.remove("dm-flip");
        void slot.offsetWidth;
        slot.classList.add("dm-flip");
      }
    }
    container._fpKey = key;
  }

  window.DotMatrix = {
    render: (el, text) => renderInto(el, text, "dot"),
    renderPixel: (el, text) => renderInto(el, text, "pixel"),
    renderFearica: (el, text) => renderInto(el, text, "fearica"),
    renderSeg: (el, text) => renderInto(el, text, "seg"),
  };
})();
