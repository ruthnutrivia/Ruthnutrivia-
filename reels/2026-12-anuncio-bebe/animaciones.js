// Genera animaciones ilustradas (1080x1920, 30 fps) con la paleta de Ruth para usar como b-roll.
const { chromium } = require('playwright');
const fs = require('fs');
const FPS = 30;
const C = { crema: '#fff4e6', rosa: '#f2dcd6', terra: '#b05e51', marron: '#4f3a2f', salvia: '#627e7a' };
const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
const escenas = {
  // «Esa hinchazón que va a más con las horas» → reloj que avanza de 8:00 a 20:00
  reloj: { dur: 2.45, bg: C.terra, svg: t => {
    const p = ease(t / 2.2), h = 8 + 12 * p, ang = (h % 12) * 30, mins = (h % 1) * 360;
    const hh = String(Math.floor(h)).padStart(2, '0');
    const ticks = Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return `<line x1="${540 + 230 * Math.sin(a)}" y1="${700 - 230 * Math.cos(a)}" x2="${540 + 260 * Math.sin(a)}" y2="${700 - 260 * Math.cos(a)}" stroke="${C.crema}" stroke-width="10" stroke-linecap="round"/>`; }).join('');
    const arc = 2 * Math.PI * 300 * p;
    return `<circle cx="540" cy="700" r="300" fill="none" stroke="${C.crema}" stroke-opacity=".18" stroke-width="22"/>
      <circle cx="540" cy="700" r="300" fill="none" stroke="${C.rosa}" stroke-width="22" stroke-linecap="round" stroke-dasharray="${arc} 3000" transform="rotate(-90 540 700)"/>
      ${ticks}
      <line x1="540" y1="700" x2="${540 + 150 * Math.sin(ang * Math.PI / 180)}" y2="${700 - 150 * Math.cos(ang * Math.PI / 180)}" stroke="${C.crema}" stroke-width="18" stroke-linecap="round"/>
      <line x1="540" y1="700" x2="${540 + 215 * Math.sin(mins * Math.PI / 180)}" y2="${700 - 215 * Math.cos(mins * Math.PI / 180)}" stroke="${C.crema}" stroke-width="10" stroke-linecap="round"/>
      <circle cx="540" cy="700" r="20" fill="${C.crema}"/>
      <text x="540" y="290" text-anchor="middle" font-family="Playfair Display" font-weight="700" font-size="120" fill="${C.crema}">${hh}:00</text>`; } },
  // «Muchas veces solo te deja más cansada y con más hambre» → batería de energía que se vacía
  bateria: { dur: 3.35, bg: C.salvia, svg: t => {
    const p = ease(t / 3.0), lvl = 1 - 0.85 * p;
    const col = lvl > 0.4 ? C.crema : C.rosa;
    const h = 620 * lvl;
    return `<rect x="350" y="380" width="380" height="680" rx="50" fill="none" stroke="${C.crema}" stroke-width="22"/>
      <rect x="470" y="330" width="140" height="55" rx="16" fill="${C.crema}"/>
      <rect x="385" y="${1030 - h}" width="310" height="${h}" rx="30" fill="${col}"/>
      <text x="540" y="260" text-anchor="middle" font-family="Playfair Display" font-weight="700" font-size="110" fill="${C.crema}">${Math.round(lvl * 100)}%</text>`; } },
  // «Lo que sí ayuda es entender qué le pasa a tu digestión» → libreta con lo que revisamos
  libreta: { dur: 3.45, bg: C.marron, svg: t => {
    const items = ['Síntomas', 'Horarios', 'Hábitos', 'Alimentación'];
    let out = `<rect x="180" y="260" width="720" height="860" rx="40" fill="${C.crema}"/>
      <rect x="180" y="260" width="720" height="130" rx="40" fill="${C.rosa}"/><rect x="180" y="330" width="720" height="60" fill="${C.rosa}"/>
      <text x="540" y="350" text-anchor="middle" font-family="Playfair Display" font-weight="700" font-size="64" fill="${C.marron}">Tu digestión</text>`;
    items.forEach((it, i) => {
      const a = ease((t - 0.35 - i * 0.6) / 0.35), y = 520 + i * 155;
      out += `<g opacity="${a}"><circle cx="300" cy="${y - 20}" r="40" fill="${C.terra}"/>
        <path d="M282 ${y - 20} l14 15 l26 -30" stroke="${C.crema}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="80" stroke-dashoffset="${80 - 80 * a}"/>
        <text x="370" y="${y}" font-family="Inter" font-weight="600" font-size="58" fill="${C.marron}">${it}</text></g>`;
    });
    return out; } },
  // «Y eso se puede trabajar» → gráfica que sube
  mejora: { dur: 1.75, bg: C.terra, svg: t => {
    const p = ease(t / 1.4);
    const pts = [[200, 1000], [380, 880], [560, 910], [740, 650], [880, 420]];
    let d = `M${pts[0][0]} ${pts[0][1]}`; pts.slice(1).forEach(([x, y]) => d += ` L${x} ${y}`);
    return `<line x1="200" y1="1050" x2="900" y2="1050" stroke="${C.crema}" stroke-opacity=".35" stroke-width="8"/>
      <path d="${d}" fill="none" stroke="${C.crema}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1100" stroke-dashoffset="${1100 - 1100 * p}"/>
      <circle cx="880" cy="420" r="${34 * ease((t - 1.1) / 0.3)}" fill="${C.rosa}"/>`; } },
};
(async () => {
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Inter:wght@600&display=swap" rel="stylesheet"></head><body style="margin:0"><div id="s"></div></body></html>`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  for (const [name, e] of Object.entries(escenas)) {
    const dir = `anim/${name}`; fs.mkdirSync(dir, { recursive: true });
    const n = Math.ceil(e.dur * FPS);
    for (let f = 0; f < n; f++) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="${e.bg}"/>${e.svg(f / FPS)}</svg>`;
      await page.evaluate(h => { document.getElementById('s').innerHTML = h; }, svg);
      await page.screenshot({ path: `${dir}/f${String(f).padStart(4, '0')}.png` });
    }
    console.log(name, n);
  }
  await b.close();
})();
