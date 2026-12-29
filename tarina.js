// Tarinan kulku ilman kuvaa ja ääntä, testattavissa Nodessa (testit/tarina.mjs). Piirto: tarina_kuva.js, repliikit: tarina_teksti.js
// vaihe: soi -> puhelu -> kamat -> katos -> ajo -> perassa -> pysaytys -> juna -> loppu, tai vapaa (ei tarinaa)
import { teeTormays } from './tormays.js'; import { NIMET, PUHELU, VIESTIT, TOLPPA, KAUPPA, TAULU, LINNEA, PILLIT, JUNA, JUNA_SANAT, pysaytys } from './tarina_teksti.js'; import { PUHEET } from './puheet.js';
import { tolppa } from './jokela_piha.js';
const ero = a => Math.atan2(Math.sin(a), Math.cos(a)), raja = (x, a, b) => Math.max(a, Math.min(b, x));
export const KEITTIO = { x: 2.25, z: 4.75, suunta: 0 }, TAVARAT = { purkki: { x: .42, z: 5.55, nimi: 'purkki' }, kassi: { x: 2.3, z: 3.38, nimi: 'salikassi' } };
export const KAISTA = 2, SUORA = [1120, 2185], YLI = 20; // Jokelantien osuus reitillä metreinä; ylitys km/h, josta poliisi lähtee perään
export const TAULUT = { x: 5.45, z: 0 }; // kodin taulut, seinä z = 0
export function teeTarina({ taulupuhe = false, rata, tapahtuma = () => {} }) {
  const R = rata.reitti || [], y = (x, z, v = 0) => rata.korkeus ? rata.korkeus(x, z, v + .5) : 0;
  const kohta = (s, sivu = 0) => { let a = 1, b = R.length - 1; while (a < b) { const m = (a + b) >> 1; if (R[m].s < s) a = m + 1; else b = m; } const p = R[a - 1], q = R[a], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, t = raja((s - p.s) / (q.s - p.s || 1), 0, 1), dx = (q.x - p.x) / l, dz = (q.z - p.z) / l; return { x: p.x + (q.x - p.x) * t - dz * sivu, z: p.z + (q.z - p.z) * t + dx * sivu, suunta: Math.atan2(-dx, -dz) }; };
  // risteykset, joista reitti kääntyy: [matka, suunta] (1 = vasemmalle)
  const kaannokset = []; { for (let s = 30; s < rata.pituus - 6; s += 4) { const d = ero(kohta(Math.min(rata.pituus, s + 14)).suunta - kohta(s - 14).suunta); if (Math.abs(d) > .8) { const e = kaannokset.at(-1); if (e && s - e.s < 30) { if (Math.abs(d) > Math.abs(e.d)) { e.s = s; e.d = d; } } else kaannokset.push({ s, d }); } } }
  let vaihe = 'vapaa', aika = 0, myohassa = 8, mukana = {}, jono = [], rivi = null, riviAika = 0, sen = null, valinta = null, viestit = [], viesti = null, huom = null, pisin = 0, yliAika = 0, seis = 0, tulos = null, mitattu = null, jalki = [], jalkiN = 0, vihje = '', nuoli = null, kolari = false, nappi = '', vAika = 0, paikka = null, laskuri = 0, mutina = null, tolpalla = false, kaupalla = false, taululla = false, linnealla = false, huuto = 0, tahti = 1, parkkiin = null, hidastaa = false, rajoittaa = false, tielle = null, kohtaus = null, tormays = null;
  const p = { nakyy: false, tila: 'poissa', x: 0, y: 0, z: 0, suunta: 0, v: 0, ohjaus: 0, pyora: 0, s: 0, pillit: false, nousu: 0, ohi: false, vali: 0 }, up = { nakyy: false, x: 0, y: 0, z: 0, suunta: 0, v: 0, polku: [], perilla: false };
  const siirry = v => { vaihe = v; vAika = 0; tapahtuma('vaihe', v); };
  const sano = t => { huom = { t, a: 3 }; };
  function puhu(L, valmis) { jono = [...L]; sen = valmis; seuraava(); }
  function seuraava() { rivi = null; if (!jono.length) { const f = sen; sen = null; f?.(); return; } const o = jono.shift(); if (o.valinnat) valinta = o.valinnat; else { rivi = { nimi: NIMET[o.k], puhuja: o.k, teksti: o.t }; riviAika = kesto(o.k, o.t); tapahtuma('puhe', o.k + '|' + o.t); } }
  const kesto = (k, t) => { const a = PUHEET[k + '|' + t]?.[1]; return a ? Math.max(1.3, a + .45) : 1.3 + t.length * .055; };
  const poliisiPois = () => { Object.assign(p, { nakyy: false, tila: 'poissa', v: 0, ohjaus: 0, pillit: false, ohi: false }); Object.assign(up, { nakyy: false, perilla: false, polku: [], v: 0 }); jalki = []; jalkiN = 0; paikka = tielle = parkkiin = null; hidastaa = rajoittaa = false; yliAika = seis = 0; };
  const tyhjaa = () => { tapahtuma('puhe', null); mutina = null; tahti = 1; huuto = 0; jono = []; rivi = valinta = sen = viesti = huom = nuoli = null; vihje = nappi = ''; kohtaus = null; };
  function aloita() { tyhjaa(); poliisiPois(); aika = 0; myohassa = 8; mukana = {}; viestit = VIESTIT.map(v => [...v]); pisin = 0; tulos = mitattu = null; kolari = false; siirry('soi'); }
  function vapaa() { tyhjaa(); poliisiPois(); tulos = mitattu = null;  siirry('vapaa'); }
  // auto takaisin katokseen kesken ajon: poliisi unohtuu, viestit jatkuvat siitä mihin jäätiin
  function autoAlkuun() { if (vaihe === 'ajo' || vaihe === 'perassa') { poliisiPois(); mitattu = null; pisin = 0; if (vaihe === 'perassa') siirry('ajo'); } }
  // ---- toimintonappi (F, puhelimessa sama nappi kuin autoon nouseminen)
  let lahella = null, junaLoppu = false; const toiminto = () => vaihe === 'juna' ? (vAika > 2 ? 'Ohita' : '') : rivi ? 'Jatka' : vaihe === 'soi' ? 'Vastaa' : vaihe === 'kamat' && lahella ? 'Ota ' + TAVARAT[lahella].nimi : '';
  function toimi() {
    if (vaihe === 'juna') { if (vAika > 2) junaLoppu = true; return true; } if (valinta) return true; if (rivi) { seuraava(); return true; }
    if (vaihe === 'soi') { tapahtuma('vastaa'); siirry('puhelu'); puhu(PUHELU, () => { tapahtuma('puhelu_loppui'); siirry('kamat'); }); return true; }
    if (vaihe === 'kamat' && lahella) { mukana[lahella] = true; tapahtuma('otettu', lahella); lahella = null; if (mukana.purkki && mukana.kassi) siirry('katos'); return true; }
    return vaihe === 'pysaytys' || vaihe === 'loppu' || vaihe === 'perassa';
  }
  function valitse(i) { if (!valinta?.[i]) return false; const [t, vastaus] = valinta[i]; valinta = null; jono.unshift({ k: 'mina', t }, ...vastaus); seuraava(); return true; }
  // ulko-ovi pysyy kiinni, kunnes kamat ovat mukana
  function kotieste(q) { if (!['soi', 'puhelu', 'kamat'].includes(vaihe) || q.x > .3) return q; if (!huom) sano(vaihe === 'soi' ? 'Puhelin soi. Vastaa ensin.' : vaihe === 'puhelu' ? 'Puhelu on kesken.' : mukana.purkki ? 'Salikassi puuttuu vielä.' : mukana.kassi ? 'Purkki puuttuu vielä.' : 'Purkki ja salikassi puuttuvat vielä.'); return { ...q, x: .3 }; }
  // ---- poliisiauto
  function aja(kx, kz, tahto, dt) { // ohjaa kohti pistettä kuin oikea auto: ei käänny paikallaan
    const dx = kx - p.x, dz = kz - p.z, l = Math.max(3, Math.hypot(dx, dz)), e = ero(Math.atan2(-dx, -dz) - p.suunta), kaar = Math.abs(e) > 1.57 ? Math.sign(e) / 5.2 : raja(2 * Math.sin(e) / l, -1 / 5.2, 1 / 5.2), v = Math.min(tahto, Math.sqrt(9 / Math.max(.003, Math.abs(kaar))));
    p.v += raja(v - p.v, -11 * dt, 6.5 * dt); if (p.v < .02) p.v = 0; p.ohjaus += raja(kaar * 2.7 - p.ohjaus, -2.2 * dt, 2.2 * dt); p.suunta = ero(p.suunta + kaar * p.v * dt); siirra(dt);
  }
  function siirra(dt) { p.x -= Math.sin(p.suunta) * p.v * dt; p.z -= Math.cos(p.suunta) * p.v * dt; p.pyora += p.v * dt / .33; maahan(dt); }
  function maahan(dt) { const s = Math.sin(p.suunta), c = Math.cos(p.suunta), a = y(p.x - s * 1.4, p.z - c * 1.4, p.y), b = y(p.x + s * 1.4, p.z + c * 1.4, p.y), k = dt ? 1 - Math.exp(-dt * 20) : 1; p.y += ((a + b) / 2 - p.y) * k; p.nousu += (Math.atan((a - b) / 2.8) - p.nousu) * k; }
  function vastaan(s) { Object.assign(p, { nakyy: true, tila: 'vastaan', s, v: 12.5, pillit: false, ohi: false, ohjaus: 0 }); const q = kohta(s, -KAISTA); p.x = q.x; p.z = q.z; p.suunta = ero(q.suunta + Math.PI); p.y = y(p.x, p.z); maahan(0); }
  function perassa(t, dt) { // seuraa pelaajan ajamaa jälkeä, joten pysyy aina tiellä missä pelaajakin
    let paras = jalkiN, pd = 1e9; for (let i = Math.max(0, jalkiN - 3); i < Math.min(jalki.length, jalkiN + 40); i++) { const d = Math.hypot(jalki[i].x - p.x, jalki[i].z - p.z); if (d < pd) { pd = d; paras = i; } } jalkiN = paras;
    const piha = !!paikka?.piha, seisoo = vaihe === 'pysaytys', vali = jalki.length - 1 - jalkiN, v = Math.hypot(t.vx, t.vy), i = Math.min(jalki.length - 1, jalkiN + Math.round(4 + p.v * .45)), q = jalki[i] || t; p.vali = vali;
    if (vali > 120 && pd < 8) { jalkiN = jalki.length - 95; const a = jalki[jalkiN], b = jalki[jalkiN + 2]; p.x = a.x; p.z = a.z; p.suunta = Math.atan2(a.x - b.x, a.z - b.z); p.v = Math.max(p.v, v); p.y = y(p.x, p.z, t.y); maahan(0); return; }
    // tiellä turvaväli kasvaa vauhdin mukaan, pihassa jäädään kauas ja annetaan pelaajan parkkeerata rauhassa
    const eteen = Math.hypot(t.x - p.x, t.z - p.z), k = vali - (seisoo ? 11 : piha ? 22 : 13 + v * .3), s = Math.sin(t.suunta), c = Math.cos(t.suunta), kohti = Math.hypot(t.x + (-s * t.vx - c * t.vy) * 1.3 - p.x, t.z + (-c * t.vx + s * t.vy) * 1.3 - p.z);
    aja(q.x, q.z, eteen < (seisoo ? 11 : piha ? 16 : 10) || kohti < 9 ? 0 : raja(v * raja(k / 4 + 1, 0, 1) + k * .55, 0, piha || seisoo ? 11 : Math.min(62, Math.sqrt(v * v + 14 * Math.max(0, eteen - 9)))), dt);
  }
  function osuma(t) { // poliisiauto on kiinteä: kolme ympyrää kumpaakin autoa kohti
    if (!p.nakyy || Math.hypot(t.x - p.x, t.z - p.z) > 5) return; const s = Math.sin(t.suunta), c = Math.cos(t.suunta), S = Math.sin(p.suunta), C = Math.cos(p.suunta);
    for (const a of [1.42, 0, -1.42]) for (const b of [1.42, 0, -1.42]) { const dx = t.x - s * a - p.x + S * b, dz = t.z - c * a - p.z + C * b, d = Math.hypot(dx, dz) || 1e-6, yli = 1.84 - d; if (yli <= 0) continue; const nx = dx / d, nz = dz / d; t.x += nx * yli; t.z += nz * yli;
      const ex = -s * t.vx - c * t.vy + S * p.v, ez = -c * t.vx + s * t.vy + C * p.v, n = ex * nx + ez * nz; if (n >= 0) continue; const j = -n * 1.1, ns = -(nx * s + nz * c), nv = -nx * c + nz * s; t.vx += j * ns; t.vy += j * nv; if (-n > 1) { const oma = (s * t.vx + c * t.vy) * nx + (c * t.vx - s * t.vy) * nz; if (oma > 1) { if (!kolari) sano('Osuit poliisiautoon.'); kolari = true; } tapahtuma('isku', -n); } p.v *= .6; }
  }
  // ---- pysäytyksessä poliisi ajaa aina pelaajan auton taakse: haetaan ajettava reitti esteiden välistä (eteen tai pakilla, kääntösäde 5,5 m)
  function taakse(t) {
    tormays ||= teeTormays(rata); const S = Math.sin(t.suunta), C = Math.cos(t.suunta), KU = Math.PI / 12, eteen = (x, z) => -(x - t.x) * S - (z - t.z) * C, vasen = (x, z) => -(x - t.x) * C + (z - t.z) * S, gx = t.x + S * 10, gz = t.z + C * 10;
    const vapaa_ = (x, z, a) => { const s = Math.sin(a), c = Math.cos(a); for (const k of [1.42, 0, -1.42]) { const u = x - s * k, w = z - c * k; if (tormays.osuma(u, w, 1.02)) return false; for (const j of [1.42, 0, -1.42]) if (Math.hypot(u - t.x + S * j, w - t.z + C * j) < 2.3) return false; } return true; };
    const hyva = o => { const e = eteen(o.x, o.z), v = Math.abs(vasen(o.x, o.z)), k = Math.abs(ero(o.a - t.suunta)); return e < -8.3 && e > -12.5 && v < .8 && k < .2 ? 2 : e < -7 && e > -17 && v < 3 && k < .7 ? 1 : 0; };
    const pino = [], lisaa = o => { let i = pino.push(o) - 1; while (i) { const j = (i - 1) >> 1; if (pino[j].f <= o.f) break; pino[i] = pino[j]; i = j; } pino[i] = o; }, ota = () => { const o = pino[0], q = pino.pop(); if (pino.length) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= pino.length) break; if (j + 1 < pino.length && pino[j + 1].f < pino[j].f) j++; if (pino[j].f >= q.f) break; pino[i] = pino[j]; i = j; } pino[i] = q; } return o; };
    const kayty = new Set(), avain = o => Math.round(o.x / .7) + ',' + Math.round(o.z / .7) + ',' + ((Math.round(o.a / KU) % 24) + 24) % 24, arvio = o => 1.2 * Math.hypot(o.x - gx, o.z - gz) + Math.abs(ero(o.a - t.suunta)); let vara = null, n = 0; const alku = { x: p.x, z: p.z, a: p.suunta, d: 1, k: 0, g: 0, isa: null }; alku.f = arvio(alku); lisaa(alku);
    const ulos = o => { const R = []; for (; o; o = o.isa) R.push(o); return { R: R.reverse(), i: 0 }; };
    while (pino.length && n++ < 30000) { const o = ota(), av = avain(o); if (kayty.has(av)) continue; kayty.add(av); const h = hyva(o); if (h === 2) return ulos(o); if (h && !vara) vara = o;
      for (const d of [1, -1]) for (const k of [0, 1, -1]) { const a = o.a + k * d * .5 / 5.5, q = { x: o.x - Math.sin(a) * d, z: o.z - Math.cos(a) * d, a: o.a + k * d / 5.5, d, k, isa: o }; if (Math.hypot(q.x - t.x, q.z - t.z) > 60 || kayty.has(avain(q)) || !vapaa_(q.x, q.z, q.a)) continue; q.g = o.g + (d < 0 ? 1.7 : 1) + (o.isa && d !== o.d ? 5 : 0) + Math.abs(k - o.k) * .2; q.f = q.g + arvio(q); lisaa(q); } }
    if (vara) return ulos(vara); // ei reittiä: leikataan suoraan lähimpään vapaaseen paikkaan auton takana
    for (const v of [0, 1.5, -1.5, 3, -3]) for (const e of [9, 11, 8, 13]) { const x = t.x + S * e - C * v, z = t.z + C * e + S * v; if (vapaa_(x, z, t.suunta)) { Object.assign(p, { x, z, suunta: t.suunta, y: y(x, z, t.y) }); maahan(0); tapahtuma('leikkaus'); return { R: [], i: 0 }; } } return { R: [], i: 0 };
  }
  function reitilla(dt) { // false = perillä
    const { R } = tielle, n = R.length - 1; if (tielle.i >= n) { p.v = 0; p.ohjaus += raja(-p.ohjaus, -dt, dt); return false; } let i = Math.floor(tielle.i), loppu_ = i + 1; const d = R[i + 1].d; while (loppu_ < n && R[loppu_ + 1].d === d) loppu_++;
    const tahto = Math.min(d > 0 ? 7 : 3.4, Math.sqrt(.15 + 6 * (loppu_ - tielle.i))); p.v += raja(tahto * d - p.v, -7 * dt, 5 * dt); if (p.v * d <= 0) return true; tielle.i = Math.min(loppu_, tielle.i + Math.abs(p.v) * dt); if (loppu_ - tielle.i < .01) { tielle.i = loppu_; p.v = 0; }
    i = Math.min(n - 1, Math.floor(tielle.i)); const a = R[i], b = R[i + 1], f = tielle.i - i; p.x = a.x + (b.x - a.x) * f; p.z = a.z + (b.z - a.z) * f; p.suunta = ero(a.a + (b.a - a.a) * f); p.ohjaus += raja(b.k * .49 - p.ohjaus, -1.6 * dt, 1.6 * dt); p.pyora += p.v * dt / .4; maahan(dt); return true;
  }
  // ---- loppukohtaus: auto ajaa itse radan viereen ja juna tulee vastaan. Matkat metreinä rataa pitkin
  let raide = null; const PAIKKA = { x: -354.3, z: -1606.5, sivu: 12.7 };
  function rataa(d, sivu = 0) { // paikka radalla, sivu = metriä radasta auton puolelle
    if (!raide) { const L = rata.raiteet, ed = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < .3; let k = L.reduce((a, b) => { const m = q => Math.min(...q.map(o => Math.hypot(o.x - PAIKKA.x, o.z - PAIKKA.z) + Math.max(0, 0))); return m(b) < m(a) ? b : a; }), P = [...k]; const e = L.find(q => q !== k && ed(q.at(-1), P[0])); if (e) P = [...e.slice(0, -1), ...P]; let s = 0; raide = P.map((o, i) => ({ ...o, s: s += i ? Math.hypot(o.x - P[i - 1].x, o.z - P[i - 1].z) : 0 })); raide.kohta = raide.reduce((a, b) => Math.hypot(b.x - PAIKKA.x, b.z - PAIKKA.z) < Math.hypot(a.x - PAIKKA.x, a.z - PAIKKA.z) ? b : a).s; }
    const s = raide.kohta + d; let i = 1; while (i < raide.length - 1 && raide[i].s < s) i++; const a = raide[i - 1], b = raide[i], l = b.s - a.s, f = (s - a.s) / l, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l; return { x: a.x + (b.x - a.x) * f - uz * sivu, z: a.z + (b.z - a.z) * f + ux * sivu, y: a.y + (b.y - a.y) * f, suunta: Math.atan2(-ux, -uz) };
  }
  const AJO = 52, VAUHTI = 9, HID = 2.2, JARRU = (AJO - VAUHTI * VAUHTI / 2 / HID) / VAUHTI, SEIS = JARRU + VAUHTI / HID, JV = 28, JOHI = 22.5; // juna on auton kohdalla hetkellä JOHI
  const PIMEA = [21.9, 27.7], ULOS = 9.6, KAVELY = 10.7; // ruutu mustaksi juuri ennen kuin juna on kohdalla; sen jälkeen nähdään, että juna vain ajoi ohi
  function junalla(dt, t) {
    vihje = ''; const a = vAika, uusi = !kohtaus; if (uusi) { poliisiPois(); kohtaus = { a: 0, juna: 999, vauhti: 0, puhuttu: 0 }; }
    const jj = Math.max(0, Math.min(a, SEIS) - JARRU), v = a < JARRU ? VAUHTI : Math.max(0, VAUHTI - HID * jj), q = rataa(-AJO + Math.min(a, JARRU) * VAUHTI + VAUHTI * jj - HID * jj * jj / 2, PAIKKA.sivu); Object.assign(t, { x: q.x, z: q.z, suunta: q.suunta, vx: v, vy: 0, kulma: 0, vaihde: v > 5 ? 2 : 1, parkissa: v < .05 }); kohtaus.a = a; kohtaus.vauhti = v; kohtaus.juna = (JOHI - a) * JV; kohtaus.pimea = a > PIMEA[0] && a < PIMEA[1]; if (!kohtaus.sammui && a > SEIS + .7) { kohtaus.sammui = true; tapahtuma('sammuta'); } if (a >= ULOS) { // hahmo nousee autosta ja kävelee rataa kohti; pimeän jälkeen hän seisoo kaukana radasta ja juna on mennyt ohi
      if (!kohtaus.hahmo) tapahtuma('ovi'); const ohi = a >= PIMEA[1], f = Math.max(0, Math.min(1, (a - KAVELY) / (PIMEA[0] - KAVELY))), d = ohi ? 5 : -.2 + f * 8, s = ohi ? 8.5 : 11.4 - f * 6.6, h = rataa(d, s), k = f > 0 && !ohi; kohtaus.hahmo = { d, s, x: h.x, z: h.z, y: y(h.x, h.z, kohtaus.hahmo?.y ?? t.y), suunta: h.suunta + (ohi ? 1.35 : Math.atan2(6.6, 8) * Math.min(1, Math.max(0, a - ULOS) / 1.1) + (1 - Math.min(1, Math.max(0, a - ULOS) / 1.1)) * 1.5), v: k ? .93 : 0 }; }
    if (uusi) { t.y = y(t.x, t.z, 1); tapahtuma('leikkaus'); tapahtuma('kohtaus'); }
    JUNA.forEach((r, i) => { if (kohtaus.puhuttu === i && a > [16.2, 24.35][i]) { const k = 'mina'; kohtaus.puhuttu++; kohtaus.sanat = i === 1 ? [a, r.split(' ')] : null; rivi = { nimi: NIMET[k], puhuja: k, teksti: r }; riviAika = kesto(k, r) + .3; tapahtuma('puhe', k + '|' + r); } });
    if (kohtaus.sanat && rivi) rivi.teksti = kohtaus.sanat[1].filter((_, i) => a - kohtaus.sanat[0] >= JUNA_SANAT[i]).join(' ');
    if (junaLoppu || a > 31.8) { const e = rataa(0, PAIKKA.sivu); Object.assign(t, { x: e.x, z: e.z, suunta: e.suunta, vx: 0, parkissa: true }); tapahtuma('leikkaus'); loppu('karajat'); }
  }
  // ---- poliisi kävelee autoltaan kuskin ikkunalle
  const autosta = (a, sivu, eteen) => { const s = Math.sin(a.suunta), c = Math.cos(a.suunta); return { x: a.x - c * sivu - s * eteen, z: a.z + s * sivu - c * eteen }; };
  function poliisiUlos(t) { const a = autosta(p, 1.35, .1); Object.assign(up, { nakyy: true, perilla: false, x: a.x, z: a.z, suunta: p.suunta, v: 0, polku: [autosta(p, 1.55, 2.6), ...kierto(t), autosta(t, 1.45, -.02)] }); up.y = y(up.x, up.z, t.y); tapahtuma('ovi'); }
  function kierto(t) { // kumman pään kautta kuskin puolelle, jos poliisi tulee auton oikealta puolelta tai edestä
    const dx = p.x - t.x, dz = p.z - t.z, s = Math.sin(t.suunta), c = Math.cos(t.suunta), paa = -dx * s - dz * c > 0 ? 2.9 : -2.9, vas = -dx * c + dz * s; return [...(vas < -1 ? [autosta(t, -1.65, paa)] : []), autosta(t, 1.65, paa)]; }
  function kavele(t, dt) {
    const k = up.polku[0]; if (!k) { up.v = 0; const w = Math.atan2(up.x - t.x, up.z - t.z); up.suunta += ero(w - up.suunta) * Math.min(1, dt * 5); if (!up.perilla) { up.perilla = true; puhu(pysaytys({ ...mitattu, kolari }), () => { tyhjaa(); p.pillit = false; junaLoppu = false; siirry('juna'); }); } return; }
    const dx = k.x - up.x, dz = k.z - up.z, d = Math.hypot(dx, dz); if (d < .12) { up.polku.shift(); return; } up.v = 1.9; up.suunta += ero(Math.atan2(-dx, -dz) - up.suunta) * Math.min(1, dt * 8); up.x += dx / d * Math.min(d, up.v * dt); up.z += dz / d * Math.min(d, up.v * dt); up.y = y(up.x, up.z, up.y);
  }
  function loppu(laji) { tyhjaa(); p.pillit = false; tulos = { laji, myohassa: Math.floor(myohassa), ...(mitattu || {}), kolari }; siirry('loppu'); tapahtuma('loppu', laji); }
  // ---- joka askel. o: { sisalla, jalan, kx, kz } kävelijän paikka; t = auton tila
  function paivita(dt, t, o) {
    { // katoksen tolpan vieressä muistuu vanha peruutus mieleen, joka kerta kun tolpalle tulee
      const d = o.jalan && !o.sisalla && rata.koti ? Math.hypot(o.kx - tolppa.x, o.kz - tolppa.z) : 99; if (d > 3) tolpalla = false; else if (d < 1.7 && !tolpalla && !rivi && !valinta) { tolpalla = true; mutina = { nimi: NIMET.mina, puhuja: 'mina', teksti: TOLPPA, a: kesto('mina', TOLPPA) + .6, hidas: .3, kohde: 'tolppa' }; tapahtuma('puhe', 'mina|' + TOLPPA); } const oikea = dt / tahti; if (mutina && (mutina.a -= oikea) < 0) mutina = null; if ((mutina?.kohde === 'tolppa' && !o.jalan) || (mutina?.kohde === 'taulut' && !o.sisalla)) mutina.kohde = mutina.hidas = 0; tahti += ((mutina?.hidas || 1) - tahti) * (1 - Math.exp(-oikea * 6)); // hidastus: peli kulkee tahdilla, repliikki oikeaa aikaa
      const ri = !o.jalan && !o.sisalla && rata.risteys ? Math.hypot(t.x - rata.risteys.x, t.z - rata.risteys.z) : 999; if (ri > 60) linnealla = false; else if (ri < rata.risteys.r && !linnealla && Math.abs(ero(t.suunta - rata.risteys.suunta)) < .7 && !rivi && !valinta && !mutina && ['vapaa', 'ajo'].includes(vaihe)) { linnealla = true; viesti = null; mutina = { nimi: NIMET.mina, puhuja: 'mina', teksti: LINNEA, a: kesto('mina', LINNEA) + .3, hidas: .22 }; tapahtuma('puhe', 'mina|' + LINNEA); }
      const e = o.sisalla ? Math.hypot(o.kx - TAULUT.x, o.kz - TAULUT.z) : 99, katsoo = e < 3 && Math.abs(ero(Math.atan2(o.kx - TAULUT.x, o.kz - TAULUT.z) - (o.katse ?? 9))) < .55; if (e > 3.8) taululla = false; else if (taulupuhe && katsoo && !taululla && !rivi && !valinta && !mutina && vaihe !== 'soi' && vaihe !== 'puhelu') { taululla = true; mutina = { nimi: NIMET.mina, puhuja: 'mina', teksti: TAULU, a: kesto('mina', TAULU) + .6, hidas: .3, kohde: 'taulut' }; tapahtuma('puhe', 'mina|' + TAULU); }
      const k = !o.jalan && !o.sisalla && rata.kauppa ? Math.hypot(t.x - rata.kauppa.x, t.z - rata.kauppa.z) : 999; if (k > 120) kaupalla = false; else if (k < rata.kauppa.r && !kaupalla && !rivi && !valinta && !mutina && ['vapaa', 'ajo'].includes(vaihe)) { kaupalla = true; mutina = { nimi: NIMET.mina, puhuja: 'mina', teksti: KAUPPA, a: kesto('mina', KAUPPA) + .4, hidas: .22, kohde: 'kauppa' }; tapahtuma('puhe', 'mina|' + KAUPPA); } }
    if (vaihe === 'vapaa') return; aika += dt; vAika += dt; if (huom && (huom.a -= dt) < 0) huom = null; if (viesti && (viesti.a -= dt) < 0) viesti = null; if (rivi && (riviAika -= dt) < 0) seuraava();
    if (vaihe !== 'loppu') myohassa += dt / 25; nuoli = null;
    if (vaihe === 'soi') { vihje = 'Puhelin soi'; if ((vAika - dt) % 3.2 < dt) tapahtuma('soitto'); }
    else if (vaihe === 'puhelu') vihje = '';
    else if (vaihe === 'kamat') { lahella = null; if (o.sisalla) for (const n in TAVARAT) if (!mukana[n] && Math.hypot(TAVARAT[n].x - o.kx, TAVARAT[n].z - o.kz) < 1.25) lahella = n; vihje = 'Etsi ' + Object.keys(TAVARAT).filter(n => !mukana[n]).map(n => TAVARAT[n].nimi).join(' ja '); }
    else if (vaihe === 'katos') { vihje = o.sisalla ? 'Mene ulko-ovesta autolle' : 'Hyppää autoon'; if (!o.jalan) { siirry('ajo'); } }
    else if (vaihe === 'ajo' || vaihe === 'perassa') ajossa(dt, t, o);
    else if (vaihe === 'juna') junalla(dt, t);
    else if (vaihe === 'pysaytys') { vihje = ''; if (!up.nakyy) { if (!tielle) { p.v = Math.max(0, p.v - 9 * dt); siirra(dt); if (!p.v && vAika > .3) tielle = taakse(t); } else if (!reitilla(dt) && vAika > 1.2) poliisiUlos(t); } else kavele(t, dt); }
  }
  // ---- Joken grillin ohi ei pääse: poliisin ollessa perässä auto hidastaa itse ja ajaa pihaan samaan paikkaan joka kerta
  const PORTTI = 2150; let vayla = null; function teeVayla() { const g = rata.pysaytys, L = [...[2130, 2138, 2146, 2154, 2162, 2170, 2178].map(m => kohta(m, 2)), ...[[-341.5, -1560.8], [-350.5, -1562.3], [-356.3, -1559.8], [-360.4, -1554], [-361.4, -1547]].map(([x, z]) => ({ x, z })), { x: g.x + Math.sin(g.suunta) * 6, z: g.z + Math.cos(g.suunta) * 6 }, g]; return sileaksi(L); }
  function sileaksi(L) { let P = []; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / .5)); for (let j = 0; j < n; j++) P.push({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n }); } P.push({ x: L.at(-1).x, z: L.at(-1).z }); for (let k = 0; k < 24; k++) P = P.map((q, i) => i < 2 || i > P.length - 3 ? q : { x: (P[i - 1].x + q.x * 2 + P[i + 1].x) / 4, z: (P[i - 1].z + q.z * 2 + P[i + 1].z) / 4 }); return P; }
  function aloitaParkki(t) {
    vayla ||= teeVayla(); let n = 0, pd = 1e9; vayla.forEach((q, i) => { const d = Math.hypot(q.x - t.x, q.z - t.z); if (d < pd) { pd = d; n = i; } }); const q = vayla[Math.min(vayla.length - 2, n)], r = vayla[Math.min(vayla.length - 1, n + 1)]; let v = raja(t.vx, 3, 30);
    if (pd > 7 || Math.abs(ero(Math.atan2(q.x - r.x, q.z - r.z) - t.suunta)) > 1.1) { n = vayla.findIndex(o => Math.hypot(o.x + 341.5, o.z + 1560.8) < 1.5); parkkiin = { P: vayla.slice(n), s: 0, v: 5 }; tapahtuma('leikkaus'); return; } // pihaan muualta: leikataan sisääntuloon
    const s = Math.sin(t.suunta), c = Math.cos(t.suunta), j = Math.min(vayla.length - 1, n + 26); parkkiin = { P: j - n < 20 ? vayla.slice(n) : [...sileaksi([{ x: t.x, z: t.z }, { x: t.x - s * 2, z: t.z - c * 2 }, { x: t.x - s * 4, z: t.z - c * 4 }, vayla[j - 6], vayla[j - 3], vayla[j]]).slice(0, -1), ...vayla.slice(j)], s: 0, v };
  }
  function nopeudet(P) { // mutkassa pidon mukaan, lopussa napakka jarrutus
    const n = P.length - 1, V = P.map((q, i) => { const a = P[Math.max(0, i - 4)], b = P[Math.min(n, i + 4)], u = Math.hypot(q.x - a.x, q.z - a.z), w = Math.hypot(b.x - q.x, b.z - q.z), k = u && w ? Math.abs(ero(Math.atan2(a.x - q.x, a.z - q.z) - Math.atan2(q.x - b.x, q.z - b.z))) / ((u + w) / 2) : 0; return Math.min(20, Math.sqrt(13 / Math.max(.02, k))); });
    V[n] = 0; for (let i = n - 1; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 9 * Math.hypot(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z))); return V; }
  function parkkeeraa(dt, t) {
    const { P } = parkkiin, n = P.length - 1, i = Math.min(n - 1, Math.floor(parkkiin.s)), a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || .01, f = Math.min(1, parkkiin.s - i), S = k => { const u = P[raja(k - 3, 0, n)], w = P[raja(k + 3, 0, n)]; return k > n - 3 ? rata.pysaytys.suunta : Math.atan2(u.x - w.x, u.z - w.z); };
    if (parkkiin.s < n) { parkkiin.katto ||= nopeudet(P); const tahto = parkkiin.katto[i] + (parkkiin.katto[i + 1] - parkkiin.katto[i]) * f + .15; parkkiin.v += raja(tahto - parkkiin.v, -16 * dt, 8 * dt); parkkiin.s = Math.min(n, parkkiin.s + parkkiin.v * dt / l); } else parkkiin.v = 0;
    const w = ero(S(i) + ero(S(i + 1) - S(i)) * f), k = ero(w - (parkkiin.w ?? t.suunta)) / dt; parkkiin.w = parkkiin.w === undefined ? t.suunta : parkkiin.w + ero(w - parkkiin.w) * Math.min(1, dt * 12); Object.assign(t, { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, suunta: parkkiin.w, vx: parkkiin.v, vy: 0, kulma: 0, parkissa: parkkiin.s >= n, vaihde: 1 });
    parkkiin.ohjaus = raja(ero(S(Math.min(n, i + 3)) - S(Math.max(0, i - 3))) / 3 * 2.8, -.55, .55); t.ohjaus += raja(parkkiin.ohjaus - t.ohjaus, -3 * dt, 3 * dt); parkkiin.valmis = parkkiin.s >= n ? (parkkiin.valmis || 0) + dt : 0;
    // jos poliisi jäi kauas jälkeen, se saapuu tieltä muutaman sekunnin päästä
    if (parkkiin.valmis > 3 && !parkkiin.tuotu && (p.tila !== 'peraan' || Math.hypot(t.x - p.x, t.z - p.z) > 60)) { parkkiin.tuotu = true; const q = vayla[4], r = vayla[6]; jalki = vayla.filter((_, i) => i % 2 === 0).map(o => ({ ...o })); jalkiN = 2; Object.assign(p, { tila: 'peraan', nakyy: true, pillit: true, x: q.x, z: q.z, suunta: Math.atan2(q.x - r.x, q.z - r.z), v: 9 }); p.y = y(p.x, p.z); maahan(0); }
  }
  // Joken grillin pihassa kelpaa mikä tahansa paikka
  function pihassa(t) { const g = rata.pysaytys && Math.hypot(t.x - rata.pysaytys.x, t.z - rata.pysaytys.z); if (!(g < 80)) return false; const q = rata.pinta(t.x, t.z, t.y + .5); return q === 'sorapiha' || q === 'piha_asfaltti' || (g < 30 && q !== 'ajorata'); }
  function ajossa(dt, t, o) {
    const v = Math.abs(t.vx) * 3.6; if (!paikka || ++laskuri % 4 === 0) paikka = { ra: rata.rajoitus?.(t.x, t.z) || 40, m: rata.matka(t.x, t.z), sivussa: rata.etaisyys(t.x, t.z), piha: pihassa(t) }; const { ra, m, sivussa } = paikka, tiella = sivussa < 25; if (tiella && m < pisin + 150) pisin = Math.max(pisin, m);
    if (o.jalan) vihje = 'Palaa autoon';
    else if (vaihe === 'ajo') {
      vihje = 'Aja salille'; if (!tiella && pisin > 60) vihje = 'Palaa takaisin reitille'; else if (m < pisin - 70) vihje = 'Väärä suunta, käänny ympäri';
      else { const k = kaannokset.find(q => q.s > m + 4 && q.s < SUORA[1] - 40); if (k && k.s - m < 260) { nuoli = k.d > 0 ? 'vasen' : 'oikea'; vihje = `Käänny ${k.d > 0 ? 'vasemmalle' : 'oikealle'}, ${Math.max(10, Math.round((k.s - m) / 10) * 10)} m`; } }
      if (viestit.length && !mutina && m > viestit[0][0] && m < viestit[0][0] + 200) { viesti = { nimi: NIMET.kaveri, teksti: viestit.shift()[1], a: 6 }; tapahtuma('viesti', 'kaveri|' + viesti.teksti); }
    }
    { const e = jalki.at(-1); if (!e || Math.hypot(t.x - e.x, t.z - e.z) > 1) jalki.push({ x: t.x, z: t.z }); if (jalki.length > 1600) { jalki.splice(0, 400); jalkiN = Math.max(0, jalkiN - 400); } }
    if (p.tila === 'poissa' && tiella && m > SUORA[0]) vastaan(SUORA[1]);
    if (p.tila === 'vastaan') {
      const vali = Math.hypot(t.x - p.x, t.z - p.z), edessa = -(t.x - p.x) * Math.sin(p.suunta) - (t.z - p.z) * Math.cos(p.suunta), sivu = Math.abs((t.x - p.x) * Math.cos(p.suunta) - (t.z - p.z) * Math.sin(p.suunta)); if (edessa < -3) p.ohi = true; const takana = p.ohi && vali > 16;
      const tukossa = edessa > 0 && edessa < 14 && sivu < 1.9; p.v += raja((tukossa ? 0 : vaihe === 'perassa' ? 9 : 12.5) - p.v, -9 * dt, 3 * dt); p.s -= p.v * dt; const q = kohta(p.s, -KAISTA), w = ero(q.suunta + Math.PI); p.x = q.x; p.z = q.z; p.suunta += ero(w - p.suunta) * Math.min(1, dt * 6); p.pyora += p.v * dt / .33; maahan(dt);
      if (vaihe === 'ajo') { // vastaan tullessa mitataan läheltä, ohituksen jälkeen kova kaasu kuuluu kauaskin
        yliAika = tiella && m > SUORA[0] && v > ra + YLI && (p.ohi || vali < 140) ? yliAika + dt : 0; if (yliAika > (p.ohi ? .8 : .35)) { mitattu = { nopeus: Math.round(v), rajoitus: ra }; p.pillit = true; tapahtuma('pillit'); huuto = .9; yliAika = 0; siirry('perassa'); }
        else if (p.s < SUORA[0] + 4) { if (vali > 250) vastaan(SUORA[1]); else p.v = 0; } }
      else if (takana || vAika > 25 || p.s < SUORA[0] + 4) { p.tila = 'peraan'; let pd = 1e9; jalki.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < pd) { pd = d; jalkiN = i; } }); }
    }
    if (vaihe === 'perassa') {
      if (huuto && (huuto -= dt) <= 0) { huuto = 0; viesti = null; mutina = { nimi: NIMET.mina, puhuja: 'mina', teksti: PILLIT, a: kesto('mina', PILLIT) + .4 }; tapahtuma('puhe', 'mina|' + PILLIT); } // sireeni ehtii alkaa ensin
      if (mitattu && p.vali < 90 && v > mitattu.nopeus && v < 320) mitattu.nopeus = Math.round(v), mitattu.rajoitus = ra;
      if (p.tila === 'peraan') perassa(t, dt);
      rajoittaa = false; if (!o.jalan && rata.pysaytys) { const gg = Math.hypot(t.x - rata.pysaytys.x, t.z - rata.pysaytys.z); if (!parkkiin && (m > PORTTI || gg < 42) && sivussa < 90) aloitaParkki(t); if (parkkiin) parkkeeraa(dt, t); else { const katto = Math.sqrt(225 + 16 * Math.max(0, PORTTI - m)); if (tiella && t.vx > katto - 1) { hidastaa = rajoittaa = true; if (t.vx > katto) t.vx = Math.max(katto, t.vx - 18 * dt); } /* teksti jää päälle, ettei ohje välky rajoittimen tahdissa */ } }
      const gx = rata.pysaytys, g = Math.hypot(t.x - gx.x, t.z - gx.z); if (!o.jalan) vihje = parkkiin ? 'Auto ajaa Joken grillin pihaan' : hidastaa ? 'Auto hidastaa Joken grillille' : `Poliisi perässä. Aja Joken grillin pihaan, ${Math.round(g / 10) * 10} m`;
      seis = v < 2 ? seis + dt : 0; const lahi = p.tila === 'peraan' && Math.hypot(t.x - p.x, t.z - p.z) < (paikka.piha ? 45 : 26); if (lahi && seis > (paikka.piha ? .5 : 5)) { tyhjaa(); siirry('pysaytys'); }
    } else if (vaihe === 'ajo' && m > SUORA[1] - 25 && (p.ohi || m > SUORA[1] - 12)) loppu('tallessa');
    osuma(t);
  }
  return { poliisi: p, kavelija: up, aloita, vapaa, autoAlkuun, testaaPerassa(o) { aloita(); mitattu = { nopeus: 140, rajoitus: 50 }; Object.assign(p, { nakyy: true, tila: 'peraan', pillit: true, v: 10, ...o }); siirry('perassa'); }, testaaPysaytys(o) { aloita(); mitattu = { nopeus: 140, rajoitus: 50 }; Object.assign(p, { nakyy: true, tila: 'peraan', pillit: true, v: 0, ...o }); siirry('pysaytys'); }, toimi, valitse, kotieste, paivita, kaannokset, kohta,
    get vaihe() { return vaihe; }, get kaynnissa() { return vaihe !== 'vapaa'; }, get tahti() { return tahti; }, get katse() { return mutina?.kohde || ''; }, get kohtaus() { return kohtaus; }, get ajaaItse() { return vaihe === 'perassa' && !!parkkiin; }, get hidastaa() { return vaihe === 'perassa' && rajoittaa; }, rataa, get lukossa() { return vaihe === 'pysaytys' || vaihe === 'juna' || vaihe === 'loppu'; }, get autossaPysyy() { return vaihe === 'perassa' || vaihe === 'pysaytys' || vaihe === 'juna' || vaihe === 'loppu'; }, get mukana() { return mukana; }, get tulos() { return tulos; }, get mitattu() { return mitattu; },
    get ruutu() { return { vaihe, vihje, nuoli, rivi: rivi || mutina, valinta, viesti, huom: huom?.t || '', toiminto: toiminto(), myohassa: Math.floor(myohassa), tulos, mukana }; } };
}
