// Kuski: istuu autossa kädet ratissa (kädet seuraavat rattia), nousee ulos ja kävelee. Malli: Renderpeople, CC BY 4.0
import * as THREE from 'three';
import { clone } from './kirjasto/utils/SkeletonUtils.js';
import { GLTFLoader } from './kirjasto/GLTFLoader.js';
import { DRACOLoader } from './kirjasto/DRACOLoader.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const akselista = (a, k) => Q().setFromAxisAngle(a, k), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
// kierto joka vie lepokehyksen (suunta a, sivu b) kohdekehykseen (suunta c, sivu d)
function kehys(a, b, c, d) { const p = (u, w, M) => { const s = w.clone().addScaledVector(u, -w.dot(u)).normalize(); return M.makeBasis(u, s, u.clone().cross(s)); }; p(a, b, M1); p(c.clone().normalize(), d, M2); return Q().setFromRotationMatrix(M2.multiply(M1.transpose())); }
function luuranko(juuri) {
  const L = {}; let sk; juuri.traverse(o => { if (o.isSkinnedMesh) sk = o; });
  sk.skeleton.bones.forEach((b, i) => { const m = b.name.match(/walking_(.+)_\d+$/); if (!m) return; const w = sk.skeleton.boneInverses[i].clone().invert(), p = V(), q = Q(), s = V(); w.decompose(p, q, s); L[m[1]] = { b, p, q }; });
  for (const n in L) { const e = Object.values(L).find(o => o.b === L[n].b.parent); L[n].v = e; L[n].vq = (e ? e.q : Q()).clone().invert(); }
  return { L, sk };
}
class Asento { // kierrot lepoasennosta mallin omissa akseleissa: x vasemmalle, y ylös, z eteen
  constructor(L) { this.L = L; this.d = {}; }
  aseta(n, d) { this.d[n] = d; return this; }
  D(n) { let o = this.L[n], q = Q(); const k = []; while (o) { k.unshift(o); o = o.v; } for (const o of k) { const d = this.d[o.n]; if (d) q.multiply(d); } return q; }
  paikka(n) { const k = []; let o = this.L[n]; while (o) { k.unshift(o); o = o.v; } const p = k[0].p.clone(), q = Q(); for (let i = 1; i < k.length; i++) { const d = this.d[k[i - 1].n]; if (d) q.multiply(d); p.add(k[i].p.clone().sub(k[i - 1].p).applyQuaternion(q)); } return p; }
  kokonais(n, D) { const v = this.L[n].v; return this.aseta(n, (v ? this.D(v.n) : Q()).invert().multiply(D)); }
  raaja(a, b, c, T, napa) { // kahden luun IK: a lonkka/olka, b polvi/kyynärpää, c nilkka/ranne
    const L = this.L, l1 = L[a].p.distanceTo(L[b].p), l2 = L[b].p.distanceTo(L[c].p), S = this.paikka(a), u = T.clone().sub(S), e = Math.min(u.length(), (l1 + l2) * .998); u.normalize();
    const h = (l1 * l1 - l2 * l2 + e * e) / (2 * e), r = Math.sqrt(Math.max(0, l1 * l1 - h * h)), pn = napa.clone().addScaledVector(u, -napa.dot(u)).normalize(), E = S.clone().addScaledVector(u, h).addScaledVector(pn, r), W = S.clone().addScaledVector(u, e);
    const r1 = L[b].p.clone().sub(L[a].p).normalize(), r2 = L[c].p.clone().sub(L[b].p).normalize(), sar0 = a[0] === 'u' && a[5] === 'a' ? (r1.x > 0 ? V(0, -1, 0) : V(0, 1, 0)) : X, d1 = E.clone().sub(S), d2 = W.sub(E), sar = d1.clone().cross(d2).normalize();
    this.kokonais(a, kehys(r1, sar0, d1, sar)); this.kokonais(b, kehys(r2, sar0, d2, sar));
  }
  kasi(p, F, N, koukku, peukalo) { // F sormien suunta, N kämmenen suunta
    const l = p === 'l' ? 1 : -1; this.kokonais('hand_' + p, kehys(V(l, 0, 0), V(0, -1, 0), F, N));
    const k = this.d['hand_' + p], n = Math.hypot(k.w, k.x) || 1; this.aseta('lowerarm_twist_' + p, Q().slerp(new THREE.Quaternion(k.x / n, 0, 0, k.w / n), .55));
    ['index', 'middle', 'ring', 'pinky'].forEach((s, j) => koukku.forEach((a, i) => this.aseta(`${s}_0${i + 1}_${p}`, akselista(Z, -l * (a + j * .04)))));
    peukalo.forEach(([a, k], i) => this.aseta(`thumb_0${i + 1}_${p}`, akselista(a.clone().multiply(V(1, l, l)), k)));
  }
  luille(paino = 1) { for (const n in this.L) { const o = this.L[n], q = o.vq.clone(); if (this.d[n]) q.multiply(this.d[n]); q.multiply(o.q); if (paino >= 1) o.b.quaternion.copy(q); else o.b.quaternion.slerp(q, paino); } }
}
export async function lataaKuski(auto) {
  const d = new DRACOLoader().setDecoderPath('./kirjasto/draco/'), g = await new GLTFLoader().setDRACOLoader(d).loadAsync('./mallit/kuski.glb'); d.dispose();
  const tee = juuri => { const r = luuranko(juuri); for (const n in r.L) r.L[n].n = n; juuri.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; o.material.metalness = 0; o.material.roughness = .8; o.material.envMapIntensity = .8; } }); juuri.scale.setScalar(.01); return r; };
  // ---- istuva kuski
  const istuja = clone(g.scene), I = tee(istuja), ist = new THREE.Group(), LAN = V(-.3625, .425, .13); ist.add(istuja); ist.rotation.y = Math.PI; ist.position.set(LAN.x, LAN.y - I.L.hip.p.y / 100, LAN.z); auto.kori.add(ist);
  const malliin = v => v.sub(ist.position).multiply(V(-100, 100, -100)), suunta = v => v.multiply(V(-1, 1, -1)), tuki = auto.rattiTuki; tuki.updateMatrix(); const SAADE = .169;
  const A = new Asento(I.L); let ohj = 0;
  function istu(kulma) {
    A.d = {}; A.aseta('hip', akselista(X, -.16)).aseta('spine_01', akselista(X, -.10)).aseta('spine_03', akselista(X, .06)).aseta('neck', akselista(X, .10)).aseta('head', akselista(X, .08));
    const k = Math.max(-1.25, Math.min(1.25, kulma)); // tästä yli kehä liukuu käsien läpi
    for (const [p, a0, s] of [['l', Math.PI - .16, 1], ['r', .16, -1]]) {
      const a = a0 + k, R = V(Math.cos(a), Math.sin(a), 0), N = R.clone().negate(), F = V(0, 0, -1).addScaledVector(R, -.30).addScaledVector(V(-Math.sin(a), Math.cos(a), 0), s * -.12).normalize(); // sormet ratin taakse
      N.addScaledVector(F, -N.dot(F)).normalize(); const W = R.clone().multiplyScalar(SAADE).addScaledVector(N, -.034).addScaledVector(F, -.088);
      const T = malliin(W.applyMatrix4(tuki.matrix)), Fm = suunta(F.applyQuaternion(tuki.quaternion)), Nm = suunta(N.applyQuaternion(tuki.quaternion));
      A.raaja('upperarm_' + p, 'lowerarm_' + p, 'hand_' + p, T, V(s * .55, -1, -.15)); A.kasi(p, Fm, Nm, [.75, 1.15, .7], [[V(0, -.6, -.8), 1.0], [V(0, .2, -.98), .35], [V(0, .2, -.98), .3]]);
      const jalka = malliin(p === 'l' ? V(-.47, .30, -.50) : V(-.27, .30, -.53)); A.raaja('upperleg_' + p, 'lowerleg_' + p, 'foot_' + p, jalka, V(s * .12, 1, .3)); A.kokonais('foot_' + p, akselista(X, -.65));
    }
    A.luille();
  }
  istu(0);
  istuja.traverse(o => { o.castShadow = false; }); // istujan varjo jää auton varjoon
  // ---- kävelevä
  const kavelija = clone(g.scene), Kv = tee(kavelija), ulko = new THREE.Group(); ulko.add(kavelija); ulko.visible = false;
  const mix = new THREE.AnimationMixer(kavelija), leike = mix.clipAction(g.animations[0]); leike.play(); const S = new Asento(Kv.L);
  for (const [p, s] of [['l', 1], ['r', -1]]) { S.aseta('shoulder_' + p, akselista(Z, -s * .22)); S.raaja('upperarm_' + p, 'lowerarm_' + p, 'hand_' + p, S.paikka('upperarm_' + p).add(V(s * 7, -51, 5)), V(s * .3, 0, -1)); S.kasi(p, V(0, -1, .12).normalize(), V(-s, 0, 0), [.25, .3, .2], [[V(0, 0, -1), .2]]); S.kokonais('foot_' + p, Q()); }
  let lepo = 1; const tila = { x: 0, z: 0, y: 0, suunta: 0, v: 0 };
  return { istuja: ist, ulko, tila, luut: I.L,
    paa(nakyy) { const b = I.L.head.b; b.scale.setScalar(nakyy ? 1 : .001); }, // omasta silmästä katsottaessa pää ei ole tiellä
    ohjaa(kulma) { if (Math.abs(kulma - ohj) > .002) istu(ohj = kulma); },
    ulos(x, z, s) { Object.assign(tila, { x, z, suunta: s, v: 0 }); ist.visible = false; ulko.visible = true; lepo = 1; }, sisaan() { ist.visible = true; ulko.visible = false; },
    nayta(n) { ulko.visible = n; },
    kavele(eteen, kaanto, juoksu, dt, este) { // kaanto yli 1 = kääntyy nopeammin kohti kameran suuntaa
      // tila-askel: este(x, z) palauttaa korjatun paikan
      const tav = eteen > 0 ? (juoksu ? 3.2 : 1.45) : eteen < 0 ? -.9 : 0; tila.v += Math.max(-dt * 7, Math.min(dt * 7, tav - tila.v)); tila.suunta += kaanto * dt * 2.5;
      const p = este(tila.x - Math.sin(tila.suunta) * tila.v * dt, tila.z - Math.cos(tila.suunta) * tila.v * dt); tila.x = p.x; tila.z = p.z; tila.y = p.y || 0;
    },
    paivita(dt) { ulko.position.set(tila.x, tila.y, tila.z); ulko.rotation.y = tila.suunta + Math.PI; const l = 1 - Math.min(1, Math.abs(tila.v) / .7); lepo += (l - lepo) * Math.min(1, dt * 9); mix.update(dt * tila.v / 1.32); if (lepo > .01) S.luille(lepo); } };
}
