// Sumber ikon aplikasi (PWA). PNG dalam public/app/ dijana daripada svg() ini dengan Playwright.
// Ikon aplikasi Akademik Permata Camar — gaya 3D: topi graduasi berkilat, buku tebal, laurel emas.
const f = (n) => +n.toFixed(1);

function laurel(sisi) {
  // satu dahan laurel di sisi kiri (-1) / kanan (1): daun runcing berpasangan sepanjang lengkung
  const cx = 256, cy = 268, rx = 214, ry = 196;
  const titik = (deg) => {
    const a = deg * Math.PI / 180;
    return [cx + sisi * Math.cos(a) * rx, cy + Math.sin(a) * ry];
  };
  const DAUN = "M0 -24 C10 -12 10 10 0 24 C-10 10 -10 -12 0 -24 Z";
  let s = "";
  const mula = 62, akhir = -58, n = 8;
  for (let i = 0; i < n; i++) {
    const deg = mula + (akhir - mula) * (i / (n - 1));
    const [x, y] = titik(deg);
    const [x2, y2] = titik(deg - 2);
    const arah = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI + 90;
    const sz = 1.05 - (i / (n - 1)) * 0.4;
    for (const off of [-1, 1]) {
      const rot = arah + off * 38;
      const ox = x + Math.cos((arah + off * 90 - 90) * Math.PI / 180) * 0;
      s += `<g transform="translate(${f(ox)} ${f(y)}) rotate(${f(rot)}) translate(0 -16) scale(${f(sz)})"><path d="${DAUN}" fill="url(#daun)" stroke="#7a4c06" stroke-width="1.2"/><path d="M0 -20 L0 20" stroke="#a8700f" stroke-width="1.4" opacity=".8"/></g>`;
    }
  }
  let d = "";
  for (let deg = mula + 6; deg >= akhir - 2; deg -= 4) {
    const [x, y] = titik(deg);
    d += (d ? " L" : "M") + `${f(x)} ${f(y)}`;
  }
  const [tx, ty] = titik(akhir - 6);
  return `<path d="${d}" stroke="#b07812" stroke-width="5" fill="none" stroke-linecap="round"/>` + s + `<g transform="translate(${f(tx)} ${f(ty)}) rotate(${sisi * 20}) scale(.8)"><path d="${DAUN}" fill="url(#daun)" stroke="#7a4c06" stroke-width="1.2"/></g>`;
}

function sinar() {
  let s = "";
  for (let i = 0; i < 24; i++) {
    const a1 = (i * 15) * Math.PI / 180, a2 = (i * 15 + 7) * Math.PI / 180;
    s += `<path d="M256 240 L${f(256 + Math.cos(a1) * 420)} ${f(240 + Math.sin(a1) * 420)} L${f(256 + Math.cos(a2) * 420)} ${f(240 + Math.sin(a2) * 420)} Z"/>`;
  }
  return s;
}

const bintang = (x, y, r, o = 1) =>
  `<path d="M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z" fill="#fff6d6" opacity="${o}"/>`;

