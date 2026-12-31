// Herra Dipin patsas aseman risteyksessä: malli patsas/peliin.py, paikka ja törmäys jokela_keskusta.js. Vatsaa voi taputtaa jalan
import * as THREE from 'three';
import { GLTFLoader } from './kirjasto/GLTFLoader.js';
import { DRACOLoader } from './kirjasto/DRACOLoader.js';
const TEKSTIT = ['Juna on ajallaan.', 'Herra Dippi hyväksyy.', 'Vatsa kiiltää entistä enemmän.', 'Onnea riittää jo seuraavallekin junalle.', 'Dippikulho on turvassa.'];
export function teePatsas({ rata, aani = () => {} }) {
  const P = rata.patsas; if (!P || !rata.ryhma) return { lahella: () => false, taputa() {}, paivita() {} };
  const y = rata.korkeus(P.x, P.z) - .06, ryhma = new THREE.Group(); let kulta = null, hohto = 0, n = 0, nakyy = 0; ryhma.position.set(P.x, y, P.z); ryhma.rotation.y = P.suunta; ryhma.scale.setScalar(P.koko); ryhma.name = 'patsas'; rata.ryhma.add(ryhma);
  const d = new DRACOLoader().setDecoderPath('./kirjasto/draco/'); // ladataan taustalla, peli ei odota patsasta
  new GLTFLoader().setDRACOLoader(d).loadAsync('./mallit/herra_dippi.glb').then(g => { g.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; if (o.material.name === 'pronssi') { kulta = o.material; kulta.emissive.set(0xffa030); kulta.emissiveIntensity = 0; } }); ryhma.add(g.scene); }).catch(e => console.warn('Patsas ei latautunut', e)).finally(() => d.dispose());
  const ruutu = document.createElement('div'); ruutu.id = 'patsasteksti'; ruutu.hidden = true; document.body.append(ruutu);
  return { ryhma, get valmis() { return !!kulta; }, get taputuksia() { return n; },
    lahella(q) { const dx = q.x - P.x, dz = q.z - P.z; return Math.hypot(dx, dz) < 2.7 && dx * Math.sin(P.suunta) + dz * Math.cos(P.suunta) > .7; }, // vain edestä
    taputa() { ruutu.textContent = TEKSTIT[n++ % TEKSTIT.length]; ruutu.hidden = false; nakyy = 3; hohto = 1; aani(); },
    paivita(dt, kam) { ryhma.visible = Math.hypot(kam.position.x - P.x, kam.position.z - P.z) < 260; if (hohto > 0 && kulta) { hohto = Math.max(0, hohto - dt * 1.6); kulta.emissiveIntensity = hohto * hohto * .35; } if (nakyy > 0 && (nakyy -= dt) <= 0) ruutu.hidden = true; } };
}
