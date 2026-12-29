// Reitin loppupään sorapiha tien ja radan varrella: kioski, puusto, pensasrivi ja roskakatos. Mitat MML:n ortokuvasta.
const siemen = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const E1 = [.914, -.406], E2 = [.406, .914], O = [-348.6, -1516.4], T = (p, q) => [O[0] + E1[0] * p + E2[0] * q, O[1] + E1[1] * p + E2[1] * q], KU = Math.atan2(E1[1], E1[0]);   // kioski: p itään, q etelään (luukun puoli)
const P = 4.8, Q0 = -2.6, Q1 = 2.5, Q2 = 6.1;
const suorak = (F, a0, a1, b0, b1) => [F(a0, b0), F(a1, b0), F(a1, b1), F(a0, b1)];
const KATOS = [-370.6, -1496.6], KD = .5, K_ = (a, b) => [KATOS[0] + Math.cos(KD) * a - Math.sin(KD) * b, KATOS[1] - Math.sin(KD) * a * -1 + Math.cos(KD) * b];
const PENKIT = [[-338.6, -1508.2, .3], [-341.5, -1502.6, -.5]], KYLTTI = [-354.6, -1549.6];
export const puut = (() => {
  const R = siemen(4711), o = [], lisaa = (laji, x, z, korkeus) => o.push({ laji, x, z, korkeus, kierto: R() * 6.28 });
  for (const [l, x, z, h] of [['vaahtera', -367.5, -1524.5, 13], ['koivu', -371.5, -1521.5, 15], ['tammi', -365.6, -1514.6, 11], ['vaahtera', -370, -1508, 12], ['koivu', -367.8, -1501.5, 14], ['vaahtera', -351, -1524.8, 9], ['pihlaja', -347.2, -1526.2, 6.5], ['koivu', -361.5, -1484.6, 13], ['vaahtera', -353.5, -1482.8, 11], ['tammi', -345.8, -1482.2, 10], ['koivu', -337.5, -1486.2, 13], ['vaahtera', -330, -1490.4, 9], ['pihlaja', -323.5, -1493.6, 7], ['koivu', -365.5, -1491, 12]]) lisaa(l, x, z, h);
  const vali = (a, b, n, lajit, h0, h1, haja) => { for (let i = 0; i < n; i++) { const t = (i + R() * .7) / n; lisaa(lajit[R() * lajit.length | 0], a[0] + (b[0] - a[0]) * t + (R() - .5) * haja, a[1] + (b[1] - a[1]) * t + (R() - .5) * haja, h0 + (h1 - h0) * R()); } };
  vali([-355.2, -1548], [-337, -1530], 17, ['pensas', 'tiheikko', 'pensas'], 1.3, 2.6, 2.2); vali([-335, -1527], [-317.5, -1502], 18, ['pensas', 'tiheikko', 'taimi'], 1.4, 3, 2.6); vali([-383, -1536], [-376, -1542], 4, ['pensas'], .9, 1.5, 3); vali([-377.5, -1507], [-366, -1485], 7, ['tiheikko', 'pensas'], 1.4, 2.8, 2);
  // tiheä metsikkö Raturinkujan länsipuolella ja liittymän pohjoispuolella
  const alue = (m, n, lajit, h0, h1) => { const p = []; for (let k = 0; k < n * 40 && p.length < n; k++) { const u = R(), v = R(), x = (m[0][0] * (1 - u) + m[1][0] * u) * (1 - v) + (m[3][0] * (1 - u) + m[2][0] * u) * v, z = (m[0][1] * (1 - u) + m[1][1] * u) * (1 - v) + (m[3][1] * (1 - u) + m[2][1] * u) * v; if (p.every(q => Math.hypot(q[0] - x, q[1] - z) > 3.1)) { p.push([x, z]); lisaa(lajit[R() * lajit.length | 0], x, z, h0 + (h1 - h0) * R()); } } };
  alue([[-409, -1548], [-399, -1524], [-425, -1512], [-437, -1540]], 44, ['koivu', 'koivu', 'kuusi', 'vaahtera', 'kuusi', 'manty'], 10, 18); alue([[-398, -1516], [-391.5, -1500], [-405, -1501], [-420, -1512]], 14, ['koivu', 'vaahtera', 'tiheikko'], 6, 14);
  alue([[-367.5, -1567], [-376, -1556.5], [-399.5, -1545], [-404, -1564]], 26, ['koivu', 'vaahtera', 'koivu', 'kuusi', 'pihlaja', 'tiheikko'], 5, 14); return o;
})();
export const pylvaat = [...puut.filter(p => p.laji !== 'pensas' && p.laji !== 'tiheikko').map(p => ({ x: p.x, z: p.z, r: Math.min(.32, .015 * p.korkeus + .06) })), ...[-1, 1].map(o => ({ x: KYLTTI[0] + o * .8, z: KYLTTI[1] + o * .75, r: .06 }))];
export const esteet = [{ laji: 'kioski', korkeus: 2.9, monikulmio: suorak(T, -P, P, Q0, Q1) }, ...[-P + .3, 0, P - .3].map(p => ({ laji: 'tolppa', korkeus: 2.5, monikulmio: suorak(T, p - .06, p + .06, Q2 - .5, Q2 - .38) })), { laji: 'katos', korkeus: 2, monikulmio: suorak(K_, -1.9, 1.9, -1.2, 1.2) }, ...PENKIT.map(([x, z, k]) => ({ laji: 'poyta', korkeus: .75, monikulmio: suorak((a, b) => [x + Math.cos(k) * a - Math.sin(k) * b, z + Math.sin(k) * a + Math.cos(k) * b], -.9, .9, -.75, .75) }))];

