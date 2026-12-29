// Törmäykset maailman esteisiin (monikulmiot) ja pylväisiin (ympyrät). Auto on kolme ympyrää peräkkäin, kävelijä yksi.
const RU = 12, avain = (i, j) => i * 100003 + j;
export function teeTormays(rata) {
  const ruudut = new Map(), lisaa = (o, x0, x1, z0, z1) => { for (let i = Math.floor(x0 / RU); i <= Math.floor(x1 / RU); i++) for (let j = Math.floor(z0 / RU); j <= Math.floor(z1 / RU); j++) { const k = avain(i, j); let r = ruudut.get(k); if (!r) ruudut.set(k, r = []); r.push(o); } }, V = 1.1;
  for (const e of rata.esteet || []) lisaa({ m: e.monikulmio, h: e.korkeus ?? 3 }, e.minX - V, e.maxX + V, e.minZ - V, e.maxZ + V);
  for (const p of rata.pylvaat || []) lisaa({ p, h: 3 }, p.x - V, p.x + V, p.z - V, p.z + V);
  // syvin osuma: { nx, nz, s } tai null
  function osuma(x, z, r, minKorkeus = 0) {
    let paras = null; const l = ruudut.get(avain(Math.floor(x / RU), Math.floor(z / RU))); if (!l) return null;
    for (const o of l) {
      if (o.h < minKorkeus) continue; let nx, nz, s;
      if (o.p) { nx = x - o.p.x; nz = z - o.p.z; const d = Math.hypot(nx, nz) || 1e-6; s = r + o.p.r - d; nx /= d; nz /= d; }
      else {
        let sis = false, d2 = 1e9; const m = o.m;
        for (let i = 0, k = m.length - 1; i < m.length; k = i++) {
          const [ax, az] = m[k], [bx, bz] = m[i]; if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) sis = !sis;
          const ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), dx = x - ax - ux * t, dz = z - az - uz * t, d = dx * dx + dz * dz; if (d < d2) { d2 = d; nx = dx; nz = dz; }
        }
        const d = Math.sqrt(d2) || 1e-6; nx /= d; nz /= d; if (sis) { nx = -nx; nz = -nz; s = r + d; } else s = r - d;
      }
      if (s > 0 && (!paras || s > paras.s)) paras = { nx, nz, s };
    }
    return paras;
  }
  // siltojen kaiteet: estävät vain kannen päällä olevaa, alta pääsee kulkemaan
  function kaide(x, z, r, y) {
    for (const k of rata.kannet || []) { if (k.rata) continue; const a = x - k.x0, b = z - k.z0, s = a * k.ux + b * k.uz, d = b * k.ux - a * k.uz; if (s < 0 || s > k.L || Math.abs(d) > k.lev / 2 + .6 || Math.abs(y - (k.h0 + (k.h1 - k.h0) * s / k.L)) > 1.3) continue;
      const yli = Math.abs(d) + r + .12 - k.lev / 2; if (yli > 0) { const m = -Math.sign(d); return { nx: -k.uz * m, nz: k.ux * m, s: yli }; } }
    return null;
  }
  return { osuma, kaide,
    pois(x, z, r) { for (let n = 0; n < 4; n++) { const o = osuma(x, z, r); if (!o) break; x += o.nx * o.s; z += o.nz * o.s; } return { x, z }; },
    auto(t) { // siirtää auton irti esteestä ja vie osuman suuntaisen nopeuden; palauttaa iskun voiman m/s
      let isku = 0;
      for (const e of [1.42, 0, -1.42]) for (const haku of [osuma, kaide]) {
        const s = Math.sin(t.suunta), c = Math.cos(t.suunta), o = haku(t.x - s * e, t.z - c * e, .9, haku === kaide ? t.y : 0); if (!o) continue;
        t.x += o.nx * o.s; t.z += o.nz * o.s; const ns = -(o.nx * s + o.nz * c), nv = -o.nx * c + o.nz * s; // normaali auton akseleilla: eteen, vasemmalle
        const v = t.vx * ns + (t.vy + t.kulma * e) * nv; if (v >= 0) continue; const vipu = e * nv, j = (-v + Math.min(1, -v * .15)) / (1 + vipu * vipu / 1.9);
        t.vx += j * ns; t.vy += j * nv; t.kulma += j * vipu / 1.9; t.vx *= 1 - Math.min(.04, Math.abs(j) * .01); isku = Math.max(isku, -v);
      }
      return isku;
    } };
}
