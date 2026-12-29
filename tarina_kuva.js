// Tarinan näkyvä puoli: poliisiauto, poliisi, purkki, salikassi, ohjeet, repliikit ja lopputeksti. Kulku: tarina.js
import * as THREE from 'three';
import { GLTFLoader } from './kirjasto/GLTFLoader.js';
import { DRACOLoader } from './kirjasto/DRACOLoader.js';
import { TAVARAT } from './tarina.js';
const kangas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const hehku = vari => new THREE.Sprite(new THREE.SpriteMaterial({ map: kangas(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.2, vari); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
// ---- poliisiauto: malli poliisi/tee.py, teipit poliisi/teipit.py. Keula -z, y = 0 maassa
export async function lataaPoliisiauto() {
  const d = new DRACOLoader().setDecoderPath('./kirjasto/draco/'), g = (await new GLTFLoader().setDRACOLoader(d).loadAsync('./mallit/poliisi.glb')).scene; d.dispose(); const ryhma = new THREE.Group(), pyorat = [], mat = {}, runko = g.getObjectByName('auto'), pyora = g.getObjectByName('pyora');
  g.traverse(o => { if (o.isMesh) { mat[o.material.name] = o.material; o.castShadow = ['maali', 'lasi', 'kumi'].includes(o.material.name); o.material.side = THREE.FrontSide; } }); if (mat.maali.map) mat.maali.map.anisotropy = 8; ryhma.add(runko); mat.takavalo.emissive = new THREE.Color(1, .03, .02); mat.takavalo.emissiveIntensity = .3;
  for (const [s, z] of [[1, -1.406], [-1, -1.406], [1, 1.406], [-1, 1.406]]) { const k = new THREE.Group(), p = new THREE.Group(), w = pyora.clone(); w.position.set(0, 0, 0); w.rotation.y = s > 0 ? 0 : Math.PI; p.add(w); k.add(p); k.position.set(s * .795, .401, z); ryhma.add(k); pyorat.push({ k, p, etu: z < 0 }); }
  // majakkapaneeli katolla, tekstin kanssa kuten oikeassa
  const MUSTA = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .5 }), laat = (x, y, z, w, h, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); ryhma.add(o); return o; }, Z = -.12, Y = 1.785; laat(0, Y - .045, Z, 1.22, .03, .27, MUSTA); for (const s of [-1, 1]) laat(s * .5, Y - .075, Z, .06, .06, .2, MUSTA);
  const t = kangas(256, 64, (c, w, h) => { c.fillStyle = '#0d1f66'; c.fillRect(0, 0, w, h); c.font = 'bold 46px Arial'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('POLIISI', w / 2, 49); }); laat(0, Y, Z, .38, .065, .25, new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .7, roughness: .4 }));
  const majakat = [-1, 1].map(s => { const m = new THREE.MeshStandardMaterial({ color: 0x1238c8, emissive: 0x1a4dff, emissiveIntensity: .1, roughness: .2 }); laat(s * .4, Y, Z, .4, .065, .25, m); const h = hehku('#2f62ff'); h.position.set(s * .42, Y + .03, Z); h.visible = false; ryhma.add(h); return { m, h }; });
  for (const s of [-1, 1]) { const h = hehku('#ffedc8'); h.position.set(s * .68, .86, -2.24); h.scale.setScalar(.42); ryhma.add(h); }
  { const v = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4), new THREE.MeshBasicMaterial({ map: kangas(64, 128, c => { for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(5 + i, 6 + i, 54 - 2 * i, 116 - 2 * i); } }), transparent: true, opacity: .8, depthWrite: false })); v.rotation.x = -Math.PI / 2; v.position.y = .03; ryhma.add(v); }
  return { ryhma, pyorat, majakat, mat };
}
// poliisin vaatteet: sama hahmo, mutta kuvan paita keltaiseksi liiviksi, farkut ja paljaat kädet tummansinisiksi
function virkapuku(map) {
  const N = 1024, k = map.image, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(k, 0, 0, N, N); const d = x.getImageData(0, 0, N, N), D = d.data, S = 800 / N;
  for (let i = 0; i < N * N; i++) { const u = (i % N) * S, v = (i / N | 0) * S, r = D[i * 4], g = D[i * 4 + 1], b = D[i * 4 + 2], l = (r * .3 + g * .59 + b * .11) / 255, iho = r > b + 28; let q = null;
    if (u > 190 && u < 618 && v < 282 && !iho && u + v * .0 < (v > 50 ? 618 : 575)) { const h = u < 415 ? v / 265 : v / 280, juova = (h > .52 && h < .6) || (h > .72 && h < .8); q = juova ? [205, 210, 212] : [214, 232, 30]; const m = .35 + l * .8; q = q.map(a => a * m); }
    else if ((v > 240 && v < 372 && u > 168 && u < 692) || (u > 465 && u < 765 && v > 470 && v < 752 && !(u > 632 && v > 712) && !(v > 668 && u > 676))) { const m = .55 + l * .7; q = [22 * m, 29 * m, 52 * m]; }
    else if (!iho && b > r + 6) { const m = .4 + l * 1.6; q = [20 * m, 26 * m, 46 * m]; }
    if (q) { D[i * 4] = q[0]; D[i * 4 + 1] = q[1]; D[i * 4 + 2] = q[2]; } }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = map.flipY; t.channel = map.channel; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.anisotropy = 4; return t;
}
function teePoliisi(kuski) {
  const h = kuski.teeKavelija(); let m = null; h.ulko.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); m = o.material; m.map = virkapuku(m.map); } });
  const S = new THREE.MeshStandardMaterial({ color: 0x0d1530, roughness: .8 }), lakki = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(14.2, 11, 6, 20), S), b = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 10.4, 5, 20), S), l = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, .9, 16, 1, false, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0x08090c, roughness: .25 })), n = new THREE.Mesh(new THREE.SphereGeometry(1.9, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd9b23a, roughness: .3, metalness: .7 }));
  a.position.y = 5.4; l.position.set(0, -1.6, 5.5); l.rotation.x = .28; n.position.set(0, 1.4, 11); lakki.add(a, b, l, n); lakki.scale.setScalar(.88); h.paahan(lakki, 9, 2); return h;
}
function teeTavarat(koti, auto) {
  const L = (c, r) => new THREE.MeshLambertMaterial({ color: c, ...r }), purkki = new THREE.Group(), kassi = new THREE.Group(), etiketti = kangas(512, 160, (c, w, h) => { c.fillStyle = '#c4161c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 118px Arial'; c.textAlign = 'center'; for (const x of [128, 384]) c.fillText('PWO', x, 120); });
  const c = (r, h, m, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), m); o.position.y = y; purkki.add(o); }; c(.062, .15, L(0x17181b), .075); c(.0632, .09, L(0xffffff, { map: etiketti }), .07); c(.065, .035, L(0x0c0c0e), .165);
  const K = L(0x1b1d22), P = L(0xc4161c), r = new THREE.Mesh(new THREE.CapsuleGeometry(.15, .3, 6, 16), K); r.rotation.z = Math.PI / 2; r.position.y = .15; kassi.add(r); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.TorusGeometry(.152, .012, 6, 20), P); o.rotation.y = Math.PI / 2; o.position.set(s * .11, .15, 0); kassi.add(o); const k = new THREE.Mesh(new THREE.TorusGeometry(.1, .011, 6, 16, Math.PI), P); k.position.set(0, .27, s * .05); k.rotation.x = s * .35; kassi.add(k); }
  purkki.position.set(.3, .865, TAVARAT.purkki.z); purkki.rotation.y = -1.2; kassi.position.set(TAVARAT.kassi.x, 0, TAVARAT.kassi.z); kassi.rotation.y = .12; koti.sc.add(purkki, kassi);
  const nuoli = kangas(64, 64, c => { c.fillStyle = '#ffd21f'; c.strokeStyle = '#000a'; c.lineWidth = 4; c.beginPath(); c.moveTo(12, 16); c.lineTo(52, 16); c.lineTo(32, 52); c.closePath(); c.stroke(); c.fill(); }), osat = { purkki, kassi }, merkit = {};
  for (const n in osat) { const m = merkit[n] = new THREE.Sprite(new THREE.SpriteMaterial({ map: nuoli, depthTest: false, transparent: true })); m.scale.setScalar(.13); m.position.copy(osat[n].position); m.renderOrder = 60; koti.sc.add(m); }
  // autossa kamat ovat vieressä penkillä
  const pa = purkki.clone(), ka = kassi.clone(); pa.position.set(.36, .62, -.02); ka.position.set(.42, .5, 1); for (const o of [pa, ka]) { o.visible = false; auto.kori.add(o); }
  return { osat, merkit, autossa: { purkki: pa, kassi: ka } };
}
const OTOT = [0, 5.2, 8.6, 12, 21.3, 28]; // junakohtauksen kuvakulmien alkuhetket (s)
const TYYLI = `.tjuna #oviohje{z-index:3;left:auto;right:24px;bottom:3vh;transform:none}.kosketus.tjuna #ovi{z-index:3;top:auto;left:auto;right:max(16px,env(safe-area-inset-right));bottom:1vh;transform:none;width:110px;height:44px}.tjuna #tpuhe{bottom:13vh!important}.tjuna::before,.tjuna::after{content:'';position:fixed;left:0;right:0;height:11vh;background:#000;z-index:1;pointer-events:none}.tjuna::before{top:0}.tjuna::after{bottom:0}.tarina{position:fixed;left:50%;transform:translateX(-50%);z-index:2;text-align:center}.tarina[hidden]{display:none!important}
#tvihje{top:14px;padding:8px 16px;border-radius:12px;background:#10161dd0;font-size:18px;font-weight:600;display:flex;align-items:center;gap:10px;width:max-content;max-width:min(560px,60vw);pointer-events:none}#tvihje i{font-style:normal;font-size:26px;line-height:1;color:#ffd21f}#tvihje small{font-size:14px;font-weight:400;opacity:.85;white-space:nowrap}
#thuom{top:66px;font-size:17px;font-weight:600;color:#ffd21f;text-shadow:0 1px 5px #000;pointer-events:none;width:max-content;max-width:70vw}
#tviesti{top:98px;width:300px;padding:9px 14px;border-radius:14px;background:#f2f4f5;color:#14181d;text-align:left;font-size:15px;pointer-events:none;box-shadow:0 4px 18px #0006}#tviesti b{display:block;font-size:13px;opacity:.7}
#tpuhe{bottom:96px;width:min(620px,calc(100vw - 40px));display:grid;gap:8px;pointer-events:none}#tpuhe button{pointer-events:auto;font-family:inherit;color:#fff;cursor:pointer}#trivi{border:0;border-radius:14px;background:#10161de6;padding:12px 20px 14px;font-size:20px;line-height:1.35;text-align:left}#trivi b{display:block;font-size:14px;color:#ffd21f}#trivi.mina b{color:#9fd0ff}#trivi.poliisi b{color:#8fb0ff}
#tvalinnat{display:grid;grid-template-columns:1fr 1fr;gap:8px}#tvalinnat button{min-height:54px;padding:8px 14px;border:2px solid #ffd21f;border-radius:14px;background:#10161de6;font-size:17px;font-weight:600}#trivi[hidden],#tvalinnat[hidden]{display:none}
#tloppu{position:fixed;inset:0;z-index:3;display:grid;place-items:center;background:#0b101699;text-align:center;pointer-events:none}#tloppu[hidden]{display:none}#tloppu>div{pointer-events:auto;background:#10161df0;border-radius:18px;padding:24px 34px;max-width:min(560px,86vw)}#tloppu h1{margin:0 0 10px;font-size:42px}#tloppu p{margin:5px 0;font-size:18px}#tloppu .n{display:flex;gap:10px;justify-content:center;margin-top:18px}#tloppu button{height:48px;padding:0 20px;border:2px solid #fff6;border-radius:12px;background:none;color:#fff;font:600 16px inherit;font-family:inherit;cursor:pointer}#tloppu .paa{background:#ffd21f;border-color:#ffd21f;color:#14181d}
.kosketus.jalan #ovi{width:178px;height:48px;font-size:16px;top:62px}.tlukko #ohje,.tpuhuu #klikkaa,.tlukko #klikkaa,.tlukko .nappi:not(#ovi),.tlukko:not(.tjuna) #ovi,.tlukko:not(.tjuna) #oviohje,.tlukko #mittari{display:none!important}
.kosketus #tvihje{top:92px;font-size:15px;padding:5px 12px;max-width:calc(100vw - 420px)}.kosketus.jalan #tvihje,.kosketus.tlukko #tvihje{top:12px}.kosketus #thuom{top:130px;font-size:15px}.kosketus.jalan #thuom{top:50px}.kosketus #tviesti{top:130px;width:min(280px,calc(100vw - 420px));font-size:14px;padding:6px 12px}
.kosketus #tpuhe{bottom:12px;width:calc(100vw - 420px);min-width:250px}.kosketus #trivi{font-size:16px;padding:8px 14px 10px}.kosketus #trivi b{font-size:12px}.kosketus.tlukko #tpuhe{width:min(600px,calc(100vw - 60px));bottom:16px}.kosketus #tvalinnat button{font-size:15px}
.kosketus #tloppu>div{padding:14px 26px}.kosketus #tloppu h1{font-size:30px;margin-bottom:4px}.kosketus #tloppu p{font-size:15px;margin:2px 0}.kosketus #tloppu .n{margin-top:10px}`;
// ---- sähköjuna: neljä vaunua, koodilla tehty, ei minkään yhtiön tunnuksia. Vaunun keula -z, y = 0 kiskon pinnassa
const VAUNU = 18.6, VAUNUJA = 8;
function teeJuna() {
  const kyl = kangas(1024, 256, (c, w, h) => { c.fillStyle = '#e9ebea'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f7d4f'; c.fillRect(0, h * .66, w, h * .12); c.fillStyle = '#54595c'; c.fillRect(0, h * .9, w, h * .1); c.fillStyle = '#14191d'; c.fillRect(24, h * .24, w - 48, h * .31); for (let i = 0; i < 9; i++) { const x = 40 + i * 106; if (i === 2 || i === 6) { c.fillStyle = '#2f7d4f'; c.fillRect(x - 4, h * .17, 100, h * .73); c.fillStyle = '#1b2328'; c.fillRect(x + 6, h * .24, 36, h * .4); c.fillRect(x + 50, h * .24, 36, h * .4); c.fillStyle = '#0d1012'; c.fillRect(x + 45, h * .17, 2, h * .73); } else { const g = c.createLinearGradient(0, h * .26, 0, h * .53); g.addColorStop(0, '#d9d2b4'); g.addColorStop(.35, '#8f8b7a'); g.addColorStop(1, '#3d4246'); c.fillStyle = g; c.fillRect(x, h * .27, 92, h * .25); } } });
  const M = { kylki: new THREE.MeshStandardMaterial({ map: kyl, roughness: .32, metalness: .15 }), katto: new THREE.MeshStandardMaterial({ color: 0x8d9395, roughness: .6 }), musta: new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: .8 }), keula: new THREE.MeshStandardMaterial({ color: 0xe9ebea, roughness: .3, metalness: .15 }), lasi: new THREE.MeshStandardMaterial({ color: 0x0a0e11, roughness: .08 }), vihrea: new THREE.MeshStandardMaterial({ color: 0x2f7d4f, roughness: .35 }), valo: new THREE.MeshBasicMaterial({ color: 0xfff4d8, fog: false }) };
  const ryhma = new THREE.Group(), L = VAUNU / 2 - .25, B = 1.55, vaunut = [], laat = (g, m, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  const nel = (P, uv) => { const g = new THREE.BufferGeometry(), p = [], u = []; for (const q of P) for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...q[k]); u.push(...(uv?.[k] || [0, 0])); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g; };
  for (let i = 0; i < VAUNUJA; i++) {
    const g = new THREE.Group(), etu = i % 4 === 0, taka = i % 4 === 3, a = -L + (etu ? 2.1 : 0), b = L - (taka ? 2.1 : 0), U = [[0, 0], [1, 0], [1, 1], [0, 1]], lisaa = (P, m, uv) => { const o = new THREE.Mesh(nel(P, uv), m); o.castShadow = m === M.kylki; g.add(o); };
    lisaa([[[-B, .95, a], [-B, .95, b], [-B, 3.55, b], [-B, 3.55, a]], [[B, .95, b], [B, .95, a], [B, 3.55, a], [B, 3.55, b]]], M.kylki, U);
    lisaa([-1, 1].flatMap(s => { const k = [[B * s, 3.55], [1.3 * s, 3.95], [.7 * s, 4.15], [0, 4.2]]; return [0, 1, 2].map(j => { const [p, q] = [k[j], k[j + 1]], r = [[p[0], p[1], a], [p[0], p[1], b], [q[0], q[1], b], [q[0], q[1], a]]; return s < 0 ? r : r.reverse(); }); }), M.katto);
    laat(g, M.musta, 0, .72, 0, 2.7, .6, 2 * L - 1); laat(g, M.musta, 0, 4.3, 1.5, 1.7, .32, 5.5); for (const z of [-5.9, 5.9]) { laat(g, M.musta, 0, .5, z, 2.5, .45, 3.1); for (const s of [-1, 1]) for (const o of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .12, 18), M.musta); w.rotation.z = Math.PI / 2; w.position.set(s * .78, .45, z + o); g.add(w); } }
    if (!taka) laat(g, M.musta, 0, 2.3, L + .25, 2.5, 2.9, .5);
    for (const s of [etu && -1, taka && 1].filter(Boolean)) { // keula: viisto tuulilasi, vihreä alaosa, valot
      const z = q => s * (L - 2.1 + q), T = (P, m) => lisaa([s < 0 ? P.map(([x, y, q]) => [x, y, z(q)]) : P.map(([x, y, q]) => [-x, y, z(q)])], m), K = 1.28;
      T([[K, .95, 2.05], [-K, .95, 2.05], [-K, 2.05, 2.1], [K, 2.05, 2.1]], M.vihrea); T([[K, 2.05, 2.1], [-K, 2.05, 2.1], [-K, 3.45, 1.3], [K, 3.45, 1.3]], M.lasi); T([[K, 3.45, 1.3], [-K, 3.45, 1.3], [-.9, 4.05, 0], [.9, 4.05, 0]], M.keula); T([[.9, 4.05, 0], [-.9, 4.05, 0], [0, 4.2, 0], [0, 4.2, 0]], M.keula);
      for (const x of [-1, 1]) { const Q = P => T(x > 0 ? P : P.map(([u, v, w]) => [-u, v, w]).reverse(), M.keula); Q([[B, .95, 0], [K, .95, 2.05], [K, 2.05, 2.1], [B, 2.05, 0]]); Q([[B, 2.05, 0], [K, 2.05, 2.1], [K, 3.45, 1.3], [B, 3.55, 0]]); Q([[B, 3.55, 0], [K, 3.45, 1.3], [.9, 4.05, 0], [1.3, 3.95, 0]]);
        if (s < 0) { laat(g, M.valo, x * .92, 1.72, z(2.1), .34, .16, .08); if (!i) { const h = hehku('#fff0c8'); h.position.set(x * .92, 1.72, z(2.4)); h.scale.setScalar(3.2); g.add(h); } } }
      if (s < 0 && !i) { laat(g, M.valo, 0, 3.62, z(1.12), .3, .14, .1); const h = hehku('#fff0c8'); h.position.set(0, 3.62, z(1.5)); h.scale.setScalar(3); g.add(h); }
      laat(g, M.musta, 0, .62, z(1.9), 2.3, .5, .5);
    }
    vaunut.push(g); ryhma.add(g);
  }
  return { ryhma, vaunut };
}
export function teeTarinaKuva({ pa, sc, koti, auto, kuski, tarina, kosketus, toimi, valitse }) {
  const po = teePoliisi(kuski), tav = teeTavarat(koti, auto), p = tarina.poliisi, up = tarina.kavelija; pa.ryhma.visible = false; po.ulko.visible = false; sc.add(pa.ryhma, po.ulko); const juna = teeJuna(); juna.ryhma.visible = false; sc.add(juna.ryhma); let kello = 0, loppuKulma = 0, silmista = false;
  document.head.append(Object.assign(document.createElement('style'), { textContent: TYYLI })); const e = (t, id, isa = document.body, l = '') => { const o = document.createElement(t); o.id = id; o.className = l; if (t === 'button') o.type = 'button'; isa.append(o); return o; };
  const vih = e('div', 'tvihje', document.body, 'tarina'), nuo = e('i', 'tnuoli', vih), vt = e('span', 'tvt', vih), myo = e('small', 'tmyo', vih), huo = e('div', 'thuom', document.body, 'tarina'), vie = e('div', 'tviesti', document.body, 'tarina'), vn = e('b', 'tvn', vie), vx = e('span', 'tvx', vie), puh = e('div', 'tpuhe', document.body, 'tarina'), riv = e('button', 'trivi', puh), rn = e('b', 'trn', riv), rt = e('span', 'trt', riv), val = e('div', 'tvalinnat', puh), vb = [0, 1].map(i => { const b = e('button', 'tval' + i, val); b.onclick = () => valitse(i); return b; });
  const lop = e('div', 'tloppu'), lo = e('div', 'tlo', lop), lh = e('h1', 'tlh', lo), lt = e('div', 'tlt', lo), ln = e('div', 'tln', lo, 'n'), l1 = e('button', 'tl1', ln, 'paa'), l2 = e('button', 'tl2', ln); l1.textContent = kosketus ? 'Pelaa uudelleen' : '1  Pelaa uudelleen'; l2.textContent = kosketus ? 'Vapaa ajo' : '2  Vapaa ajo'; l1.onclick = () => valitse(0); l2.onclick = () => valitse(1); riv.onclick = () => toimi(); huo.setAttribute('role', 'status');
  const vanha = {}, aseta = (o, k, v) => { const n = o.id + k; if (vanha[n] !== v) { vanha[n] = v; o[k] = v; } }; // sivua kosketaan vain arvon muuttuessa
  function loppuTeksti(t) { lh.textContent = t.laji === 'karajat' ? 'Nähdään käräjillä' : 'Kortti tallessa'; const R = t.laji === 'karajat' ? [`Mittari näytti ${t.nopeus} km/h, rajoitus oli ${t.rajoitus}.`, 'Pysäytyspaikka oli Joken grilli.', 'Kortin kohtalo on vielä auki.', `Myöhästyit salilta ${t.myohassa} minuuttia.`, 'Pate jäi ilman pwo-skuuppeja.', 'Salille pääsee onneksi junallakin.', ...(t.kolari ? ['Poliisiautoonkin tuli jälki.'] : [])] : [`Ajoit rajoitusten mukaan ja myöhästyit salilta ${t.myohassa} minuuttia.`, 'Poliisi ajoi ohi eikä edes katsonut.', 'Pate sai pwo-skuuppinsa.']; lt.replaceChildren(...R.map(x => Object.assign(document.createElement('p'), { textContent: x }))); }
  let edTulos = null;
  return { pa, po, juna, get silmista() { return silmista; },
    paivita(dt, sisalla) {
      kello += dt; const r = tarina.ruutu, on = tarina.kaynnissa, l = tarina.lukossa; if (vanha.lukko !== l) document.body.classList.toggle('tlukko', vanha.lukko = l);
      aseta(vih, 'hidden', !on || !r.vihje || l); aseta(vt, 'textContent', r.vihje); aseta(nuo, 'textContent', r.nuoli === 'vasen' ? '↰' : r.nuoli === 'oikea' ? '↱' : ''); aseta(nuo, 'hidden', !r.nuoli); aseta(myo, 'textContent', `Myöhässä ${r.myohassa} min`); aseta(huo, 'hidden', !r.huom); aseta(huo, 'textContent', r.huom);
      aseta(vie, 'hidden', !r.viesti || !!r.huom); if (r.viesti) { aseta(vn, 'textContent', r.viesti.nimi); aseta(vx, 'textContent', r.viesti.teksti); }
      { const pu = !!(r.rivi || r.valinta); aseta(puh, 'hidden', !pu); if (vanha.puhuu !== pu) document.body.classList.toggle('tpuhuu', vanha.puhuu = pu); } aseta(riv, 'hidden', !r.rivi); if (r.rivi) { aseta(rn, 'textContent', r.rivi.nimi); aseta(rt, 'textContent', r.rivi.teksti); aseta(riv, 'className', r.rivi.puhuja); } aseta(val, 'hidden', !r.valinta); if (r.valinta) r.valinta.forEach((v, i) => aseta(vb[i], 'textContent', (kosketus ? '' : i + 1 + '  ') + v[0]));
      if (r.tulos !== edTulos) { edTulos = r.tulos; if (edTulos) loppuTeksti(edTulos); } aseta(lop, 'hidden', !r.tulos); if (!r.tulos) loppuKulma = 0; else loppuKulma += dt * .12;
      for (const n in tav.osat) { const nak = on && !r.mukana[n]; tav.osat[n].visible = nak; const m = tav.merkit[n]; m.visible = nak && r.vaihe === 'kamat'; m.position.y = tav.osat[n].position.y + (n === 'kassi' ? .52 : .32) + Math.sin(kello * 4) * .025; tav.autossa[n].visible = on && !!r.mukana[n] && !['kamat', 'katos'].includes(r.vaihe); }
      { const k = r.vaihe === 'juna' && tarina.kohtaus; if (vanha.juna !== !!k) document.body.classList.toggle('tjuna', vanha.juna = !!k); juna.ryhma.visible = !!k && k.juna < 420 && k.juna > -260; silmista = !!k && k.a >= OTOT[3] && k.a < OTOT[4];
        if (juna.ryhma.visible) juna.vaunut.forEach((g, i) => { const d = k.juna + VAUNU * (i + .5), a = tarina.rataa(d - 6), b = tarina.rataa(d + 6); g.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); g.rotation.set(Math.atan((a.y - b.y) / 12), Math.atan2(b.x - a.x, b.z - a.z), 0, 'YXZ'); }); }
      if (sisalla) return; pa.ryhma.visible = p.nakyy; if (p.nakyy) { pa.ryhma.position.set(p.x, p.y, p.z); pa.ryhma.rotation.set(p.nousu, p.suunta, 0, 'YXZ'); for (const w of pa.pyorat) { w.p.rotation.x = -p.pyora; if (w.etu) w.k.rotation.y = p.ohjaus; }
        pa.majakat.forEach((m, i) => { const v = p.pillit && Math.sin(kello * 21) > -.2 && (Math.floor(kello * 3.4) % 2 === i); m.m.emissiveIntensity = v ? 9 : .1; m.h.visible = v; m.h.scale.setScalar(2.6); }); }
      po.ulko.visible = up.nakyy; if (up.nakyy) { Object.assign(po.tila, { x: up.x, y: up.y, z: up.z, suunta: up.suunta, v: up.v }); po.paivita(dt); }
    },
    // kameran paikka autosta katsoen [paikka, kohde, näkökulma], maailman akseleilla
    kamera(t) {
      if (!tarina.lukossa) return null; const s = Math.sin(t.suunta), c = Math.cos(t.suunta), A = (sivu, eteen, y) => [-c * sivu - s * eteen, y, s * sivu - c * eteen]; // sivu vasemmalle
      if (tarina.vaihe === 'juna' && tarina.kohtaus) { // otokset: auto saapuu, pysähtyy, kuski, katse kohti junaa, juna ohi, kuski
        const { a, juna: j } = tarina.kohtaus, i = OTOT.findLastIndex(q => a >= q), f = a - OTOT[i], M = (d, sivu, y) => { const q = tarina.rataa(d, sivu); return [q.x - auto.ryhma.position.x, q.y - auto.ryhma.position.y + y, q.z - auto.ryhma.position.z]; }, peh = x => x * x * (3 - 2 * x);
        if (i === 0) return [M(9 - f * .5, 5.5, .9), A(0, .5, .8), 42]; if (i === 1) return [A(4.6 - f * .12, 3.4, 1.5), A(0, 0, .85), 44];
        if (i === 2 || i === 5) return [A(2.15 - f * .05, .12, 1.2), A(.36, -.3, 1.12), 33];
        if (i === 3) { const kohti = Math.atan2(13, Math.max(2, j)), k = peh(Math.min(1, f / 2.6)), yaw = (1 - k) * -.55 + k * kohti, pi = (1 - k) * -.38 + k * Math.min(.1, 1.6 / Math.hypot(13, j) + .02); return [A(.3625, -.24, 1.14), A(.3625 + Math.sin(yaw) * 5, -.24 + Math.cos(yaw) * 5, 1.14 + pi * 5), 58 - 16 * k]; }
        const t_ = Math.sin(a * 47) * .012 + Math.sin(a * 31) * .012; return [A(-4.4, -5.2 + f * .15, 1.9 + t_), A(1.2, 2.2, 1.25 + t_), 52];
      }
      if (tarina.vaihe === 'loppu') return [A(Math.sin(1 + loppuKulma) * 7, Math.cos(1 + loppuKulma) * 7, 2.3), A(0, 0, .8), 50];
      return up.perilla ? [A(2.7, 2.5, 1.72), A(.95, -.35, 1.22), 46] : [A(4.6, 5.2, 2.3), A(.8, -3.4, .9), 50];
    } };
}
