// Tarinan repliikit. k: puhuja ('kaveri' puhelimessa, 'mina', 'poliisi'), t: teksti. valinnat: pelaaja valitsee vastauksen.
// Jokaisella repliikillä on ääni: muutoksen jälkeen node puhe/lista.mjs ja python puhe/tee.py
const K = t => ({ k: 'kaveri', t }), M = t => ({ k: 'mina', t }), P = t => ({ k: 'poliisi', t });
export const NIMET = { kaveri: 'Pate', mina: 'Sinä', poliisi: 'Poliisi' };
export const PUHELU = [K('Missä sä oot? Me alotettiin jo.'), M('Joo joo, oon just lähössä.'), K('Sä sanoit noin varttitunti sitten.'), K('Ota se pwo-purkki mukaan ja anna mulle siitä pari skuuppia.'), M('Joo joo, mä otan sen mukaan.'), K('Äläkä jää Joken grillille syömään.'), K('Ja vauhtia nyt!')];
export const TOLPPA = 'Tohonki tolppaan tuli vanne peruutettua, voi saatana.'; // katoksen tolpan vieressä
export const KAUPPA = 'Vittu, se kassanmuija on kuuma.'; // ruokakaupan ohi ajaessa
export const LINNEA = 'Tästä kun kääntyis, pääsis Linnealle...'; // risteyksessä, surullisena
export const PILLIT = 'Ei saatana, mitä vittua, ei vitun vitun vittu!'; // kun poliisi lähtee perään
export const TAULU = 'Ei vittu mikä possu.'; // kotona tauluja katsoessa
export const JUNA = ['Kai mä sit vaan...', '...rupeen kulkemaan junalla.']; // loppukohtaus radan vieressä: ennen junaa ja junan jälkeen
export const JUNA_PATE = 'Juna on muuten myöhässä.', JUNA_SANAT = [.2, 1.6, 3.35]; // sanat tulevat ruutuun puheen tahdissa (s)
export const VIESTIT = [[180, 'Lämppärit tehty. Missä oot?'], [620, 'Penkki on vapaa.'], [860, 'Penkki oli vapaa.'], [1130, 'Ootko sä edes lähteny?']]; // [matka m, viesti]
const kymmenet = v => Math.max(60, Math.min(200, Math.floor((v - 1) / 10) * 10)); // poliisi pyöristää alaspäin, tarkka lukema on lopputekstissä
export const pysaytys = o => [
  P('Päivää. Moottori sammuksiin.'), ...(o.kolari ? [P('Osuit muuten poliisiautoon.')] : []), P('Tiedätkö, miksi pysäytin sut?'),
  { valinnat: [['En todellakaan.', [P('Mä arvasin.')]], ['Mulla on kiire salille.', [P('Sen huomas. Sä alotit treenin jo tuolla suoralla.')]]] },
  P(`Mittari näytti yli ${kymmenet(o.nopeus)}.`), P(`Rajoitus on ${o.rajoitus}.`), P(o.nopeus < 130 ? 'Yks ajo tästä Joken grillin ohi just noin sataaneljääkymppiä, et ollu edes päivän nopein.' : 'Tää on Jokelantie eikä mikään moottorirata.'),
  { valinnat: [['Diisseli ei mee laihalle, HAHAHAAA!', [P('Ei mee laihalle, ei. Mutta sakosta tulee lihava.')]], ['Oon realpeijjooni, ei mua kiinnosta, hahahaa!', [P('Kirjotetaanko realpeijjooni yhellä vai kahella jiillä? Tää menee pöytäkirjaan.')]]] },
  P('Ajokortti ja rekisteriote, kiitos.'), M('Meneekö multa nyt kortti?'), P('Sitä en päätä minä. Tää menee käräjille.'), M('Ehtiikö sitä ennen salille?'), K('Älä sano, että sä jäit Joken grillille.')];
export const kaikki = () => { // jokainen repliikki kerran, puhujittain
  const L = [...PUHELU, M(TOLPPA), M(KAUPPA), M(TAULU), M(LINNEA), M(PILLIT), ...JUNA.map(M), K(JUNA_PATE), ...VIESTIT.map(v => K(v[1]))], lisaa = o => { for (const r of pysaytys(o)) if (r.valinnat) for (const [t, v] of r.valinnat) L.push(M(t), ...v); else L.push(r); };
  lisaa({ kolari: true, nopeus: 65, rajoitus: 40 }); for (let v = 75; v < 210; v += 10) lisaa({ nopeus: v, rajoitus: 50 }); lisaa({ nopeus: 65, rajoitus: 30 }); return [...new Map(L.map(r => [r.k + '|' + r.t, r])).values()]; };
