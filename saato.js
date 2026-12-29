// Säätöpaneeli: auton fysiikan arvot liukusäätiminä ajon aikana. Säädöt tallentuvat selaimeen, ja Kopioi antaa muuttuneet arvot tekstinä.
const RYHMAT = [
  ['Ohjaus', [['herkkyys', 'Herkkyys', 50, 300, 5, '%'], ['palautus', 'Suoristuminen', .4, 3, .1, 'x'], ['kulma', 'Kääntökulma', .5, 2, .05, 'x'], ['teravyys', 'Terävyys', 0, 12, .5, ''], ['vakautus', 'Ajonvakautus', 0, 2.5, .1, 'x']]],
  ['Pito', [['pito', 'Pito yhteensä', .5, 2.2, .02, ''], ['sivupito', 'Sivupito', .5, 2, .05, 'x'], ['etujayk', 'Etujäykkyys', 5, 22, .5, ''], ['takajayk', 'Takajäykkyys', 5, 26, .5, ''], ['kasipito', 'Käsijarrupito', .25, 1, .01, '']]],
  ['Voima', [['teho', 'Moottorin teho', .3, 4, .05, 'x'], ['huippu', 'Huippunopeus', 100, 400, 10, 'km/h'], ['jarrut', 'Jarrut', .2, 1, .05, 'x'], ['moottorijarru', 'Moottorijarrutus', 0, 4, .1, 'x'], ['ilma', 'Ilmanvastus', .1, 1.5, .05, '']]],
  ['Kori', [['massa', 'Paino', 800, 3000, 10, 'kg'], ['hitaus', 'Kääntöhitaus', 1200, 6000, 100, ''], ['painopiste', 'Painopiste', .1, 1, .02, 'm'], ['takaveto', 'Veto taakse', .2, 1, .05, 'x']]],
  ['Drift', [['driftteho', 'Teho driftissä', .5, 4, .05, 'x'], ['driftkulma', 'Suurin luisto', .2, 1.2, .02, 'rad'], ['driftpito', 'Luisto kaasulla', 0, .8, .02, 'rad'], ['driftviive', 'Pehmeys', .05, .8, .05, 's']]],
];
const KERROIN = { huippu: 3.6 }, AVAIN = 'jokela-fysiikka';
export function teeSaato({ AUTO, tila, herkkyys, kentta, aukesi, sulkeutui }) {
  const kaikki = RYHMAT.flatMap(r => r[1]), omat = kaikki.filter(r => r[0] !== 'herkkyys'), k = n => KERROIN[n] || 1, OLETUS = Object.fromEntries(omat.map(([n]) => [n, AUTO[n]])), pyor = (v, s) => +v.toFixed(s >= 1 ? 0 : s >= .1 ? 1 : 2);
  try { const v = JSON.parse(localStorage.getItem(AVAIN) || '{}'); for (const [n, , a, b] of omat) if (typeof v[n] === 'number' && isFinite(v[n])) AUTO[n] = Math.max(a, Math.min(b, v[n])) / k(n); } catch {}
  const muuttunut = n => Math.abs(AUTO[n] - OLETUS[n]) > 1e-6, muutokset = () => Object.fromEntries(omat.filter(([n]) => muuttunut(n)).map(([n, , , , s]) => [n, pyor(AUTO[n] * k(n), s)])), talleta = () => { try { localStorage.setItem(AVAIN, JSON.stringify(muutokset())); } catch {} };
  const e = (t, l, x) => { const o = document.createElement(t); if (l) o.className = l; if (x !== undefined) o.textContent = x; return o; }, nappi = (x, f) => { const b = e('button', '', x); b.type = 'button'; b.onclick = () => { f(b); b.blur(); }; return b; };
  const el = e('div'); el.id = 'saato'; el.hidden = true; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Fysiikan säätö');
  const yla = e('div', 'saatoyla'), mitat = e('div', 'mitat'), M = {}, valilehdet = e('div', 'valilehdet'), lista = e('div', 'saadot'), alaosa = e('div', 'saatoala'), kentat = {}, lehdet = [];
  const kn = nappi('', () => { kentta(!kentta()); paivitaNapit(); }), pn = nappi('Pienennä', () => { el.classList.toggle('pieni'); pn.textContent = el.classList.contains('pieni') ? 'Suurenna' : 'Pienennä'; }), paivitaNapit = () => kn.textContent = kentta() ? 'Jokelaan' : 'Testikentälle';
  yla.append(kn, pn, nappi('Sulje', () => sulje()));
  for (const [n, t] of [['kmh', 'km/h'], ['g', 'Sivuvoima'], ['luisto', 'Luistokulma'], ['ohjaus', 'Renkaat'], ['kaanto', 'Kääntyy'], ['sata', '0–100'], ['jarrutus', '100–0']]) { const r = e('div'); if (n === 'kmh') r.className = 'vainpuh'; r.append(e('span', '', t), M[n] = e('b', '', '–')); mitat.append(r); }
  RYHMAT.forEach(([nimi, rivit], i) => {
    const s = e('section'), b = nappi(nimi, () => valitse(i)); valilehdet.append(b); lehdet.push([b, s]); lista.append(s);
    for (const [n, teksti, a, y, askel, yks] of rivit) {
      const r = e('label', 'saatorivi'), i = e('input'), o = e('output'), oma = n === 'herkkyys', arvo = () => oma ? herkkyys() : AUTO[n] * k(n), nayta = () => { i.value = arvo(); o.textContent = String(pyor(arvo(), askel)).replace('.', ',') + (yks === 'x' ? ' ×' : yks ? ' ' + yks : ''); r.classList.toggle('muutettu', !oma && muuttunut(n)); };
      i.type = 'range'; i.min = a; i.max = y; i.step = askel; i.oninput = () => { if (oma) herkkyys(+i.value); else { AUTO[n] = +i.value / k(n); talleta(); } nayta(); }; i.onchange = () => i.blur(); // nuolinäppäimet takaisin ajamiseen
      r.append(e('span', '', teksti), o, i); s.append(r); kentat[n] = nayta;
    }
  });
  const valitse = j => lehdet.forEach(([b, s], i) => { b.classList.toggle('valittu', i === j); s.hidden = i !== j; });
  alaosa.append(nappi('Palauta oletukset', () => { for (const n in OLETUS) AUTO[n] = OLETUS[n]; talleta(); naytaKaikki(); }), nappi('Kopioi säädöt', async b => {
    const x = 'Ajopelin säädöt: ' + JSON.stringify({ herkkyys: herkkyys(), ...muutokset() }); let ok = false; try { await navigator.clipboard.writeText(x); ok = true; } catch {} if (!ok) prompt('Kopioi tästä', x); else { b.textContent = 'Kopioitu'; setTimeout(() => b.textContent = 'Kopioi säädöt', 1500); } }));
  el.append(yla, mitat, valilehdet, lista); (document.body.classList.contains('kosketus') ? lista : el).append(alaosa); document.body.append(el); valitse(0);
  const naytaKaikki = () => { for (const n in kentat) kentat[n](); paivitaNapit(); };
  function avaa() { if (!el.hidden) return; naytaKaikki(); el.hidden = false; aukesi(); } function sulje() { if (el.hidden) return; el.hidden = true; sulkeutui(); }
  // ajanotto: 0–100 km/h sekunteina ja jarrutusmatka 100 km/h vauhdista
  let kello = -1, matka = -1, edV = 0, naytto = 0; const luku = (v, d) => v.toFixed(d).replace('.', ',');
  return { avaa, sulje, get nakyy() { return !el.hidden; }, mittaa(dt, jarru) { if (el.hidden) return; const t = tila(), v = t.vx * 3.6;
      if (v < 1) kello = 0; else if (kello >= 0) { kello += dt; if (v >= 100) { M.sata.textContent = luku(kello, 1) + ' s'; kello = -1; } }
      if (v < 100 && edV >= 100 && jarru > .5) matka = 0; else if (matka >= 0) { matka += Math.abs(t.vx) * dt; if (jarru < .1) matka = -1; else if (v < 1) { M.jarrutus.textContent = luku(matka, 0) + ' m'; matka = -1; } } edV = v;
      naytto -= dt; if (naytto > 0) return; naytto = .1; M.kmh.textContent = luku(Math.abs(v), 0); const kul = Math.hypot(t.vx, t.vy) > 1.5 ? Math.abs(Math.atan2(t.vy, Math.abs(t.vx))) * 57.3 : 0; M.g.textContent = luku(Math.abs(t.sivukiihtyvyys) / 9.81, 2) + ' g'; M.luisto.textContent = luku(kul, 0) + '°'; M.ohjaus.textContent = luku(Math.abs(t.ohjaus) * 57.3, 0) + '°'; M.kaanto.textContent = luku(Math.abs(t.kulma) * 57.3, 0) + '°/s'; } };
}
