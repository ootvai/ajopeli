// Puut kolmella tarkkuudella: tarkka lähellä, kevyt keskimatkalla, kameraan kääntyvä kuva kaukana.
// const p = await lataaPuut(); const ryhma = p.istuta([{ laji: 'kuusi', x, z, y?, korkeus?, kierto?, savy? }, ...]); sc.add(ryhma);
// Kutsu joka kuvassa: p.paivita(kamera). Lajit ja luonnolliset korkeudet metreinä: p.lajit
import * as THREE from 'three';
import { GLTFLoader } from './kirjasto/GLTFLoader.js';
import { DRACOLoader } from './kirjasto/DRACOLoader.js';
export async function lataaPuut({ lahi = 40, keski = 85, kauko = 900, kevyt = false } = {}) {
  if (kevyt) { lahi *= .55; keski *= .6; }
  const d = new DRACOLoader().setDecoderPath('./kirjasto/draco/'), l = new GLTFLoader().setDRACOLoader(d);
  const [glb, tiedot, kuva] = await Promise.all([l.loadAsync('./mallit/puut.glb'), fetch('./mallit/puut.json').then(r => r.json()), new THREE.TextureLoader().loadAsync('./mallit/puut_kauko.webp')]); d.dispose();
  kuva.colorSpace = THREE.SRGBColorSpace; kuva.anisotropy = 4;
  const osat = {}, mat = new Map();
  for (const o of glb.scene.children) {
    const m = o.name.match(/^(.*)_([01])$/); if (!m) continue; o.updateMatrixWorld(true);
    const lista = []; o.traverse(q => {
      if (!q.isMesh) return; const g = q.geometry; g.applyMatrix4(q.matrixWorld);
      if (!mat.has(q.material.name)) {
        const a = q.material, lehti = !a.name.startsWith('bark'), b = new THREE.MeshLambertMaterial({ name: a.name, map: a.map, vertexColors: !!g.attributes.color, side: lehti ? THREE.DoubleSide : THREE.FrontSide, alphaTest: lehti ? .4 : 0 });
        if (lehti) b.onBeforeCompile = s => { // lehdet läpäisevät valoa eivätkä mustu selkäpuolelta
          s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal+(viewMatrix*vec4(0.,.55,0.,0.)).xyz);')
            // pienennetyissä kuvatasoissa neulaset ohenevat olemattomiin: peittävyys takaisin etäisyyden mukaan
            .replace('#include <alphatest_fragment>', 'vec2 pk=vMapUv*vec2(textureSize(map,0));float taso=max(0.,.5*log2(max(dot(dFdx(pk),dFdx(pk)),dot(dFdy(pk),dFdy(pk)))));diffuseColor.a*=1.+taso*.45;\n#include <alphatest_fragment>'); };
        if (/fir|bough/.test(a.name)) b.color.setRGB(.8, .56, .66); // havupuut tummemmiksi, samaan sävyyn kaukokuvien kanssa
        mat.set(a.name, b);
      }
      lista.push([g, mat.get(q.material.name)]);
    });
    (osat[m[1]] ??= [])[+m[2]] = lista;
  }
  const S = tiedot.sarakkeet, R = tiedot.rivit, levy = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), n = levy.attributes.normal; for (let i = 0; i < 4; i++) n.setXYZ(i, 0, 1, 0);
  const kaukoMat = new THREE.MeshLambertMaterial({ map: kuva, alphaTest: .32 });
  kaukoMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ruutu;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv=(uv+ruutu)/vec2(${S}.,${R}.);`)
      .replace('#include <project_vertex>', `vec3 ip=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,su=normalize(vec3(cameraPosition.x-ip.x,0.,cameraPosition.z-ip.z));
        float lv=length(instanceMatrix[0].xyz),kr=length(instanceMatrix[1].xyz);vec4 mvPosition=viewMatrix*vec4(ip+vec3(su.z,0.,-su.x)*position.x*lv+vec3(0.,position.y*kr,0.),1.);gl_Position=projectionMatrix*mvPosition;`);
  };
  const ryhmat = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), K = new THREE.Vector3(), viime = new THREE.Vector3(1e9, 0, 0), vs = new THREE.Vector3(1e9, 0, 0), suunta = new THREE.Vector3(), vari = new THREE.Color();
  function istuta(lista) {
    const ryhma = new THREE.Group(), lajit = {};
    for (const p of lista) if (osat[p.laji]) (lajit[p.laji] ??= []).push(p);
    for (const [laji, L] of Object.entries(lajit)) {
      const T = tiedot.lajit[laji], N = L.length, tee = (g, m, max, varjo) => { const o = new THREE.InstancedMesh(g, m, max); o.count = 0; o.frustumCulled = false; o.castShadow = varjo; o.receiveShadow = varjo; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.setColorAt(0, vari.set(1, 1, 1)); ryhma.add(o); return o; };
      const puut = L.map(p => { const s = (p.korkeus ?? T.korkeus) / T.korkeus, v = p.savy ?? 1; return { x: p.x, y: p.y ?? 0, z: p.z, s, k: p.kierto ?? (p.x * 12.9 + p.z * 7.3) % 6.283, c: new THREE.Color().setScalar(.82 + .3 * Math.abs(Math.sin(p.x * 3.1 + p.z * 1.7))).multiplyScalar(v) }; });
      const kg = levy.clone(); kg.setAttribute('ruutu', new THREE.InstancedBufferAttribute(new Float32Array(N * 2).map((_, i) => i % 2 ? R - 1 - Math.floor(T.ruutu / S) : T.ruutu % S), 2));
      ryhmat.push({ puut, T, lod: [osat[laji][0].map(([g, m]) => tee(g, m, Math.min(N, 400), true)), osat[laji][1].map(([g, m]) => tee(g, m, Math.min(N, 2500), true)), [tee(kg, kaukoMat, N, false)]] });
    }
    viime.set(1e9, 0, 0); return ryhma;
  }
  function paivita(kam, taakse) { // taakse: myös selän takana olevat puut, peilejä varten
    if (taakse) suunta.set(0, 0, 0); else kam.getWorldDirection(suunta); if (viime.distanceToSquared(kam.position) < 9 && (taakse ? vs.lengthSq() === 0 : vs.dot(suunta) > .985)) return;
    viime.copy(kam.position); vs.copy(suunta); const sx = suunta.x, sz = suunta.z, kx = kam.position.x, kz = kam.position.z;
    for (const r of ryhmat) {
      const n = [0, 0, 0];
      for (const p of r.puut) {
        const dx = p.x - kx, dz = p.z - kz, e = Math.hypot(dx, dz); if (e > kauko) continue;
        if (e > 70 && dx * sx + dz * sz < e * -.1) continue; // selän takana; lähipuut jäävät varjojen takia
        const i = e < lahi && n[0] < r.lod[0][0].instanceMatrix.count ? 0 : e < keski && n[1] < r.lod[1][0].instanceMatrix.count ? 1 : 2;
        if (i < 2) M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(Y, p.k), K.setScalar(p.s)); else M.makeScale(r.T.leveys * p.s, r.T.korkeus * p.s, 1).setPosition(p.x, p.y, p.z);
        for (const o of r.lod[i]) { o.setMatrixAt(n[i], M); o.setColorAt(n[i], p.c); } n[i]++;
      }
      r.lod.forEach((l, i) => l.forEach(o => { o.count = n[i]; o.visible = n[i] > 0; for (const [a, k] of [[o.instanceMatrix, 16], [o.instanceColor, 3]]) { a.clearUpdateRanges(); if (n[i]) a.addUpdateRange(0, n[i] * k); a.needsUpdate = true; } /* vain käytössä oleva osa näytönohjaimelle */ }));
    }
  }
  return { istuta, paivita, lajit: Object.fromEntries(Object.entries(tiedot.lajit).map(([k, v]) => [k, v.korkeus])) };
}
