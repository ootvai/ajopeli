// Tarinan kulku ilman kuvaa ja ääntä, testattavissa Nodessa (testit/tarina.mjs). Piirto: tarina_kuva.js, repliikit: tarina_teksti.js
// vaihe: soi -> puhelu -> kamat -> katos -> ajo -> perassa -> pysaytys -> loppu, tai vapaa (ei tarinaa)
import { NIMET, PUHELU, VIESTIT, TOLPPA, pysaytys } from './tarina_teksti.js'; import { PUHEET } from './puheet.js';
import { tolppa } from './jokela_piha.js';
const ero = a => Math.atan2(Math.sin(a), Math.cos(a)), raja = (x, a, b) => Math.max(a, Math.min(b, x));
export const KEITTIO = { x: 1.55, z: 5.35, suunta: Math.PI }, TAVARAT = { purkki: { x: .42, z: 5.55, nimi: 'purkki' }, kassi: { x: 2.3, z: 3.38, nimi: 'salikassi' } };
export const KAISTA = 2, SUORA = [1120, 2185], YLI = 20; // Jokelantien osuus reitillä metreinä; ylitys km/h, josta poliisi lähtee perään
export function teeTarina({ rata, tapahtuma = () => {} }) {
  const R = rata.reitti || [], y = (x, z, v = 0) => rata.korkeus ? rata.korkeus(x, z, v + .5) : 0;
  const kohta = (s, sivu = 0) => { let a = 1, b = R.length - 1; while (a < b) { const m = (a + b) >> 1; if (R[m].s < s) a = m + 1; else b = m; } const p = R[a - 1], q = R[a], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, t = raja((s - p.s) / (q.s - p.s || 1), 0, 1), dx = (q.x - p.x) / l, dz = (q.z - p.z) / l; return { x: p.x + (q.x - p.x) * t - dz * sivu, z: p.z + (q.z - p.z) * t + dx * sivu, suunta: Math.atan2(-dx, -dz) }; };
  // risteykset, joista reitti kääntyy: [matka, suunta] (1 = vasemmalle)
  const kaannokset = []; { for (let s = 30; s < rata.pituus - 6; s += 4) { const d = ero(kohta(Math.min(rata.pituus, s + 14)).suunta - kohta(s - 14).suunta); if (Math.abs(d) > .8) { const e = kaannokset.at(-1); if (e && s - e.s < 30) { if (Math.abs(d) > Math.abs(e.d)) { e.s = s; e.d = d; } } else kaannokset.push({ s, d }); } } }
  let vaihe = 'vapaa', aika = 0, myohassa = 8, mukana = {}, jono = [], rivi = null, riviAika = 0, sen = null, valinta = null, viestit = [], viesti = null, huom = null, pisin = 0, yliAika = 0, seis = 0, tulos = null, mitattu = null, jalki = [], jalkiN = 0, vihje = '', nuoli = null, kolari = false, nappi = '', vAika = 0, paikka = null, laskuri = 0, mutina = null, tolpalla = false;
  const p = { nakyy: false, tila: 'poissa', x: 0, y: 0, z: 0, suunta: 0, v: 0, ohjaus: 0, pyora: 0, s: 0, pillit: false, nousu: 0, ohi: false, vali: 0 }, up = { nakyy: false, x: 0, y: 0, z: 0, suunta: 0, v: 0, polku: [], perilla: false };
  const siirry = v => { vaihe = v; vAika = 0; tapahtuma('vaihe', v); };
  const sano = t => { huom = { t, a: 3 }; };
  function puhu(L, valmis) { jono = [...L]; sen = valmis; seuraava(); }
  function seuraava() { rivi = null; if (!jono.length) { const f = sen; sen = null; f?.(); return; } const o = jono.shift(); if (o.valinnat) valinta = o.valinnat; else { rivi = { nimi: NIMET[o.k], puhuja: o.k, teksti: o.t }; riviAika = kesto(o.k, o.t); tapahtuma('puhe', o.k + '|' + o.t); } }
  const kesto = (k, t) => { const a = PUHEET[k + '|' + t]?.[1]; return a ? Math.max(1.3, a + .45) : 1.3 + t.length * .055; };
  const poliisiPois = () => { Object.assign(p, { nakyy: false, tila: 'poissa', v: 0, ohjaus: 0, pillit: false, ohi: false }); Object.assign(up, { nakyy: false, perilla: false, polku: [], v: 0 }); jalki = []; jalkiN = 0; paikka = null; yliAika = seis = 0; };
  const tyhjaa = () => { tapahtuma('puhe', null); jono = []; rivi = valinta = sen = viesti = huom = nuoli = null; vihje = nappi = ''; };
  function aloita() { tyhjaa(); poliisiPois(); aika = 0; myohassa = 8; mukana = {}; viestit = VIESTIT.map(v => [...v]); pisin = 0; tulos = mitattu = null; kolari = false; siirry('soi'); }
  function vapaa() { tyhjaa(); poliisiPois(); tulos = mitattu = null;  siirry('vapaa'); }
  // auto takaisin katokseen kesken ajon: poliisi unohtuu, viestit jatkuvat siitä mihin jäätiin
  function autoAlkuun() { if (vaihe === 'ajo' || vaihe === 'perassa') { poliisiPois(); mitattu = null; pisin = 0; if (vaihe === 'perassa') siirry('ajo'); } }
  // ---- toimintonappi (F, puhelimessa sama nappi kuin autoon nouseminen)
  let lahella = null; const toiminto = () => rivi ? 'Jatka' : vaihe === 'soi' ? 'Vastaa' : vaihe === 'kamat' && lahella ? 'Ota ' + TAVARAT[lahella].nimi : '';
  function toimi() {
    if (valinta) return true; if (rivi) { seuraava(); return true; }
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
    aja(q.x, q.z, eteen < (seisoo ? 11 : piha ? 16 : 10) || kohti < 9 ? 0 : raja(v * raja(k / 4 + 1, 0, 1) + k * .55, 0, piha || seisoo ? 5 : Math.min(62, Math.sqrt(v * v + 14 * Math.max(0, eteen - 9)))), dt);
  }
  function osuma(t) { // poliisiauto on kiinteä: kolme ympyrää kumpaakin autoa kohti
    if (!p.nakyy || Math.hypot(t.x - p.x, t.z - p.z) > 5) return; const s = Math.sin(t.suunta), c = Math.cos(t.suunta), S = Math.sin(p.suunta), C = Math.cos(p.suunta);
    for (const a of [1.42, 0, -1.42]) for (const b of [1.42, 0, -1.42]) { const dx = t.x - s * a - p.x + S * b, dz = t.z - c * a - p.z + C * b, d = Math.hypot(dx, dz) || 1e-6, yli = 1.84 - d; if (yli <= 0) continue; const nx = dx / d, nz = dz / d; t.x += nx * yli; t.z += nz * yli;
      const ex = -s * t.vx - c * t.vy + S * p.v, ez = -c * t.vx + s * t.vy + C * p.v, n = ex * nx + ez * nz; if (n >= 0) continue; const j = -n * 1.1, ns = -(nx * s + nz * c), nv = -nx * c + nz * s; t.vx += j * ns; t.vy += j * nv; if (-n > 1) { const oma = (s * t.vx + c * t.vy) * nx + (c * t.vx - s * t.vy) * nz; if (oma > 1) { if (!kolari) sano('Osuit poliisiautoon.'); kolari = true; } tapahtuma('isku', -n); } p.v *= .6; }
  }
  // ---- poliisi kävelee autoltaan kuskin ikkunalle
  const autosta = (a, sivu, eteen) => { const s = Math.sin(a.suunta), c = Math.cos(a.suunta); return { x: a.x - c * sivu - s * eteen, z: a.z + s * sivu - c * eteen }; };
  function poliisiUlos(t) { const a = autosta(p, 1.35, .1); Object.assign(up, { nakyy: true, perilla: false, x: a.x, z: a.z, suunta: p.suunta, v: 0, polku: [autosta(p, 1.55, 2.6), ...kierto(t), autosta(t, 1.45, -.02)] }); up.y = y(up.x, up.z, t.y); tapahtuma('ovi'); }
  function kierto(t) { // kumman pään kautta kuskin puolelle, jos poliisi tulee auton oikealta puolelta tai edestä
    const dx = p.x - t.x, dz = p.z - t.z, s = Math.sin(t.suunta), c = Math.cos(t.suunta), paa = -dx * s - dz * c > 0 ? 2.9 : -2.9, vas = -dx * c + dz * s; return [...(vas < -1 ? [autosta(t, -1.65, paa)] : []), autosta(t, 1.65, paa)]; }
  function kavele(t, dt) {
    const k = up.polku[0]; if (!k) { up.v = 0; const w = Math.atan2(up.x - t.x, up.z - t.z); up.suunta += ero(w - up.suunta) * Math.min(1, dt * 5); if (!up.perilla) { up.perilla = true; puhu(pysaytys({ ...mitattu, kolari }), () => loppu('karajat')); } return; }
    const dx = k.x - up.x, dz = k.z - up.z, d = Math.hypot(dx, dz); if (d < .12) { up.polku.shift(); return; } up.v = 1.45; up.suunta += ero(Math.atan2(-dx, -dz) - up.suunta) * Math.min(1, dt * 8); up.x += dx / d * Math.min(d, up.v * dt); up.z += dz / d * Math.min(d, up.v * dt); up.y = y(up.x, up.z, up.y);
  }
  function loppu(laji) { tyhjaa(); p.pillit = false; tulos = { laji, myohassa: Math.floor(myohassa), ...(mitattu || {}), kolari }; siirry('loppu'); tapahtuma('loppu', laji); }
  // ---- joka askel. o: { sisalla, jalan, kx, kz } kävelijän paikka; t = auton tila
  function paivita(dt, t, o) {
    { // katoksen tolpan vieressä muistuu vanha peruutus mieleen, joka kerta kun tolpalle tulee
      const d = o.jalan && !o.sisalla && rata.koti ? Math.hypot(o.kx - tolppa.x, o.kz - tolppa.z) : 99; if (d > 3) tolpalla = false; else if (d < 1.7 && !tolpalla && !rivi && !valinta) { tolpalla = true; mutina = { nimi: NIMET.mina, puhuja: 'mina', teksti: TOLPPA, a: kesto('mina', TOLPPA) + .6 }; tapahtuma('puhe', 'mina|' + TOLPPA); } if (mutina && (mutina.a -= dt) < 0) mutina = null; }
    if (vaihe === 'vapaa') return; aika += dt; vAika += dt; if (huom && (huom.a -= dt) < 0) huom = null; if (viesti && (viesti.a -= dt) < 0) viesti = null; if (rivi && (riviAika -= dt) < 0) seuraava();
    if (vaihe !== 'loppu') myohassa += dt / 25; nuoli = null;
    if (vaihe === 'soi') { vihje = 'Puhelin soi'; if ((vAika - dt) % 3.2 < dt) tapahtuma('soitto'); }
    else if (vaihe === 'puhelu') vihje = '';
    else if (vaihe === 'kamat') { lahella = null; if (o.sisalla) for (const n in TAVARAT) if (!mukana[n] && Math.hypot(TAVARAT[n].x - o.kx, TAVARAT[n].z - o.kz) < 1.25) lahella = n; vihje = 'Etsi ' + Object.keys(TAVARAT).filter(n => !mukana[n]).map(n => TAVARAT[n].nimi).join(' ja '); }
    else if (vaihe === 'katos') { vihje = o.sisalla ? 'Mene ulko-ovesta autolle' : 'Hyppää autoon'; if (!o.jalan) { siirry('ajo'); } }
    else if (vaihe === 'ajo' || vaihe === 'perassa') ajossa(dt, t, o);
    else if (vaihe === 'pysaytys') { vihje = ''; if (!up.nakyy) { if (vAika < 11 && Math.hypot(t.x - p.x, t.z - p.z) > 11.5 && jalki.length - jalkiN > 13) perassa(t, dt); else { p.v = Math.max(0, p.v - 9 * dt); siirra(dt); if (vAika > 2.2 && !p.v) poliisiUlos(t); } } else kavele(t, dt); }
  }
  // Joken grillin pihassa kelpaa mikä tahansa paikka
  function pihassa(t) { const g = rata.pysaytys && Math.hypot(t.x - rata.pysaytys.x, t.z - rata.pysaytys.z); if (!(g < 80)) return false; const q = rata.pinta(t.x, t.z, t.y + .5); return q === 'sorapiha' || q === 'piha_asfaltti' || (g < 30 && q !== 'ajorata'); }
  function ajossa(dt, t, o) {
    const v = Math.abs(t.vx) * 3.6; if (!paikka || ++laskuri % 4 === 0) paikka = { ra: rata.rajoitus?.(t.x, t.z) || 40, m: rata.matka(t.x, t.z), sivussa: rata.etaisyys(t.x, t.z), piha: pihassa(t) }; const { ra, m, sivussa } = paikka, tiella = sivussa < 25; if (tiella && m < pisin + 150) pisin = Math.max(pisin, m);
    if (o.jalan) vihje = 'Palaa autoon';
    else if (vaihe === 'ajo') {
      vihje = 'Aja salille'; if (!tiella && pisin > 60) vihje = 'Palaa takaisin reitille'; else if (m < pisin - 70) vihje = 'Väärä suunta, käänny ympäri';
      else { const k = kaannokset.find(q => q.s > m + 4 && q.s < SUORA[1] - 40); if (k && k.s - m < 260) { nuoli = k.d > 0 ? 'vasen' : 'oikea'; vihje = `Käänny ${k.d > 0 ? 'vasemmalle' : 'oikealle'}, ${Math.max(10, Math.round((k.s - m) / 10) * 10)} m`; } }
      if (viestit.length && m > viestit[0][0] && m < viestit[0][0] + 200) { viesti = { nimi: NIMET.kaveri, teksti: viestit.shift()[1], a: 6 }; tapahtuma('viesti', 'kaveri|' + viesti.teksti); }
    }
    { const e = jalki.at(-1); if (!e || Math.hypot(t.x - e.x, t.z - e.z) > 1) jalki.push({ x: t.x, z: t.z }); if (jalki.length > 1600) { jalki.splice(0, 400); jalkiN = Math.max(0, jalkiN - 400); } }
    if (p.tila === 'poissa' && tiella && m > SUORA[0]) vastaan(SUORA[1]);
    if (p.tila === 'vastaan') {
      const vali = Math.hypot(t.x - p.x, t.z - p.z), edessa = -(t.x - p.x) * Math.sin(p.suunta) - (t.z - p.z) * Math.cos(p.suunta), sivu = Math.abs((t.x - p.x) * Math.cos(p.suunta) - (t.z - p.z) * Math.sin(p.suunta)); if (edessa < -3) p.ohi = true; const takana = p.ohi && vali > 16;
      const tukossa = edessa > 0 && edessa < 14 && sivu < 1.9; p.v += raja((tukossa ? 0 : vaihe === 'perassa' ? 9 : 12.5) - p.v, -9 * dt, 3 * dt); p.s -= p.v * dt; const q = kohta(p.s, -KAISTA), w = ero(q.suunta + Math.PI); p.x = q.x; p.z = q.z; p.suunta += ero(w - p.suunta) * Math.min(1, dt * 6); p.pyora += p.v * dt / .33; maahan(dt);
      if (vaihe === 'ajo') { // vastaan tullessa mitataan läheltä, ohituksen jälkeen kova kaasu kuuluu kauaskin
        yliAika = tiella && m > SUORA[0] && v > ra + YLI && (p.ohi || vali < 140) ? yliAika + dt : 0; if (yliAika > (p.ohi ? .8 : .35)) { mitattu = { nopeus: Math.round(v), rajoitus: ra }; p.pillit = true; tapahtuma('pillit'); yliAika = 0; siirry('perassa'); }
        else if (p.s < SUORA[0] + 4) { if (vali > 250) vastaan(SUORA[1]); else p.v = 0; } }
      else if (takana || vAika > 25 || p.s < SUORA[0] + 4) { p.tila = 'peraan'; let pd = 1e9; jalki.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < pd) { pd = d; jalkiN = i; } }); }
    }
    if (vaihe === 'perassa') {
      if (mitattu && p.vali < 90 && v > mitattu.nopeus && v < 320) mitattu.nopeus = Math.round(v), mitattu.rajoitus = ra;
      if (p.tila === 'peraan') perassa(t, dt);
      const gx = rata.pysaytys, g = Math.hypot(t.x - gx.x, t.z - gx.z); if (!o.jalan) vihje = paikka.piha ? 'Pysäköi mihin vain Joken grillin pihaan' : m > 2230 && g > 60 ? 'Poliisi perässä. Palaa Joken grillin pihaan' : `Poliisi perässä. Aja Joken grillin pihaan, ${Math.round(g / 10) * 10} m`;
      seis = v < 2 ? seis + dt : 0; const lahi = p.tila === 'peraan' && Math.hypot(t.x - p.x, t.z - p.z) < (paikka.piha ? 45 : 26); if (lahi && seis > (paikka.piha ? 1 : 5)) { tyhjaa(); siirry('pysaytys'); }
    } else if (vaihe === 'ajo' && m > SUORA[1] - 25 && p.ohi) loppu('tallessa');
    osuma(t);
  }
  return { poliisi: p, kavelija: up, aloita, vapaa, autoAlkuun, toimi, valitse, kotieste, paivita, kaannokset, kohta,
    get vaihe() { return vaihe; }, get kaynnissa() { return vaihe !== 'vapaa'; }, get lukossa() { return vaihe === 'pysaytys' || vaihe === 'loppu'; }, get autossaPysyy() { return vaihe === 'perassa' || vaihe === 'pysaytys' || vaihe === 'loppu'; }, get mukana() { return mukana; }, get tulos() { return tulos; }, get mitattu() { return mitattu; },
    get ruutu() { return { vaihe, vihje, nuoli, rivi: rivi || mutina, valinta, viesti, huom: huom?.t || '', toiminto: toiminto(), myohassa: Math.floor(myohassa), tulos, mukana }; } };
}
