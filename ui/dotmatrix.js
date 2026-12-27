/* FocusPane — Offline SVG 5x7 Dot-Matrix Numeral Renderer
 * Inspired by Nothing OS typography — zero external fonts, instant offline load,
 * crisp LED dots with per-dot spring/opacity transitions.
 */
(function () {
  const GLYPHS = {
    "0": [
      "01110",
      "10001",
      "10011",
      "10101",
      "11001",
      "10001",
      "01110",
    ],
    "1": [
      "00100",
      "01100",
      "00100",
      "00100",
      "00100",
      "00100",
      "01110",
    ],
    "2": [
      "01110",
      "10001",
      "00001",
      "00110",
      "01000",
      "10000",
      "11111",
    ],
    "3": [
      "11110",
      "00001",
      "00001",
      "01110",
      "00001",
      "00001",
      "11110",
    ],
    "4": [
      "00010",
      "00110",
      "01010",
      "10010",
      "11111",
      "00010",
      "00010",
    ],
    "5": [
      "11111",
      "10000",
      "11110",
      "00001",
      "00001",
      "10001",
      "01110",
    ],
    "6": [
      "00110",
      "01000",
      "10000",
      "11110",
      "10001",
      "10001",
      "01110",
    ],
    "7": [
      "11111",
      "00001",
      "00010",
      "00100",
      "01000",
      "01000",
      "01000",
    ],
    "8": [
      "01110",
      "10001",
      "10001",
      "01110",
      "10001",
      "10001",
      "01110",
    ],
    "9": [
      "01110",
      "10001",
      "10001",
      "01111",
      "00001",
      "00010",
      "01100",
    ],
    ":": [
      "00",
      "01",
      "00",
      "00",
      "00",
      "01",
      "00",
    ],
    "+": [
      "000",
      "000",
      "010",
      "111",
      "010",
      "000",
      "000",
    ],
    "-": [
      "000",
      "000",
      "000",
      "111",
      "000",
      "000",
      "000",
    ],
    ".": [
      "00",
      "00",
      "00",
      "00",
      "00",
      "00",
      "01",
    ],
    " ": [
      "00",
      "00",
      "00",
      "00",
      "00",
      "00",
      "00",
    ],
    "A": ["01110","10001","10001","11111","10001","10001","10001"],
    "P": ["11110","10001","10001","11110","10000","10000","10000"],
    "M": ["10001","11011","10101","10101","10001","10001","10001"],
    "m": ["00000","00000","11010","10101","10101","10001","10001"],
  };

  function buildCharSVG(ch) {
    const pattern = GLYPHS[ch] || GLYPHS[" "];
    const rows = pattern.length;
    const cols = pattern[0].length;
    const step = 10;
    const r = ch === ":" || ch === "." ? 3.9 : 3.55;
    const w = cols * step;
    const h = rows * step;
    let dots = "";
    for (let y = 0; y < rows; y++) {
      const row = pattern[y];
      for (let x = 0; x < cols; x++) {
        const on = row[x] === "1";
        const cx = x * step + step * 0.5;
        const cy = y * step + step * 0.5;
        dots += `<circle cx="${cx}" cy="${cy}" r="${on ? r : r * 0.55}" class="${on ? "dm-on" : "dm-off"}"/>`;
      }
    }
    return `<svg viewBox="0 0 ${w} ${h}" class="dm-char${ch === ":" ? " dm-colon" : ""}" data-ch="${ch}" aria-hidden="true">${dots}</svg>`;
  }

  function render(container, text) {
    if (!container) return;
    const str = String(text);
    const prev = container._dmText || "";
    if (prev === str) return;

    // Rebuild only when length/shape changes, else update individual changed slots smoothly
    if (container.children.length !== str.length) {
      let html = "";
      for (let i = 0; i < str.length; i++) {
        html += `<span class="dm-slot" data-ch="${str[i]}">${buildCharSVG(str[i])}</span>`;
      }
      container.innerHTML = html;
      container._dmText = str;
      return;
    }

    for (let i = 0; i < str.length; i++) {
      const slot = container.children[i];
      const nextCh = str[i];
      if (slot.getAttribute("data-ch") !== nextCh) {
        slot.setAttribute("data-ch", nextCh);
        slot.innerHTML = buildCharSVG(nextCh);
        slot.classList.remove("dm-flip");
        void slot.offsetWidth;
        slot.classList.add("dm-flip");
      }
    }
    container._dmText = str;
  }

  window.DotMatrix = { render };
})();