// pysähtymiskohta reitin päässä ja poliisiauto 8,5 m sen takana samalla ajolinjalla
export function pysaytys(R, pituus) {
  const kohta = s => { let i = 1; while (i < R.length - 1 && R[i].s < s) i++; const a = R[i - 1], b = R[i], t = (s - a.s) / (b.s - a.s || 1); return [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]; }, py = v => Math.round(v * 1000) / 1000;
  const paikka = s => { const p = kohta(s), a = kohta(s - 1.4), b = kohta(Math.min(s + 1.4, pituus)); return { x: py(p[0]), z: py(p[1]), suunta: py(Math.atan2(a[0] - b[0], a[1] - b[1])) }; };
  return { ...paikka(pituus), matka: pituus, poliisi: paikka(pituus - 8.5) };
}

export function rakenna(g, h, { vh, K, maa, kyltit }) {
  const VAL = vh(0xd9d6cb), RUSKEA = vh(0x54382a), KATE = vh(0x3b3d44), VAALEA = vh(0xb9beb9), PUU = vh(0x6d5a48), BET = vh(0x85827c), LASI = vh(0x14181b), PUN = vh(0x7d2620);
  { const f = Math.max(maa(...T(-P, Q0)), maa(...T(P, Q0)), maa(...T(P, Q1)), maa(...T(-P, Q1))) + .06, V = (p, q, y) => { const a = T(p, q); return [a[0], f + y, a[1]]; }, kr = q => 3.05 - (q - Q0) * .085;
    const sei = (k, p0, q0, p1, q1, y0, y1, y2, v, laji = 0) => { const l = Math.hypot(p1 - p0, q1 - q0); k.nelio(V(p0, q0, y0), V(p1, q1, y0), V(p1, q1, y2), V(p0, q0, y1), v, laji, [0, y0, l, y0, l, y2, 0, y1]); };
    for (const [a, b, c, d] of [[-P, Q0, P, Q0], [P, Q0, P, Q1], [P, Q1, -P, Q1], [-P, Q1, -P, Q0]]) { sei(g, a, b, c, d, -.4, .14, .14, BET); sei(g, a, b, c, d, .14, .95, .95, PUN, K.pysty); sei(g, a, b, c, d, .95, kr(b), kr(d), VAL, K.pysty); }
    for (const p of [-P, P]) for (const q of [Q0, Q1]) h.laatikko(...T(p, q), f + .1, f + kr(q), .14, .14, KU, RUSKEA);
    // luukut, ovi ja ikkunat etelässä sekä itäpäädyssä
    const aukko = (p, w, y0, y1) => { sei(h, p - .08, Q1 + .03, p + w + .08, Q1 + .03, y0 - .08, y1 + .08, y1 + .08, RUSKEA); sei(h, p, Q1 + .05, p + w, Q1 + .05, y0, y1, y1, LASI, K.metalli); }; aukko(-1.6, 1.5, 1.05, 2.05); aukko(.3, 1.5, 1.05, 2.05); aukko(-4.2, 1.5, 1.05, 2.05); h.laatikko(...T(.1, Q1 + .2), f + .96, f + 1.01, 3.8, .4, KU, VAALEA, K.metalli); sei(h, 2.9, Q1 + .04, 3.85, Q1 + .04, .1, 2.12, 2.12, RUSKEA); sei(h, 2.98, Q1 + .06, 3.77, Q1 + .06, .14, 2.05, 2.05, VAALEA, K.pysty);
    sei(h, P + .04, -1.6, P + .04, .4, 1.02, 2.1, 2.1, RUSKEA); sei(h, P + .06, -1.5, P + .06, .3, 1.1, 2.02, 2.02, LASI, K.metalli); sei(h, -2, Q0 - .04, -1.1, Q0 - .04, .1, 2.12, 2.12, RUSKEA);
    // loiva tumma katto ja vaaleampi poimulevykatos luukkujen edessä
    const lape = (p, q0, q1, y0, y1, v, laji, d) => { g.nelio(V(-p, q0, y0), V(p, q0, y0), V(p, q1, y1), V(-p, q1, y1), v, laji, [0, 0, 2 * p, 0, 2 * p, q1 - q0, 0, q1 - q0]); g.nelio(V(-p, q0, y0 - d), V(p, q0, y0 - d), V(p, q1, y1 - d), V(-p, q1, y1 - d), PUU, 0); for (const s of [-p, p]) g.nelio(V(s, q0, y0 - d), V(s, q1, y1 - d), V(s, q1, y1), V(s, q0, y0), RUSKEA, 0); for (const [q, y] of [[q0, y0], [q1, y1]]) g.nelio(V(-p, q, y - d), V(p, q, y - d), V(p, q, y), V(-p, q, y), RUSKEA, 0); };
    lape(P + .35, Q0 - .4, Q1 + .35, 3.2, 2.76, KATE, K.huopa, .2); lape(P + .1, Q1 + .1, Q2, 2.72, 2.45, VAALEA, K.poimu, .1); for (const p of [-P + .3, 0, P - .3]) g.laatikko(...T(p, Q2 - .44), f - .5, f + 2.38, .11, .11, KU, RUSKEA); g.laatikko(...T(0, Q1 + 1.7), f - .5, f - .02, 9.6, 3.5, KU, BET); g.laatikko(...T(2, -.6), f + 2.9, f + 3.6, .5, .5, KU, VAALEA, K.metalli);
    const n = [E2[0], E2[1]]; kyltit.push({ a: V(-1.7, Q2 + .03, 2.42), b: V(1.7, Q2 + .03, 2.42), h: .55, nx: n[0], nz: n[1], kk: 6 }, { a: V(1.9, Q0 - .43, 3.0), b: V(-1.9, Q0 - .43, 3.0), h: .6, nx: -n[0], nz: -n[1], kk: 6 }); }
  // tienvarsikyltti kahden tolpan varassa, luettavissa molemmista ajosuunnista
  { const [x, z] = KYLTTI, y = maa(x, z), u = [.73, .684]; for (const o of [-.8, .8]) g.laatikko(x + u[0] * o, z + u[1] * o, y - .3, y + 2.9, .08, .08, .75, VAALEA, K.metalli); const Z = (o, q, d) => [x + u[0] * o + u[1] * d, y + q, z + u[1] * o - u[0] * d]; kyltit.push({ a: Z(-1.2, 2.1, -.06), b: Z(1.2, 2.1, -.06), h: .62, nx: -u[1], nz: u[0], kk: 6 }, { a: Z(1.2, 2.1, .06), b: Z(-1.2, 2.1, .06), h: .62, nx: u[1], nz: -u[0], kk: 6 }); }
  // roskakatos: kolme laudoitettua seinää, kaksi astiaa
  { const y = maa(...KATOS), V = (a, b, q) => { const p = K_(a, b); return [p[0], y + q, p[1]]; }, s = (a, b, c, d) => g.nelio(V(a, b, -.2), V(c, d, -.2), V(c, d, 1.9), V(a, b, 1.9), PUU, K.pysty, [0, 0, 3, 0, 3, 2, 0, 2]); s(-1.9, -1.2, 1.9, -1.2); s(-1.9, -1.2, -1.9, 1.2); s(1.9, -1.2, 1.9, 1.2); for (const q of [2.05, 2.12]) g.nelio(V(-2.2, -1.5, q), V(2.2, -1.5, q), V(2.2, 1.5, q + .3), V(-2.2, 1.5, q + .3), KATE, K.huopa, [0, 0, 4, 0, 4, 3, 0, 3]); for (const a of [-1.85, 1.85]) g.laatikko(...K_(a, 1.15), y - .2, y + 2.33, .1, .1, KD, PUU); for (const a of [-.8, .7]) g.laatikko(...K_(a, -.3), y, y + 1.15, 1.1, .8, KD, vh(0x2d4436)); }
  // pöydät penkkeineen
  for (const [x, z, k] of PENKIT) { const y = maa(x, z), V = (a, b) => [x + Math.cos(k) * a - Math.sin(k) * b, z + Math.sin(k) * a + Math.cos(k) * b]; g.laatikko(x, z, y + .68, y + .74, 1.8, .75, k, PUU, K.vaaka); for (const b of [-.62, .62]) g.laatikko(...V(0, b), y + .4, y + .45, 1.8, .26, k, PUU, K.vaaka); for (const a of [-.65, .65]) { h.laatikko(...V(a, 0), y - .05, y + .68, .08, .55, k, PUU); h.laatikko(...V(a, 0), y + .33, y + .4, .06, 1.4, k, PUU); } }
}
