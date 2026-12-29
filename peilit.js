// Peilit: kuskin paikalta katsottuna takana oleva tie piirretään kerran leveänä kuvana, ja jokainen peili näyttää siitä oman kohtansa.
// Ulkoa katsottuna peilit ovat tavallista kromia, jolloin lisäkuvaa ei piirretä.
import * as THREE from 'three';
const TX = .66, TY = .165; // takakameran puolikkaan kuvakulman tangentti
const KOHDAT = { vasen: [.36, -.015, .17, .108], keski: [0, -.02, .215, .056], oikea: [-.36, -.015, .17, .108] }; // keskikohta ja puolikas koko tangentteina, + = auton vasen puoli
export function teePeilit(auto, kevyt) {
  let pinta = null; auto.kori.traverse(o => { if (o.isMesh && o.material.name === 'peili') pinta = o; }); if (!pinta) return { paivita() {} };
  const L = kevyt ? 640 : 1280, kohde = new THREE.WebGLRenderTarget(L, L / 4, { type: THREE.HalfFloatType, samples: kevyt ? 0 : 4 });
  const kam = new THREE.PerspectiveCamera(Math.atan(TY) * 360 / Math.PI, TX / TY, .3, 1600); kam.position.set(0, 1.25, 1); kam.rotation.y = Math.PI; auto.ryhma.add(kam);
  // peilikuva: auton vasen puoli näkyy peilin vasemmassa reunassa
  const g = pinta.geometry, p = g.attributes.position, uv = new Float32Array(p.count * 2), v = new THREE.Vector3(), rajat = {}, P = []; pinta.updateWorldMatrix(true, false); const M = auto.kori.matrixWorld.clone().invert().multiply(pinta.matrixWorld);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); const n = v.x < -.5 ? 'vasen' : v.x > .5 ? 'oikea' : 'keski', b = rajat[n] ??= new THREE.Box2(); b.expandByPoint(new THREE.Vector2(v.x, v.y)); P.push([n, v.x, v.y]); }
  P.forEach(([n, x, y], i) => { const b = rajat[n], [cx, cy, w, h] = KOHDAT[n], a = (x - b.min.x) / (b.max.x - b.min.x) * 2 - 1, c = (y - b.min.y) / (b.max.y - b.min.y) * 2 - 1; uv[i * 2] = .5 + (cx - a * w) / TX / 2; uv[i * 2 + 1] = .5 + (cy + c * h) / TY / 2; });
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const kromi = pinta.material, kuva = new THREE.MeshBasicMaterial({ map: kohde.texture, color: 0xd6dade, fog: false }); let nro = 0;
  return { kohde, paivita(r, sc, nakyy) {
    pinta.material = nakyy ? kuva : kromi; if (!nakyy) { nro = 0; return; } if (nro++ % (kevyt ? 3 : 2)) return;
    const varjot = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; auto.ryhma.updateWorldMatrix(true, false); kam.updateWorldMatrix(false, false); auto.ryhma.visible = false;
    r.setRenderTarget(kohde); r.render(sc, kam); r.setRenderTarget(null); auto.ryhma.visible = true; r.shadowMap.autoUpdate = varjot;
  } };
}
