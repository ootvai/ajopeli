// Äänet oikeista nauhoituksista. Moottori: aanet/moottori.py, muut: aanet/tee.py. Selain sallii äänen vasta ensimmäisestä painalluksesta.
const SILMUKAT = ['ajo', 'ulina', 'luisto', 'sora', 'suhina', 'vihellys'], PAUKUT = [...Array(10)].map((_, i) => 'pauke' + i), NIMET = [...SILMUKAT, 'kaynnistys', 'sammutus', 'ovi0', 'ovi1', 'rapatys', 'sireeni', ...PAUKUT];
import { PUHEET } from './puheet.js';
const raja = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function teeAanet() {
  const taso = { kaikki: 1, moottori: 1, turbo: 1, paukut: 1, renkaat: 1 }, ryhma = {}, POHJA = { moottori: 1.65, turbo: 2, paukut: 3.4, renkaat: 1 }; // ryhmien keskinäinen tasapaino mittausten mukaan
  let k = null, mestari, tausta, puheTaso,  suodin, moottori, T = null, P = {}, silm = {}, pankki = null, laji = 'a', kaynnissa = false, hiljaa = false, valmis = false, odottaa = false, viimeIsku = 0, liekki = null, esitys = null;
  let ahto = 0, kuorma = 0, edKaasu = 0, edVaihde = 1, edAika = 0, korkea = -9, vahtiPauke = -9, sisallaNyt = false, vaimNyt = 1, paukkuja = 0;
  const vahv = (v, minne) => { const g = k.createGain(); g.gain.value = v; if (minne) g.connect(minne); return g; };
  // Yksi rikkinäinen tai katkennut lataus ei saa mykistää kaikkea: yritetään kahdesti, sitten tyhjä ääni.
  const viat = []; const hae = async tied => { for (let i = 0; ; i++) try { const v = await fetch('./aanet/' + tied); if (!v.ok) throw new Error(v.status); return await k.decodeAudioData(await v.arrayBuffer()); } catch (e) { if (i) { viat.push(tied + ' ' + (e?.message || e?.name || e)); return k.createBuffer(1, 2400, 24000); } } };
  // iPhone vaientaa selaimen äänet äänettömällä, ellei sivu ilmoita soittavansa mediaa. Varmistuksena hiljainen silmukka (vanhat iPhonet ja iPhonen Chrome).
  let hiljainen = null; const istunto = () => {
    if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch {} }
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) return;
    if (!hiljainen) { const d = new DataView(new ArrayBuffer(16044)), T4 = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); T4(0, 'RIFF'); d.setUint32(4, 16036, true); T4(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 16000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); T4(36, 'data'); d.setUint32(40, 16000, true); hiljainen = new Audio(URL.createObjectURL(new Blob([d], { type: 'audio/wav' }))); hiljainen.loop = true; hiljainen.setAttribute('playsinline', ''); }
    if (hiljainen.paused) hiljainen.play().catch(() => {});
  };
  // toiseen sovellukseen vaihtaessa peli hiljenee
  document.addEventListener('visibilitychange', () => { if (!k) return; if (document.hidden) { hiljainen?.pause(); k.suspend().catch(() => {}); } else { k.resume().catch(() => {}); if (hiljainen) hiljainen.play().catch(() => {}); } });
  // tyhjä ääni suoraan kosketuksesta avaa iPhonen äänet varmasti
  let edKello = -1, edHetki = 0, mittari = null; const avaa = () => { istunto(); const nyt = performance.now();
    if (k.state === 'running') { if (nyt - edHetki > 700) { if (k.currentTime === edKello) k.suspend().then(() => k.resume()).catch(() => {}); edKello = k.currentTime; edHetki = nyt; } return; } // käynnissä mutta kello seisoo = jumissa
    k.resume().catch(() => {}); const s = k.createBufferSource(); s.buffer = k.createBuffer(1, 1, 22050); s.connect(k.destination); s.start(0); };
  // Moottori on 15 kierrosluvun sarja, veto ja rullaus erikseen. Kaikissa silmukoissa on yhtä monta työkiertoa ja ne lähtevät yhtä aikaa,
  // joten palotahdit osuvat päällekkäin ja vaihto kierrosluvulta toiselle on saumaton.
  async function lataaPankki(l) {
    laji = l; const V = await Promise.all(T.rpm.flatMap(r => ['v', 'r'].map(m => hae(`moottori/${l}${r}${m}.flac`)))); if (laji !== l) return;
    const vanha = pankki, alku = k.currentTime + .06, ulos = vahv(0, moottori); pankki = { ulos, L: V.map((b, i) => { const s = k.createBufferSource(), g = vahv(0, ulos), n = i >> 1; s.buffer = b; s.loop = true; s.loopStart = 0; s.loopEnd = T.pituus[n]; s.playbackRate.value = T.pituus[n] / T.kierrot * 800 / 120; s.connect(g); s.start(alku); return { s, g }; }) };
    ulos.gain.setTargetAtTime(1, alku, .05); if (vanha) { vanha.ulos.gain.setTargetAtTime(0, alku, .05); setTimeout(() => { for (const o of vanha.L) o.s.stop(); vanha.ulos.disconnect(); }, 600); }
  }
  // iPhone päästää nollille säädettyjä silmukoita läpi, joten sammuneen auton äänet irrotetaan kokonaan
  let kytketty = false, sammui = 0; const kytke = p => { if (!k || p === kytketty) return; kytketty = p; for (const n in ryhma) if (p) ryhma[n].connect(tausta); else ryhma[n].disconnect(); };
  const huippu = () => { const d = new Float32Array(1024); mittari.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)).toFixed(2); };
  async function heraa() {
    if (k) { avaa(); return; }
    istunto(); k = new (window.AudioContext || window.webkitAudioContext)(); avaa(); mestari = vahv(hiljaa ? 0 : taso.kaikki); tausta = vahv(1, mestari); { const c = puheTaso = k.createDynamicsCompressor(); c.threshold.value = -26; c.ratio.value = 4; c.attack.value = .005; c.release.value = .18; c.connect(vahv(1.15, mestari)); } /* muut äänet väistävät puhetta */ const kato = k.createDynamicsCompressor(); kato.threshold.value = -12; kato.ratio.value = 5; kato.attack.value = .004; kato.release.value = .16; mestari.connect(kato).connect(k.destination); mittari = k.createAnalyser(); mittari.fftSize = 1024; kato.connect(mittari); if (jonossa && performance.now() - jonossa.a < 1200) puhe(jonossa.avain);
    for (const n in ryhma0) ryhma[n] = vahv(taso[n] * POHJA[n]); // kytketään vasta kun auto käynnistyy
    suodin = k.createBiquadFilter(); suodin.type = 'lowpass'; suodin.frequency.value = 3000; suodin.Q.value = .5; suodin.connect(ryhma.moottori); moottori = vahv(0, suodin);
    T = await fetch('./aanet/moottori/tiedot.json').then(r => r.json()); await Promise.all([lataaPankki(laji), ...NIMET.map(async n => { P[n] = await hae(n + '.wav'); })]);
    for (const n of SILMUKAT) { const s = k.createBufferSource(), g = vahv(0, n === 'suhina' || n === 'vihellys' ? ryhma.turbo : ryhma.renkaat); s.buffer = P[n]; s.loop = true; s.connect(g); s.start(); silm[n] = { s, g }; }
    valmis = true; if (odottaa) { odottaa = false; kaynnista(); }
  }
  const ryhma0 = POHJA, kerran = (n, v = 1, viive = 0, tahti = 1, minne = tausta) => { if (!valmis) return; const s = k.createBufferSource(), g = k.createGain(); s.buffer = P[n]; s.playbackRate.value = tahti; g.gain.value = v; s.connect(g).connect(minne); s.start(k.currentTime + viive); };
  // paukku: sama nauhoitus kahteen kertaan, toinen hidastettuna, jolloin iskussa on myös jyrähdys. Liekki välähtää samalla hetkellä
  const pauke = (v = 1, viive = 0) => { if (!valmis) return; if (!kytketty) { kytke(true); sammui = k.currentTime; } paukkuja++; const n = PAUKUT[Math.random() * PAUKUT.length | 0], r = .74 + Math.random() * .22, s = (sisallaNyt ? .5 : 1) * vaimNyt * v; kerran(n, .8 * s, viive, r, ryhma.paukut); kerran(n, .9 * s, viive, r * .45, ryhma.paukut); if (liekki && taso.paukut > 0) setTimeout(() => liekki(v), viive * 1000); };
  // ilotulite: sama oikea paukku hidastettuna matalaksi jyrähdykseksi, päällä terävä räsähdys
  const raketti = (v = 1, viive = 0) => { const n = PAUKUT[Math.random() * PAUKUT.length | 0], q = .85 + Math.random() * .3; kerran(n, 1.7 * v, viive, .27 * q); kerran(n, 1.1 * v, viive, .55 * q); for (let i = 0; i < 4; i++) kerran(PAUKUT[Math.random() * PAUKUT.length | 0], .16 * v, viive + .35 + Math.random() * .7, 1.5 + Math.random() * .8); };
  function kaynnista() { if (kaynnissa) return; if (!valmis) { odottaa = true; return; } kaynnissa = true; kytke(true); kerran('kaynnistys', .55, 0, 1, ryhma.moottori); moottori.gain.cancelScheduledValues(k.currentTime); moottori.gain.setValueAtTime(0, k.currentTime); moottori.gain.setTargetAtTime(1, k.currentTime + 1.1, .45); }
  function sammuta() { odottaa = false; if (!kaynnissa) return; kaynnissa = false; sammui = k.currentTime; moottori.gain.cancelScheduledValues(k.currentTime); moottori.gain.setTargetAtTime(0, k.currentTime, .07); kerran('sammutus', .4, 0, 1, ryhma.moottori); }
  let seisoo = false, seisAika = -1, renkaatPois = false;
  function soita({ rpm, kaasu, nopeus, sisalla, etaisyys = 0, luisto = 0, asfaltti = true, vaihde = 1, vaihtaa = false, kay = kaynnissa ? moottori.gain.value : 0 }) {
    const nyt = k.currentTime, dt = raja(nyt - edAika, 0, .1), S = (p, v, a = .03) => p.setTargetAtTime(v, nyt, a), vaim = 1 / (1 + etaisyys * etaisyys / 40); edAika = nyt; sisallaNyt = sisalla; vaimNyt = vaim;
    { const h = vaihtaa ? kaasu * .35 : kaasu; kuorma += (h - kuorma) * (1 - Math.exp(-dt * (h > kuorma ? 9 : vaihtaa ? 12 : 4.5))); } if (laji === 'd') rpm = 700 + (rpm - 700) * 1.18; // bensa kiertää korkeammalle
    if (pankki) { const n = T.rpm.length, x = raja(Math.log(rpm / T.rpm[0]) / Math.log(T.rpm[n - 1] / T.rpm[0]) * (n - 1), 0, n - 1), i = Math.min(n - 2, x | 0), a = x - i, veto = raja((kuorma - .12) / .7) ** 2 * (3 - 2 * raja((kuorma - .12) / .7)), voima = (.5 + .5 * kuorma + .22 * raja(rpm / 4500)) * (sisalla ? .8 : 1) * vaim, ve = Math.sqrt(veto), ru = Math.sqrt(1 - veto) * .85; // tasainen ajo soi kevyen kaasun äänellä, vetoääni tulee mukaan vasta kun kaasua painetaan kunnolla
      pankki.L.forEach((o, j) => { const m = j >> 1, w = m === i ? Math.cos(a * Math.PI / 2) ** .8 : m === i + 1 ? Math.sin(a * Math.PI / 2) ** .8 : 0; S(o.g.gain, w * voima * (j & 1 ? ru : ve)); S(o.s.playbackRate, rpm / 120 * T.pituus[m] / T.kierrot); }); }
    S(suodin.frequency, (sisalla ? 900 : 3200) + kuorma * (sisalla ? 900 : 1500) + rpm * (sisalla ? .15 : .6));
    // turbo: ahtopaine nousee viiveellä, vihellys ja suhina seuraavat sitä
    const kohde = raja(kay) * kaasu * raja((rpm - 1100) / 1700); ahto += (kohde - ahto) * (1 - Math.exp(-dt * (kohde > ahto ? 2.6 : 3.4))); const tu = (sisalla ? .6 : 1) * vaim * (laji === 'd' ? 0 : 1);
    S(silm.vihellys.g.gain, Math.pow(ahto, 1.4) * (.10 + .55 * Math.max(0, kohde - ahto)) * tu); S(silm.vihellys.s.playbackRate, .62 + .75 * ahto + rpm / 26000, .06); S(silm.suhina.g.gain, Math.max(0, kohde - ahto) ** 1.2 * ahto * 1.5 * tu, .06); /* suhina kuuluu vain turbon herätessä, ei pitkässä vedossa */ S(silm.suhina.s.playbackRate, .62 + .5 * ahto, .06);
    // yksittäiset paukut: kaasun nosto kovilta kierroksilta ja vaihto täydellä kaasulla
    if (kay > .5) { if (kaasu > .6) korkea = nyt; const saa = nyt - vahtiPauke > .5;
      if (kaasu < .25 && edKaasu >= .25 && nyt - korkea < .4) { if (ahto > .3) kerran('rapatys', ahto * tu, .02, .85 + Math.random() * .15, ryhma.turbo); if (rpm > 2000 && saa) { vahtiPauke = nyt; pauke(1, .1); if (rpm > 2700) pauke(.8, .42 + Math.random() * .25); if (rpm > 3300 && Math.random() < .6) pauke(.9, .95 + Math.random() * .4); } }
      else if (saa && vaihde > 0 && edVaihde > 0 && ((vaihde > edVaihde && kaasu > .7 && rpm > 2600) || (vaihde < edVaihde && kaasu < .3 && rpm > 2200))) { vahtiPauke = nyt; pauke(.9, .05); } }
    edKaasu = kaasu; edVaihde = vaihde;
    const v = Math.min(1.4, nopeus / 33); S(silm.ajo.g.gain, Math.pow(v, 1.3) * (sisalla ? 1 : .5) * vaim); S(silm.ajo.s.playbackRate, .72 + v * .5);
    // renkaat: ulina alkaa pidon rajalla, kova luisto tuo karhean äänen; soralla ja nurmella rahina
    const L = raja((luisto - .085) / .16) * Math.min(1, nopeus / 6), H = raja((luisto - .20) / .25) * Math.min(1, nopeus / 6), si = sisalla ? .55 : 1;
    S(silm.ulina.g.gain, asfaltti ? L * (1 - .45 * H) * .42 * si * vaim : 0); S(silm.ulina.s.playbackRate, .80 + .12 * L + .10 * Math.min(1, nopeus / 30)); S(silm.luisto.g.gain, asfaltti ? H * .7 * si * vaim : 0); S(silm.luisto.s.playbackRate, .85 + .25 * Math.min(1, nopeus / 25));
    { const seis = nopeus < .15 && luisto < .02; if (seis !== seisoo) { seisoo = seis; if (!seis) seisAika = -1; else seisAika = nyt; } const pois = seisoo && nyt - seisAika > .4; if (pois !== renkaatPois) { renkaatPois = pois; for (const n of ['ajo', 'ulina', 'luisto', 'sora']) if (pois) silm[n].g.disconnect(); else silm[n].g.connect(ryhma.renkaat); } } // paikallaan renkaat ovat hiljaa
    S(silm.sora.g.gain, asfaltti ? 0 : (Math.min(1, nopeus / 12) * .55 + L * .4) * si * vaim); S(silm.sora.s.playbackRate, .75 + .5 * Math.min(1, nopeus / 20));
  }
  // näyte valikosta: tyhjäkäynti, kiihdytys kahdella vaihteella, kaasun nosto ja rullaus
  function lopeta() { if (!esitys) return; clearInterval(esitys); esitys = null; sammui = k.currentTime; moottori.gain.cancelScheduledValues(k.currentTime); moottori.gain.setTargetAtTime(kaynnissa ? 1 : 0, k.currentTime, .1); }
  async function nayte(sis = false) {
    await heraa(); if (!valmis) return; lopeta(); kytke(true); moottori.gain.cancelScheduledValues(k.currentTime); moottori.gain.setTargetAtTime(1, k.currentTime, .05); const t0 = k.currentTime; let ka = 0;
    esitys = setInterval(() => { const t = k.currentTime - t0; if (t > 7.5) return lopeta(); const veto = (t > 1 && t < 5) ? 1 : t > 6 ? .25 : 0; ka += raja(veto - ka, -.12, .12); const rpm = t < 1 ? 720 : t < 3 ? 1300 + (t - 1) * 1500 : t < 3.15 ? 4300 - (t - 3) * 9000 : t < 5 ? 2950 + (t - 3.15) * 620 : t < 6 ? 4100 - (t - 5) * 1900 : 2200 - (t - 6) * 100; soita({ rpm, kaasu: ka, nopeus: 0, sisalla: sis, etaisyys: 2, vaihde: t < 3 ? 2 : 3, vaihtaa: t > 3 && t < 3.15, kay: 1 }); }, 16);
  }
  // poliisin sireeni: silmukka on kytkettynä vain soidessaan. Etäisyys vaimentaa, lähestyminen nostaa säveltä
  let sir = null, sirMatka = null; function sireeni(soi, matka = 0, sisalla = false, dt = 0) {
    if (!valmis) return; if (!soi) { if (sir) { const o = sir; sir = null; sirMatka = null; o.g.gain.setTargetAtTime(0, k.currentTime, .08); setTimeout(() => { o.s.stop(); o.g.disconnect(); }, 500); } return; }
    if (!sir) { const s = k.createBufferSource(), g = vahv(0, tausta), f = k.createBiquadFilter(); s.buffer = P.sireeni; s.loop = true; f.type = 'lowpass'; s.connect(f).connect(g); s.start(); sir = { s, g, f }; }
    const v = dt > .001 && sirMatka !== null ? raja((matka - sirMatka) / dt, -45, 45) : 0; sirMatka = matka; sir.g.gain.setTargetAtTime((sisalla ? .4 : .75) / (1 + (matka / 38) ** 1.6), k.currentTime, .08); sir.f.frequency.setTargetAtTime((sisalla ? 1800 : 9000) / (1 + matka / 160), k.currentTime, .1); if (dt > .001) sir.s.playbackRate.setTargetAtTime(343 / (343 + v), k.currentTime, .15);
  }
  // Repliikit haetaan valmiiksi jo ennen ensimmäistä painallusta, muuten puhelun alku jäisi kuulumatta. Kaveri kuuluu puhelimesta
  const puheet = {}; let puhuu = null, puheNro = 0, puhuttu = 0, jonossa = null; for (const [n] of Object.values(PUHEET)) puheet[n] = fetch(`./aanet/puhe/${n}.mp3`).then(v => { if (!v.ok) throw new Error(v.status); return v.arrayBuffer(); }).catch(e => { viat.push(n + ' ' + e.message); return null; });
  async function puhe(avain) {
    const nro = ++puheNro; if (puhuu) { const o = puhuu; puhuu = null; o.g.gain.setTargetAtTime(0, k.currentTime, .02); setTimeout(() => { try { o.s.stop(); } catch {} o.g.disconnect(); }, 150); } const n = PUHEET[avain]?.[0]; jonossa = null; if (!n) { if (k) tausta.gain.setTargetAtTime(1, k.currentTime, .25); return; } if (!k) { jonossa = { avain, a: performance.now() }; return; } // puhelin avaa äänet vasta kun sormi nousee
    const alku = performance.now(); try { const d = await puheet[n]; if (!d) return; const b = d instanceof AudioBuffer ? d : await (puheet[n] = k.decodeAudioData(d)); if (nro !== puheNro || performance.now() - alku > 1500) return;
      const s = k.createBufferSource(), g = vahv(1.7, puheTaso); s.buffer = b; if (avain.startsWith('kaveri')) { const a = k.createBiquadFilter(), y = k.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 380; y.type = 'lowpass'; y.frequency.value = 3300; g.gain.value = 3.4; s.connect(a).connect(y).connect(g); } else s.connect(g);
      s.onended = () => { g.disconnect(); if (puhuu?.s === s) { puhuu = null; tausta.gain.setTargetAtTime(1, k.currentTime, .25); } }; tausta.gain.setTargetAtTime(.34, k.currentTime, .06); s.start(); puhuu = { s, g, avain }; puhuttu++; } catch (e) { viat.push(n + ' ' + (e?.message || e)); } }
  // ohi ajava juna: nauhoitus kulkee kohtauksen kellon mukana. Juna on nauhalla kohdalla 14,3 s, kohtauksessa 22,5 s
  let jun = null, junaData = null; function juna(a, sisalla = false) {
    if (!valmis) return; junaData ||= hae('juna.mp3').then(b => { junaData.b = b; }); const o = a == null ? -1 : a - 8.2, b = junaData.b; if (jun && (o < 0 || Math.abs(k.currentTime - jun.alku - o) > .5)) { const v = jun; jun = null; v.g.gain.setTargetAtTime(0, k.currentTime, .12); setTimeout(() => { v.s.stop(); v.g.disconnect(); }, 700); }
    if (!jun && b && o >= 0 && o < b.duration - .1) { const s = k.createBufferSource(), f = k.createBiquadFilter(), g = vahv(1, tausta); f.type = 'lowpass'; f.frequency.value = 12000; s.buffer = b; s.connect(f).connect(g); s.start(0, o); jun = { s, f, g, alku: k.currentTime - o }; } if (jun) jun.f.frequency.setTargetAtTime(sisalla ? 1500 : 12000, k.currentTime, .08);
  }
  return { sireeni, juna, puhe, get konteksti() { return k; }, get ulos() { return mestari; }, heraa, kaynnista, sammuta, pauke, raketti, nayte, lopeta, set liekki(f) { liekki = f; }, get ahto() { return ahto; },
    moottoriksi(l) { if (l === laji) return Promise.resolve(); if (!T) { laji = l; return Promise.resolve(); } return lataaPankki(l); },
    isku(v) { const nyt = performance.now(); if (nyt - viimeIsku < 250) return; viimeIsku = nyt; kerran('ovi1', Math.min(1.3, .35 + v * .09), 0, .62); }, ovi(auki) { kerran(auki ? 'ovi0' : 'ovi1', .8); },
    saada(o) { Object.assign(taso, o); if (!k) return; mestari.gain.setTargetAtTime(hiljaa ? 0 : taso.kaikki, k.currentTime, .03); for (const n in ryhma) ryhma[n].gain.setTargetAtTime(taso[n] * POHJA[n], k.currentTime, .03); },
    mykista() { hiljaa = !hiljaa; if (k) mestari.gain.setTargetAtTime(hiljaa ? 0 : taso.kaikki, k.currentTime, .05); return hiljaa; },
    get kuvaus() { return !k ? 'ei vielä käynnissä, napauta peliä' : hiljaa ? 'mykistetty' : !valmis ? 'ladataan' : k.state !== 'running' ? `selain pitää ääniä kiinni (${k.state})` : viat.length ? `${viat.length} äänitiedostoa puuttuu: ${viat[0]}` : `toimii (${k.sampleRate} Hz, kello ${k.currentTime.toFixed(1)}, voimakkuus ${huippu()}, ${navigator.audioSession?.type || 'ei istuntoa'}${hiljainen ? hiljainen.paused ? ', apu seis' : ', apu soi' : ''})`; },
    get tila() { return { valmis, viat, juna: !!jun, puhuu: puhuu?.avain || '', puhuttu, sireeni: sir ? +sir.g.gain.value.toFixed(3) : 0, kytketty, huippu: mittari ? +huippu() : 0, kaynnissa, hiljaa, laji, ahto, kuorma, paukkuja, taso: { ...taso }, voimat: Object.fromEntries(Object.entries(silm).map(([n, o]) => [n, +o.g.gain.value.toFixed(3)])), moottori: moottori?.gain.value }; },
    paivita(o) { if (!valmis || esitys) return; if (!kaynnissa && kytketty && k.currentTime - sammui > 2.2) kytke(false); soita(o); } };
}
