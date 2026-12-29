// Automaattinen tarkkuus puhelimelle: terävin kuva, jolla ajo pysyy noin 60 kuvassa sekunnissa.
export function teeTarkkuus({ ala = 1, yla = 2.4, alku = 1.6, aseta }) {
  let q = alku, katto = yla, aika = 0, n = 0, hyva = 0, odota = 2, edLasku = null, lukittu = false;
  const muuta = v => { q = Math.round(Math.max(ala, Math.min(yla, v)) * 100) / 100; odota = 1; hyva = 0; aseta(q); };
  return { get arvo() { return q; }, get lukittu() { return lukittu; },
    kuva(dt) { // dt = edellisestä kuvasta sekunteina; yksittäiset latausnykäykset ohitetaan
      if (dt <= 0 || dt > .12) return; if (odota > 0) { odota -= dt; return; } aika += dt; n++; if (aika < 1.5) return;
      const fps = n / aika; aika = 0; n = 0;
      if (edLasku) { // auttoiko kevennys? Virransäästö rajoittaa 30 kuvaan, jolloin kuvaa ei kannata sumentaa turhaan
        const { fps: f0, q: q0, kerrat } = edLasku; if (fps < 53 && fps < f0 + 2.5) { if (kerrat >= 2) { edLasku = null; lukittu = true; muuta(edLaskuAlku); return; } } else edLasku = null; }
      if (fps < 53) { if (lukittu || q <= ala) return; if (!edLasku) edLaskuAlku = q; katto = Math.min(katto, q - .1); edLasku = { fps: edLasku ? edLasku.fps : fps, q, kerrat: (edLasku?.kerrat || 0) + 1 }; muuta(q - (fps < 40 ? .35 : .2)); }
      else { if (fps > 57) lukittu = false; hyva = fps > 57 ? hyva + 1 : 0; if (hyva >= 3 && q + .15 <= katto) muuta(q + .15); }
    } };
  var edLaskuAlku;
}
