// Herra Dipin patsas aseman risteyksessä: malli patsas/peliin.py, paikka ja törmäys jokela_keskusta.js.
// Taputus: hahmon käsi kasvaa jättimäiseksi, venyy vatsalle, läpsäyttää kolmesti ja hieroo. Käden liike tulee tästä, luut kuski.js:n jatti()
import * as THREE from 'three';
import { GLTFLoader } from './kirjasto/GLTFLoader.js';
import { DRACOLoader } from './kirjasto/DRACOLoader.js';
import { teeJuhlat, KAMERA } from './juhlat.js';
const TEKSTIT = ['Juna on ajallaan.', 'Herra Dippi hyväksyy.', 'Vatsa kiiltää entistä enemmän.', 'Onnea riittää jo seuraavallekin junalle.', 'Dippikulho on turvassa.'];
const OSUMAT = [1, 1.4, 1.8], HIERO = [1.9, 3.2], LOPPU = 3.9, KOURA = 7, V = (x, y, z) => new THREE.Vector3(x, y, z), raja = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sula = x => { x = raja(x); return x * x * (3 - 2 * x); };
export function teePatsas({ rata, r, kevyt, tanssija, aani = () => {} }) {
  const P = rata.patsas; if (!P || !rata.ryhma) return { lahella: () => false, taputa() {}, paivita() {}, kameraksi() {}, kasi: null, kaynnissa: false, juhla: null };
  const y = rata.korkeus(P.x, P.z) - .06, ryhma = new THREE.Group(), hytky = { value: 0 }; let kulta = null, hohto = 0, n = 0, nakyy = 0, aika = -1, osuma = 9, voima = 0, katse = 0, laaja = 0; ryhma.position.set(P.x, y, P.z); ryhma.rotation.y = P.suunta; ryhma.scale.setScalar(P.koko); ryhma.name = 'patsas'; rata.ryhma.add(ryhma);
  const N = V(Math.sin(P.suunta), 0, Math.cos(P.suunta)), O = V(N.z, 0, -N.x), VATSA = V(P.x, y + 1.965 * P.koko, P.z).addScaledVector(N, .29 * P.koko); // vatsan etupinta; O = patsaan vasen eli taputtajan oikea
  const juhla = teeJuhlat({ r, kevyt, tanssija, keskus: V(P.x, y + .04, P.z), eteen: N, aani: (v, viive) => aani('raketti', v, viive) }); rata.ryhma.add(juhla.ryhma); let hahmo = null, ohita = false;
  const d = new DRACOLoader().setDecoderPath('./kirjasto/draco/'); // ladataan taustalla, peli ei odota patsasta
  new GLTFLoader().setDRACOLoader(d).loadAsync('./mallit/herra_dippi.glb').then(g => { g.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; if (o.material.name === 'pronssi') { hahmo = o; kulta = o.material; kulta.emissive.set(0xffa030); kulta.emissiveIntensity = 0;
    kulta.onBeforeCompile = s => { s.uniforms.hytky = hytky; s.vertexShader = 'uniform float hytky;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 vb=position-vec3(0.,1.95,.1);transformed+=normalize(vb+vec3(0.,0.,.001))*hytky*smoothstep(.34,.12,length(vb));'); }; } }); ryhma.add(g.scene); }).catch(e => console.warn('Patsas ei latautunut', e)).finally(() => d.dispose());
  const ruutu = document.createElement('div'); ruutu.id = 'patsasteksti'; ruutu.hidden = true; document.body.append(ruutu);
  const kasi = { w: 0, koko: 1, ranne: V(0, 0, 0), sormet: V(0, 1, 0), kammen: V(0, 0, 0) }, p1 = V(0, 0, 0);
  return { ryhma, juhla, get valmis() { return !!kulta; }, get taputuksia() { return n; }, get kaynnissa() { return aika >= 0; }, get kasi() { return aika >= 0 ? kasi : null; }, get aika() { return aika; }, set aika(v) { aika = v; }, tahti: 1,  VATSA,
    lahella(q) { const dx = q.x - P.x, dz = q.z - P.z; return Math.hypot(dx, dz) < 2.9 && dx * N.x + dz * N.z > .7; }, // vain edestä
    taputa(h) { if (aika >= 0) return; aika = 0; ohita = false; juhla.valmistele(); h.v = 0; h.suunta = Math.atan2(h.x - P.x, h.z - P.z); },
    paivita(dt, kam, korkeus = 700) {
      ryhma.visible = Math.hypot(kam.position.x - P.x, kam.position.z - P.z) < 260;
      if (aika >= 0) { const ed = aika; aika += dt * this.tahti; const a = aika, ohi = t => ed < t && a >= t; for (const t of OSUMAT) if (ohi(t)) { osuma = 0; voima = 1; aani('lapsy'); if (t === OSUMAT[0]) { ruutu.textContent = TEKSTIT[n++ % TEKSTIT.length]; ruutu.hidden = false; nakyy = 3; } if (t === OSUMAT[2]) { hohto = 1; if (!juhla.kaynnissa) juhla.aloita(); } } if (ohi(HIERO[0])) aani('hiero');
        const kutistuu = sula((a - HIERO[1]) / .55), kasvu = sula(a / .55) * (1 - kutistuu), pomppu = 1 + .22 * Math.sin(raja(a / .75) * Math.PI) * (a < .75 ? 1 : 0); kasi.w = sula((a - .15) / .55) * (1 - kutistuu); kasi.koko = 1 + (KOURA * pomppu - 1) * kasvu;
        const irti = a < OSUMAT[2] ? .6 * Math.abs(Math.sin(Math.PI * (Math.max(a, .8) - 1) / .4)) : a > HIERO[1] ? (a - HIERO[1]) * 1.5 : 0, h = raja((a - HIERO[0]) / (HIERO[1] - HIERO[0])), r = .2 * Math.sin(Math.PI * h), u = h * Math.PI * 4;
        kasi.sormet.set(0, 1, 0).addScaledVector(O, -.18 + .25 * Math.sin(u) * r / .2).normalize(); kasi.kammen.copy(N).negate(); kasi.ranne.copy(VATSA).addScaledVector(N, .24 + irti).addScaledVector(kasi.sormet, -.66).addScaledVector(O, r * Math.cos(u) + .06); kasi.ranne.y += r * Math.sin(u) - irti * .25;
        if (h > 0 && h < 1) { osuma = 0; voima = .3 * Math.sin(Math.PI * h); } if (a >= LOPPU) aika = -1; }
      osuma += dt; hytky.value = osuma < 1.6 ? .030 * voima * Math.exp(-osuma * 3.4) * Math.cos(osuma * 27) * -1 : 0;
      { const j = juhla.paivita(dt * this.tahti, korkeus); if (hahmo) { hahmo.position.y = j ? j.hyppy : 0; hahmo.rotation.y = j ? j.kierto : 0; if (j) { hytky.value += j.vatsa; kulta.emissive.setRGB(...j.vari); kulta.emissiveIntensity = .42 * j.voima; hohto = 0; } else if (hohto <= 0 && kulta.emissiveIntensity) { kulta.emissiveIntensity = 0; kulta.emissive.set(0xffa030); } } }
      if (hohto > 0 && kulta) { hohto = Math.max(0, hohto - dt * 1.3); kulta.emissiveIntensity = hohto * hohto * .22; } if (nakyy > 0 && (nakyy -= dt) <= 0) ruutu.hidden = true; },
    // taputuksen ajaksi kamera sivulle, niin että koko käsi näkyy
    kameraksi(kam, dt, liikkuu) { if (liikkuu && aika < 0) ohita = true; const ju = juhla.kaynnissa && juhla.aika < KAMERA && !ohita, m = (aika >= 0 && aika < LOPPU - .5) || ju ? 1 : 0; katse += Math.max(-dt / .6, Math.min(dt / .5, m - katse)); if (katse <= 0) return; const k = sula(katse); const s = juhla.kaynnissa ? sula((juhla.aika - 1) / 2) : laaja; laaja = s; const kk = .55 * Math.sin(juhla.aika * .22); p1.set(P.x, y + 2.5 - .7 * s, P.z).addScaledVector(N, 4.9 + 8.6 * s * Math.cos(kk)).addScaledVector(O, 3.6 * (1 - s) + 13 * s * Math.sin(kk)); kam.position.lerp(p1, k); const q = kam.quaternion.clone(); p1.set(P.x, y + 2.75 + 3.6 * s, P.z).addScaledVector(N, .9 * (1 - s)); kam.lookAt(p1); kam.quaternion.slerpQuaternions(q, kam.quaternion.clone(), k); } };
}
