// Tarinan repliikit. k: puhuja ('kaveri' puhelimessa, 'mina', 'poliisi'), t: teksti. valinnat: pelaaja valitsee vastauksen.
const K = t => ({ k: 'kaveri', t }), M = t => ({ k: 'mina', t }), P = t => ({ k: 'poliisi', t });
export const NIMET = { kaveri: 'Pate', mina: 'Sinä', poliisi: 'Poliisi' };
export const PUHELU = [K('Missä sä oot? Me alotettiin jo.'), M('Joo joo, oon just lähössä.'), K('Sä sanoit noin varttitunti sitten.'), K('Tuo se pwo-purkki tänne salille, niin saat siitä pari skuppia.'), M('Joo joo, mä otan sen mukaan.'), K('Ja vauhtia nyt!')];
export const VIESTIT = [[180, 'Lämppärit tehty. Missä oot?'], [620, 'Penkki on vapaa.'], [860, 'Penkki oli vapaa.'], [1130, 'Ootko sä edes lähteny?']]; // [matka m, viesti]
export const pysaytys = o => [
  P('Päivää. Moottori sammuksiin.'), ...(o.kolari ? [P('Osuit muuten poliisiautoon.')] : []), P('Tiedätkö, miksi pysäytin sut?'),
  { valinnat: [['En todellakaan.', [P('Mä arvasin.')]], ['Mulla on kiire salille.', [P('Sen huomas. Sä alotit treenin jo tuolla suoralla.')]]] },
  P(`Mittari näytti ${o.nopeus}. Rajoitus on ${o.rajoitus}.`), P(o.nopeus < 130 ? 'Yks ajo tästä just noin sataaneljääkymppiä, et ollu edes päivän nopein.' : 'Tää on Jokelantie eikä mikään moottorirata.'),
  { valinnat: [['Tää on diesel, ei tää kulje.', [P('Kyllä se kulki.')]], ['Se oli alamäki.', [P('Jokelassa ei oo alamäkiä.')]]] },
  P('Mitä tossa purkissa on?'),
  { valinnat: [['Pwo:ta. Otatko skupin?', [P('En. Mutta tää selittää aika paljon.')]], ['Mummolle proteiinia.', [P('Mummolla on kova treeniohjelma.')]]] },
  P('Ajokortti ja rekisteriote, kiitos.'), M('Meneekö multa nyt kortti?'), P('Sitä en päätä minä. Tää menee käräjille.'), M('Ehtiikö sitä ennen salille?')];
