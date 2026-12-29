// Asetusvalikko: arvot säilyvät selaimessa, jokainen muutos vaikuttaa heti
const kosketus = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window, OHJAUS = kosketus ? 300 : 220;
const OLETUS = { kaikki: 80, moottori: 100, turbo: 100, paukut: 100, renkaat: 80, aani: 'a', savu: true, ohjaus: OHJAUS, jarrut: 170, pito: 100, hiiri: 100, etaisyys: 100, nakokentta: 100, manuaali: false, kuva: 'normaali', varjot: true, ohje: true, fps: false };
const pros = v => Math.round(v) + ' %';
const RYHMAT = [
  ['Äänet', [['kaikki', 'Kaikki äänet', 0, 150], ['moottori', 'Moottori', 0, 150], ['aani', 'Moottorin ääni', { a: 'Syvä diesel', b: 'Viritetty putki', c: 'Ulkoa kuultuna', d: 'Bensakone (M3)' }], ['turbo', 'Turbon suhina', 0, 200], ['paukut', 'Pakoputken paukut', 0, 200], ['renkaat', 'Renkaat ja tie', 0, 150]]],
  ['Ajaminen', [['ohjaus', 'Ohjauksen herkkyys', 50, 300], ['jarrut', 'Jarrujen teho', 100, 250], ['pito', 'Renkaiden pito', 70, 130], ['manuaali', 'Manuaalivaihteet'], ['drift', 'Drift (takaveto)'], ['dsc', 'Luistonesto']]],
  ['Kamera', [['hiiri', 'Hiiren nopeus', 30, 250], ['etaisyys', 'Etäisyys autosta', 75, 170], ['nakokentta', 'Näkökenttä', 80, 135]]],
  ['Kuva', [['kuva', 'Tarkkuus', { kevyt: 'Kevyt', normaali: 'Normaali', paras: 'Paras' }], ['savu', 'Musta savu'], ['varjot', 'Varjot'], ['ohje', 'Näppäinohjeet'], ['fps', 'Kuvataajuus']]],
];
export function teeAsetukset({ muuttui, auki: aukesi, kiinni: sulkeutui, alkuun, auto, kuuntele, lisanapit = [] }) {
  let a = { ...OLETUS }; try { const v = JSON.parse(localStorage.getItem('jokela-asetukset') || '{}'); for (const n in OLETUS) if (typeof v[n] === typeof OLETUS[n]) a[n] = v[n]; if (!v.versio && (a.ohjaus === 100 || (!kosketus && a.ohjaus >= 170))) a.ohjaus = OHJAUS; if (!(v.versio > 2) && kosketus && a.ohjaus === 155) a.ohjaus = OHJAUS; } catch {} // vanha oletus ja vanha yläraja vaihtuvat uuteen oletukseen
  const talleta = () => { try { localStorage.setItem('jokela-asetukset', JSON.stringify({ ...a, versio: 3 })); } catch {} }, e = (t, l, x) => { const o = document.createElement(t); if (l) o.className = l; if (x !== undefined) o.textContent = x; return o; };
  const tausta = e('div'); tausta.id = 'valikko'; tausta.hidden = true; tausta.setAttribute('role', 'dialog'); tausta.setAttribute('aria-label', 'Valikko'); const sisus = e('div', 'sisus'), kentat = {};
  const yla = e('div', 'yla'); yla.append(e('h1', '', 'Tauko')); const napit = e('div', 'toimet'), nappi = (x, f, l) => { const b = e('button', l, x); b.type = 'button'; b.onclick = f; napit.append(b); return b; }; const jatka = nappi('Jatka peliä', () => kiinni(true), 'paa'); nappi('Auto alkuun', () => { alkuun(); kiinni(true); }); nappi('Palauta oletukset', () => { a = { ...OLETUS }; talleta(); nayta(); muuttui(a); }); const lisat = lisanapit.map(([teksti, f]) => [nappi(teksti(), () => f(kiinni)), teksti]); yla.append(napit); sisus.append(yla);
  const palstat = e('div', 'palstat'); for (const [nimi, rivit] of RYHMAT) {
    const s = e('section'); s.append(e('h2', '', nimi)); for (const [n, teksti, ala, yla_] of rivit) {
      const r = e('label', 'rivi'); r.append(e('span', '', teksti));
      if (typeof ala === 'number') { const i = e('input'), o = e('output'); i.type = 'range'; i.min = ala; i.max = yla_; i.step = 5; i.oninput = () => { a[n] = +i.value; o.textContent = pros(a[n]); talleta(); muuttui(a, n); }; i.onchange = () => muuttui(a, n, true); r.append(i, o); kentat[n] = () => { i.value = a[n]; o.textContent = pros(a[n]); }; }
      else if (ala) { r.classList.add('valinta'); const v = e('select'); for (const q in ala) { const o = e('option', '', ala[q]); o.value = q; v.append(o); } v.onchange = () => { a[n] = v.value; talleta(); muuttui(a, n, true); }; r.append(v); if (n === 'aani') { const b = e('button', 'pieni', 'Kuuntele'); b.type = 'button'; b.onclick = () => kuuntele(); r.classList.add('nappinen'); r.append(b); } kentat[n] = () => v.value = a[n]; }
      else { r.classList.add('valinta'); const i = e('input'); i.type = 'checkbox'; const oma = n === 'drift' || n === 'dsc'; i.onchange = () => { if (oma) auto(n, i.checked); else { a[n] = i.checked; talleta(); muuttui(a, n); } }; r.append(i); kentat[n] = () => i.checked = oma ? auto(n) : a[n]; }
      s.append(r);
    } palstat.append(s);
  } sisus.append(palstat); tausta.append(sisus); document.body.append(tausta);
  const nayta = () => { for (const n in kentat) kentat[n](); for (const [b, teksti] of lisat) b.textContent = teksti(); };
  function auki() { if (!tausta.hidden) return; nayta(); tausta.hidden = false; aukesi(); jatka.focus({ preventScroll: true }); }
  function kiinni(napista) { if (tausta.hidden) return; tausta.hidden = true; document.activeElement?.blur?.(); sulkeutui(napista); }
  return { auki, kiinni, get nakyy() { return !tausta.hidden; }, get arvot() { return a; }, aseta(n, v) { a[n] = v; talleta(); nayta(); muuttui(a, n); } };
}
