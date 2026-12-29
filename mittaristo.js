// Toimiva mittaristo F31:n mittaritaulun paikalle: nopeus, kierrosluku, polttoaine, öljyn lämpö, vaihde, matka
import * as THREE from 'three';
const L = 1024, K = 512, ORA = '#ff5a2a', VAL = '#f4f2ee', PI = Math.PI, A0 = PI * .82, A1 = PI * 2.18, kulma = o => A0 + (A1 - A0) * o;
export function teeMittaristo(mat, kevyt = false) {
  const c = document.createElement('canvas'), p = document.createElement('canvas'); c.width = p.width = L; c.height = p.height = K; const g = c.getContext('2d', { willReadFrequently: true, alpha: false }), b = p.getContext('2d', { willReadFrequently: true, alpha: false }), F = (x, k) => { x.font = `600 ${k}px Bahnschrift,"Roboto Condensed","Arial Narrow",sans-serif`; };
  b.fillStyle = '#040405'; b.fillRect(0, 0, L, K);
  const kello = (x, y, r, n, viivat, pit, teksti, koko, jako = 1, puna = 9) => { // kiinteä pohja
    b.save(); b.translate(x, y); let q = b.createRadialGradient(0, 0, r * .2, 0, 0, r); q.addColorStop(0, '#191a1c'); q.addColorStop(1, '#070708'); b.fillStyle = q; b.beginPath(); b.arc(0, 0, r, 0, 7); b.fill();
    b.lineWidth = Math.max(3, r * .045); q = b.createLinearGradient(0, -r, 0, r); q.addColorStop(0, '#f2f3f5'); q.addColorStop(.5, '#7f8286'); q.addColorStop(1, '#d9dadc'); b.strokeStyle = q; b.beginPath(); b.arc(0, 0, r, 0, 7); b.stroke();
    if (r > 90) { b.strokeStyle = ORA; b.lineWidth = 2; b.beginPath(); b.arc(0, 0, r * .55, A0, A1); b.stroke(); }
    for (let i = 0; i <= viivat; i++) { const o = i / viivat, a = kulma(o), iso = i % pit === 0; b.strokeStyle = o >= puna ? '#ff2a1a' : iso ? VAL : '#b9b7b2'; b.lineWidth = iso ? r * .028 : r * .014; b.beginPath(); b.moveTo(Math.cos(a) * r * .93, Math.sin(a) * r * .93); b.lineTo(Math.cos(a) * r * (iso ? .82 : .87), Math.sin(a) * r * (iso ? .82 : .87)); b.stroke(); }
    b.fillStyle = VAL; b.textAlign = 'center'; b.textBaseline = 'middle'; F(b, koko); n.forEach((t, i) => { const a = kulma(i / (n.length - 1)); b.fillText(t, Math.cos(a) * r * .69, Math.sin(a) * r * .69); });
    b.fillStyle = '#c9c7c2'; F(b, r * .12); if (teksti) b.fillText(teksti, 0, r * .34); b.restore();
  };
  kello(351, 268, 134, Array.from({ length: 14 }, (_, i) => i * 20), 52, 4, 'km/h', 17); kello(682, 268, 134, [0, 1, 2, 3, 4, 5, 6], 30, 5, '1/min x1000', 27, 1, .89);
  kello(164, 340, 56, ['0', '½', '1'], 8, 4, '', 15); kello(868, 340, 56, ['70', '120', '170'], 8, 4, '', 13, 1, .87);
  b.fillStyle = '#e8e6e1'; F(b, 13); b.textAlign = 'center'; b.fillText('DIESEL', 164, 372); b.fillText('°C', 868, 372);
  const neula = (x, y, r, o) => { g.save(); g.translate(x, y); g.rotate(kulma(Math.max(0, Math.min(1, o)))); g.fillStyle = ORA; g.beginPath(); g.moveTo(-r * .16, -r * .03); g.lineTo(r * .86, -r * .011); g.lineTo(r * .86, r * .011); g.lineTo(-r * .16, r * .03); g.fill(); g.fillStyle = '#151517'; g.beginPath(); g.arc(0, 0, r * .15, 0, 7); g.fill(); g.strokeStyle = '#3a3b3e'; g.lineWidth = 2; g.stroke(); g.restore(); };
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
  // aineesta tulee itse valaiseva: mittarit hohtavat ohjaamon varjossakin
  mat.map = null; mat.color.set(0); mat.emissive = new THREE.Color(1, 1, 1); mat.emissiveMap = t; mat.emissiveIntensity = .95; mat.roughness = .5; mat.metalness = 0; mat.envMapIntensity = .25; mat.needsUpdate = true;
  let nn = 0, nk = 0, viime = 0, matka = 0, edJalki = ''; const alku = 187342;
  return { paivita(s, dt, nakyy) { // s: { kmh, rpm, vaihde, valot, dsc, raja, polttoaine }
    matka += s.kmh / 3600 * dt; const k = 1 - Math.exp(-dt * 14); nn += (s.kmh - nn) * k; nk += (s.rpm - nk) * k; viime += dt; if (!nakyy || viime < (kevyt ? 1 / 20 : 1 / 30)) return; const jalki = [Math.round(nn * 2), Math.round(nk / 12), s.vaihde, s.raja, s.valot, s.dsc, Math.round(matka * 10)].join(); if (jalki === edJalki) return; edJalki = jalki; viime = 0;
    g.drawImage(p, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
    neula(351, 268, 134, nn / 260); neula(682, 268, 134, nk / 6000); neula(164, 340, 56, s.polttoaine ?? .62); neula(868, 340, 56, .42);
    g.fillStyle = ORA; F(g, 42); g.fillText(s.vaihde, 682, 338); F(g, 25); g.fillText(Math.round(nn), 351, 345);
    F(g, 22); const d = new Date(); g.fillText(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, 516, 382); g.fillText(`${(matka).toFixed(1)}   ${alku + Math.floor(matka)} km`, 516, 416);
    if (s.raja) { g.fillStyle = '#ffd21f'; g.strokeStyle = '#d3202b'; g.lineWidth = 6; g.beginPath(); g.arc(516, 218, 25, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#111'; F(g, 24); g.fillText(s.raja, 516, 219); }
    if (s.valot) { g.fillStyle = '#35d04a'; F(g, 19); g.fillText('≣D', 244, 118); } if (!s.dsc) { g.fillStyle = '#ffb020'; F(g, 19); g.fillText('DSC OFF', 516, 296); }
    t.needsUpdate = true;
  } };
}
