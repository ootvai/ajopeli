// Kävelijän liike ilman piirtoa, testattavissa Nodessa (testit/liike.mjs): kävely, juoksu, hyppy ja bhop.
// Bhop: hyppynappi pohjassa hahmo ponnistaa heti maahan osuessaan eikä menetä vauhtia, ja vauhti kasvaa joka hypyllä.
// Ilmassa vauhtia saa lisää myös sivuttain ohjaamalla (A tai D ja hiiri samaan suuntaan), kuten Counter-Strikessä.
export const LIIKE = { kavely: 1.6, juoksu: 5, taakse: -1, kiihtyvyys: 11, hyppy: 4.1, paino: 15, bhopLisa: .45, bhopKatto: 9, katto: 13, ilmaohjaus: 2.6, sivuvauhti: 1, sivuvoima: 40 };
export const uusiLiike = () => ({ x: 0, z: 0, y: 0, suunta: 0, v: 0, ilmassa: false, nousuV: 0, ix: 0, iz: 0, hypyt: 0, maassa: 9, asetu: true });
const kulma = a => Math.atan2(Math.sin(a), Math.cos(a));
// s: { eteen, kaanto, juoksu, hyppy, toive }; toive = suunta johon näppäimillä pyritään (radiaaneina) tai undefined. este(x, z) palauttaa korjatun paikan ja maan korkeuden y
export function liiku(t, s, dt, este) {
  const L = LIIKE, ponnista = () => { t.ilmassa = true; t.nousuV = L.hyppy; t.hypyt++; };
  if (!t.ilmassa) {
    const tav = s.eteen > 0 ? (s.juoksu ? L.juoksu : L.kavely) : s.eteen < 0 ? L.taakse : 0; t.v += Math.max(-dt * L.kiihtyvyys, Math.min(dt * L.kiihtyvyys, tav - t.v)); t.suunta += s.kaanto * dt * 2.5;
    t.maassa += dt; if (t.maassa > .15) t.hypyt = 0; t.ix = -Math.sin(t.suunta) * t.v; t.iz = -Math.cos(t.suunta) * t.v; if (s.hyppy) ponnista();
  } else {
    let v = Math.hypot(t.ix, t.iz);
    if (s.toive !== undefined) {
      const wx = -Math.sin(s.toive), wz = -Math.cos(s.toive), nyt = t.ix * wx + t.iz * wz, lisa = Math.min(L.sivuvauhti - nyt, L.sivuvoima * dt);
      if (lisa > 0 && v < L.katto) { t.ix += wx * lisa; t.iz += wz * lisa; v = Math.hypot(t.ix, t.iz); }
      const m = Math.atan2(-t.ix, -t.iz), d = kulma(s.toive - m); if (v > .3 && Math.abs(d) < 1.3) { const u = m + Math.max(-L.ilmaohjaus * dt, Math.min(L.ilmaohjaus * dt, d)); t.ix = -Math.sin(u) * v; t.iz = -Math.cos(u) * v; }
    }
    if (v > 1) t.suunta += kulma(Math.atan2(-t.ix, -t.iz) - t.suunta) * (t.v < 0 ? 0 : Math.min(1, dt * 12)); t.nousuV -= L.paino * dt; t.y += t.nousuV * dt;
  }
  const ax = t.x, az = t.z, p = este(ax + t.ix * dt, az + t.iz * dt), my = p.y || 0; t.x = p.x; t.z = p.z;
  if (t.asetu) { t.asetu = false; t.ilmassa = false; t.y = my; }
  else if (t.ilmassa) { // seinä vie vauhdin
    const v = Math.hypot(t.ix, t.iz), kx = (t.x - ax) / dt, kz = (t.z - az) / dt, k = Math.hypot(kx, kz); if (k < v * .98) { t.ix = kx; t.iz = kz; }
    if (t.y <= my) { t.y = my; if (t.nousuV <= 0) { // maahan
      const n = Math.hypot(t.ix, t.iz), taakse = t.v < 0; t.ilmassa = false; t.nousuV = 0; t.maassa = 0; t.v = taakse ? -Math.min(n, 1) : n; if (!taakse && n > 1) t.suunta = Math.atan2(-t.ix, -t.iz);
      if (s.hyppy) { if (n > 2.2 && n < L.bhopKatto) { const u = Math.min(L.bhopKatto, n + L.bhopLisa) / n; t.ix *= u; t.iz *= u; t.v = n * u; } ponnista(); } } }
  } else if (my < t.y - .35) { t.ilmassa = true; t.nousuV = 0; } else t.y = my; // reunalta putoaa
  return t;
}
