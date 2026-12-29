// Koti, josta peli alkaa. Oma näkymänsä: valot on leivottu valokarttaan, ikkunoista näkyy pelin oma piha (kuutiokuva).
import * as THREE from 'three';
import { GLTFLoader } from './kirjasto/GLTFLoader.js';
import { DRACOLoader } from './kirjasto/DRACOLoader.js';
const VALO = 4; // valokartan ylin kirkkaus, sama kuin koti/valo.py
export async function lataaKoti(kevyt) {
  const d = new DRACOLoader().setDecoderPath('./kirjasto/draco/');
  const [g, tieto, valo, kuvat] = await Promise.all([new GLTFLoader().setDRACOLoader(d).loadAsync('./mallit/koti.glb'), fetch('./mallit/koti.json').then(v => v.json()), new THREE.TextureLoader().loadAsync('./mallit/koti_valo.webp'), new THREE.TextureLoader().loadAsync('./mallit/taulut.webp').catch(() => null)]); d.dispose();
  valo.flipY = false; valo.channel = 1; valo.colorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(), ovet = {}, heijasteet = [], KIILTO = { peili: .92, musta: .16, teras: .5, laatta: .10, lattia: .05, kaappi: .05, matala: 0 }; sc.add(g.scene);
  g.scene.traverse(o => { if (!o.isMesh) return; const v = o.material, ovi = /^ovi/.test(o.name) || /^ovi/.test(o.parent.name), m = new THREE.MeshBasicMaterial({ name: v.name, map: v.map, color: v.color, side: /lehti|verho|punos/.test(v.name) ? THREE.DoubleSide : THREE.FrontSide });
    if (v.map) v.map.anisotropy = 8;
    if (!ovi) { m.lightMap = valo; m.lightMapIntensity = VALO * Math.PI * .56; }
    if (KIILTO[v.name] && !ovi) { m.combine = THREE.MixOperation; m.reflectivity = KIILTO[v.name]; heijasteet.push(m); }
    o.material = ovi ? new THREE.MeshLambertMaterial({ name: v.name, color: v.color.clone().multiplyScalar(.62) }) : m; o.matrixAutoUpdate = ovi; });
  g.scene.updateMatrixWorld(true); for (const n in tieto.ovet) ovet[n] = { o: g.scene.getObjectByName(n), a: 0, x: tieto.ovet[n][0], z: tieto.ovet[n][1] + tieto.ovet[n][2] / 2 };
  sc.add(new THREE.HemisphereLight(0xf4f7ff, 0xb0a898, 2.3)); const s1 = new THREE.DirectionalLight(0xffffff, 1.3); s1.position.set(8, 4, 4); const s2 = new THREE.DirectionalLight(0xffffff, .5); s2.position.set(-8, 4, 5); sc.add(s1, s2);
  // taulut ruokapöydän takana peilin paikalla; ilman kuvatiedostoa peili jää seinälle
  if (kuvat) {
    g.scene.traverse(o => { if (o.isMesh && o.material.name === 'peili') o.visible = false; }); kuvat.colorSpace = THREE.SRGBColorSpace; kuvat.anisotropy = 8;
    const LEV = .5, KOR = .75, PAS = .045, KEH = .018, VALI = .08, n = 4, askel = LEV + 2 * (PAS + KEH) + VALI, X = 5.45, Y = 1.5, kuva = new THREE.MeshBasicMaterial({ map: kuvat, color: 0xeeeeee, toneMapped: false }), pas = new THREE.MeshBasicMaterial({ color: 0xe9e7e2, toneMapped: false }), keh = [0x1d1b1a, 0x0f0e0e].map(c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
    { // peilin valokarttaan leivottu varjo piiloon seinän värisellä, reunoiltaan häipyvällä laikulla
      const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), v = q.createRadialGradient(64, 64, 0, 64, 64, 64), S = '201,200,196'; v.addColorStop(0, `rgba(${S},1)`); v.addColorStop(.84, `rgba(${S},1)`); v.addColorStop(1, `rgba(${S},0)`); q.fillStyle = v; q.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const o = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); o.position.set(5.35, 1.52, .004); sc.add(o); }
    for (let i = 0; i < n; i++) { const x = X + (i - (n - 1) / 2) * askel, w = LEV + 2 * PAS, h = KOR + 2 * PAS, lisaa = (geo, m, dx, dy, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x + dx, Y + dy, z); sc.add(o); };
      const k = new THREE.PlaneGeometry(LEV, KOR), u = k.attributes.uv; for (let j = 0; j < 4; j++) u.setX(j, (i + .003 + u.getX(j) * .994) / n); lisaa(k, kuva, 0, 0, .016); lisaa(new THREE.PlaneGeometry(w, h), pas, 0, 0, .012);
      const pysty = new THREE.BoxGeometry(KEH, h + 2 * KEH, .026), vaaka = new THREE.BoxGeometry(w, KEH, .026), t = (w + KEH) / 2, y = (h + KEH) / 2; lisaa(pysty, keh[0], -t, 0, .013); lisaa(pysty, keh[0], t, 0, .013); lisaa(vaaka, keh[0], 0, y, .013); lisaa(vaaka, keh[1], 0, -y, .013); }
  }
  // pehmeä varjo hahmon alle
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, '#0009'); gr.addColorStop(.5, '#0004'); gr.addColorStop(1, '#0000'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
  const varjo = new THREE.Mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); varjo.rotation.x = -Math.PI / 2; varjo.renderOrder = 2; sc.add(varjo);
  const E = tieto.esteet, R = .23, korkeat = E.filter(e => e[4] > 1.5);
  const seinassa = (x, z, r) => { for (const e of korkeat) if (x > e[0] - r && x < e[1] + r && z > e[2] - r && z < e[3] + r) return true; return false; };
  const apu = new THREE.Vector3(); let et = 3;
  return { sc, ovet, alku: { x: tieto.alku[0], z: tieto.alku[1], suunta: Math.PI / 2 },
    // piha ikkunoihin ja huone peiliin: kuvataan kerran
    kuvaa(r, ulkona, paikka, suunta, lahin, ennen) {
      const k = kevyt ? 512 : 1024, rt = new THREE.WebGLCubeRenderTarget(k, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType }), ck = new THREE.CubeCamera(lahin, 1500, rt); ck.position.copy(paikka); ennen(ck); ck.update(r, ulkona); sc.background = rt.texture; sc.backgroundIntensity = 1.35; sc.backgroundRotation.y = Math.PI / 2 - suunta;
      const rs = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType }), cs = new THREE.CubeCamera(.1, 60, rs); cs.position.set(5.3, 1.5, 2.6); varjo.visible = false; cs.update(r, sc); varjo.visible = true; for (const m of heijasteet) { m.envMap = rs.texture; m.needsUpdate = true; }
    },
    este(x, z) { for (let n = 0; n < 3; n++) for (const e of E) { const nx = Math.max(e[0], Math.min(e[1], x)), nz = Math.max(e[2], Math.min(e[3], z)), dx = x - nx, dz = z - nz, l = Math.hypot(dx, dz);
        if (l >= R) continue; if (l > 1e-5) { x = nx + dx / l * R; z = nz + dz / l * R; } else { const q = [x - e[0], e[1] - x, z - e[2], e[3] - z], i = q.indexOf(Math.min(...q)); if (i === 0) x = e[0] - R; if (i === 1) x = e[1] + R; if (i === 2) z = e[2] - R; if (i === 3) z = e[3] + R; } } return { x, z }; },
    ulkona: (x, z) => x < -.62, // ovesta ulos astunut
    paivita(dt, h) { for (const n in ovet) { const o = ovet[n], l = Math.hypot(h.x - o.x, h.z - o.z) < 1.15; o.a += ((l ? 1 : 0) - o.a) * Math.min(1, dt * 6); o.o.rotation.y = -Math.PI / 2 + (n === 'ovi_tk' ? 1.5 : -1.5) * o.a; } varjo.position.set(h.x, .02, h.z); },
    kamera(kam, h, dt, yaw, pitch) { // hahmon takana, seinän edessä
      const sx = Math.sin(yaw), sz = Math.cos(yaw), ox = h.x + sz * .28, oz = h.z - sx * .28; let l = 0; const okx = seinassa(ox, oz, .1) ? h.x : ox, okz = okx === h.x ? h.z : oz;
      while (l < 2.3 && !seinassa(okx + sx * (l + .05), okz + sz * (l + .05), .10)) l += .05;
      et += (l - et) * (l < et ? 1 : 1 - Math.exp(-dt * 4)); const p = Math.max(.12, et), vaaka = p * Math.cos(pitch), ylos = Math.max(.25, Math.min(2.33, 1.55 + p * Math.sin(pitch)));
      kam.position.set(okx + sx * vaaka, ylos, okz + sz * vaaka); kam.lookAt(apu.set(okx - sx * 1.6, 1.55 - 1.6 * Math.tan(pitch), okz - sz * 1.6)); return et > .55; } };
}
