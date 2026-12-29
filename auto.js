// F31-malli: lataus, pyörät, valot, korin liikkeet
import * as THREE from 'three';
import { GLTFLoader } from './kirjasto/GLTFLoader.js';
import { teeMittaristo } from './mittaristo.js';
import { DRACOLoader } from './kirjasto/DRACOLoader.js';
// Varjoon riittää karkea kori: lähekkäiset kärjet yhdistetään, jolloin 90 000 kolmiosta jää muutama tuhat
function varjokori(juuri, m, ruutu = .055) {
  const g = m.geometry, p = g.attributes.position, ix = g.index, v = new THREE.Vector3(), avaimet = new Map(), P = [], I = [], uusi = new Uint32Array(p.count), nahty = new Set(); juuri.updateMatrixWorld(true); const M = juuri.matrixWorld.clone().invert().multiply(m.matrixWorld);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); const k = Math.round(v.x / ruutu) + ',' + Math.round(v.y / ruutu) + ',' + Math.round(v.z / ruutu); let n = avaimet.get(k); if (n === undefined) { avaimet.set(k, n = P.length / 3); P.push(v.x, v.y, v.z); } uusi[i] = n; }
  const N = ix ? ix.count : p.count, o = i => uusi[ix ? ix.getX(i) : i]; for (let i = 0; i < N; i += 3) { const a = o(i), b = o(i + 1), c = o(i + 2); if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (nahty.has(k)) continue; nahty.add(k); I.push(a, b, c); }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); t.setIndex(I);
  const w = new THREE.Mesh(t, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); w.name = 'varjokori'; w.castShadow = true; m.castShadow = false; juuri.add(w);
}
export async function lataaAuto(kevyt = false) {
  const d = new DRACOLoader().setDecoderPath('./kirjasto/draco/'), l = new GLTFLoader().setDRACOLoader(d);
  const [g, rg] = (await Promise.all(['f31', 'ratti'].map(n => l.loadAsync(`./mallit/${n}.glb`)))).map(x => x.scene); d.dispose();
  const osa = n => g.getObjectByName(n), auto = new THREE.Group(), kori = new THREE.Group(), mat = {};
  g.traverse(o => { if (o.isMesh) { const m = o.material; mat[m.name] = m; o.castShadow = ['kori', 'kumi', 'tummalasi'].includes(m.name); o.receiveShadow = false; if (m.transparent) { m.depthWrite = false; m.side = THREE.FrontSide; } } });
  for (const n of ['tummalasi', 'takavalo']) if (mat[n]) mat[n].depthWrite = true;
  if (mat.kenno?.map) { mat.kenno.map.wrapS = mat.kenno.map.wrapT = THREE.RepeatWrapping; mat.kenno.map.anisotropy = 8; }
  if (mat.kilpi?.map) mat.kilpi.map.anisotropy = 8;
  mat.takavalo.emissive = new THREE.Color(1, .02, .02);
  // ratin oma koordinaatisto: x oikealle, y ylös, z kuskia kohti; asento sama kuin alkuperäisessä mallissa
  const rattiTuki = new THREE.Group(), ratti = new THREE.Group(); ratti.add(rg); rattiTuki.add(ratti); rattiTuki.position.set(-.3625, .8665, -.301); rattiTuki.rotation.x = -Math.atan2(.364, .931);
  { const L = []; osa('auto').traverse(o => { if (o.isMesh && o.castShadow && o.geometry.attributes.position.count > 5000) L.push(o); }); for (const m of L) varjokori(osa('auto'), m); }
  const mittaristo = teeMittaristo(mat.f31_interior3, kevyt);
  const pyora = osa('pyora'), satula = osa('satula');
  kori.add(osa('auto'), rattiTuki); auto.add(kori);
  mat.kumi.envMapIntensity = .5; mat.huuli.envMapIntensity = .7;
  const pyorat = [];
  for (const sx of [1, -1]) for (const z of [-1.406, 1.408]) {
    const kaanto = new THREE.Group(), pyori = new THREE.Group(), p = pyora.clone();
    p.position.set(0, 0, 0); p.rotation.y = sx > 0 ? 0 : Math.PI; pyori.add(p);
    const s = satula.clone(); s.position.set(0, 0, 0); s.rotation.set(sx > 0 && z < 0 ? Math.PI : 0, sx < 0 && z < 0 ? Math.PI : 0, sx < 0 && z > 0 ? Math.PI : 0); // satula akselin sisäpuolella
    kaanto.position.set(sx * .873, .334, z); kaanto.add(pyori, s); auto.add(kaanto); pyorat.push({ kaanto, pyori, etu: z < 0 });
  }
  // pehmeä tumma alue auton alla
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.roundRect(5 + i, 6 + i, 54 - 2 * i, 116 - 2 * i, 16 - i * .6); x.fill(); } // ei blur-suodinta: iPhone ei tue sitä
  const varjo = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .8, depthWrite: false }));
  varjo.rotation.x = -Math.PI / 2; varjo.position.y = .03; auto.add(varjo);
  const valo = new THREE.SpotLight(0xfff1dc, 0, 75, .52, .6, 1.4); valo.position.set(0, .62, -2.1); valo.target.position.set(0, -.6, -22); valo.visible = false; kori.add(valo, valo.target); // sammunut valo pois laskuista
  let kallistus = 0, nyokky = 0, nousu = 0, vk = 0, vn = 0, vh = 0, valot = false; // kori on jousien varassa: painuu, heilahtaa ja asettuu
  return { ryhma: auto, kori, mat, ratti, rattiTuki, mittaristo, valot(v) { if (v !== undefined) { valot = v; valo.visible = !!v; valo.intensity = v ? 260 : 0; mat.drl.emissiveIntensity = v ? 6 : 2.5; mat.sumuvalo.emissiveIntensity = v ? 6 : .15; mat.heijastin.emissiveIntensity = v ? .25 : 0; } return valot; },
    paivita(t, dt) {
      auto.position.set(t.x, t.y || 0, t.z); auto.rotation.set(t.nousu || 0, t.suunta, t.kallistus || 0, 'YXZ');
      const m = t.matka, ro = Math.min(1, Math.abs(t.vx) / 14), epa = Math.sin(m * 1.94 + 1) * ro, KT = t.sivukiihtyvyys / 9.81 * -.040, NT = t.kiihtyvyys / 9.81 * .032, HT = .0015 * epa;
      for (let j = Math.min(.1, dt); j > 1e-6; j -= 1 / 120) { const h = Math.min(j, 1 / 120); vk += ((KT - kallistus) * 190 - vk * 24) * h; kallistus += vk * h; vn += ((NT - nyokky) * 170 - vn * 22) * h; nyokky += vn * h; vh += ((HT - nousu) * 260 - vh * 28) * h; nousu += vh * h; }
      kori.rotation.set(nyokky, 0, kallistus); kori.position.y = nousu;
      for (const p of pyorat) { p.pyori.rotation.x = -(p.etu ? t.pyora : t.pyoraT ?? t.pyora); if (p.etu) p.kaanto.rotation.y = t.ohjaus; }
      ratti.rotation.z = t.ohjaus * 13;
      mat.takavalo.emissiveIntensity = t.jarruttaa ? 1.6 : valot ? .35 : .04;
    } };
}
