// Kuski: istuu autossa kädet ratissa (kädet seuraavat rattia), nousee ulos ja kävelee. Malli: Renderpeople, CC BY 4.0
import * as THREE from 'three';
import { clone } from './kirjasto/utils/SkeletonUtils.js';
import { GLTFLoader } from './kirjasto/GLTFLoader.js';
import { DRACOLoader } from './kirjasto/DRACOLoader.js';
import { uusiLiike, liiku } from './liike.js';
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
  // ---- kävelevä; poliisi on toinen samanlainen omissa vaatteissaan
  function teeKavelija() {
  const kavelija = clone(g.scene), Kv = tee(kavelija), ulko = new THREE.Group(); ulko.add(kavelija); ulko.visible = false;
  const mix = new THREE.AnimationMixer(kavelija), leike = mix.clipAction(g.animations[0]); leike.play(); const S = new Asento(Kv.L);
  for (const [p, s] of [['l', 1], ['r', -1]]) { S.aseta('shoulder_' + p, akselista(Z, -s * .22)); S.raaja('upperarm_' + p, 'lowerarm_' + p, 'hand_' + p, S.paikka('upperarm_' + p).add(V(s * 7, -51, 5)), V(s * .3, 0, -1)); S.kasi(p, V(0, -1, .12).normalize(), V(-s, 0, 0), [.25, .3, .2], [[V(0, 0, -1), .2]]); S.kokonais('foot_' + p, Q()); }
  const H = new Asento(Kv.L); // hyppyasento: polvet koukussa, kädet irti kyljistä
  for (const [p, s] of [['l', 1], ['r', -1]]) { H.raaja('upperleg_' + p, 'lowerleg_' + p, 'foot_' + p, H.paikka('foot_' + p).add(V(0, p === 'l' ? 26 : 14, p === 'l' ? 14 : -20)), V(0, 0, 1)); H.aseta('shoulder_' + p, akselista(Z, -s * .15)); H.raaja('upperarm_' + p, 'lowerarm_' + p, 'hand_' + p, H.paikka('upperarm_' + p).add(V(s * 22, -34, p === 'l' ? -8 : 20)), V(s * .5, -.2, -1)); }
  let lepo = 1, ilma = 0; const tila = uusiLiike();
  // jättikäsi: oikea käsi venyy pisteeseen o.ranne ja koura kasvaa o.koko-kertaiseksi. o.w = 0 riippuu kyljellä, 1 kurkottaa. null palauttaa ennalleen
  const J = new Asento(Kv.L), KL = Object.keys(Kv.L).filter(n => /^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb).*_r$/.test(n)), LUU = n => Kv.L[n].b, MW = new THREE.Matrix4(), ku = [V(), V(), V()]; let jattina = false;
  function jatti(o) {
    const ola = LUU('upperarm_r'), ran = LUU('hand_r'); if (!o) { if (jattina) { jattina = false; ola.scale.set(1, 1, 1); ran.matrixAutoUpdate = true; ran.updateMatrix(); } return; } jattina = true;
    const kaanna = ulko.quaternion.clone().invert(), T = o.ranne.clone().sub(ulko.position).applyQuaternion(kaanna).multiplyScalar(100), Fm = o.sormet.clone().applyQuaternion(kaanna), Nm = o.kammen.clone().applyQuaternion(kaanna), L = Kv.L;
    J.d = { ...S.d }; const u = T.clone().sub(J.paikka('upperarm_r')), pituus = L.upperarm_r.p.distanceTo(L.lowerarm_r.p) + L.lowerarm_r.p.distanceTo(L.hand_r.p), veny = u.length() / pituus; u.normalize(); const nap = V(-.4, -1, -.2), sar = nap.addScaledVector(u, -nap.dot(u)).normalize().cross(u).normalize(), r1 = L.lowerarm_r.p.clone().sub(L.upperarm_r.p).normalize(), r2 = L.hand_r.p.clone().sub(L.lowerarm_r.p).normalize(), sar0 = V(0, 1, 0);
    J.kokonais('upperarm_r', kehys(r1, sar0, u, sar)); J.kokonais('lowerarm_r', kehys(r2, sar0, u, sar)); J.kasi('r', Fm, Nm, [.12, .1, .08], [[V(0, 0, -1), .1]]);
    for (const n of KL) { const l = L[n], q = l.vq.clone(); if (J.d[n]) q.multiply(J.d[n]); l.b.quaternion.slerp(q.multiply(l.q), o.w); }
    const ak = LUU('lowerarm_r').position, pit = 1 + (veny - 1) * o.w, pak = 1 + (o.koko - 1) * .42, m = Math.max(Math.abs(ak.x), Math.abs(ak.y), Math.abs(ak.z)); ola.scale.set(Math.abs(ak.x) === m ? pit : pak, Math.abs(ak.y) === m ? pit : pak, Math.abs(ak.z) === m ? pit : pak);
    // koura ei peri käsivarren venytystä: sen paikka tulee ranteesta, kierto luista ja koko suoraan
    ran.matrixAutoUpdate = true; ulko.updateMatrixWorld(true); const isa = ran.parent, p = V().setFromMatrixPosition(ran.matrixWorld); isa.matrixWorld.extractBasis(...ku); ku[0].normalize(); ku[1].addScaledVector(ku[0], -ku[1].dot(ku[0])).normalize(); ku[2].crossVectors(ku[0], ku[1]);
    const q = Q().setFromRotationMatrix(MW.makeBasis(...ku)).multiply(ran.quaternion), k = .01 * o.koko; ran.matrixAutoUpdate = false; ran.matrix.compose(p, q, V(k, k, k)).premultiply(MW.copy(isa.matrixWorld).invert()); ran.updateMatrixWorld(true);
  }
  return { ulko, tila, jatti, nollaa() { lepo = 1; },
    // esine päähän, mitat mallin omissa akseleissa senttimetreinä: x vasemmalle, y ylös, z eteen
    paahan(o, y, z) { const h = Kv.L.head, k = h.q.clone().invert(); o.position.set(0, y, z).applyQuaternion(k); o.quaternion.copy(k); h.b.add(o); },
    paivita(dt) { ulko.position.set(tila.x, tila.y, tila.z); ulko.rotation.y = tila.suunta + Math.PI; const l = 1 - Math.min(1, Math.abs(tila.v) / .7); lepo += (l - lepo) * Math.min(1, dt * 9); const n = Math.abs(tila.v); mix.update(dt * Math.sign(tila.v) * Math.min(3, n < 1.6 ? n / 1.32 : 1.21 + (n - 1.6) * .42) * (tila.ilmassa ? .15 : 1)); if (lepo > .01) S.luille(lepo); ilma += ((tila.ilmassa ? 1 : 0) - ilma) * Math.min(1, dt * 11); if (ilma > .01) H.luille(Math.min(.97, ilma)); } }; }
  const oma = teeKavelija(), { ulko, tila } = oma;
  return { istuja: ist, ulko, tila, luut: I.L, teeKavelija,
    paa(nakyy) { const b = I.L.head.b; b.scale.setScalar(nakyy ? 1 : .001); }, // omasta silmästä katsottaessa pää ei ole tiellä
    ohjaa(kulma) { if (Math.abs(kulma - ohj) > .002) istu(ohj = kulma); },
    ulos(x, z, s) { Object.assign(tila, { x, z, suunta: s, v: 0, ix: 0, iz: 0, nousuV: 0, ilmassa: false, asetu: true }); ist.visible = false; ulko.visible = true; oma.nollaa(); }, sisaan() { ist.visible = true; ulko.visible = false; },
    nayta(n) { ulko.visible = n; },
    // kaanto yli 1 = kääntyy nopeammin kohti kameran suuntaa; este(x, z) palauttaa korjatun paikan
    kavele(eteen, kaanto, juoksu, dt, este, hyppy = false, toive) { liiku(tila, { eteen, kaanto, juoksu, hyppy, toive }, dt, este); },
    paivita: oma.paivita, jatti: oma.jatti };
}
