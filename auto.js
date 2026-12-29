// F31-malli: lataus, pyörät, valot, korin liikkeet
import * as THREE from 'three';
import { GLTFLoader } from './kirjasto/GLTFLoader.js';
import { teeMittaristo } from './mittaristo.js';
import { DRACOLoader } from './kirjasto/DRACOLoader.js';
export async function lataaAuto() {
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
  const mittaristo = teeMittaristo(mat.f31_interior3);
  const pyora = osa('pyora'), satula = osa('satula');
  kori.add(osa('auto'), rattiTuki); auto.add(kori);
  mat.kumi.envMapIntensity = .5; mat.huuli.envMapIntensity = .7;
  // renkaan kyljen kohoteksti, keksitty merkki
  const kc = document.createElement('canvas'); kc.width = kc.height = 1024; { const k = kc.getContext('2d'); k.fillStyle = '#6d7073'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 30px Bahnschrift,"Arial Narrow",sans-serif'; const kirjoita = (t, a0) => [...t].forEach((m, i) => { k.save(); k.translate(512, 512); k.rotate(a0 + (i - (t.length - 1) / 2) * .044); k.fillText(m, 0, -472); k.restore(); }); for (const a of [0, Math.PI]) { kirjoita('JOKELA SPORT', a); kirjoita('255/30 R20', a + Math.PI / 2); } }
  const kt = new THREE.CanvasTexture(kc); kt.colorSpace = THREE.SRGBColorSpace; kt.anisotropy = 8; const teksti = new THREE.Mesh(new THREE.RingGeometry(.291, .313, 64, 1), new THREE.MeshStandardMaterial({ map: kt, transparent: true, opacity: .55, roughness: .9, depthWrite: false, envMapIntensity: .5 })); teksti.rotation.y = Math.PI / 2; teksti.position.x = .0142;
  { const u = teksti.geometry.attributes.uv, q = teksti.geometry.attributes.position; for (let i = 0; i < q.count; i++) u.setXY(i, .5 + q.getX(i) / .652, .5 + q.getY(i) / .652); }
  const pyorat = [];
  for (const sx of [1, -1]) for (const z of [-1.406, 1.408]) {
    const kaanto = new THREE.Group(), pyori = new THREE.Group(), p = pyora.clone();
    p.position.set(0, 0, 0); p.rotation.y = sx > 0 ? 0 : Math.PI; p.add(teksti.clone()); pyori.add(p);
    const s = satula.clone(); s.position.set(0, 0, 0); s.rotation.set(sx > 0 && z < 0 ? Math.PI : 0, sx < 0 && z < 0 ? Math.PI : 0, sx < 0 && z > 0 ? Math.PI : 0); // satula akselin sisäpuolella
    kaanto.position.set(sx * .873, .334, z); kaanto.add(pyori, s); auto.add(kaanto); pyorat.push({ kaanto, pyori, etu: z < 0 });
  }
  // pehmeä tumma alue auton alla
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.roundRect(5 + i, 6 + i, 54 - 2 * i, 116 - 2 * i, 16 - i * .6); x.fill(); } // ei blur-suodinta: iPhone ei tue sitä
  const varjo = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .8, depthWrite: false }));
  varjo.rotation.x = -Math.PI / 2; varjo.position.y = .03; auto.add(varjo);
  const valo = new THREE.SpotLight(0xfff1dc, 0, 75, .52, .6, 1.4); valo.position.set(0, .62, -2.1); valo.target.position.set(0, -.6, -22); kori.add(valo, valo.target);
  let kallistus = 0, nyokky = 0, nousu = 0, vk = 0, vn = 0, vh = 0, valot = false; // kori on jousien varassa: painuu, heilahtaa ja asettuu
  return { ryhma: auto, kori, mat, ratti, rattiTuki, mittaristo, valot(v) { if (v !== undefined) { valot = v; valo.intensity = v ? 260 : 0; mat.drl.emissiveIntensity = v ? 6 : 2.5; mat.sumuvalo.emissiveIntensity = v ? 6 : .15; mat.heijastin.emissiveIntensity = v ? .25 : 0; } return valot; },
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
