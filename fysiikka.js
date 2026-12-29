// BMW F31 330d ajofysiikka. Ei riipu piirrosta, joten testattavissa Nodessa (testit/ajo.mjs).
// Koordinaatit: x oikealle, z taakse (three.js), suunta 0 = kohti -z, positiivinen = vasemmalle.
export const AUTO = {
  massa: 1690, hitaus: 2900, etu: 1.38, taka: 1.434, painopiste: 0.52, rengas: 0.334,
  ilma: 0.40, vieri: 0.013, pito: 1.02,
  // 8-vaihteinen ZF
  valitys: [4.714, 3.143, 2.106, 1.667, 1.285, 1.0, 0.839, 0.667], pera: 2.813, pakki: 3.317, hyoty: 0.86,
  tyhjakaynti: 720, vaihtoYlos: 4400, punainen: 5000, huippu: 250 / 3.6,
  maxOhjaus: 0.61,
  // Säätöpaneelin (saato.js) arvot. Renkaan jäykkyys: takapää on jäykempi, joten auto aliohjaa lievästi ja pysyy vakaana kuten oikea farmari.
  teho: 1, jarrut: 1, moottorijarru: 1, sivupito: 1, etujayk: 10.5, takajayk: 13.5, kasipito: 0.62, palautus: 1, kulma: 1, teravyys: 0, vakautus: 1, takaveto: 0.6, driftkulma: 0.62, driftpito: 0.42, driftviive: 0.3, driftteho: 1.45,
};
// 560 Nm 1500-3000 rpm, 190 kW 4000 rpm
const VAANTO = [[600, 200], [1000, 340], [1500, 560], [3000, 560], [3500, 512], [4000, 454], [4400, 400], [4900, 270], [5200, 0]];
export function vaanto(rpm) {
  if (rpm <= VAANTO[0][0]) return VAANTO[0][1];
  for (let i = 1; i < VAANTO.length; i++) {
    const [b, vb] = VAANTO[i], [a, va] = VAANTO[i - 1];
    if (rpm <= b) return va + (vb - va) * (rpm - a) / (b - a);
  }
  return 0;
}
const raja = (x, a, b) => Math.max(a, Math.min(b, x));
// Rengas: voima kasvaa luistokulman mukana, huippu ~10 astetta edessä ja ~8 takana, sitten loiva lasku.
const rengasvoima = (luisto, jayk) => Math.sin(1.45 * Math.atan(jayk * luisto));
const REAGOINTI = 0.22, KIIHOTUS = 0.0021; // REAGOINTI: metriä, joka rengas vierii ennen kuin sivuvoima on syntynyt; KIIHOTUS: aliohjautuvuus rad/(m/s²)

