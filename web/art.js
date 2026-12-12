// A small deterministic linocut-style landscape. Draw once at twice display density.
(() => {
  const c = document.querySelector("#hills").getContext("2d");
  c.scale(2, 2);
  let seed = 91;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const line = (pts, color, w = 1, fill = false) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (fill) {
      c.fillStyle = color;
      c.fill();
    } else {
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke();
    }
  };
  const sky = c.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, "#163f36");
  sky.addColorStop(0.65, "#537a60");
  sky.addColorStop(1, "#849a74");
  c.fillStyle = sky;
  c.fillRect(0, 0, 700, 250);
  const disc = (x, y, r, col) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
  };
  disc(440, 92, 48, "#f2cf88");
  for (let j = 0; j < 70; j++) {
    const y = 24 + rand() * 105,
      x = 230 + rand() * 460;
    line(
      [
        [x, y],
        [x + rand() * 100, y],
      ],
      "rgba(236,225,177,.25)",
      0.5,
    );
  }
  for (const [x, y, r] of [
    [328, 49, 6],
    [344, 44, 4],
    [355, 54, 4],
    [590, 29, 5],
    [600, 24, 3],
  ]) {
    c.beginPath();
    c.moveTo(x - r, y - 1);
    c.quadraticCurveTo(x - 2, y - 2, x, y + 2);
    c.quadraticCurveTo(x + 1, y - 1, x + r, y - 2);
    c.lineWidth = 1.1;
    c.strokeStyle = "#ebd5a2";
    c.stroke();
  }
  const ridge = (peaks, fill, ink, outline) => {
    const points = [];
    for (let j = 1; j < peaks.length; j++) {
      const [x, y] = peaks[j - 1],
        [xx, yy] = peaks[j];
      for (let a = x; a < xx; a += 2)
        points.push([a, y + ((a - x) * (yy - y)) / (xx - x) + rand() * 2.8]);
    }
    line([...points, [700, 250], [0, 250]], fill, 1, true);
    line(points, outline, 1.1);
    for (let layer = 1; layer < 45; layer++) {
      const offset = layer * 3.1;
      const p = points.map(([x, y]) => [
        x + Math.sin(y / 29) * layer * 0.25,
        y + offset * (1 + 0.14 * Math.sin(x / 25)),
      ]);
      line(p, ink, 0.5);
    }
  };
  ridge(
    [
      [0, 145],
      [212, 122],
      [290, 81],
      [316, 100],
      [354, 71],
      [405, 113],
      [441, 97],
      [460, 109],
      [524, 56],
      [550, 76],
      [576, 52],
      [622, 89],
      [660, 64],
      [700, 99],
    ],
    "#79977a",
    "#a0af88",
    "#c6c28d",
  );
  ridge(
    [
      [0, 160],
      [180, 143],
      [276, 130],
      [326, 112],
      [370, 129],
      [412, 145],
      [462, 118],
      [500, 134],
      [575, 98],
      [618, 117],
      [668, 97],
      [700, 115],
    ],
    "#456d59",
    "#719077",
    "#9eae85",
  );
  ridge(
    [
      [0, 179],
      [112, 130],
      [236, 104],
      [268, 119],
      [295, 132],
      [332, 143],
      [376, 167],
      [418, 177],
      [478, 154],
      [516, 148],
      [586, 118],
      [624, 133],
      [700, 105],
    ],
    "#295443",
    "#537961",
    "#819772",
  );
  c.fillStyle = "#8ca98a";
  c.fillRect(0, 178, 700, 70);
  for (let j = 0; j < 180; j++) {
    const x = 285 + rand() * 310,
      y = 178 + rand() * 68;
    line(
      [
        [x, y],
        [x + rand() * 60, y],
      ],
      Math.abs(x - 432) < 20 ? "#f4d493" : "#517865",
      rand() + 0.3,
    );
  }
  const pine = (x, y, h, col, branches) => {
    const w = h * 0.17;
    line(
      [
        [x, y - h],
        [x + h * 0.009, y],
        [x - h * 0.009, y],
      ],
      col,
      1,
      true,
    );
    for (let i = 0; i < branches; i++) {
      const f = (i + 2) / (branches + 3);
      const z = y - h + h * 0.92 * f;
      for (const d of [-1, 1]) {
        const b = w * d * Math.pow(f, 0.7) * (0.56 + 0.44 * rand()),
          a = z + rand() * h * 0.03;
        line(
          [
            [x, a - h * 0.075],
            [x + b * 0.53, a],
            [x + b, a + h * 0.025],
            [x + b * 0.8, a + h * 0.027],
            [x + b * 0.65, a + h * 0.056],
            [x + b * 0.35, a + h * 0.03],
            [x, a + h * 0.05],
          ],
          col,
          1,
          true,
        );
      }
    }
  };
  for (let x = 266; x <= 700; x += 3) {
    const delta = Math.abs(x - 424);
    if (delta > 23)
      pine(x, 182 - delta * 0.17, 4 + rand() * delta * 0.15, "#224d3c", 8);
  }
  line(
    [
      [0, 152],
      [305, 151],
      [405, 181],
      [169, 188],
      [0, 197],
    ],
    "#224d3c",
    1,
    true,
  );
  line(
    [
      [700, 119],
      [530, 162],
      [444, 181],
      [700, 192],
    ],
    "#224d3c",
    1,
    true,
  );
  for (let i = 0; i < 93; i++) {
    const x = 496 + rand() * 204;
    pine(
      x,
      211 - (x - 496) * 0.12,
      15 + rand() * (x - 484) * 0.34,
      "#163e32",
      14,
    );
  }
  line(
    [
      [700, 177],
      [515, 197],
      [453, 217],
      [638, 216],
      [700, 245],
    ],
    "#163e32",
    1,
    true,
  );
  for (let i = 0; i < 66; i++) {
    const x = rand() * 362;
    pine(x, 215, 20 + rand() * (380 - x) * 0.39, "#123a2d", 14);
  }
  line(
    [
      [0, 187],
      [311, 192],
      [380, 217],
      [343, 222],
      [525, 248],
      [0, 248],
    ],
    "#123a2d",
    1,
    true,
  );
  for (const [x, h] of [
    [631, 118],
    [667, 208],
    [603, 161],
    [552, 118],
    [521, 62],
    [309, 166],
    [257, 201],
    [343, 93],
    [371, 58],
  ]) {
    pine(x, 248, h, "#0c3028", 28);
  }
  line(
    [
      [700, 190],
      [640, 205],
      [610, 216],
      [570, 223],
      [535, 231],
      [495, 247],
      [700, 250],
    ],
    "#0c3028",
    1,
    true,
  );
  for (let i = 0; i < 35000; i++) {
    c.fillStyle = rand() < 0.5 ? "rgba(248,234,211,.09)" : "rgba(0,19,11,.11)";
    c.fillRect(rand() * 700, rand() * 245, rand() * 1.6, rand() * 0.8);
  }
})();
