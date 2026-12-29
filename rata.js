// Testirata: suora, kaupunkimutka ja loivat kaarteet. Korvataan myöhemmin Jokelan reitillä.
import * as THREE from 'three';
const satunnainen = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
function asfaltti() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#3b3c3e'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) { const v = 35 + satunnainen() * 55 | 0; x.fillStyle = `rgba(${v},${v},${v + 2},.5)`; x.fillRect(satunnainen() * 512, satunnainen() * 512, 1.6, 1.6); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function teeRata(sc, puut) {
  const P = [[0, 40], [0, -60], [0, -200], [0, -400], [0, -600], [0, -800], [0, -960], [-14, -1010], [-60, -1030], [-190, -1032], [-240, -1010], [-262, -950], [-250, -840], [-330, -700], [-240, -540], [-310, -380], [-300, -200], [-280, -40], [-250, 90], [-150, 150], [-50, 140], [-10, 112], [0, 75]];
  const kayra = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); kayra.arcLengthDivisions = 1200;
  const pituus = kayra.getLength(), N = Math.round(pituus / 3), pist = kayra.getSpacedPoints(N).slice(0, N);
  const nor = pist.map((p, i) => { const a = pist[(i + N - 1) % N], b = pist[(i + 1) % N], d = b.clone().sub(a).normalize(); return new THREE.Vector3(-d.z, 0, d.x); });
  const nauha = (a, b, y, m, u = 1, katko = 0) => { const v = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const p = pist[i % N], n = nor[i % N]; for (const w of [a, b]) { v.push(p.x + n.x * w, y, p.z + n.z * w); uv.push(w / 4 * u, i * 3 / 4); } if (i < N && !(katko && i % 4 >= katko)) { const q = i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); m.side = THREE.DoubleSide; const o = new THREE.Mesh(g, m); o.receiveShadow = true; sc.add(o); return o; };
  const nurmi = new THREE.MeshStandardMaterial({ color: 0x59603a, roughness: 1 }), maa = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), nurmi); maa.rotation.x = -Math.PI / 2; maa.position.y = -.06; maa.receiveShadow = true; sc.add(maa);
  nauha(-5, 5, -.02, new THREE.MeshStandardMaterial({ color: 0x6d675c, roughness: 1 }));
  nauha(-3.9, 3.9, 0, new THREE.MeshStandardMaterial({ map: asfaltti(), color: 0xb0b2b6, roughness: .42, metalness: 0 }));
  const viiva = new THREE.MeshStandardMaterial({ color: 0xd8d8d2, roughness: .6 }); nauha(-3.55, -3.43, .012, viiva); nauha(3.43, 3.55, .012, viiva); nauha(-.06, .06, .012, viiva.clone(), 1, 1);
  const etaisyys = (x, z) => { let m = 1e9; for (const p of pist) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
  // puut
  const L = [], arvo = () => { const a = satunnainen(); return a < .4 ? 'kuusi' : a < .6 ? 'manty' : a < .82 ? 'koivu' : a < .88 ? 'manty2' : a < .92 ? 'pihlaja' : a < .95 ? 'vaahtera' : 'tiheikko'; };
  for (let i = 0; i < 9000 && L.length < 3000; i++) { const x = -560 + satunnainen() * 800, z = -1250 + satunnainen() * 1600, d = etaisyys(x, z); if (d > 10 && d < 110) { const laji = d < 14 ? (satunnainen() < .6 ? 'pensas' : 'koivu') : arvo(); L.push({ laji, x, z, korkeus: puut.lajit[laji] * (laji === 'koivu' ? 1.3 : 1) * (.7 + satunnainen() * .5) }); } }
  sc.add(puut.istuta(L));
  return { alku: { x: 1.75, z: 20, suunta: 0 }, etaisyys, pituus, rajoitus: () => 60 };
}