export function uusiTila(x = 0, z = 0, suunta = 0) {
  return { x, z, suunta, vx: 0, vy: 0, kulma: 0, ohjaus: 0, vaihde: 1, rpm: AUTO.tyhjakaynti, vaihtoAika: 0, turbo: 0,
    kiihtyvyys: 0, sivukiihtyvyys: 0, luistoTaka: 0, luistoEtu: 0, pyora: 0, dsc: true, jarruttaa: false, matka: 0, ratti: 0, le: 0, lt: 0, halu: 0, vaihdettu: 9, w: 0, sutii: 0, kasi: 9, irti: true, bn: 0 }; // w: takarenkaan kehänopeus m/s, sutii: ero maahan 0..1, kasi: aika käsijarrusta, irti: jarru on nostettu pysähtymisen jälkeen
}
// Käsivaihto: +1 ylös, -1 alas (1 -> R melkein pysähdyksissä). Palauttaa false, jos vaihde ei käy
export function vaihda(t, suunta) {
  const A = AUTO, av = Math.abs(t.vx), uusi = t.vaihde + suunta || suunta; // nollaa ei ole: R on -1
  if (uusi > 8 || uusi < -1 || (Math.sign(uusi) !== Math.sign(t.vaihde) && av > 1.5)) return false;
  if (uusi > 0 && suunta < 0 && av / A.rengas * A.valitys[uusi - 1] * A.pera * 9.5493 > 5200) return false; // kierrokset menisivät yli
  t.vaihde = uusi; t.vaihtoAika = 0.12; return true;
}
// syote: {kaasu 0..1, jarru 0..1, ohjaus -1..1 (+ = vasen), kasijarru}; pinta: pitokerroin ja vierintävastus
export function askel(t, s, dt, pinta = { pito: 1, vastus: 0 }) {
  const A = AUTO, g = 9.81, L = A.etu + A.taka, v = t.vx, av = Math.abs(v), koko = Math.hypot(v, t.vy); // koko: todellinen vauhti, myös kun auto liukuu poikittain
  // Yli 170 %:n herkkyydellä ratti ei enää nopeudu tuntuvasti, joten auto kääntyy terävämmin ja renkaat pitävät sivusuunnassa enemmän
  const hk = s.herkkyys || 1, lisa = t.drift ? 0 : Math.max(0, hk - 1.7), sivu = A.sivupito * (1 + 0.45 * lisa), teravyys = A.teravyys + 7 * lisa;
  // Ohjaus: iso kulma hitaasti, pieni kovassa vauhdissa; kuski ei käännä rattia hetkessä
  const pitoG = A.pito * pinta.pito * g * 0.95 * sivu, suurin = A.kulma * Math.min(A.maxOhjaus, Math.atan(L * pitoG / Math.max(av * av, 1)) + KIIHOTUS * pitoG + 0.018);
  const beta = koko > 3 ? Math.atan2(t.vy, av) : 0, D = !!t.drift && v > 0; // beta = korin luistokulma
  // Näppäin on päällä tai pois, joten ratti kääntyy pehmeästi: napautus on pieni korjaus, pohjassa pito käytetään loppuun.
  // Luistossa eturenkaat hakeutuvat itsestään menosuuntaan kuten oikeassakin autossa
  t.kasi = s.kasijarru && koko > 1.5 ? 0 : t.kasi + dt; const vapaa = !D && (!t.dsc || t.kasi < 0.15); // vapaa: elektroniikka ei puutu, takarenkaat pyörivät omaa vauhtiaan
  // Näppäin tai tatti -> ratin asento: kääntö alkaa hitaasti ja kiihtyy, isossa vauhdissa rauhallisemmin. Palautus on nopeampi.
  { const irti = Math.abs(s.ohjaus) < Math.abs(t.ratti) - 0.001 || t.ratti * s.ohjaus < 0, aika = s.analoginen ? 0.10 : t.kasi < 0.8 || (vapaa && Math.abs(beta) > 0.2) ? 0.13 : irti ? 0.20 / A.palautus : 0.19 + av * 0.0035; t.ratti += raja(s.ohjaus - t.ratti, -dt / aika * hk, dt / aika * hk); }
  const kaanto = s.analoginen ? t.ratti : Math.sign(t.ratti) * (0.75 * Math.abs(t.ratti) + 0.25 * t.ratti * t.ratti);
  const omin = (vapaa && s.kasijarru ? 0.4 : 1) * raja(Math.sign(beta) * Math.max(0, Math.abs(beta) - (D ? 0 : 0.06)) * (D ? 0.95 : 0.8 * raja((av - 5) / 4, 0, 1)), -0.6, 0.6) * Math.sign(v || 1);
  const tavoite = raja((D ? s.ohjaus * (0.10 + suurin * 0.8) : kaanto * suurin) + omin, -0.75, 0.75);
  const nopeus = D ? 2.6 : 2;
  t.ohjaus += raja(tavoite - t.ohjaus, -nopeus * hk * dt, nopeus * hk * dt);

  // S pysähdyksissä = pakki, W pakilla = jarru. Jarruttamalla pysähtynyt auto jää paikalleen: pakki vaatii uuden painalluksen.
  if (v > 0.6) t.irti = false; else if (s.jarru < 0.05 && av < 0.3) t.irti = true;
  let kaasu = s.kaasu, jarru = s.jarru;
  const M = !!t.manuaali;
  if (!M && t.vaihde > 0 && v < 0.4 && t.irti && jarru > 0.1 && kaasu < 0.1) t.vaihde = -1;
  if (!M && t.vaihde < 0 && v > -0.4 && kaasu > 0.1) t.vaihde = 1;
  if (!M && t.vaihde < 0) [kaasu, jarru] = [jarru, kaasu];
  t.jarruttaa = jarru > 0.05;
  if (kaasu < 0.01 && (av < 1.7 || (!M && t.vaihde < 0))) jarru = Math.max(jarru, 0.13); // ei ryömintää: hidas auto pysähtyy pehmeästi ja jää paikalleen myös mäessä

  // Moottori ja vaihteisto
  const suhde = (t.vaihde > 0 ? A.valitys[t.vaihde - 1] : A.pakki) * A.pera;
  const pyoraRpm = (vapaa || D ? Math.abs(t.w) : av) / A.rengas * suhde * 9.5493;
  const muunnin = 1500 + 700 * kaasu; // momentinmuunnin antaa kierrosten nousta liikkeellelähdössä
  const lukittu = t.vaihde > 1 || pyoraRpm > muunnin;
  const kohde = lukittu ? Math.max(pyoraRpm, A.tyhjakaynti) : A.tyhjakaynti + (Math.max(muunnin, pyoraRpm) - A.tyhjakaynti) * Math.max(kaasu, pyoraRpm / muunnin);
  t.rpm += (kohde - t.rpm) * Math.min(1, dt * 14);
  t.turbo += (kaasu - t.turbo) * Math.min(1, dt * (kaasu > t.turbo ? 5.5 : 9));
  // Automaatti katsoo kaasua pidemmältä ajalta: nopeuden pitäminen napautuksilla ei saa vaihdetta sahaamaan
  t.halu += (kaasu - t.halu) * Math.min(1, dt * (kaasu > t.halu ? 2.6 : 0.45)); t.vaihdettu += dt;
  if (t.vaihtoAika > 0) t.vaihtoAika -= dt;
  else if (M) { if (av < 0.8 && t.vaihde > 1) t.vaihde = 1; } // manuaalissa vain pysähdys palauttaa ykköselle
  else if (t.vaihde > 0) {
    const ylos = 1580 + (A.vaihtoYlos - 1580) * Math.pow(t.halu, 1.3), alas = 1050 + 1250 * t.halu * t.halu, rauha = !s.kasijarru && t.kasi > 0.25 && (t.vaihdettu > (t.halu > 0.7 ? 0.45 : 1.3) || pyoraRpm > A.vaihtoYlos || pyoraRpm < 1000);
    if (rauha && pyoraRpm > ylos && t.vaihde < 8) { t.vaihde++; t.vaihtoAika = 0.16; t.vaihdettu = 0; }
    else if (rauha && pyoraRpm < alas && t.vaihde > 1) {
      const uusi = pyoraRpm * A.valitys[t.vaihde - 2] / A.valitys[t.vaihde - 1];
      if (uusi < ylos * 0.88) { t.vaihde--; t.vaihtoAika = 0.16; t.vaihdettu = 0; }
    }
  }
  let veto = 0;
  if (kaasu > 0.01 && av < (t.vaihde < 0 ? 10 : A.huippu)) {
    const kerroin = lukittu ? 1 : 1 + 0.75 * raja(1 - pyoraRpm / muunnin, 0, 1);
    veto = vaanto(t.rpm) * t.turbo * kerroin * suhde * A.hyoty / A.rengas * A.teho * (D ? A.driftteho : 1) * (t.vaihtoAika > 0 ? 0.45 : 1);
  } else if (av > 1) veto = -A.moottorijarru * (18 + t.rpm * 0.012) * suhde / A.rengas * Math.sign(v) * Math.sign(t.vaihde); // moottorijarrutus
  veto *= Math.sign(t.vaihde);

  // Akselipainot, painonsiirto kiihdyttäessä ja jarruttaessa
  const siirto = A.massa * t.kiihtyvyys * A.painopiste / L;
  const Fe = Math.max(500, A.massa * g * A.taka / L - siirto), Ft = Math.max(500, A.massa * g * A.etu / L + siirto);
  const mu = A.pito * pinta.pito, sg = D ? 0 : raja(t.sivukiihtyvyys / g, -1.1, 1.1) ** 2, Pe = mu * Fe * (1 - 0.055 * sg), Pt = mu * Ft * (1 - 0.02 * sg); // kaarteessa paino siirtyy ulkorenkaille, edessä enemmän

  const suuntaV = raja(v / 0.4, -1, 1);
  const jv = jarru * A.jarrut * mu * A.massa * g * (0.98 - 0.22 * Math.abs(D ? 0 : t.ratti)); // ABS: ei ylitä pitoa ja jättää käännettäessä renkaille ohjausvoimaa
  // Neliveto: 40 % eteen (ilman luistonestoa 15 %, jolloin perä elää), ja minkä takarenkaat eivät jaksa siirtää, siirtyy eteen. Etupäälle jää aina pitoa ohjaamiseen. Drift-tila on takaveto.
  const taakse = D ? veto : Math.sign(veto) * Math.min(Math.abs(veto) * (vapaa ? 0.85 - 0.25 * t.sutii : A.takaveto), vapaa ? Infinity : Pt * 0.9), eteen = s.kasijarru ? 0 : raja(veto - taakse, -1, 1) * Math.min(Math.abs(veto - taakse), Pe * (0.8 - 0.35 * Math.abs(t.ratti)));
  let Xe = -jv * Fe / (Fe + Ft) * suuntaV + eteen, Xt = -jv * Ft / (Fe + Ft) * suuntaV + taakse;
  const leN = koko > 0.5 ? Math.atan2(t.vy + A.etu * t.kulma, av) - t.ohjaus * Math.sign(v) : 0;
  const ltN = koko > 0.5 ? Math.atan2(t.vy - A.taka * t.kulma, av) : 0;
  { const r = Math.min(1, D ? 1 : koko * dt / REAGOINTI); t.le += (leN - t.le) * r; t.lt += (ltN - t.lt) * r; } const le = t.le, lt = t.lt;
  if (s.kasijarru && (!vapaa || koko < 1.5)) Xt = -Pt * 0.95 * suuntaV;
  // Luistonesto: DSC jättää takarenkaille sivupitoa ja himmaa kaasua, kun perä lähtee
  if (!vapaa && !D && !s.kasijarru) {
    const vara = Pt * raja(0.96 - Math.abs(lt) * 4, 0.25, 0.96);
    Xt = raja(Xt, -vara * (1 - 0.3 * Math.abs(t.ratti)), vara);
  }
  Xe = raja(Xe, -Pe * 0.97, Pe * 0.97);
  const lyo = Math.abs(Xt) > Pt; Xt = raja(Xt, -Pt, Pt);
  let Ye = -sivu * rengasvoima(le, D ? 11 : A.etujayk) * Math.sqrt(Math.max(0, Pe * Pe - Xe * Xe));
  let Yt = -sivu * rengasvoima(lt, D ? 11 : A.takajayk) * Math.sqrt(Math.max(Pt * Pt * (D ? 0.3 : lyo || s.kasijarru ? 0.12 : 0.04), Pt * Pt - Xt * Xt)) * (D && (kaasu > 0.1 || Math.abs(beta) > 0.1) ? 0.8 : 1);

  // Takarenkaiden oma pyöriminen: moottori pyörittää, käsijarru lukitsee, ja pito jakautuu pitkittäisen ja sivuttaisen luiston kesken
  if (vapaa && !(s.kasijarru && koko < 1.5)) {
    const m = (3 + 0.22 * suhde * suhde) / (A.rengas * A.rengas), ajo = s.kasijarru ? 0 : taakse, jarruV = jarru * Pt * 0.8 + (s.kasijarru ? Pt * 1.6 : 0), liuku = s.kasijarru ? A.kasipito : 1, N = 6, h = dt / N, sy = Math.tan(raja(lt, -1.4, 1.4)); let sx = 0, sum = 0, sumY = 0;
    for (let i = 0; i < N; i++) {
      const ero = t.w - v, u = Math.max(av, 2.5); sx = ero / u; const ss = Math.hypot(sx, sy) + 1e-6, F = Pt * liuku * rengasvoima(ss, A.takajayk) * (1 - 0.14 * raja((ss - 0.18) / 0.5, 0, 1)), fx = F * sx / ss; sum += fx; sumY -= F * sy / ss;
      t.w += (ajo - fx) / m * h; const j = jarruV / m * h; t.w = Math.abs(t.w) <= j ? 0 : t.w - Math.sign(t.w) * j;
    }
    Xt = sum / N; Yt = sumY / N * sivu; t.sutii = raja((Math.abs(t.w - v) - 0.8) / 4, 0, 1);
  } else { // drift-tilassa takarenkaat sutivat kaasun ja luisukulman mukaan
    const spin = D && !s.kasijarru && kaasu > 0.15 ? kaasu * (Math.max(0, 5 - av * 0.35) + Math.min(9, av * 0.6) * raja(Math.abs(beta) / 0.3, 0, 1)) : 0;
    t.w = s.kasijarru && koko > 0.3 ? 0 : D ? t.w + (v + spin - t.w) * Math.min(1, dt * 10) : v; t.sutii = D ? raja((t.w - v - 0.8) / 4, 0, 1) : 0;
  }

  const vastus = A.ilma * v * av + (A.vieri + pinta.vastus) * A.massa * g * suuntaV;
  const co = Math.cos(t.ohjaus), si = Math.sin(t.ohjaus);
  let ax = (Xe * co - Ye * si + Xt - vastus) / A.massa;
  if (D) ax -= Math.abs(Math.sin(beta)) * Math.max(0, av - 9) * 0.25; // sivuttain liukuva auto hidastuu, vauhti ei karkaa driftissä
  let ay = (Ye * co + Xe * si + Yt) / A.massa;
  let kk = (A.etu * (Ye * co + Xe * si) - A.taka * Yt) / A.hitaus;
  // Drift (mitoitettu Lohjasimulaattorin ajotallenteesta, tallennin/): nuoli valitsee luistokulman, pelkkä kaasu pitää luiston noin 20 asteessa,
  // ja kulma muuttuu pehmeästi viiveellä. Kaasun nostaminen ei oikaise autoa, vaan luisto laantuu hitaasti. Vastaan ohjaamalla suoristuu tai vaihtaa puolta.
  if (D && koko > 3 && (av > 4 || Math.abs(beta) > 0.02)) {
    const o = -s.ohjaus, puoli = Math.sign(beta), b = Math.abs(beta), k = s.kasijarru ? 1 : raja((kaasu - 0.3) / 0.4, 0, 1), luistaa = raja((b - 0.10) / 0.12, 0, 1), kohti = o * puoli > 0.05, vastaan = o * puoli < -0.05;
    const kaasulla = Math.abs(o) > 0.05 ? o * A.driftkulma * raja((koko - 3) / 5, 0, 1) : puoli * A.driftpito * luistaa, ilman = kohti ? o * A.driftkulma : vastaan ? 0 : puoli * b * 0.88;
    const halu = kaasulla * k + (kaasu > 0.1 && !kohti && !vastaan ? 0 : ilman) * (1 - k), nopeus = (vastaan ? 1.5 : 2.4) * k + (vastaan ? 2.2 : 1.9) * (1 - k);
    t.bn += ((halu - beta) * nopeus - t.bn) * Math.min(1, dt / A.driftviive);
    if (b > 0.02 || kaasu > 0.1 || s.kasijarru) kk += raja(((ay * Math.cos(beta) - ax * Math.sin(beta)) / koko - t.bn - t.kulma) * 9, -16, 16) * raja((koko - 3) / 2, 0, 1);
  } else t.bn = 0;
  // Luisun hallinta: nuoli valitsee, kuinka paljon perä tulee ulos (enintään ~40 astetta), nuoli irti tai vastaan oikaisee.
  // Ilman käsijarrua puututaan vasta, kun auto on pyörähtämässä ympäri.
  if (vapaa && v > 0 && koko > 4) {
    const raju = raja((koko - 4) / 3, 0, 1), b = Math.atan2(t.vy, v);
    if (s.kasijarru) kk += raja((ay / koko - (-s.ohjaus * 0.70 - b) * 2.6 - t.kulma) * 9, -14, 14) * raju;
    else if (Math.abs(b) > 0.12 && s.ohjaus * b >= 0) kk += raja((ay / koko + b * (kaasu < 0.2 ? 3 : 1.6) - t.kulma) * (kaasu < 0.2 ? 5 : 3), -9, 9) * raju; // nuoli irti tai vastaan: auto oikenee, kaasulla hitaammin
    else if (Math.abs(b) > 0.65) kk += raja((ay / koko - (Math.sign(b) * 0.65 - b) * 3 - t.kulma) * 7, -12, 12) * raju;
  }
  if (!vapaa && !D && av > 6) { // ajonvakautus jarruttaa kiertymistä, jota kuski ei pyytänyt
    const pyydetty = raja(v * Math.tan(t.ohjaus) / (L + KIIHOTUS * v * v), -mu * sivu * g / av, mu * sivu * g / av);
    kk += (pyydetty - t.kulma) * (teravyys + A.vakautus * (1.6 + 2.2 * raja((16 - av) / 8, 0, 1) + 4 * raja((Math.abs(lt) - 0.09) / 0.07, 0, 1))); // perä irtoamassa: puuttuu kunnolla, muuten auto saa elää
  }
  // Hitaasti ajaessa kinemaattinen malli, rengasmalli on siellä epävakaa
  const sek = Math.max(raja((koko - 1.5) / 3, 0, 1), t.sutii * raja((koko - 0.6) / 1.2, 0, 1));
  t.vx += (ax + t.vy * t.kulma) * dt;
  t.vy += (ay - v * t.kulma) * dt * sek;
  t.kulma += kk * dt * sek;
  if (sek < 1) {
    const k = v * Math.tan(t.ohjaus) / L, m = (1 - sek) * Math.min(1, dt * 20);
    t.kulma += (k - t.kulma) * m; t.vy += (k * A.taka - t.vy) * m;
  }
  if (jarru > 0.1 && kaasu < 0.01 && Math.abs(t.vx) < 0.25) t.vx = t.vy = t.kulma = t.w = 0;
  const tas = Math.min(1, dt * 10);
  t.kiihtyvyys += (ax - t.kiihtyvyys) * tas; t.sivukiihtyvyys += (ay * sek + v * t.kulma * (1 - sek) - t.sivukiihtyvyys) * tas;
  t.luistoEtu = Math.abs(le); t.luistoTaka = Math.max(koko > 2 ? Math.abs(lt) : 0, lyo && !vapaa ? 0.25 : 0, t.sutii * 0.55);
  t.suunta += t.kulma * dt;
  const c = Math.cos(t.suunta), n = Math.sin(t.suunta);
  t.x += (-n * t.vx - c * t.vy) * dt; t.z += (-c * t.vx + n * t.vy) * dt;
  t.pyora += t.vx / A.rengas * dt; t.pyoraT = (t.pyoraT || 0) + t.w / A.rengas * dt; t.matka += Math.abs(t.vx) * dt;
  return t;
}
