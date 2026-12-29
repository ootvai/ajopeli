// Tasainen testikenttä auton säätämiseen: suora metrimerkeillä, pujottelu ja ympyrät. Sijaitsee kaukana Jokelan kartasta samassa maailmassa.
import * as THREE from 'three';
const X = 12000, RAJA = 8000;
export function teeKentta(sc, rata) {
  const vanhat = {}, tilalle = { korkeus: () => 0, tiella: () => true, etaisyys: () => 0, pinta: () => 'asfaltti', rajoitus: () => 0 };
  for (const n in tilalle) if (rata[n]) { vanhat[n] = rata[n]; rata[n] = (x, ...m) => x > RAJA ? tilalle[n]() : vanhat[n](x, ...m); }
  const g = new THREE.Group(); g.name = 'testikentta'; g.position.set(X, 0, 0); g.visible = false; sc.add(g); let tehty = false; const muut = [];
  const lisaa = (geo, m, x, z, y = .01) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o; }, taso = (w, h) => new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2);
  function rakenna() {
    tehty = true; const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d'); q.fillStyle = '#4a4b4d'; q.fillRect(0, 0, 512, 512); for (let i = 0; i < 24000; i++) { const v = 45 + Math.random() * 55 | 0; q.fillStyle = `rgba(${v},${v},${v + 2},.45)`; q.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6); } q.fillStyle = '#8b8d90'; q.fillRect(0, 0, 512, 4); q.fillRect(0, 0, 4, 512);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(400, 400); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; lisaa(taso(4000, 4000), new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), 0, 0, 0); // ruutu on 10 m
    const viiva = new THREE.MeshStandardMaterial({ color: 0xe4e4de, roughness: .7 }), kelta = new THREE.MeshStandardMaterial({ color: 0xf0c020, roughness: .7 });
    for (const x of [-5, 5]) lisaa(taso(.15, 1000), viiva, x, -500);
    for (let m = 0; m <= 1000; m += 50) { lisaa(taso(10, m % 100 ? .15 : .4), m ? viiva : kelta, 0, -m, .012); if (m % 100) continue; const k = document.createElement('canvas'); k.width = 256; k.height = 128; const p = k.getContext('2d'); p.fillStyle = '#fff'; p.font = '600 84px Bahnschrift,"Arial Narrow",sans-serif'; p.textAlign = 'center'; p.fillText(m ? m + ' m' : 'Lähtö', 128, 94); const kt = new THREE.CanvasTexture(k); kt.colorSpace = THREE.SRGBColorSpace; kt.anisotropy = 8; lisaa(taso(6, 3), new THREE.MeshBasicMaterial({ map: kt, transparent: true, depthWrite: false }), 9, -m - 1.5, .015); }
    for (const s of [20, 40]) lisaa(new THREE.RingGeometry(s - .1, s + .1, 96).rotateX(-Math.PI / 2), kelta, 75, -60, .012);
    const kartiot = []; for (let i = 0; i < 14; i++) kartiot.push([-30, -40 - i * 18]); for (let i = 0; i < 12; i++) kartiot.push([75 + Math.sin(i * .5236) * 20, -60 + Math.cos(i * .5236) * 20]);
    const kg = new THREE.ConeGeometry(.17, .7, 14).translate(0, .37, 0), o = new THREE.InstancedMesh(kg, new THREE.MeshStandardMaterial({ color: 0xff5a14, roughness: .6 }), kartiot.length), M = new THREE.Matrix4(); kartiot.forEach(([x, z], i) => o.setMatrixAt(i, M.makeTranslation(x, 0, z))); o.castShadow = true; o.frustumCulled = false; g.add(o);
  }
  return { alku: { x: X, z: 6, suunta: 0 }, nayta(n, maisema) { if (n && !tehty) rakenna(); g.visible = n; for (const o of maisema) o.visible = !n; } };
}