export function svg({ bulat = true, skala = 1, bingkai = true } = {}) {
  const t = (256 * (1 - skala)).toFixed(1);
  const rx = bulat ? 112 : 0;
  const halaman = (kiri) => {
    const m = kiri ? 1 : -1, x = (v) => 256 - m * (256 - v);
    return `M256 318 C${x(214)} 290 ${x(156)} 282 ${x(100)} 294 L${x(100)} 388 C${x(156)} 376 ${x(214)} 384 256 412 Z`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs>
  <radialGradient id="bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#d23a60"/><stop offset=".45" stop-color="#8e1b3a"/><stop offset="1" stop-color="#2d0512"/></radialGradient>
  <radialGradient id="cahaya" cx=".5" cy=".45" r=".5"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
  <linearGradient id="kilauAtas" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="emas" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".3" stop-color="#f6c84c"/><stop offset=".55" stop-color="#c88a14"/><stop offset=".8" stop-color="#ffe08a"/><stop offset="1" stop-color="#9c6608"/></linearGradient>
  <linearGradient id="daun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#e9b23a"/><stop offset="1" stop-color="#8a5a07"/></linearGradient>
  <linearGradient id="papan" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4f5e"/><stop offset=".35" stop-color="#1b1e27"/><stop offset=".7" stop-color="#0a0b10"/><stop offset="1" stop-color="#2a2e3a"/></linearGradient>
  <linearGradient id="papanSisiKiri" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22252f"/><stop offset="1" stop-color="#050608"/></linearGradient>
  <linearGradient id="papanSisiKanan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#383c49"/><stop offset="1" stop-color="#0c0d12"/></linearGradient>
  <linearGradient id="tengkorak" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#07080b"/><stop offset=".35" stop-color="#3b404d"/><stop offset=".55" stop-color="#1a1d25"/><stop offset="1" stop-color="#050608"/></linearGradient>
  <linearGradient id="kulit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3f8f"/><stop offset=".6" stop-color="#16245a"/><stop offset="1" stop-color="#0b1434"/></linearGradient>
  <linearGradient id="kulitTebal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1a44"/><stop offset="1" stop-color="#050a1e"/></linearGradient>
  <linearGradient id="kertasKiri" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffdf6"/><stop offset=".7" stop-color="#f4e9d4"/><stop offset="1" stop-color="#c7ad84"/></linearGradient>
  <linearGradient id="kertasKanan" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fffdf6"/><stop offset=".7" stop-color="#f4e9d4"/><stop offset="1" stop-color="#c7ad84"/></linearGradient>
  <linearGradient id="kilauPapan" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <filter id="bayang" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#1a0008" flood-opacity=".6"/></filter>
  <filter id="kabur"><feGaussianBlur stdDeviation="10"/></filter>
  <clipPath id="klip"><rect width="512" height="512" rx="${rx}"/></clipPath>
</defs>
<g clip-path="url(#klip)">
  <rect width="512" height="512" fill="url(#bg)"/>
  <g fill="#ffd98a" opacity=".09">${sinar()}</g>
  <circle cx="256" cy="240" r="230" fill="url(#cahaya)"/>
  <ellipse cx="256" cy="-40" rx="360" ry="200" fill="url(#kilauAtas)"/>
</g>
${bingkai ? `<rect x="14" y="14" width="484" height="484" rx="${bulat ? 100 : 18}" fill="none" stroke="url(#emas)" stroke-width="7"/>
<rect x="24" y="24" width="464" height="464" rx="${bulat ? 92 : 12}" fill="none" stroke="#ffe7a3" stroke-opacity=".35" stroke-width="1.5"/>` : ""}
<g transform="translate(${t} ${t}) scale(${skala})">
  <g filter="url(#bayang)">${laurel(-1)}${laurel(1)}</g>
  <ellipse cx="256" cy="438" rx="170" ry="16" fill="#1a0008" opacity=".55" filter="url(#kabur)"/>
  <g filter="url(#bayang)">
    <!-- BUKU: kulit tebal -->
    <path d="M74 326 C150 304 212 312 256 340 C300 312 362 304 438 326 L438 424 C362 404 300 414 256 444 C212 414 150 404 74 424 Z" fill="url(#kulitTebal)"/>
    <path d="M74 314 C150 292 212 300 256 328 C300 300 362 292 438 314 L438 412 C362 392 300 402 256 432 C212 402 150 392 74 412 Z" fill="url(#kulit)"/>
    <path d="M74 412 C150 392 212 402 256 432 C300 402 362 392 438 412" stroke="url(#emas)" stroke-width="3" fill="none"/>
    <!-- lapisan helaian (tebal) -->
    ${[14, 10, 6, 3].map((d, i) => `<path d="${halaman(true)}" transform="translate(${-d * 0.4} ${d})" fill="${i % 2 ? "#efe0c2" : "#d9c39c"}"/><path d="${halaman(false)}" transform="translate(${d * 0.4} ${d})" fill="${i % 2 ? "#efe0c2" : "#d9c39c"}"/>`).join("")}
    <path d="${halaman(true)}" fill="url(#kertasKiri)"/>
    <path d="${halaman(false)}" fill="url(#kertasKanan)"/>
    <g stroke="#b9a07e" stroke-width="3.2" stroke-linecap="round" fill="none" opacity=".55">
      ${[0, 1, 2, 3].map((i) => `<path d="M128 ${312 + i * 20} C170 ${305 + i * 20} 208 ${309 + i * 20} 236 ${324 + i * 20}"/><path d="M276 ${324 + i * 20} C304 ${309 + i * 20} 342 ${305 + i * 20} 384 ${312 + i * 20}"/>`).join("")}
    </g>
    <path d="M256 318 L256 412" stroke="#9e8460" stroke-width="2.5"/>
    <!-- penanda buku -->
    <path d="M262 412 L262 456 L272 446 L282 456 L282 404 Z" fill="#c8193f" stroke="#7d0d26" stroke-width="1.5"/>
  </g>
  <g filter="url(#bayang)">
    <!-- TOPI GRADUASI -->
    <path d="M166 196 L166 256 C166 296 346 296 346 256 L346 196 Z" fill="url(#tengkorak)"/>
    <path d="M166 256 C166 296 346 296 346 256" stroke="url(#emas)" stroke-width="4" fill="none"/>
    <path d="M86 160 L256 226 L256 242 L86 176 Z" fill="url(#papanSisiKiri)"/>
    <path d="M256 226 L426 160 L426 176 L256 242 Z" fill="url(#papanSisiKanan)"/>
    <path d="M256 94 L426 160 L256 226 L86 160 Z" fill="url(#papan)"/>
    <path d="M256 94 L426 160 L256 226 L86 160 Z" fill="none" stroke="url(#emas)" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M120 154 L256 101 L276 109 L140 162 Z" fill="url(#kilauPapan)"/>
    <path d="M86 176 L256 242 L426 176" stroke="url(#emas)" stroke-width="2.5" fill="none" opacity=".8"/>
    <!-- tali & jumbai -->
    <path d="M256 160 C300 172 360 176 392 186 C400 190 402 200 402 214 L402 276" stroke="url(#emas)" stroke-width="6" stroke-linecap="round" fill="none"/>
    <ellipse cx="256" cy="160" rx="15" ry="9" fill="url(#emas)" stroke="#8a5a07" stroke-width="1.5"/>
    <ellipse cx="252" cy="157" rx="6" ry="3" fill="#fff8d8" opacity=".8"/>
    <rect x="394" y="270" width="16" height="14" rx="4" fill="url(#emas)" stroke="#8a5a07" stroke-width="1.2"/>
    <path d="M392 282 L412 282 L424 346 L380 346 Z" fill="url(#emas)" stroke="#8a5a07" stroke-width="1.2"/>
    <g stroke="#8a5a07" stroke-width="1.4" opacity=".7">${[386, 392, 398, 404, 410, 416].map((x) => `<line x1="${f(402 + (x - 401) * 0.45)}" y1="288" x2="${x}" y2="344"/>`).join("")}</g>
  </g>
  ${bintang(118, 108, 16)}${bintang(410, 98, 11, 0.9)}${bintang(448, 270, 8, 0.8)}${bintang(70, 258, 7, 0.7)}${bintang(330, 70, 6, 0.6)}
</g>
</svg>`;
}
