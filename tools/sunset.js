// Original looping drive. All geometry is drawn from scratch at 960 x 540.
function sunset(c, f) {
  const tau = 2 * Math.PI,
    u = f / 288,
    t = u * tau,
    sin = Math.sin,
    cos = Math.cos;
  let seed = 2086;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  function grad(y, h, colors) {
    let g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  }
  function glow(x, y, rx, ry, col) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + '00');
    rect(-1, -1, 2, 2, g);
    c.restore();
  }
  function poly(col, ...p) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill();
  }
  function stroke(col, r, ...p) {
    c.strokeStyle = col;
    c.lineWidth = r;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.stroke();
  }
  const path = (y) => 480 + sin(t) * ((y - 294) * 0.31);
  rect(0, 0, 960, 540, grad(0, 300, ['#140e47', '#4726a0', '#a633c1', '#fe467e', '#ff883e', '#ffdd76']));
  glow(480, 206, 400, 260, '#ff464aaa');
  for (let i = 0; i < 210; i++) {
    let x = rand() * 960,
      y = rand() * 168,
      b = rand() * 1.7;
    c.globalAlpha = 0.55 + 0.3 * sin(t * 3 + x);
    rect(x, y, b, b, '#fff5e5');
    if (i % 23 === 0) {
      rect(x - 3, y, 7, 1, '#ffc4ff');
      rect(x, y - 3, 1, 7, '#ffc4ff');
    }
  }
  c.globalAlpha = 1;
  glow(480, 176, 195, 190, '#ff9c50b0');
  c.save();
  c.beginPath();
  c.arc(480, 181, 119, 0, tau);
  c.clip();
  const sun = grad(65, 210, ['#fffcdc', '#ffea7a', '#ffb54f', '#ff5362']);
  rect(350, 50, 260, 105, sun);
  for (let i = 0; i < 10; i++) rect(350, 157 + i * 15, 260, 13 - i, sun);
  c.restore();
  for (let i = 0; i < 39; i++) {
    let x = ((rand() * 1300 + u * 40) % 1300) - 170,
      y = 82 + rand() * 164,
      l = rand() * 180;
    if (Math.abs(x - 480) > 180)
      poly('#ff8d9666', x, y, x + l * 0.36, y - 4, x + l, y, x + l * 0.6, y + 1);
  }
  // Foothills and two layers of silhouetted towers.
  for (let k = 0; k < 3; k++) {
    let points = [];
    for (let x = -12; x <= 980; x += 12) {
      let a = x / 60 + sin(t) * 0.07;
      let y =
        288 -
        (1.2 + sin(a * 1.6 + 2 * k) * 0.5 + cos(a * 2.3 + k) * 0.4 + rand() * 0.22) *
          Math.abs(480 - x) *
          (0.25 - k * 0.055) +
        k * 6;
      points.push(x, y);
    }
    poly(['#d13e8f', '#783495', '#362278'][k], -15, 312, ...points, 990, 312);
    stroke('#ff84ad66', 2, ...points);
  }
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 74; i++) {
      let x = rand() * 960 + sin(t) * 4,
        w = 8 + rand() * 26,
        h = (rand() ** 2 * 105 + 8) * Math.min(1, Math.abs(x - 480) / 248) + 0.1;
      let y = 296 - h;
      rect(x, y, w, h + 6, j ? '#281761' : '#603099');
      rect(x, y, x < 465 ? 2 : w, 2, '#ffa7a8');
      if (i % 4 === 0) {
        rect(x + w / 2, y - 19, 1, 20, '#40206a');
        rect(x + w / 2 - 1, y - 20, 3, 2, '#fff6be');
      }
      for (let q = 0; q < 12; q++)
        rect(
          x + 3 + Math.floor(rand() * 2) * (w - 8),
          y + rand() * h,
          3,
          2,
          rand() < 0.5 ? '#ff89a0' : '#5f8bff',
        );
    }
  }
  glow(480, 290, 268, 85, '#ff7249ce');
  rect(0, 295, 960, 245, grad(295, 245, ['#b7348f', '#42166b', '#141035', '#100e29']));
  function road(l, r, y, z, color) {
    poly(
      color,
      path(y) + l * (y - 292),
      y,
      path(y) + r * (y - 292),
      y,
      path(z) + r * (z - 292),
      z,
      path(z) + l * (z - 292),
      z,
    );
  }
  road(-3, 3, 295, 542, grad(295, 230, ['#e2688a', '#50195f', '#1a1443', '#171333', '#251844']));
  for (let i = 0; i < 280; i++) {
    const y = 295 + rand() * 245,
      x = rand() * 960;
    rect(x, y, rand() * 20, 1, '#ec6fff16');
  }
  for (let side of [-1, 1]) {
    road(side * 2.55, side * 2.59, 295, 542, '#ff96ec');
    road(side * 2.6, side * 2.72, 295, 542, '#8839ff');
    road(side * 3, side * 3.08, 295, 542, '#ff55ca');
    for (let j = 0; j < 14; j++) {
      let z = j + 1 - ((u * 24) % 1);
      road(side * 0.85, side * 0.91, 292 + 91 / (z + 0.58), Math.min(600, 292 + 91 / z), '#ffc7ad');
      road(side * 2.68, side * 3, 292 + 130 / (z + 0.55), Math.min(600, 292 + 130 / z), '#ff649f');
    }
    // Project the guard rails and their supports.
    poly('#161035', 480, 294, 480 + side * 550, 326, 480 + side * 550, 439, 480, 298);
    for (const [i, col] of [
      [0, '#ff478a'],
      [1, '#5521a4'],
      [2, '#154df8'],
    ])
      poly(col, 480, 294, 480 + side * 550, 326 + 36 * i, 480 + side * 550, 333 + 36 * i, 480, 295);
    for (let k = 18; k >= 0; k--) {
      const d = k + 1 - ((u * 12) % 1),
        s = 1.25 / d,
        x = 480 + side * 408 * s + sin(t) * s * 8,
        y = 295 + 102 * s;
      rect(x - 5 * s, y - 75 * s, 10 * s, 78 * s, '#0d0c29');
      rect(x - 4 * s, y - 78 * s, 8 * s, 17 * s, '#ff8559');
      if ((k + Math.floor(u * 12)) % 3 !== 0) continue;
      // Curved palm trunk with a jagged fan of fronds.
      c.save();
      c.translate(x, y - 45 * s);
      c.scale(side * s, s);
      const h = 275 + 32 * side;
      poly('#10092b', -14, 20, -13, -80, 2, -208, -7, -h, 0, -h, 15, -210, 10, -80, 13, 20);
      c.translate(0, -h);
      for (let j = 0; j < 11; j++) {
        c.save();
        c.rotate((j - 5) * 0.45 - 0.4);
        const len = 107 + 25 * sin(54 * j + side);
        for (let q = 0; q < 22; q++) {
          const u = q / 22,
            a = u * len,
            b = (u * u * 0.55 - u * 0.23) * len;
          let w = sin(u * 3.14) * 19;
          poly('#10092b', a, b - 3, a + 8, b - 2, a + 8 + w * 0.54, b + w + 4, a + 3, b + 4);
          poly('#10092b', a, b + 4, a + 9, b + 3, a + 8, b - w * 0.38 - 3);
        }
        c.restore();
      }
      c.restore();
    }
  }
  // Rear view of a wide-body coupe.
  c.save();
  c.translate(480 + sin(t) * 52 + sin(3 * t) * 9, 415 + sin(12 * t) * 1.35);
  c.scale(1.04, 1.04);
  glow(0, 55, 244, 74, '#e0138aa0');
  glow(0, 48, 196, 35, '#050417ff');
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    poly('#080619', 92, -2, 139, -9, 143, 45, 137, 55, 99, 53);
    poly('#140b2c', 93, -32, 123, -45, 142, -43, 138, -33, 113, -29);
    stroke('#ff698d', 2, 124, -44, 140, -43);
    glow(85, 84, 58, 85, '#ff265746');
    c.restore();
  }
  poly(
    '#07081e',
    -154,
    -17,
    -133,
    -33,
    -103,
    -40,
    -78,
    -73,
    -58,
    -78,
    58,
    -78,
    78,
    -73,
    103,
    -40,
    133,
    -33,
    154,
    -17,
    148,
    35,
    118,
    44,
    -118,
    44,
    -148,
    35,
  );
  poly(
    grad(-77, 56, ['#ffc285', '#ea2854', '#800c4a', '#331750']),
    -145,
    -21,
    -102,
    -40,
    -77,
    -73,
    -60,
    -76,
    60,
    -76,
    77,
    -73,
    102,
    -40,
    145,
    -21,
  );
  poly(grad(-71, 40, ['#1c144c', '#482692', '#ed488f']), -97, -31, -71, -70, 71, -70, 97, -31);
  for (let i = 0; i < 6; i++) {
    let x = 73 + i * 4;
    poly('#0c0b27', -x, -65 + i * 6, x, -65 + i * 6, x + 4, -61 + i * 6, -x - 4, -61 + i * 6);
  }
  poly(
    grad(-34, 24, ['#ff9368', '#de224f', '#600e44']),
    -153,
    -17,
    -122,
    -33,
    122,
    -33,
    153,
    -17,
    151,
    -10,
    -151,
    -10,
  );
  poly('#170d2d', -149, -12, 149, -12, 141, 19, -141, 19);
  rect(-156, -30, 312, 5, '#0e0b29');
  rect(-156, -32, 312, 2, '#ffba9a');
  rect(-9, -8, 18, 3, '#ff875c');
  for (let side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    rect(95, -29, 7, 10, '#180d27');
    poly('#bf1c50', 0, 20, 139, 17, 152, 10, 147, 30, 105, 34, 0, 31);
    stroke('#ff5667', 2, 0, 20, 139, 17, 151, 10);
    stroke('#544dff', 3, 77, 37, 125, 37, 147, 31);
    glow(85, 3, 105, 41, '#ff152bd9');
    c.shadowColor = '#ff1536';
    c.shadowBlur = 16;
    for (let j = 0; j < 4; j++) {
      rect(32 + j * 27, -7, 24, 17, '#ff2229');
      rect(34 + j * 27, -5, 20, 9, '#ffb47d');
      rect(34 + j * 27, -3, 20, 4, '#ffffbb');
    }
    c.shadowBlur = 0;
    rect(77, 35, 24, 7, '#72618b');
    rect(80, 37, 18, 4, '#0b0a19');
    c.restore();
  }
  rect(-22, 4, 44, 19, '#ffc497');
  c.fillStyle = '#29114f';
  c.font = 'bold 12px monospace';
  c.textAlign = 'center';
  c.fillText('FORGE', 0, 18);
  c.restore();
  for (let y = 0; y < 540; y += 3) rect(0, y, 960, 1, '#09012314');
}
