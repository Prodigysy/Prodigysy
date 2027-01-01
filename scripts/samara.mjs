import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';

async function activity() {
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const query = `query($name: String!) {
    user(login: $name) {
      contributionsCollection {
        contributionCalendar { weeks { contributionDays { date contributionCount } } }
      }
    }
  }`;
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
      'Content-Type': 'application/json',
      'User-Agent': 'samara-profile',
    },
    body: JSON.stringify({ query, variables: { name: process.env.GITHUB_REPOSITORY_OWNER } }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error('GitHub API ' + response.status);
  const { data } = await response.json();
  return data.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => [d.date, d.contributionCount]),
  );
}

// В начале суток берём вчерашний день, пока за сегодня ещё нет событий.
const days = await activity();
if (
  !days.length ||
  days.some(([date, n]) => !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(n) || n < 0)
)
  throw new Error('Недоступен календарь GitHub');
if (days.length > 1 && days.at(-1)[1] === 0 && days.at(-1)[0] === new Date().toISOString().slice(0, 10))
  days.pop();
const [date, count] = days.at(-1);
const peak = Math.max(1, ...days.slice(-30).map((d) => d[1]));
const rate = 0.085 + 0.84 * Math.sqrt(count / peak);

function skyline(day) {
  const out = [];
  let seed = 7137,
    lit = 0,
    win = 0;
  const beacons = [],
    glints = [];
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rint = (n) => Math.floor(random() * n);
  const stops = (colors, offsets) =>
    colors.map((c, i) => `<stop offset="${offsets[i]}" stop-color="${c}"/>`).join('');
  const sky = day
    ? ['#399adb', '#67c6ef', '#a1def5', '#ffecbc', '#ffb776']
    : ['#0c1035', '#241b63', '#5834a6', '#ba529e', '#feaa88'];
  const river = day ? ['#4688b4', '#22618d', '#17385c'] : ['#352669', '#15163c', '#100f28'];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="336" viewBox="0 0 540 168">
  <title>Самара, Волга. ${date}</title>
  <defs>
    <linearGradient id="sky" x2="0" y2="1">${stops(sky, [0, 0.27, 0.54, 0.79, 1])}</linearGradient>
    <linearGradient id="river" x2="0" y2="1">${stops(river, [0, 0.7, 1])}</linearGradient>
    <radialGradient id="glow"><stop stop-color="${day ? '#ffeb99' : '#fcc5ff'}" stop-opacity=".5"/><stop offset="1" stop-color="#ffbaff" stop-opacity="0"/></radialGradient>
    <clipPath id="frame"><rect width="540" height="150" rx="5"/></clipPath>
    <clipPath id="bridge"><rect x="216" y="90" width="184" height="4"/></clipPath>
  </defs>
  <style>
    @media(prefers-reduced-motion:no-preference){
      .blink{animation:light 2.5s ease-in-out infinite alternate}
      .cars{animation:travel 4s linear infinite}
      .rain{animation:rain 1.6s linear infinite}
      .water{animation:wave 2s ease-in-out infinite alternate}
    }
    @keyframes light{to{opacity:.12}}
    @keyframes travel{to{transform:translateX(46px)}}
    @keyframes rain{to{transform:translate(-15px,100px)}}
    @keyframes wave{to{transform:translateX(4px);opacity:.2}}
  </style>
  <g clip-path="url(#frame)">
  <rect width="540" height="112" fill="url(#sky)"/>
  <circle cx="375" cy="36" r="77" fill="url(#glow)"/>
  <g shape-rendering="crispEdges">`);
  // Соседние пиксели одного цвета объединяем в один путь.
  let path = '',
    paint = '';
  function flush() {
    if (path) out.push(`<path fill="${paint}" d="${path}"/>`);
    path = '';
  }
  function rect(x, y, w, h, fill) {
    if ((w | 0) < 1 || (h | 0) < 1) return;
    if (fill !== paint) {
      flush();
      paint = fill;
    }
    path += `M${x | 0} ${y | 0}h${w | 0}v${h | 0}h-${w | 0}Z`;
  }
  const line = (x, y, xx, yy, col) => {
    const n = Math.max(Math.abs(x - xx), Math.abs(y - yy));
    for (let s = 0; s <= n; s++) {
      rect(x + ((xx - x) * s) / n, y + ((yy - y) * s) / n, 1, 1, col);
    }
  };
  const disc = (x, y, r, col) => {
    for (let j = -r; j <= r; j++) {
      let off = Math.round(Math.sqrt(r * r - j * j));
      rect(x - off, y + j, 2 * off + 1, 1, col);
    }
  };
  disc(375, 36, 17, day ? '#ffeb9a' : '#d8cbff');
  disc(375, 35, 16, day ? '#fff9cf' : '#f7eaff');
  if (!day) {
    disc(366, 38, 3, '#e8dcff');
    disc(373, 46, 2, '#e3d8ff');
    disc(383, 29, 3, '#e8dcff');
  }
  for (let j = 0; j < 21; j++) {
    let x = rint(566) - 25,
      y = 19 + rint(52),
      w = 16 + rint(49);
    for (let z = 0; z < 6; z++)
      rect(x + rint(17), y + rint(5), w - rint(15), 1 + rint(2), day ? '#fff7e29a' : '#c6a9ff30');
  }
  for (let i = 0; i < 2; i++) {
    for (let x = 0; x < 540; x++) {
      let top = Math.floor(
        76 + 8 * i + Math.sin(x * 0.04) * 4 + Math.cos(x * 0.076) * 2 + Math.cos(x * 0.156) + random() * 2,
      );
      rect(x, top, 1, 110 - top, day ? ['#719cbf', '#517ba4'][i] : ['#714395', '#583c87'][i]);
    }
  }
  for (let i = 0; i < 2; i++) {
    let x = -6;
    while (x < 540) {
      let w = 4 + rint(15),
        height = 6 + rint(23) + Math.sin(0.045 * x) * 6,
        y = 103 - height - i * 3;
      let col = day ? ['#6394b9', '#406896'][i] : ['#57367f', '#372965'][i];
      rect(x, y, w, 106 - y, col);
      rect(x + 2, y - 2, w / 2, 2, col);
      for (let a = x + 1; a < x + w - 1; a += 3)
        for (let b = y + 3; b < 100; b += 3)
          if (random() < 0.29) rect(a, b, 1 + rint(2), 1, day ? '#bbdcdf' : '#cc91e9');
      x += w + 1;
    }
  }
  const ink = day ? '#25436b' : '#110f30',
    shade = day ? '#325383' : '#1c1945';
  const lights = day
    ? ['#fffbd9', '#bdf3ff', '#98e4ff', '#ffe8ab']
    : ['#ffb778', '#fc8cc9', '#80eeff', '#ffdb9c', '#baa1ff', '#5dbeff'];
  function tower(x, y, w, h, type, accent) {
    const base = day
      ? ['#487ca7', '#386d9e', '#6093ae'][type % 3]
      : ['#252051', '#25275a', '#302264'][type % 3];
    const col = lights[accent % lights.length];
    rect(x, y, w, h, base);
    rect(x + w - 6, y, 6, h, ink);
    rect(x, y, 1, h, col);
    rect(x + 1, y + 1, w - 5, 1, shade);
    if (type === 1) {
      rect(x + 2, y - 4, w - 5, 4, shade);
      rect(x + 4, y - 8, w - 10, 4, ink);
      rect(x + w / 2, y - 18, 1, 12, ink);
      beacons.push([Math.floor(x + w / 2), y - 18]);
    }
    if (type === 2) {
      rect(x + 1, y - 2, w - 2, 2, col);
      rect(x + 2, y - 6, 5, 4, ink);
      rect(x + w - 4, y, 1, h, col);
    }
    if (type === 3) {
      for (let j = 0; j < 5; j++) rect(x + j * 3, y - j * 2, w - j * 3, 2, shade);
      rect(x + w - 3, y - 15, 1, 8, ink);
    }
    if (type === 0) rect(x + 4, y - 3, w / 2, 3, ink);
    for (let iy = y + 4; iy < y + h - 2; iy += 4) {
      if ((iy - y) % 16 === 0) rect(x + 1, iy - 1, w - 6, 1, ink);
      for (let ix = x + 3; ix < x + w - 7; ix += 4) {
        let a = random(),
          c = random() < 0.82 ? col : lights[rint(lights.length)],
          on = a < rate;
        win++;
        if (on) lit++;
        rect(ix, iy, 2, 2, on ? c : day ? '#294e7a' : '#121438');
        if (on && a < 0.33) glints.push([ix, iy, c, a * 30]);
      }
      if (random() < 0.34) rect(x + w - 4, iy, 2, 1, col);
    }
  }
  const blocks = [
    [-7, 63, 29, 0, 1],
    [18, 74, 20, 2, 3],
    [37, 44, 23, 1, 2],
    [60, 66, 21, 0, 4],
    [79, 28, 30, 3, 5],
    [109, 48, 20, 2, 1],
    [127, 39, 26, 1, 3],
    [152, 68, 31, 2, 2],
    [183, 54, 23, 0, 4],
    [201, 77, 19, 0, 1],
    [221, 71, 16, 2, 0],
    [405, 62, 18, 0, 1],
    [421, 45, 24, 2, 2],
    [443, 29, 26, 1, 4],
    [469, 57, 20, 0, 5],
    [486, 37, 29, 3, 1],
    [513, 49, 32, 2, 3],
  ];
  blocks.forEach(([x, y, w, t, a]) => tower(x, y, w, 107 - y, t, a));
  // Мачта с подсветкой и смотровой площадкой.
  for (let i = 0; i < 43; i++) {
    let w = 1 + Math.floor((i * i) / 320);
    rect(182 - w, 27 + i, 2 * w + 1, 1, ink);
    rect(182 - w, 27 + i, 1, 1, '#8de6ff');
  }
  rect(182, 8, 1, 30, ink);
  rect(182, 17, 1, 8, '#feadd5');
  rect(176, 34, 13, 4, shade);
  rect(174, 35, 17, 1, '#9bfbff');
  rect(176, 38, 13, 1, '#f993d3');
  beacons.push([182, 8]);
  // Два пилона и ванты над рекой.
  for (const x of [270, 348]) {
    for (let k = 0; k < 6; k++) {
      line(x, 52 + k * 4, x - 37 + k * 5, 94, day ? '#355881' : '#b990dc');
      line(x, 52 + k * 4, x + 37 - k * 5, 94, day ? '#355881' : '#b990dc');
    }
    rect(x - 2, 49, 5, 60, ink);
    rect(x - 1, 52, 1, 55, day ? '#d7f7ff' : '#8bd9ff');
    rect(x - 4, 102, 9, 7, shade);
    beacons.push([x, 48]);
  }
  rect(200, 94, 229, 4, ink);
  rect(205, 94, 218, 1, '#f8b886');
  rect(222, 98, 195, 1, '#ae72d7');
  for (let i = 211; i < 424; i += 9) rect(i, 93, 2, 1, '#ffecb8');
  for (const x of [228, 307, 389]) rect(x, 98, 5, 10, ink);
  for (let i = 0; i < 2; i++) {
    let x = -10;
    while (x < 540) {
      const w = 9 + rint(27),
        y = 76 + rint(18) + i * 12;
      if (x + w < 244 || x > 378) {
        rect(x, y, w, 110 - y, ink);
        rect(x + 2, y - 3, 7, 3, ink);
        rect(x, y, w, 1, i ? '#6d4c96' : '#905cad');
        for (let j = x + 2; j < x + w - 2; j += 4)
          for (let k = y + 3; k < 106; k += 4) {
            let on = random() < rate * 0.69;
            rect(j, k, 2, 2, on ? lights[(i + 2) % lights.length] : shade);
          }
      }
      x += w - 1;
    }
  }
  rect(0, 107, 540, 4, ink);
  for (let x = 1; x < 540; x += 4) if (random() < 0.8) rect(x, 108, 2, 1, lights[rint(lights.length)]);
  rect(0, 111, 540, 39, 'url(#river)');
  for (let i = 0; i < 3000; i++) {
    const y = 111 + rint(39),
      x = rint(540),
      d = y - 110;
    const inMoon = Math.abs(x - 375) < 7 + random() * d * 0.7;
    let col = inMoon
      ? '#f7cef5'
      : x > 220 && x < 405
        ? '#b98de6'
        : lights[Math.floor(x / 19) % lights.length];
    const alpha = (random() * 0.8 + 0.17) * (1 - d / 50) * (day ? 0.65 : 1);
    rect(
      x,
      y,
      1 + rint(6),
      1,
      (random() < (inMoon ? 0.8 : rate * 0.58) ? col : ink) +
        Math.round(alpha * 255)
          .toString(16)
          .padStart(2, '0'),
    );
  }

  // Силуэты переднего плана.
  for (const side of [0, 1])
    for (let u = 0; u < 105; u++) {
      const x = side ? 539 - u : u,
        top = 131 + u * 0.19 + Math.sin(u * 0.22) * 2 + rint(5);
      rect(x, top, 1, 152 - top, day ? '#112e48' : '#080a1c');
      if (u % 7 === 0) {
        const h = rint(14) + 3;
        for (let j = 0; j < h; j++) {
          let w = (j % 6) * 0.52;
          rect(x - w, top - h + j, w * 2 + 1, 1, day ? '#112e48' : '#080a1c');
        }
      }
    }

  flush();
  for (let group = 0; group < 4; group++) {
    out.push(`<g class="blink" style="animation-delay:-${group * 0.65}s">`);
    if (!day)
      for (let j = 0; j < 28; j++) {
        const x = rint(540),
          y = rint(57);
        if ((x < 160 && y < 20) || Math.hypot(x - 375, y - 36) < 18) continue;
        rect(x, y, 1, 1, '#eee1ff');
      }
    for (const [x, y] of beacons.filter((_, i) => i % 4 === group)) rect(x - 1, y, 3, 2, '#ff577d');
    for (const [x, y] of glints.filter((_, i) => i % 4 === group)) if (y < 75) rect(x, y, 2, 1, '#fffbea99');
    flush();
    out.push('</g>');
  }
  out.push('<g clip-path="url(#bridge)"><g class="cars">');
  for (let i = 0; i < 11; i++) rect(170 + i * 23, 92, 3, 1, i % 2 ? '#ffcd8b' : '#f9a0d7');
  flush();
  out.push('</g></g><g class="water" opacity=".65">');
  for (let i = 0; i < 100; i++)
    rect(54 + rint(435), 113 + rint(31), 1 + rint(4), 1, i % 3 ? '#98ddff' : '#ffb1de');
  flush();
  out.push('</g>');
  if (!day) {
    out.push('<g class="rain" opacity=".23">');
    for (let i = 0; i < 80; i++) {
      const x = rint(560),
        y = rint(100);
      for (let j = -1; j < 2; j++) rect(x - 15 * j, y + 100 * j, 1, 3, '#b0daff');
    }
    flush();
    out.push('</g>');
  }
  out.push(`</g>
  <text x="9" y="12" font-family="monospace" font-size="7" font-weight="bold" letter-spacing="1.2" fill="${day ? '#132a53' : '#e3e7ff'}">SAMARA / VOLGA</text></g>
  <g font-family="monospace" font-size="7.5">
  <text x="1" y="163" fill="${day ? '#556781' : '#a1acbc'}">${date} · ${count} contribution${count === 1 ? '' : 's'}</text>
  <text x="539" y="163" text-anchor="end" fill="${day ? '#128065' : '#62e8bc'}">Горит окон: ${lit} из ${win}</text>
  </g></svg>`);
  return out.join('\n');
}
mkdirSync('dist', { recursive: true });
for (const mode of ['day', 'night']) writeFileSync('dist/samara-' + mode + '.svg', skyline(mode === 'day'));
