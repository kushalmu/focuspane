/* FocusPane — Offline SVG Numeral Renderers
 *   1. DotMatrix  — 5x7 LED dot-matrix (Nothing OS style)
 *   2. DigitalSeg — Crisp modern 7-segment retro LCD display
 */
(function () {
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

  function buildDotChar(ch) {
    const pattern = DOT_GLYPHS[ch] || DOT_GLYPHS[" "];
    const rows = pattern.length;
    const cols = pattern[0].length;
    const step = 10;
    const r = ch === ":" || ch === "." ? 3.9 : 3.55;
    let dots = "";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const on = pattern[y][x] === "1";
        dots += `<circle cx="${x * step + 5}" cy="${y * step + 5}" r="${on ? r : r * 0.55}" class="${on ? "dm-on" : "dm-off"}"/>`;
      }
    }
    return `<svg viewBox="0 0 ${cols * step} ${rows * step}" class="dm-char${ch === ":" ? " dm-colon" : ""}" aria-hidden="true">${dots}</svg>`;
  }

  // 7-segment bitmask: [top, topRight, botRight, bot, botLeft, topLeft, mid]
  const SEG_MAP = {
    "0": [1,1,1,1,1,1,0],
    "1": [0,1,1,0,0,0,0],
    "2": [1,1,0,1,1,0,1],
    "3": [1,1,1,1,0,0,1],
    "4": [0,1,1,0,0,1,1],
    "5": [1,0,1,1,0,1,1],
    "6": [1,0,1,1,1,1,1],
    "7": [1,1,1,0,0,0,0],
    "8": [1,1,1,1,1,1,1],
    "9": [1,1,1,1,0,1,1],
    "-": [0,0,0,0,0,0,1],
  };

  const SEG_POLYS = [
    "10,4 40,4 35,10 15,10",       // a top
    "42,6 42,39 36,34 36,12",      // b tr
    "42,45 42,78 36,72 36,50",     // c br
    "10,80 40,80 35,74 15,74",     // d bot
    "8,45 8,78 14,72 14,50",       // e bl
    "8,6 8,39 14,34 14,12",        // f tl
    "10,42 15,38 35,38 40,42 35,46 15,46", // g mid
  ];

  function buildSegChar(ch) {
    if (ch === ":") {
      return `<svg viewBox="0 0 18 84" class="dm-char dm-colon" aria-hidden="true"><circle cx="9" cy="27" r="4.6" class="dm-on"/><circle cx="9" cy="57" r="4.6" class="dm-on"/></svg>`;
    }
    if (ch === "+") {
      return `<svg viewBox="0 0 34 84" class="dm-char" aria-hidden="true"><rect x="6" y="38" width="22" height="7" rx="3.5" class="dm-on"/><rect x="13.5" y="30" width="7" height="23" rx="3.5" class="dm-on"/></svg>`;
    }
    if (ch === ".") {
      return `<svg viewBox="0 0 18 84" class="dm-char" aria-hidden="true"><circle cx="9" cy="75" r="4.6" class="dm-on"/></svg>`;
    }
    const mask = SEG_MAP[ch] || [0,0,0,0,0,0,0];
    let body = "";
    for (let i = 0; i < 7; i++) {
      body += `<polygon points="${SEG_POLYS[i]}" class="${mask[i] ? "dm-on" : "dm-off"}"/>`;
    }
    return `<svg viewBox="0 0 50 84" class="dm-char" aria-hidden="true">${body}</svg>`;
  }

  function renderInto(container, text, kind) {
    if (!container) return;
    const str = String(text);
    const key = `${kind}:${str}`;
    if (container._fpKey === key) return;
    const builder = kind === "seg" ? buildSegChar : buildDotChar;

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
    renderSeg: (el, text) => renderInto(el, text, "seg"),
  };
})();
