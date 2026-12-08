/* ==========================================================================
   LIGHTWEIGHT PURE-JS QR CODE GENERATOR (SVG OUTPUT, ECC-M, VERSIONS 1–6)
   Zero external dependencies — works offline & prints razor-sharp as SVG.
   ========================================================================== */

(function (global) {
  // GF(256) tables with primitive polynomial 0x11D
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < ecCount - 1; j++) {
        rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
      }
      rem[ecCount - 1] = gfMul(gen[ecCount], factor);
    }
    return rem;
  }

  // Version specs for Error Correction Level M (single block for V1-V2, 2 blocks for V3-V5, 4 blocks for V6)
  // [version, size, totalDataCodewords, ecPerBlock, numBlocks, alignmentCenters]
  const SPECS_M = [
    null,
    [1, 21, 16, 10, 1, []],
    [2, 25, 28, 16, 1, [6, 18]],
    [3, 29, 44, 26, 1, [6, 22]],
    [4, 33, 64, 18, 2, [6, 26]],
    [5, 37, 86, 24, 2, [6, 30]],
    [6, 41, 108, 16, 4, [6, 34]],
    [7, 45, 124, 18, 4, [6, 22, 38]],
    [8, 49, 154, 22, 4, [6, 24, 42]]
  ];

  // Precomputed 15-bit BCH format strings for ECC-M (bits 00) and masks 0..7
  const FORMAT_M = [
    0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0
  ];

  // Version info 18-bit strings for V7, V8
  const VERSION_INFO = {
    7: 0x07c94,
    8: 0x085bc
  };

  function encodeDataBytes(text) {
    const bytes = new TextEncoder().encode(text);
    let spec = null;
    for (let v = 1; v < SPECS_M.length; v++) {
      // Byte mode overhead: 4 bits mode + 8 bits len = 12 bits -> max bytes = totalData - 2
      if (bytes.length <= SPECS_M[v][2] - 2) {
        spec = SPECS_M[v];
        break;
      }
    }
    if (!spec) {
      // Truncate safely if extremely long
      spec = SPECS_M[SPECS_M.length - 1];
    }
    const maxBytes = spec[2] - 2;
    const payload = bytes.slice(0, maxBytes);

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    // Mode 0100 (Byte)
    pushBits(0b0100, 4);
    pushBits(payload.length, 8);
    for (let i = 0; i < payload.length; i++) pushBits(payload[i], 8);

    const totalBits = spec[2] * 8;
    const termLen = Math.min(4, totalBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords.push(b);
    }

    const pads = [0xec, 0x11];
    let p = 0;
    while (codewords.length < spec[2]) {
      codewords.push(pads[p++ & 1]);
    }

    // Split into blocks & interleave
    const [, , totalData, ecPerBlock, numBlocks] = spec;
    const shortBlockLen = Math.floor(totalData / numBlocks);
    const numLongBlocks = totalData % numBlocks;
    const numShortBlocks = numBlocks - numLongBlocks;

    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let b = 0; b < numBlocks; b++) {
      const len = shortBlockLen + (b >= numShortBlocks ? 1 : 0);
      const slice = codewords.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(rsRemainder(slice, ecPerBlock));
    }

    const interleaved = [];
    const maxDataLen = shortBlockLen + (numLongBlocks > 0 ? 1 : 0);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < numBlocks; b++) {
        if (i < dataBlocks[b].length) interleaved.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) {
        interleaved.push(ecBlocks[b][i]);
      }
    }

    return { spec, codewords: interleaved };
  }

  function buildMatrix(text) {
    const { spec, codewords } = encodeDataBytes(text);
    const [version, size, , , , alignCenters] = spec;

    // 0 = unset, 1 = light, 2 = dark, +4 = function module
    const grid = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(r, c, dark) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        grid[r][c] = (dark ? 2 : 1) | 4;
      }
    }

    function drawFinder(r, c) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
          const dark = dist !== 2 && dist !== 4;
          setFunc(rr, cc, dark);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    for (let i = 0; i < alignCenters.length; i++) {
      for (let j = 0; j < alignCenters.length; j++) {
        const cr = alignCenters[i];
        const cc = alignCenters[j];
        if (grid[cr][cc] !== 0) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(cr + dr, cc + dc, dist !== 1);
          }
        }
      }
    }

    // Dark module
    setFunc(4 * version + 9, 8, true);

    // Reserve format info areas
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, false);
      setFunc(size - 1 - i, 8, false);
    }

    // Version info for V7+
    if (VERSION_INFO[version]) {
      const vBits = VERSION_INFO[version];
      for (let i = 0; i < 18; i++) {
        const bit = ((vBits >>> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = size - 11 + (i % 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // Place data bits (mask 0: (r + c) % 2 === 0)
    const maskIndex = 0;
    let bitIdx = 0;
    const totalDataBits = codewords.length * 8;
    let upward = true;

    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let i = 0; i < size; i++) {
        const row = upward ? size - 1 - i : i;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (grid[row][c] !== 0) continue;
          let dark = false;
          if (bitIdx < totalDataBits) {
            const byte = codewords[bitIdx >>> 3];
            dark = ((byte >>> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
          // Apply mask 0
          if ((row + c) % 2 === 0) dark = !dark;
          grid[row][c] = dark ? 2 : 1;
        }
      }
      upward = !upward;
    }

    // Write format info for ECC-M, mask 0
    const fmt = FORMAT_M[maskIndex];
    const fmtCoords1 = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    for (let i = 0; i < 15; i++) {
      const bit = ((fmt >>> (14 - i)) & 1) === 1;
      setFunc(fmtCoords1[i][0], fmtCoords1[i][1], bit);
      if (i < 8) {
        setFunc(size - 1 - i, 8, bit);
      } else {
        setFunc(8, size - 15 + i, bit);
      }
    }

    return { size, grid };
  }

  function toSVG(text, opts) {
    const options = opts || {};
    const fg = options.fg || '#121417';
    const bg = options.bg || '#FFFFFF';
    const quiet = options.quiet !== undefined ? options.quiet : 3;
    const { size, grid } = buildMatrix(String(text || 'https://wiseislandrestoration.com'));
    const total = size + quiet * 2;

    let paths = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if ((grid[r][c] & 3) === 2) {
          paths += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR Code">
      <rect width="${total}" height="${total}" fill="${bg}" />
      <path d="${paths}" fill="${fg}" />
    </svg>`;
  }

  global.WiseQR = { toSVG };
})(window);
