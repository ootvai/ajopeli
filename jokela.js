// Jokelan reitti pelimaailmana. Aineisto: jokela/muunna.py -> kartta/jokela.bin
// © OpenStreetMapin tekijät (ODbL) · Maanmittauslaitos (CC BY 4.0)
import * as THREE from 'three';
import * as PIHA from './jokela_piha.js';
import * as PYS from './jokela_pysaytys.js';
import * as KES from './jokela_keskusta.js';

// ---------- aineisto ----------
const osoite = new URL('./kartta/jokela.bin', import.meta.url);
async function lataa() {
  let raaka;
  if (osoite.protocol === 'file:') raaka = await (await import('node:fs/promises')).readFile(osoite);
  else { const v = await fetch(osoite); if (!v.ok) throw new Error('Jokelan kartta ei latautunut: ' + v.status); raaka = new Uint8Array(await v.arrayBuffer()); }
  const pura = raaka[0] === 0x1f && raaka[1] === 0x8b;      // palvelin on voinut jo purkaa pakkauksen
  const b = pura ? await new Response(new Blob([raaka]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raaka.buffer.slice(raaka.byteOffset, raaka.byteOffset + raaka.byteLength);
  const n = new DataView(b).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), T = { i2: Int16Array, u2: Uint16Array, u4: Uint32Array, u1: Uint8Array }, t = {};
  for (const [k, [d, o, c]] of Object.entries(m.taulut)) t[k] = new T[d](b, 4 + n + o, c);
  return { ...m, t };
}
const D = await lataa(), S = D.skaala, NV = D.t.vx.length, NT = D.t.luokat.length, KOL = D.t.kolmiot, LUO = D.t.luokat;
const VX = Float32Array.from(D.t.vx, v => v * S.xz), VZ = Float32Array.from(D.t.vz, v => v * S.xz + S.oz), VY = Float32Array.from(D.t.vy, v => v * S.y + S.y0);
export const tekijat = '© OpenStreetMapin tekijät (ODbL) · Maanmittauslaitos, Väylävirasto/Digiroad, Syke/Ryhti, Suomen metsäkeskus (CC BY 4.0)';

// ---------- maanpinnan kyselyt: sama kolmioverkko kuin kuvassa ----------
const RU = 8; let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9; for (let i = 0; i < NV; i++) { ax = Math.min(ax, VX[i]); bx = Math.max(bx, VX[i]); az = Math.min(az, VZ[i]); bz = Math.max(bz, VZ[i]); }
const RW = Math.ceil((bx - ax) / RU) + 1, RH = Math.ceil((bz - az) / RU) + 1, alkuI = new Uint32Array(RW * RH + 1); let lista;
{ const kay = f => { for (let t = 0; t < NT; t++) { const a = KOL[t * 3], b = KOL[t * 3 + 1], c = KOL[t * 3 + 2], i0 = (Math.min(VX[a], VX[b], VX[c]) - ax) / RU | 0, i1 = (Math.max(VX[a], VX[b], VX[c]) - ax) / RU | 0, j0 = (Math.min(VZ[a], VZ[b], VZ[c]) - az) / RU | 0, j1 = (Math.max(VZ[a], VZ[b], VZ[c]) - az) / RU | 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * RW + i, t); } };
  kay(r => alkuI[r + 1]++); for (let i = 0; i < RW * RH; i++) alkuI[i + 1] += alkuI[i]; lista = new Uint32Array(alkuI[RW * RH]); const p = alkuI.slice(); kay((r, t) => lista[p[r]++] = t); }
const osuma = { t: -1, y: 0 };
function etsi(x, z) {
  osuma.t = -1; const i = Math.floor((x - ax) / RU), j = Math.floor((z - az) / RU); if (i < 0 || j < 0 || i >= RW || j >= RH) return osuma; const r = j * RW + i; let paras = -1e-4;
  for (let q = alkuI[r]; q < alkuI[r + 1]; q++) { const t = lista[q], a = KOL[t * 3], b = KOL[t * 3 + 1], c = KOL[t * 3 + 2], dx1 = VX[b] - VX[a], dz1 = VZ[b] - VZ[a], dx2 = VX[c] - VX[a], dz2 = VZ[c] - VZ[a], d = dx1 * dz2 - dx2 * dz1, px = x - VX[a], pz = z - VZ[a], u = (px * dz2 - dx2 * pz) / d, v = (dx1 * pz - px * dz1) / d, m = Math.min(u, v, 1 - u - v);
    if (m > paras) { paras = m; osuma.t = t; osuma.y = VY[a] + u * (VY[b] - VY[a]) + v * (VY[c] - VY[a]); if (m > 1e-4) break; } }
  return osuma;
}
const KANNET = D.kannet.map(([x0, z0, x1, z1, lev, h0, h1, rata, katu]) => { const L = Math.hypot(x1 - x0, z1 - z0); return { x0, z0, ux: (x1 - x0) / L, uz: (z1 - z0) / L, L, lev, h0, h1, rata, katu }; });
function kansi(x, z, reuna = 0) { let k0 = null; for (const k of KANNET) { const px = x - k.x0, pz = z - k.z0, s = px * k.ux + pz * k.uz; if (s < 0 || s > k.L || Math.abs(pz * k.ux - px * k.uz) > k.lev / 2 + reuna) continue; if (!k0 || !k.rata) k0 = { k, y: k.h0 + (k.h1 - k.h0) * s / k.L }; } return k0; }
function maa(x, z) { const o = etsi(x, z); return o.t < 0 ? 0 : o.y; }
// y on vapaaehtoinen: sillan alla kulkiessa anna auton korkeus, niin saat alemman tien
let POHJA; function korkeus(x, z, y = 1e9) { const k = kansi(x, z); if (k && k.y < y + 1.2) return k.y; const l = PIHA.laatta(x, z); return l ? (POHJA ??= PIHA.talonPohja(maa)) + l : maa(x, z); }
function pinta(x, z, y = 1e9) { const k = kansi(x, z); if (k && k.y < y + 1.2) return k.k.rata ? 'sepeli' : k.k.katu ? 'ajorata' : 'jalka'; const o = etsi(x, z); return o.t < 0 ? null : D.pinnat[LUO[o.t]]; }
const tiella = (x, z, y) => { const p = pinta(x, z, y); return p === 'ajorata' || p === 'piha_asfaltti' || p === 'pihapinta' || p === 'sorapiha'; };
const RP = []; for (let i = 0; i < D.reitti.length; i += 2) RP.push({ x: D.reitti[i], z: D.reitti[i + 1] });
{ let s = 0; RP.forEach((p, i) => { if (i) s += Math.hypot(p.x - RP[i - 1].x, p.z - RP[i - 1].z); p.s = s; }); }
function lahin(x, z) { let m = 1e18, s = 0; for (let i = 1; i < RP.length; i++) { const a = RP[i - 1], b = RP[i], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l)), d = (a.x + dx * t - x) ** 2 + (a.z + dz * t - z) ** 2; if (d < m) { m = d; s = a.s + Math.sqrt(l) * t; } } return { etaisyys: Math.sqrt(m), matka: s }; }
const etaisyys = (x, z) => lahin(x, z).etaisyys;
const NOP = D.nopeudet.map(([v, c]) => ({ v, c }));
function rajoitus(x, z) {                                                // km/h: reitillä reitin mukaan, sivukaduilla lähin Digiroad-linkki
  const l = lahin(x, z); if (l.etaisyys < 6) return D.rajoitukset.filter(r => r[0] <= l.matka).at(-1)[1]; let m = 400, v = 0;
  for (const n of NOP) for (let i = 2; i < n.c.length; i += 2) { const ax_ = n.c[i - 2], az_ = n.c[i - 1], dx = n.c[i] - ax_, dz = n.c[i + 1] - az_, t = Math.max(0, Math.min(1, ((x - ax_) * dx + (z - az_) * dz) / (dx * dx + dz * dz || 1))), d = (ax_ + dx * t - x) ** 2 + (az_ + dz * t - z) ** 2; if (d < m) { m = d; v = n.v; } } return v;
}

// ---------- satunnaisuus ja pinnat ----------
const siemen = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function kohinakuva() {
  const n = 512, d = new Uint8Array(n * n * 4), R = siemen(11), hila = k => { const v = Float32Array.from({ length: k * k }, R); return (x, y) => { x *= k / n; y *= k / n; const i = x | 0, j = y | 0; let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = v[j % k * k + i % k], b = v[j % k * k + (i + 1) % k], c = v[(j + 1) % k * k + i % k], e = v[(j + 1) % k * k + (i + 1) % k]; return a + (b - a) * f + (c - a) * g + (a - b - c + e) * f * g; }; };
  const h = [4, 8, 16, 32, 64, 128].map(hila), lehdet = new Float32Array(n * n);
  for (let i = 0; i < 520; i++) { const x = R() * n, y = R() * n, a = R() * 6.3, l = 3 + R() * 3, w = l * .55, v = .45 + R() * .55; for (let q = -6; q <= 6; q++) for (let p = -6; p <= 6; p++) { const u = p * Math.cos(a) + q * Math.sin(a), t = q * Math.cos(a) - p * Math.sin(a); if ((u / l) ** 2 + (t / w) ** 2 < 1) lehdet[((y + q + n | 0) % n) * n + (x + p + n | 0) % n] = v; } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, a = h.map(f => f(x, y)); d[i * 4] = 255 * (.6 * R() + .4 * a[5]); d[i * 4 + 1] = 255 * (.5 * a[2] + .3 * a[3] + .2 * a[4]); d[i * 4 + 2] = 255 * (.5 * a[0] + .3 * a[1] + .2 * a[2]); d[i * 4 + 3] = 255 * lehdet[i]; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const V3 = a => a.map(h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); });
//            ajorata   p.asfaltti reunakivi  jalka     saareke   sora      piennar   sepeli    vesi      aukio     kentta    pelto     metsa     nurmi     piha      muu
const VARI = [0x3b3c3f, 0x6e6b65, 0x9a968e, 0x8a7668, 0xaaa69b, 0x7d7260, 0x5f5a4c, 0x69645e, 0x1c2322, 0x77736c, 0x6b6a4e, 0x6b5b3c, 0x4c452e, 0x5c6636, 0x5b6236, 0x5f5f3b, 0x5c5b59, 0x716c66];
// Vuodenajan värit yhdessä paikassa. lumi 0..1 peittää maan, katot ja ajoradan reunat; lehti = pudonneet lehdet; heina = heinikon sävy
export const KAUSI = { syksy: { lumi: 0, lehti: 1, heina: 0xffffff, pensas: 0x4d5a2c }, talvi: { lumi: 1, lehti: 0, heina: 0xe8dcc0, pensas: 0x39452c } };
const KARH = [.42, .5, .6, .5, .7, .9, .95, .95, .05, .55, .95, 1, 1, 1, 1, 1, .8, .95];
const RAKEI = [.8, .8, .4, .7, .45, .7, .8, 1.1, 0, .4, .5, .7, .9, .7, .7, .8, 1.1, 1.2];     // hienon rakeen voima
const LAIKKU = [.35, .4, .2, .35, .3, .4, .6, .3, .2, .3, .5, .6, .9, .8, .8, .9, .5, .5];
const LEHTI = [.10, .12, .3, .3, .25, .4, .7, .12, 0, .2, .25, 0, 1, .6, .65, .5, .3, .35];     // pudonneiden lehtien määrä
function maamateriaali(kohina, kausi) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { kohina: { value: kohina }, pv: { value: V3(VARI) }, pk: { value: KARH }, pr: { value: RAKEI }, pl: { value: LAIKKU }, pe: { value: LEHTI.map(v => v * kausi.lehti) }, lumi: { value: kausi.lumi } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float laji;flat varying float vL;varying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=laji;vM=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D kohina;uniform vec3 pv[18];uniform float pk[18],pr[18],pl[18],pe[18],lumi;flat varying float vL;varying vec3 vM;float karh=1.;`)
      .replace('#include <color_fragment>', `int L=int(vL+.5);vec2 w=vM.xz;vec4 a=texture2D(kohina,w*.23),b=texture2D(kohina,w*.041+.37),c=texture2D(kohina,w*.0067);
      vec3 k=pv[L];float r=(a.r-.45)*pr[L]+(a.g-.5)*pr[L]*.6,l=(b.g-.5)*pl[L]+(c.b-.5)*pl[L]*1.2;k*=max(.25,1.+r+l);karh=pk[L];
      if((L>=12&&L<16)||L==6){float kel=smoothstep(.45,.62,b.b*.6+c.g*.4);k=mix(k,k*vec3(1.35,1.12,.62),kel*.7);k=mix(k,k*vec3(.55,.5,.5),smoothstep(.56,.7,a.g)*.5);}
      if(L==0||L==1||L==3){float ry=(a.g-.5)*.10+(a.r-.5)*.03,mu=smoothstep(.44,.62,b.g*.55+c.b*.45+ry),pt=smoothstep(.605,.65,b.b*.5+b.g*.5+ry);if(L==3)pt*=.35;if(L==1){pt*=.4;mu*=.45;}if(L==3){vec2 q=w*vec2(1.6,3.2);q=vec2(w.x+w.y,w.y-w.x)*2.2;vec2 v=abs(fract(q)-.5);k*=1.-.22*smoothstep(.45,.49,max(v.x,v.y))*smoothstep(28.,8.,length(vViewPosition));}k*=mix(1.,.62,mu);karh=mix(karh+(a.r-.5)*.12,.24,mu);karh=mix(karh,.05,pt);k=mix(k,k*.55,pt);
        }
      if(L==17){vec2 y=w-vec2(-348.,-1516.);float hi=smoothstep(-2.,7.,dot(y,vec2(-.8,.6))+(b.g-.5)*16.+(a.g-.5)*4.),as=smoothstep(1.,9.,dot(y,vec2(.8,.25))+(b.b-.5)*14.+(a.g-.5)*3.),tu=smoothstep(8.5,3.5,length((w-vec2(-369.,-1537.))*vec2(.8,1.))+(b.g-.5)*9.);
        k=mix(k,vec3(.37,.275,.165)*(.75+.6*a.r),hi*.9);k=mix(k,vec3(.10,.10,.105)*(.75+.6*a.r),as*.8);k=mix(k,vec3(.042,.04,.04)*(.7+.7*a.r),tu*.9);
        float uv=0.;vec2 c1=w-vec2(-341.5,-1541.),c2=w-vec2(-378.,-1527.),c3=w-vec2(-351.,-1497.);for(int i=0;i<4;i++){float d=floor(float(i)*.5)*4.1+mod(float(i),2.)*1.5,j=(c.g-.5)*3.;uv+=smoothstep(.24,.08,abs(length(c1)-15.5-d+j))+smoothstep(.24,.08,abs(length(c2)-16.-d-j))+smoothstep(.24,.08,abs(length(c3)-8.-d+j));}k*=1.-.42*clamp(uv,0.,1.)*smoothstep(.3,.55,b.b+a.g*.25);
        float la=smoothstep(.64,.70,b.b*.55+b.g*.45+(a.g-.5)*.12);k*=1.-.45*la;karh=mix(karh,.12,la*la);}
      if(L==8){karh=.045+.05*a.g;}
      float leh=step(1.-pe[L]*.95*smoothstep(.2,.75,c.g*.5+b.b*.5),a.a)*step(.01,a.a);vec3 lv=mix(vec3(.42,.21,.04),vec3(.55,.40,.07),fract(a.a*7.3));
      float et=smoothstep(70.,14.,length(vViewPosition));k=mix(k,lv*(.5+.6*a.r),leh*(.25+.6*et));karh=mix(karh,.7,leh);
      if(lumi>0.){float sy=(L==0?.30:L==1||L==3?.62:L==2?.55:L==8?.9:1.)*lumi,pe2=smoothstep(1.-sy,1.12-sy*.9,b.g*.55+b.b*.3+a.g*.22);vec3 lu=vec3(.78,.82,.88)*(.9+.14*a.g+.08*(a.r-.5));k=mix(k,lu,L>=4?mix(pe2,1.,.9):pe2);karh=mix(karh,.75,L>=4?1.:pe2);}
      diffuseColor.rgb=k;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(karh,.04,1.);');
  };
  return m;
}
// Rakennusten ja rakenteiden yhteinen materiaali: kuvio tulee kärjen lajista, joten yksi piirtokutsu lohkoa kohti
const K = { sileä: 0, pysty: 1, vaaka: 2, tiili: 3, elementti: 4, tiilikatto: 5, peltikatto: 6, huopa: 7, ikkuna: 8, ovi: 9, lasi: 10, poimu: 11, pensas: 12, polkky: 13, metalli: 14, verkko: 15 };
function rakennemateriaali(kohina, kausi) {
  const m = new THREE.MeshStandardMaterial({ roughness: .85, vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.kohina = { value: kohina }; s.uniforms.lumi = { value: kausi.lumi };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float laji;attribute vec2 suv;flat varying float vL;varying vec2 vS;varying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=laji;vS=suv;vY=normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D kohina;uniform float lumi;flat varying float vL;varying vec2 vS;varying float vY;float karh=.85;vec3 hehku=vec3(0.);
      float viiva(float v,float lev){float f=fwidth(v),d=abs(fract(v)-.5);float o=smoothstep(.5-lev-f,.5-lev+f*.5,d);return mix(o,lev*2.,clamp(f*1.6,0.,1.));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      int L=int(vL+.5);vec3 k=diffuseColor.rgb;vec4 a=texture2D(kohina,vS*.21),b=texture2D(kohina,vS*.033+.2);
      if(L!=8&&L!=10)k*=.86+.28*mix(a.g,b.b,.5)+(a.r-.5)*.08;
      if(L==1){k*=1.-.42*viiva(vS.x*7.,.07);karh=.8;}
      else if(L==2){k*=1.-.4*viiva(vS.y*7.,.07);karh=.8;}
      else if(L==3){float r=floor(vS.y*13.);float s1=viiva(vS.y*13.,.09),s2=viiva(vS.x*3.7+mod(r,2.)*.5,.035);float kk=fract(sin(dot(vec2(floor(vS.x*3.7+mod(r,2.)*.5),r),vec2(12.9,78.2)))*43758.5);float f=clamp(1.-fwidth(vS.y*13.),0.,1.);k*=1.+(kk-.5)*.35*f;k=mix(k,vec3(.42,.40,.37),max(s1,s2)*.65);}
      else if(L==4){k*=1.-.5*max(viiva(vS.x/3.1,.006),viiva(vS.y/2.9,.006));k*=.92+.16*b.g;}
      else if(L==5){k*=.72+.42*abs(sin(vS.x*10.5))*clamp(1.-fwidth(vS.x*3.4),.3,1.);k*=1.-.4*viiva(vS.y*2.8,.09);karh=.55;}
      else if(L==6){k*=1.-.35*viiva(vS.x*2.,.05);karh=.32;}
      else if(L==7){karh=.6;k*=.8+.4*b.g;k*=1.-.6*smoothstep(.55,.62,b.b);karh=mix(karh,.08,smoothstep(.55,.62,b.b));}
      else if(L==8){vec2 u=fract(vS);float id=floor(vS.x)+floor(vS.y)*7.;vec2 e=min(u,1.-u);float kar=step(e.x,.075)+step(e.y,.07);bool ru=mod(floor(vS.y),2.)>.5;float puite=step(abs(u.x-.5),.03);if(ru)puite=max(puite,max(step(abs(fract(u.x*2.)-.5),.03),step(abs(fract(u.y*3.+.5)-.5),.035)));float h=fract(sin(id*91.7)*4375.5);
        vec3 las=mix(vec3(.022,.026,.03),vec3(.06,.065,.07),u.y);float ver=step(u.x,.1+.22*h)+step(1.-.1-.22*h,u.x);if(h>.35)las=mix(las,vec3(.30,.29,.26)*(.7+.3*sin(u.x*70.)),min(ver,1.)*.8);
        bool auki=h>.86;if(auki&&kar<.5)hehku=vec3(1.,.62,.28)*.42*(.6+.4*u.y);if(h<.2&&u.y>.45)las=vec3(.35,.35,.33);
        if(kar+puite>.5){karh=.6;}else{k=las;karh=.05;}}
      else if(L==9){vec2 u=vS;float p=step(.18,u.x)*step(u.x,.82)*step(.5,u.y)*step(u.y,.86);k*=1.-.35*step(.08,u.x)*step(u.x,.92)*viiva(u.x*6.,.05);k=mix(k,vec3(.05,.055,.06),p);karh=mix(.6,.08,p);if(abs(u.x-.88)<.025&&abs(u.y-.45)<.06)k=vec3(.5);}
      else if(L==10){vec2 u=fract(vec2(vS.x/1.9,vS.y));float kar=step(u.x,.03)+step(.97,u.x)+step(u.y,.03)+step(.96,u.y);float ru=floor(vS.x/1.9),h=fract(sin(ru*37.3+vL)*4375.5),h2=fract(h*17.3);vec3 si=mix(vec3(.035,.038,.042),vec3(.11,.10,.085),smoothstep(.75,.2,u.y))*(1.-.4*step(.5,fract(vS.x*.8+h)));if(h>.72&&u.y>.12&&u.y<.8&&u.x>.12&&u.x<.88)si=mix(vec3(.35,.09,.06),mix(vec3(.10,.22,.32),vec3(.45,.40,.12),step(.6,h2)),step(.3,h2));k=kar>.5?k:si;karh=kar>.5?.5:.05;if(kar<.5)hehku=vec3(1.,.86,.62)*.14*smoothstep(.45,.95,vS.y);}
      else if(L==11){k*=.75+.35*abs(sin(vS.x*16.))*clamp(1.-fwidth(vS.x*5.),.3,1.);karh=.45;}
      else if(L==12){vec4 n=texture2D(kohina,vS*.9);k*=.45+1.1*n.g+.5*(n.r-.5);karh=1.;}
      else if(L==13){float p=step(.5-.21,abs(fract(vS.y/.62)-.5));float f=clamp(1.-fwidth(vS.y/.62)*1.4,0.,1.);float si=step(abs(vS.x),1.27);k=mix(vec3(.14,.13,.118)*(.5+a.r),vec3(.30,.29,.27),mix(.42,p,f)*si);karh=.9;}
      else if(L==14){karh=.35;}
      else if(L==15){vec2 g=vec2(vS.x+vS.y,vS.x-vS.y)*9.;float f=max(fwidth(g.x),fwidth(g.y));float q=max(viiva(g.x,.08),viiva(g.y,.08));if(f<.6?q<.35:mod(gl_FragCoord.x+gl_FragCoord.y,3.)>.5)discard;}
      if(lumi>0.&&vY>.45&&L!=13){float q=lumi*smoothstep(.12,.3,a.g*.4+b.g*.6);k=mix(k,vec3(.80,.84,.90),q*.95);karh=mix(karh,.8,q);}
      diffuseColor.rgb=k;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=karh;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hehku;');
  };
  return m;
}

// ---------- geometrian kokoaja ----------
class Kasa {
  constructor() { this.p = []; this.n = []; this.c = []; this.l = []; this.u = []; this.i = []; }
  karki(x, y, z, nx, ny, nz, c, l, u, v) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c.r, c.g, c.b); this.l.push(l); this.u.push(u, v); return this.p.length / 3 - 1; }
  nelio(a, b, c, d, vari, laji, ua = [0, 0, 1, 0, 1, 1, 0, 1]) {    // vastapäivään ulkoa katsoen
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
    const s = [a, b, c, d].map((p, k) => this.karki(p[0], p[1], p[2], nx, ny, nz, vari, laji, ua[k * 2], ua[k * 2 + 1])); this.i.push(s[0], s[1], s[2], s[0], s[2], s[3]);
  }
  laatikko(cx, cz, y0, y1, lx, lz, k, vari, laji = 0, paalla = true) {   // k = kierto, paikallinen x-akseli (cos k, sin k)
    const c = Math.cos(k), s = Math.sin(k), P = (a, b, y) => [cx + a * c - b * s, y, cz + a * s + b * c], X = lx / 2, Z = lz / 2, h = y1 - y0;
    for (const [a, b, e, f, l] of [[-X, Z, X, Z, lx], [X, Z, X, -Z, lz], [X, -Z, -X, -Z, lx], [-X, -Z, -X, Z, lz]]) this.nelio(P(a, b, y0), P(e, f, y0), P(e, f, y1), P(a, b, y1), vari, laji, [0, 0, l, 0, l, h, 0, h]);
    if (paalla) this.nelio(P(-X, Z, y1), P(X, Z, y1), P(X, -Z, y1), P(-X, -Z, y1), vari, laji, [0, 0, lx, 0, lx, lz, 0, lz]);
  }
  taso(mon, y, vari, laji, kx = 1, kz = 0) {                             // vaaka- tai vino monikulmio, y = luku tai funktio
    const f = THREE.ShapeUtils.triangulateShape(mon.map(p => new THREE.Vector2(p[0], p[1])), []), h = typeof y === 'function' ? y : () => y;
    for (const t of f) { let [a, b, c] = t.map(i => mon[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0) [b, c] = [c, b];
      const A = [a[0], h(...a), a[1]], B = [b[0], h(...b), b[1]], C = [c[0], h(...c), c[1]], n = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).cross(new THREE.Vector3(C[0] - A[0], C[1] - A[1], C[2] - A[2])).normalize();
      this.i.push(...[A, B, C].map(q => this.karki(...q, n.x, n.y, n.z, vari, laji, q[0] * kx + q[2] * kz, -q[0] * kz + q[2] * kx))); }
  }
  geometria() { const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); F('position', this.p, 3); F('normal', this.n, 3); F('color', this.c, 3); F('laji', this.l, 1); F('suv', this.u, 2); g.setIndex(this.i); return g; }
}
const ala = q => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const parit = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
function levita(q, d) {                                                  // q niin päin, että ulkonormaali = (dz, -dx)
  const n = q.length; return q.map((p, i) => { const a = q[(i + n - 1) % n], b = q[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, n1 = [u[1] / lu, -u[0] / lu], n2 = [v[1] / lv, -v[0] / lv], s = Math.max(.5, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * d / s, p[1] + (n1[1] + n2[1]) * d / s]; });
}
function leikkaa(q, f) { const o = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], da = f(a), db = f(b); if (da >= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; }

// ---------- rakennukset ----------
const vh = h => new THREE.Color(h);
const SEINA = [0xc9b26a, 0xd8cfb8, 0x8c3226, 0xe0ddd2, 0xb98f52, 0x7a8790, 0x9aa58c, 0xcbbfa6, 0x6f3a2a, 0xd9c48c, 0x565b5e, 0xe6e2d8].map(vh), TIILI = [0x8a4a34, 0xa66a4a, 0xc2a47e, 0x74382a, 0xb9ac98].map(vh);
const KATTO = [[0x3b3d40, 6], [0x5a2f26, 5], [0x34302e, 5], [0x6b3328, 5], [0x4a4d4f, 6], [0x40352f, 5]].map(([a, b]) => [vh(a), b]), VALK = vh(0xdedbd2), BET = vh(0x8d8a84), TUMMA = vh(0x2c2e30), HARMAA = vh(0x9fa19f);
const KAUPPA = { x: 276.3, z: -657.1, r: 48, kyltti: [262, 3.2, -676] }; // reitin ruokakauppa; kyltin paikka tarkentuu piirrettäessä
const KYLTIT = ['RUOKAKAUPPA', 'APTEEKKI', 'PIZZERIA', 'KAHVILA', 'PARTURI', 'KUKKAKAUPPA', 'JOKEN GRILLI', 'KAUPPA', 'LOUNAS', 'JOKELA', '← 1421 Hyvinkää', 'Asema  P  ↑'];
function rakennus(k, kh_, kyltit, r, nro, [ker, mat, aika, katto_], asu_) { // kh_ = lähikerros: karmit ja nurkkalaudat, piirretään vain läheltä
  const [koodi, tasa, , , kul, cx, cz, m] = r, raysta = asu_?.raysta ?? r[2], harja = asu_?.harja ?? r[3], laji = koodi % 10, kauppa = koodi >= 10, R = siemen(nro * 7919 + 13); R(); R(); let q = parit(m); if (ala(q) < 0) q = q.reverse();
  // ulkonormaali (dz,-dx) kun ala > 0 (x oikealle, z alas)
  let y0 = 1e9, y1 = -1e9; for (const p of q) { const h = maa(...p); y0 = Math.min(y0, h); y1 = Math.max(y1, h); } y1 = Math.min(y1, y0 + 1.2); const pohja = (y0 + y1) / 2, E = pohja + raysta, H = pohja + harja, A = ala(q);
  const ax_ = Math.cos(kul), az_ = Math.sin(kul), dd = p => (p[0] - cx) * -az_ + (p[1] - cz) * ax_, pl = Math.max(...q.map(p => Math.abs(dd(p)))) || 1, ks = tasa ? 0 : (H - E) / pl, kh = p => tasa ? E : H - ks * Math.abs(dd(p));
  const iso = A > 300; let seina, sl, [kv, kl] = KATTO[R() * KATTO.length | 0]; const t = R();
  if (laji === 0) { if (t < .68) { seina = SEINA[R() * SEINA.length | 0]; sl = R() < .55 ? K.vaaka : K.pysty; } else { seina = TIILI[R() * TIILI.length | 0]; sl = K.tiili; } }
  else if (laji === 1) { seina = R() < .45 ? SEINA[2] : SEINA[R() * SEINA.length | 0]; sl = K.pysty; }
  else if (laji === 3) { seina = R() < .5 ? TIILI[R() * 5 | 0] : SEINA[R() * 6 | 0]; sl = R() < .5 ? K.tiili : K.pysty; if (sl === K.tiili && !TIILI.includes(seina)) seina = TIILI[1]; }
  else if (laji === 4) { sl = R() < .55 ? K.elementti : K.tiili; seina = sl === K.tiili ? TIILI[R() * 5 | 0] : [vh(0xc9c4b6), vh(0xd5cdb8), vh(0xb9b5ab), vh(0xc9b79a)][R() * 4 | 0]; }
  else if (laji === 5) { sl = R() < .6 ? K.tiili : K.poimu; seina = sl === K.tiili ? TIILI[R() * 5 | 0] : [vh(0xb8bab8), vh(0x8c9296), vh(0xcfc9ba)][R() * 3 | 0]; }
  else if (laji === 6) { sl = K.poimu; seina = [vh(0xa9adad), vh(0x7f8a92), vh(0xb7ab92)][R() * 3 | 0]; }
  else { sl = R() < .6 ? K.tiili : K.vaaka; seina = sl === K.tiili ? TIILI[R() * 3 | 0] : SEINA[0]; }
  // Ryhdin julkisivutieto ohittaa arvauksen: 1 betoni 2 tiili 3 metalli 4 kivi 5 puu
  if (mat === 5 && laji !== 2) { if (sl === K.tiili || sl === K.elementti || sl === K.poimu) seina = SEINA[R() * SEINA.length | 0]; sl = aika === 1 || R() < .6 ? K.pysty : K.vaaka; } else if (mat === 2) { if (sl !== K.tiili) seina = TIILI[R() * 5 | 0]; sl = K.tiili; } else if (mat === 1 || mat === 4) { sl = laji === 4 ? K.elementti : K.sileä; seina = [vh(0xc9c4b6), vh(0xd5cdb8), vh(0xb9b5ab), vh(0xc9b79a)][R() * 4 | 0]; } else if (mat === 3) { sl = K.poimu; seina = [vh(0xb8bab8), vh(0x8c9296), vh(0x7f8a92)][R() * 3 | 0]; }
  if (tasa) { kv = vh(0x37383a); kl = K.huopa; }
  if (katto_) { kv = vh(katto_); if (!tasa) kl = kv.r > kv.g * 1.9 && laji !== 5 ? K.tiilikatto : kv.getHSL({}).l > .3 || laji >= 5 ? K.peltikatto : kl; }
  if (asu_) ({ seina, sl, kv, kl } = asu_);
  const lahella = etaisyys(cx, cz) < 95, puuta = sl === K.pysty || sl === K.vaaka, ruudut = aika === 1 || (puuta && R() < .55) ? 1 : 0, lista = laji !== 1 && seina !== SEINA[3] && seina !== SEINA[11] ? VALK : HARMAA;
  if (laji === 2) {                                                      // katos: tolpat ja katto
    const g = levita(q, .15); for (const p of q) k.laatikko(p[0], p[1], maa(...p) - .1, kh(p), .14, .14, kul, A > 60 ? HARMAA : SEINA[8]); katto(g, .15); if (A < 60 && R() < .6) seinat(false, q, (a, b, i) => i % 4 === 1); return;
  }
  seinat(true, q); katto(levita(q, tasa ? .02 : laji === 1 ? .3 : .55), .2);
  function katto(g, paks) {
    const vino = p => kh(p) + .06, osat = tasa ? [g] : [leikkaa(g, dd), leikkaa(g, p => -dd(p))];
    for (const o of osat) if (o.length > 2) k.taso(o, tasa ? E : (x, z) => vino([x, z]), kv, kl, ax_, az_);
    const vari = tasa ? kv : R() < .7 ? VALK : seina;
    for (const o of osat) for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; if (!tasa && Math.abs(dd(a)) < .01 && Math.abs(dd(b)) < .01) continue; const ya = tasa ? E + .38 : vino(a), yb = tasa ? E + .38 : vino(b), p = tasa ? .5 : paks; k.nelio([b[0], yb - p, b[1]], [a[0], ya - p, a[1]], [a[0], ya, a[1]], [b[0], yb, b[1]], vari, tasa ? K.metalli : 0); }
  }
  function seinat(taydet, q, ehto) {
    const n = q.length; let pisin = 0, kohti = 0, pp = -1, pk = -1; for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > pp) { pp = l; pisin = i; } const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, v = l * (l > 5 ? 1 : .2) * (1 + .03 * (etaisyys(mx, mz) - etaisyys(mx + nx * 8, mz + nz * 8)) * 8); if (v > pk) { pk = v; kohti = i; } }
    const kerr = Math.max(1, Math.min(ker && laji < 5 ? ker : 99, Math.round((Math.max(raysta, tasa ? 0 : raysta + (harja - raysta) * .55) - .3) / (laji >= 5 ? 3.6 : 2.85)))), pohjay = y0 - .7;
    for (let i = 0; i < n; i++) {
      if (ehto && !ehto(0, 0, i)) continue; const a = q[i], b = q[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) continue; const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, nx = uz, nz = -ux, P = (s, y, o = 0) => [a[0] + ux * s + nx * o, y, a[1] + uz * s + nz * o];
      const ta = kh(a), tb = kh(b), da = dd(a), db = dd(b), sokk = laji === 1 || laji === 2 ? .12 : .38;
      // ulkoa katsoen vastapäivään: b -> a
      if (taydet) k.nelio(P(l, pohjay, .03), P(0, pohjay, .03), P(0, pohja + sokk, .03), P(l, pohja + sokk, .03), BET, 0);
      const sein = (s0, s1, h0, h1) => k.nelio(P(s1, pohja + sokk - .02), P(s0, pohja + sokk - .02), P(s0, h0), P(s1, h1), seina, sl, [s1, sokk, s0, sokk, s0, h0 - pohja, s1, h1 - pohja]);
      if (!tasa && da * db < 0) { const s = l * da / (da - db); sein(0, s, ta, H); sein(s, l, H, tb); } else sein(0, l, ta, tb);
      if (!taydet) continue;
      if (puuta && laji !== 6 && l > 1.2 && lahella) { const p0 = q[(i + n - 1) % n], c0 = (a[0] - p0[0]) * uz - (a[1] - p0[1]) * ux; if (Math.abs(c0) > .3) kh_.laatikko(a[0], a[1], pohja + sokk - .03, ta - .02, .17, .17, Math.atan2(uz, ux), lista, 0, false); } // nurkkalaudat
      const ala_ = Math.min(ta, tb);
      const pinta_ = (s, w, ya, yb, vari, lj, o, u) => k.nelio(P(s + w, ya, o), P(s, ya, o), P(s, yb, o), P(s + w, yb, o), vari, lj, u);
      if (laji === 1) { if (i === pisin && l > 2) { const w = Math.min(l - .5, A > 20 ? 2.5 : .95); pinta_(l / 2 - w / 2, w, pohja + .05, Math.min(ala_ - .1, pohja + 2.05), A > 20 ? HARMAA : seina.clone().multiplyScalar(.6), A > 20 ? K.poimu : K.pysty, .04, [w, 0, 0, 0, 0, 2, w, 2]); } continue; }
      // hallien pitkät seinät: ylänauhaikkunat, käyntiovi ja syöksytorvet
      const halli = (alku, vali) => { if (l < 12) return; const y1 = Math.min(ala_ - .9, pohja + 4.6), ik = y1 - pohja > 3.4; for (let s = alku, m = 0; s < l - 3.4; s += vali, m++) { if (ik && (m + nro) % 3) { pinta_(s - .08, 3.16, y1 - .98, y1 + .08, TUMMA, 0, .03); pinta_(s, 3, y1 - .9, y1, VALK, K.ikkuna, .05, [3.999, ruudut, 1, ruudut, 1, ruudut + .999, 3.999, ruudut + .999]); } else if (!((m + nro) % 3) && m < 4) pinta_(s + .8, 1, pohja + .1, pohja + 2.2, HARMAA, K.ovi, .05, [1, 0, 0, 0, 0, 1, 1, 1]); } if (tasa) for (const s of [.5, l / 2, l - .5]) k.laatikko(a[0] + ux * s + nx * .1, a[1] + uz * s + nz * .1, pohja + .1, ala_ + .1, .12, .12, Math.atan2(uz, ux), TUMMA, K.metalli, false); };
      if (laji === 6) { halli(7.4, 11);  if (l > 9) for (let s = 3; s < l - 5; s += 11) pinta_(s, 3.6, pohja, Math.min(ala_ - .3, pohja + 3.6), HARMAA, K.poimu, .05, [0, 0, 0, 3.6, 3.6, 3.6, 3.6, 0]); continue; }
      const edusta = kauppa && (i === kohti || (l > 14 && i === (kohti + 1) % n));
      if (edusta && l > 4) {
        const y2 = Math.min(ala_ - .3, pohja + 3.05); pinta_(.7, l - 1.4, pohja + .25, y2 - .35, TUMMA, K.lasi, .06, [l - 1.4, 0, 0, 0, 0, 1, l - 1.4, 1]);
        const L_ = laji === 5 ? l - .6 : Math.min(l - .6, 9); k.nelio(P(.3 + L_, y2 - .35, .9), P(.3, y2 - .35, .9), P(.3, y2 + .3, .9), P(.3 + L_, y2 + .3, .9), seina.clone().multiplyScalar(.5), K.poimu, [L_, 0, 0, 0, 0, .6, L_, .6]); k.nelio(P(.3, y2 + .3, .9), P(.3, y2 + .3, 0), P(.3 + L_, y2 + .3, 0), P(.3 + L_, y2 + .3, .9), TUMMA, 0); k.nelio(P(.3 + L_, y2 - .35, .9), P(.3 + L_, y2 - .35, 0), P(.3, y2 - .35, 0), P(.3, y2 - .35, .9), TUMMA, 0);
        const w = Math.min(L_ * .7, A > 900 ? 7 : 4), h = w / 6.4, kk = i === kohti ? Math.floor(koodi / 10) - 1 : -1; if (kk >= 0) kyltit.push({ a: P(l / 2 + w / 2, y2 - .02 - h / 2 + .1, .95), b: P(l / 2 - w / 2, y2 - .02 - h / 2 + .1, .95), h, nx, nz, kk });
      }
      const asu = laji === 4, vali = asu ? 3.3 : laji >= 5 ? 3.6 : 2.9, wl = asu ? 1.55 : laji >= 5 ? 1.7 : 1.25, hl = asu ? 1.35 : laji === 7 ? 1.5 : 1.2, nw = Math.floor((l - 1.1) / vali + .35); if (laji === 5 && A > 700) { if (!edusta) halli(3, 7); continue; } // halli: edustalla näyteikkunat
      const parv = asu && l > 11 && (i === pisin || (l > pp * .8 && R() < .3));
      for (let f = edusta ? 1 : 0; f < kerr; f++) for (let w = 0; w < nw; w++) {
        const s = l / 2 + (w - (nw - 1) / 2) * vali, yb = pohja + sokk + .75 + f * 2.85, on = Math.min(ta + (tb - ta) * s / l, !tasa && da * db < 0 ? H : 1e9); if (yb + hl > Math.max(on, ala_) - .12) continue;
        const ovi = f === 0 && !edusta && ((i === pisin && (laji === 3 || asu ? w % 3 === 1 : w === (nw >> 1))));
        if (ovi) { pinta_(s - .5, 1, pohja + sokk - .1, pohja + sokk + 2.05, [vh(0x4a2c1c), vh(0x2f4a3a), vh(0x6a6d6e), vh(0x7a4a28)][R() * 4 | 0], K.ovi, .05, [1, 0, 0, 0, 0, 1, 1, 1]); k.laatikko(a[0] + ux * s + nx * .6, a[1] + uz * s + nz * .6, pohja + sokk + 2.25, pohja + sokk + 2.37, 1.7, 1.2, Math.atan2(uz, ux), VALK); k.laatikko(a[0] + ux * s + nx * .6, a[1] + uz * s + nz * .6, y0 - .4, pohja + sokk - .1, 1.6, 1.2, Math.atan2(uz, ux), BET); continue; }
        if (R() < (asu ? .02 : .13)) continue;
        const kap = !asu && laji < 5 && R() < .18 ? .6 : 1, W = wl * kap, id = (R() * 60 | 0) + .0, x0 = s - W / 2;
        pinta_(x0 - .09, W + .18, yb - .09, yb + hl + .09, sl === K.elementti ? seina.clone().multiplyScalar(.8) : VALK, 0, .025); pinta_(x0, W, yb, yb + hl, VALK, K.ikkuna, lahella ? .03 : .055, [id + .999, ruudut, id, ruudut, id, ruudut + .999, id + .999, ruudut + .999]);
        if (lahella) { const kv_ = sl === K.elementti ? HARMAA : VALK, t = .085, ul = .085, pala = (s0, s1, h0, h1) => { kh_.nelio(P(s1, h0, ul), P(s0, h0, ul), P(s0, h1, ul), P(s1, h1, ul), kv_, 0); kh_.nelio(P(s1, h1, ul), P(s0, h1, ul), P(s0, h1, 0), P(s1, h1, 0), kv_, 0); kh_.nelio(P(s0, h0, ul), P(s1, h0, ul), P(s1, h0, 0), P(s0, h0, 0), kv_, 0); }, sivu = (s0, h0, h1) => kh_.nelio(P(s0, h0, ul), P(s0, h0, .02), P(s0, h1, .02), P(s0, h1, ul), kv_, 0); // karmit oikeana geometriana, varjostuvat
          pala(x0 - t, x0 + W + t, yb + hl, yb + hl + t); pala(x0 - t - .03, x0 + W + t + .03, yb - t, yb); pala(x0 - t, x0, yb, yb + hl); pala(x0 + W, x0 + W + t, yb, yb + hl); for (const v of [x0 - t, x0, x0 + W, x0 + W + t]) sivu(v, yb, yb + hl); }
        if (parv && w % 2 === 0) { const X = a[0] + ux * s + nx * .75, Z = a[1] + uz * s + nz * .75, kk = Math.atan2(uz, ux), py = yb - .85; k.laatikko(X, Z, py - .16, py, 3.1, 1.5, kk, BET); k.nelio(P(s + 1.55, py, 1.5), P(s - 1.55, py, 1.5), P(s - 1.55, py + 1.05, 1.5), P(s + 1.55, py + 1.05, 1.5), [vh(0xd8d5cc), vh(0x7b8a90), vh(0xb0633f)][nro % 3], K.vaaka, [3.1, 0, 0, 0, 0, 1, 3.1, 1]); }
      }
    }
    if (laji === 0 && A > 45 && !tasa) { const s = (R() - .5) * 3; k.laatikko(cx + ax_ * s - az_ * .5, cz + az_ * s + ax_ * .5, H - .8, H + .75, .75, .55, kul, R() < .5 ? TIILI[0] : HARMAA, K.tiili); }
    if ((laji === 4 || laji >= 5) && tasa && iso) for (let j = 0; j < 3; j++) { const s = (j - 1) * Math.sqrt(A) * .28; k.laatikko(cx + ax_ * s, cz + az_ * s, E - .1, E + 1.1, 1.5 + R() * 1.5, 1.4, kul, HARMAA, K.poimu); }
  }
}

// ---------- puut: paikat ja lajit täältä, mallit puut.js:stä ----------
const LAJI = (p, k) => p.laji === 0 ? 'kuusi' : p.laji === 1 ? p.h > 15 ? 'manty2' : 'manty' : p.laji === 2 ? 'koivu' : p.laji === 5 ? k < .55 ? 'pensas' : 'tiheikko' : p.h < 5 ? 'omena' : p.h < 9 ? k < .5 ? 'pihlaja' : 'taimi' : k < .6 ? 'vaahtera' : 'tammi';

// ---------- kyltit ----------
const MERKKI = ['suojatie', 'suojatie_y', 'kolmio', 'bussi', 'n20', 'n30', 'n40', 'n50', 'a20', 'a30', 'a40', 'l20', 'l30', 'l40', 'pyora', 'jakaja', 'ajokielto', 'rekkakielto', 'pkielto', 'palue', 'parkki', 'toyssy', 'lapsia', 'vaara', 'umpitie', 'n60', 'kaarre'], MS = 8, MR = 8;
const merkkiuv = i => { const x = i % MS, y = MR - 1 - (i / MS | 0); return [[x / MS, y / MR], [(x + 1) / MS, y / MR], [(x + 1) / MS, (y + 1) / MR], [x / MS, (y + 1) / MR]]; };
function merkkikuva() {
  const n = 128, c = document.createElement('canvas'); c.width = n * MS; c.height = n * MR; const g = c.getContext('2d'), r = 58, PUN = '#c8102e', KEL = '#ffc91f', SIN = '#0b4ea2', MUS = '#111';
  const ymp = (R, v) => { g.fillStyle = v; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); }, teksti = (t, k, y = 4, v = MUS) => { g.fillStyle = v; g.font = `700 ${k}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, y); }, nel_ = v => { g.fillStyle = v; g.fillRect(-r, -r, r * 2, r * 2); }, viiva = (w, v, ...p) => { g.strokeStyle = v; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const kolmio = (s, v, y) => { g.fillStyle = v; g.beginPath(); g.moveTo(0, y - 56 * s); g.lineTo(-62 * s, y + 50 * s); g.lineTo(62 * s, y + 50 * s); g.closePath(); g.fill(); }, varo = () => { kolmio(1, PUN, 0); kolmio(.72, KEL, 6); };
  const hahmo = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = MUS; g.beginPath(); g.arc(3, -17, 7, 0, 7); g.fill(); viiva(7, MUS, [1, -8], [-2, 12], [-14, 32]); viiva(7, MUS, [-2, 12], [12, 32]); viiva(5, MUS, [-14, 8], [0, -4], [13, 6]); g.restore(); }, valk = f => { const v = g.fillStyle; f(); g.fillStyle = v; };
  MERKKI.forEach((k, i) => {
    g.save(); g.translate(i % MS * n + n / 2, (i / MS | 0) * n + n / 2); const lu = k.slice(1);
    if (/^n\d/.test(k)) { ymp(r, PUN); ymp(r * .8, KEL); teksti(lu, 58); }
    else if (/^a\d/.test(k)) { nel_(KEL); g.strokeStyle = MUS; g.lineWidth = 3; g.strokeRect(-r + 3, -r + 3, r * 2 - 6, r * 2 - 6); g.translate(0, -8); ymp(42, PUN); ymp(33, KEL); teksti(lu, 42, 3); g.translate(0, 8); teksti('ALUE', 17, 46); }
    else if (/^l\d/.test(k)) { nel_(KEL); g.translate(0, -8); g.strokeStyle = '#555'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 38, 0, 7); g.stroke(); teksti(lu, 40, 3, '#555'); for (const o of [-9, 0, 9]) viiva(3, MUS, [-34 + o, 34], [34 + o, -34]); }
    else if (k === 'kolmio') { g.scale(1, -1); kolmio(1, PUN, 0); kolmio(.66, KEL, 5); }
    else if (k === 'bussi') { nel_(KEL); g.strokeStyle = MUS; g.lineWidth = 5; g.strokeRect(-r + 5, -r + 5, r * 2 - 10, r * 2 - 10); g.fillStyle = MUS; g.fillRect(-34, -26, 68, 48); g.fillStyle = KEL; for (let q = 0; q < 3; q++) g.fillRect(-28 + q * 20, -18, 15, 17); g.fillStyle = MUS; for (const x of [-19, 19]) { g.beginPath(); g.arc(x, 24, 8, 0, 7); g.fill(); } }
    else if (k === 'pyora') { ymp(r, '#f2f2ee'); ymp(r * .95, SIN); const V = '#f4f4f0'; g.fillStyle = V; g.beginPath(); g.arc(0, -39, 6, 0, 7); g.fill(); viiva(6, V, [0, -30], [-1, -16], [-9, -4]); viiva(6, V, [-1, -16], [9, -4]); viiva(4, V, [-34, 5], [34, 5]); g.strokeStyle = V; g.lineWidth = 4; for (const x of [-15, 15]) { g.beginPath(); g.arc(x, 30, 11, 0, 7); g.stroke(); } viiva(4, V, [-15, 30], [-6, 16], [10, 16], [2, 30], [-6, 16]); viiva(4, V, [15, 30], [9, 12]); }
    else if (k === 'jakaja') { ymp(r, '#f2f2ee'); ymp(r * .95, SIN); g.rotate(Math.PI * .25); viiva(13, '#f4f4f0', [0, -30], [0, 28]); g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(0, 46); g.lineTo(-22, 16); g.lineTo(22, 16); g.fill(); }
    else if (k === 'ajokielto' || k === 'rekkakielto') { ymp(r, PUN); ymp(r * .78, KEL); g.fillStyle = MUS; if (k === 'ajokielto') { g.fillRect(-26, -22, 52, 17); g.fillRect(-18, -34, 36, 14); viiva(5, MUS, [-24, 26], [-6, 12], [10, 12], [24, 26]); for (const x of [-22, 22]) { g.beginPath(); g.arc(x, 26, 9, 0, 7); g.fill(); } } else { g.fillRect(-32, -18, 40, 30); g.fillRect(11, -8, 20, 20); for (const x of [-20, 20]) { g.beginPath(); g.arc(x, 16, 8, 0, 7); g.fill(); } } }
    else if (k === 'pkielto') { ymp(r, PUN); ymp(r * .8, SIN); viiva(12, PUN, [-32, -32], [32, 32]); }
    else if (k === 'palue') { nel_(KEL); g.translate(0, -8); ymp(42, PUN); ymp(33, SIN); viiva(9, PUN, [-22, -22], [22, 22]); g.translate(0, 8); teksti('ALUE', 17, 46); }
    else if (k === 'parkki') { nel_(SIN); teksti('P', 92, 6, '#f4f4f0'); }
    else if (k === 'kaarre') { nel_(MUS); g.strokeStyle = KEL; g.lineWidth = 26; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(24, -58); g.lineTo(-26, 0); g.lineTo(24, 58); g.stroke(); }
    else if (k === 'umpitie') { nel_(SIN); g.fillStyle = '#f4f4f0'; g.fillRect(-9, -14, 18, 60); g.fillStyle = PUN; g.fillRect(-34, -34, 68, 20); }
    else if (k === 'toyssy') { varo(); g.fillStyle = MUS; g.beginPath(); g.moveTo(-34, 38); g.quadraticCurveTo(-17, 8, 0, 34); g.quadraticCurveTo(17, 8, 34, 38); g.fill(); }
    else if (k === 'lapsia') { varo(); hahmo(-12, 14, .72); hahmo(12, 18, .6); }
    else if (k === 'vaara') { varo(); g.fillStyle = MUS; g.fillRect(-5, -18, 10, 36); g.beginPath(); g.arc(0, 30, 6, 0, 7); g.fill(); }
    else { nel_(SIN); g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(0, -48); g.lineTo(-50, 44); g.lineTo(50, 44); g.fill(); if (k.endsWith('_y')) g.scale(-1, 1); hahmo(0, 0, 1); g.fillStyle = MUS; for (let q = -36; q < 40; q += 16) g.fillRect(q, 36, 9, 7); }
    g.restore();
  }); void valk;
  KYLTIT.forEach((t, i) => { const w = n * 2, x = i % 4 * w, y = n * 5 + (i / 4 | 0) * n * .8, h = 40; g.fillStyle = ['#a01c1c', '#1d6b3a', '#a01c1c', '#5b3a21', '#222', '#6b2d5c', '#c26a10', '#27497a', '#7b2222', '#123a78', '#0b4ea2', '#f0efe8'][i]; g.fillRect(x, y, w, h); g.fillStyle = i === 11 ? '#111' : '#f4f1e6'; g.font = '700 27px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h / 2 + 2); });
  g.fillStyle = '#8a8c8c'; g.fillRect(n * 7, n * 7.5, n, n / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------- kokoaminen ----------
// puumallit = await lataaPuut() (puut.js); kutsuja päivittää ne joka kuvassa. kausi: 'syksy' tai 'talvi'
export function teeJokela(sc, puumallit = null, { kausi: kausinimi = 'syksy' } = {}) {
  const kausi = KAUSI[kausinimi];
  const esteet = [...PIHA.esteet, ...PYS.esteet, ...KES.esteet].map(e => ({ ...e })).concat(D.rakennukset.filter(r => r[0] % 10 !== 2).map(r => ({ laji: 'talo', monikulmio: parit(r[7]), korkeus: r[3] })));
  for (const [x, z, s] of D.autot) { const c = Math.cos(s), v = Math.sin(s); esteet.push({ laji: 'auto', korkeus: 1.45, monikulmio: [[-.9, -2.2], [.9, -2.2], [.9, 2.2], [-.9, 2.2]].map(([a, b]) => [x + a * c + b * v, z - a * v + b * c]) }); }
  for (const e of esteet) { const X = e.monikulmio.map(p => p[0]), Z = e.monikulmio.map(p => p[1]); e.minX = Math.min(...X); e.maxX = Math.max(...X); e.minZ = Math.min(...Z); e.maxZ = Math.max(...Z); }
  const puut = Array.from(D.t.puux, (x, i) => ({ x: x / 10, z: D.t.puuz[i] / 10, h: D.t.puuh[i] / 8, laji: D.t.puul[i] })), pylvaat = [...PIHA.pylvaat, ...PYS.pylvaat, ...KES.pylvaat, ...D.valot.map(v => ({ x: v[0], z: v[1], r: .12 })), ...D.merkit.map(v => ({ x: v[0], z: v[1], r: .05 })), ...puut.filter(p => p.laji < 5).map(p => ({ x: p.x, z: p.z, r: Math.min(.3, .012 * p.h + .05) }))];
  const tulos = { kauppa: KAUPPA, patsas: KES.PATSAS, risteys: { x: 269.75, z: -156.65, suunta: -.97, r: 9 }, raiteet: D.raiteet.map(([, c, h]) => parit(c).map((p, i) => ({ x: p[0], z: p[1], y: h[i] + .38 }))), alku: { ...PIHA.alku }, alkuTie: { ...D.alku }, koti: { ...PIHA.koti }, pysaytys: PYS.pysaytys(RP, D.pituus), loppu: { ...D.loppu }, etaisyys, pituus: D.pituus, reitti: RP, korkeus, tiella, pinta, matka: (x, z) => lahin(x, z).matka, rajoitukset: D.rajoitukset, rajoitus, esteet, pylvaat, kannet: KANNET, tekijat, tilasto: {} };
  if (typeof document === 'undefined') return tulos;                    // testit ilman selainta

  const ryhma = new THREE.Group(); ryhma.name = 'jokela'; sc.add(ryhma); const kohina = kohinakuva(), maaM = maamateriaali(kohina, kausi), rakM = rakennemateriaali(kohina, kausi), kaukana = [];
  const LO = 200, lohko = (x, z) => Math.floor(x / LO) + ',' + Math.floor(z / LO), lisaa = (g, m, raja, varjo) => { g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.receiveShadow = !!varjo; o.matrixAutoUpdate = false; ryhma.add(o); if (raja) kaukana.push({ o, x: g.boundingSphere.center.x, z: g.boundingSphere.center.z, r: g.boundingSphere.radius, raja }); return o; };

  // maa: normaalit yhteisistä kärjistä (reunakivet omillaan), kärjet erotellaan pintaluokittain
  { const N = new Float32Array(NV * 3), N2 = new Float32Array(NV * 3), alla = Uint8Array.from(VX, (x, i) => { const k = kansi(x, VZ[i]); return k && VY[i] < k.y - .3 ? 1 : 0; }), lo = new Map(), nk = (t, f) => { const a = KOL[t * 3], b = KOL[t * 3 + 1], c = KOL[t * 3 + 2], ux = VX[b] - VX[a], uy = VY[b] - VY[a], uz = VZ[b] - VZ[a], vx = VX[c] - VX[a], vy = VY[c] - VY[a], vz = VZ[c] - VZ[a]; f(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx, a, b, c); };
    for (let t = 0; t < NT; t++) if (LUO[t] !== 2) nk(t, (x, y, z, ...k) => { for (const i of k) { N2[i * 3] += x; N2[i * 3 + 1] += y; N2[i * 3 + 2] += z; } if (k.some(i => alla[i])) return; for (const i of k) { N[i * 3] += x; N[i * 3 + 1] += y; N[i * 3 + 2] += z; } });
    for (let i = 0; i < NV; i++) if (!N[i * 3 + 1]) for (let q = 0; q < 3; q++) N[i * 3 + q] = N2[i * 3 + q];
    for (let t = 0; t < NT; t++) { const a = KOL[t * 3], b = KOL[t * 3 + 1], c = KOL[t * 3 + 2], k = lohko((VX[a] + VX[b] + VX[c]) / 3, (VZ[a] + VZ[b] + VZ[c]) / 3); let g = lo.get(k); if (!g) lo.set(k, g = { p: [], n: [], l: [], i: [], m: new Map() }); const L = LUO[t];
      if (L === 2) nk(t, (x, y, z, ...q) => { const s = Math.hypot(x, y, z) || 1; for (const v of q) { g.i.push(g.p.length / 3); g.p.push(VX[v], VY[v], VZ[v]); g.n.push(x / s, y / s, z / s); g.l.push(2); } });
      else for (const v of [a, b, c]) { const kk = v * 18 + L; let j = g.m.get(kk); if (j === undefined) { j = g.p.length / 3; g.m.set(kk, j); const s = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; g.p.push(VX[v], VY[v], VZ[v]); g.n.push(N[v * 3] / s, N[v * 3 + 1] / s, N[v * 3 + 2] / s); g.l.push(L); } g.i.push(j); } }
    const tee = g => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); o.setAttribute('laji', new THREE.Float32BufferAttribute(g.l, 1)); o.setIndex(g.i); lisaa(o, maaM, 760, true); };
    for (const g of lo.values()) tee(g);
    const g = { p: [], n: [], l: [], i: [] }; for (const k of KANNET) { const w = k.lev / 2, nx = -k.uz * w, nz = k.ux * w, j = g.p.length / 3, x1 = k.x0 + k.ux * k.L, z1 = k.z0 + k.uz * k.L; for (const [x, z, y] of [[k.x0 + nx, k.z0 + nz, k.h0], [k.x0 - nx, k.z0 - nz, k.h0], [x1 - nx, z1 - nz, k.h1], [x1 + nx, z1 + nz, k.h1]]) { g.p.push(x, y + .004, z); g.n.push(0, 1, 0); g.l.push(k.rata ? 7 : k.katu ? 0 : 3); } g.i.push(j, j + 2, j + 1, j, j + 3, j + 2); } tee(g); }
  // maailman reuna: tumma metsänpohja horisonttiin asti
  { const m = new THREE.Mesh(new THREE.CircleGeometry(2600, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a3a28, roughness: 1 })); m.position.set(100, Math.min(...KANNET.map(k => k.h0)) - 14, -850); ryhma.add(m); }

  // tiemerkinnät
  { const t = D.t, p = [], n = [], ix = []; for (let i = 0; i < t.ml.length; i++) { const x1 = t.mx1[i] * S.xz, z1 = t.mz1[i] * S.xz + S.oz, x2 = t.mx2[i] * S.xz, z2 = t.mz2[i] * S.xz + S.oz, l = Math.hypot(x2 - x1, z2 - z1); if (l < .05) continue; const w = t.ml[i] / 200, nx = -(z2 - z1) / l * w, nz = (x2 - x1) / l * w, h = t.mk[i] ? korkeus : maa, m = Math.max(1, Math.ceil(l / 3.2)), j = p.length / 3;
      for (let q = 0; q <= m; q++) { const x = x1 + (x2 - x1) * q / m, z = z1 + (z2 - z1) * q / m; for (const s of [1, -1]) { p.push(x + nx * s, h(x + nx * s, z + nz * s) + .014, z + nz * s); n.push(0, 1, 0); } } for (let q = 0; q < m; q++) { const a = j + q * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix);
    const m = new THREE.MeshStandardMaterial({ color: 0xc9c9c2, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.kohina = { value: kohina }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D kohina;varying vec2 vM;').replace('#include <color_fragment>', 'vec4 q=texture2D(kohina,vM*.31),q2=texture2D(kohina,vM*.05);diffuseColor.rgb*=mix(1.,.42,smoothstep(.5,.72,q.r*.45+q2.g*.55));'); }; lisaa(g, m, 0, true).renderOrder = 2; }

  // ajourat, halkeamat, paikat ja rispaantunut reuna läpikuultavana nauhana ajoradan päällä
  { const p = [], n = [], q = [], h_ = [], palat = new Map(); for (const [lev, yks, num, c, f] of D.kulumat) { const P = parit(c), w = lev / 2 + .12, h = num ? korkeus : maa; let s = (c[0] * 7.3 + c[1] * 3.1) % 97; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const auki = m => { const t = o => { const x = P[i][0] + nx * o * m, z = P[i][1] + nz * o * m; return kansi(x, z, 1.5) || ['ajorata', 'piha_asfaltti', 'saareke', 'reunakivi', 'jalka'].includes(tulos.pinta(x, z)); }; return t(lev / 2 + .06) && tulos.pinta(P[i][0] + nx * (lev / 2 + .06) * m, P[i][1] + nz * (lev / 2 + .06) * m) !== 'ajorata' || t(lev / 2 + .12) && tulos.pinta(P[i][0] + nx * (lev / 2 + .12) * m, P[i][1] + nz * (lev / 2 + .12) * m) !== 'ajorata' || t(lev / 2 + .3) || t(lev / 2 + 1.1) ? 0 : 1; }, vR = auki(-1), oR = auki(1); const j = p.length / 3, vo = +f[i] * (i === 0 || i === P.length - 1 ? .6 : 1);
        for (let k = 0; k < 5; k++) { const o = (k / 2 - 1) * w, x = P[i][0] + nx * o, z = P[i][1] + nz * o; p.push(x, h(x, z) + .008, z); n.push(0, 1, 0); q.push(o, s); h_.push(yks ? lev + 100 : lev / 2, vo, k < 2 ? vR : k > 2 ? oR : 0); } const lk = lohko(P[i][0], P[i][1]); if (!palat.has(lk)) palat.set(lk, []); const ix = palat.get(lk); if (i) for (let k = 0; k < 4; k++) { const e = j - 5 + k, d = j + k; ix.push(e, e + 1, d, e + 1, d + 1, d); } } }
    const pala = ix => { const u = new Map(), jarj = []; const uusi = ix.map(i => { let j = u.get(i); if (j === undefined) { u.set(i, j = jarj.length); jarj.push(i); } return j; }), g = new THREE.BufferGeometry(); for (const [k, v, m] of [['position', p, 3], ['normal', n, 3], ['suv', q, 2], ['kaista', h_, 3]]) { const t = new Float32Array(jarj.length * m); jarj.forEach((i, j) => { for (let c = 0; c < m; c++) t[j * m + c] = v[i * m + c]; }); g.setAttribute(k, new THREE.BufferAttribute(t, m)); } g.setIndex(uusi); return g; };
    const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.kohina = { value: kohina }; s.uniforms.lumi = { value: kausi.lumi };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 suv;attribute vec3 kaista;varying vec2 vS;varying vec3 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=suv;vK=kaista;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D kohina;uniform float lumi;varying vec2 vS;varying vec3 vK;float karh=.5;float sat(float v){return fract(sin(v*91.17)*4375.5);}`).replace('#include <color_fragment>', `vec4 a=texture2D(kohina,vS*.21),b=texture2D(kohina,vS*vec2(.09,.033)+.3),e=texture2D(kohina,vS*.6);bool yks=vK.x>50.;float puoli=yks?(vK.x-100.)*.5:vK.x;
        float kes=yks?abs(vS.x):abs(abs(vS.x)-puoli*.5),ura=exp(-pow((kes-.74)/.27,2.));float al=mix(.30+.35*b.g,.70+.2*b.g,ura);vec3 k=mix(vec3(.098,.095,.090)*(.7+.6*a.r),vec3(.020,.021,.024),ura);karh=mix(.78,.36,ura);
        float ty=fwidth(vS.y)+fwidth(vS.x),nak=clamp(1.-ty*9.,0.,1.);
        float sauma=yks?9.:abs(vS.x+(b.r-.5)*.05+(a.g-.5)*.22),hal=smoothstep(.022,.006,sauma)*step(.42,b.g);
        float c1=floor(vS.y/7.),y1=(fract(vS.y/7.)-.2-.6*sat(c1))*7.+(texture2D(kohina,vec2(vS.x*.11+sat(c1+3.),c1*.17)).g-.5)*1.6;hal=max(hal,smoothstep(.026,.008,abs(y1))*step(.45,sat(c1+9.)));
        float c2=floor(vS.y/31.),x2=vS.x-(sat(c2+5.)-.5)*puoli*1.5+(texture2D(kohina,vec2(vS.y*.06,c2*.3)).g-.5)*1.1;hal=max(hal,smoothstep(.024,.008,abs(x2))*step(.55,sat(c2+2.)));
        k=mix(k,vec3(.012),hal*nak);al=max(al,hal*nak*.85);karh=mix(karh,.9,hal);
        float c3=floor(vS.y/23.);vec2 pk=vec2(vS.x-(sat(c3+7.)-.5)*puoli*1.3,(fract(vS.y/23.)-.5)*23.-(sat(c3+4.)-.5)*9.),ko=vec2(.55+sat(c3)*.7,.8+3.2*sat(c3+1.));vec2 d3=abs(pk)-ko;float dd=max(d3.x,d3.y);if(sat(c3+8.)>.58){float si=smoothstep(.02,-.02,dd),re=smoothstep(.05,.0,abs(dd));k=mix(k,vec3(.040,.040,.042)*(.75+.6*a.r),si*.6);al=max(al,si*.36);k=mix(k,vec3(.014),re*.6);al=max(al,re*.42);karh=mix(karh,.62,si);}
        if(lumi>0.){al=max(ura*.95,hal*.4)*smoothstep(.12,.5,ura+.45*(b.g-.3));k=vec3(.040,.043,.050);karh=.45;}
        float re=abs(vS.x)-puoli+.34*(a.g*.7+b.g*.5+.35*(e.g-.5))-.02,rr=smoothstep(.0,.09,re)*smoothstep(.45,.6,vK.z);vec3 rk=mix(vec3(.105,.085,.055),vec3(.075,.085,.035),step(.52,b.b))*(.5+a.r);if(lumi>0.)rk=vec3(.74,.78,.85);k=mix(k,rk,rr);al=max(al,rr*.96);karh=mix(karh,.95,rr);
        diffuseColor=vec4(k,al*vK.y);`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=karh;'); }; for (const ix of palat.values()) if (ix.length) lisaa(pala(ix), m, 220, true).renderOrder = 1; }

  // rakennukset, aidat, rata, sillat, laiturit samaan materiaaliin lohkoittain
  const kasat = new Map(), kasa = (x, z) => { const k = lohko(x, z); let g = kasat.get(k); if (!g) kasat.set(k, g = new Kasa()); return g; }, hienot = new Map(), hieno = (x, z) => { const k = Math.floor(x / 100) + ',' + Math.floor(z / 100); let g = hienot.get(k); if (!g) hienot.set(k, g = new Kasa()); return g; }, kyltit = [];
  D.rakennukset.forEach((r, i) => { const o = PIHA.oma(r, { vh, K }); if (o !== true) rakennus(kasa(r[5], r[6]), hieno(r[5], r[6]), kyltit, r, i, D.talotiedot[i], o); }); { const q = kyltit.find(o => o.kk === 0 && Math.hypot(o.a[0] - KAUPPA.x, o.a[2] - KAUPPA.z) < 40); if (q) KAUPPA.kyltti = [0, 1, 2].map(i => (q.a[i] + q.b[i]) / 2 + (i === 1 ? q.h / 2 : 0)); }
  { const g = new Kasa(), h = new Kasa(); PIHA.rakenna(g, h, { vh, K, maa }); const g2 = new Kasa(), h2 = new Kasa(); PYS.rakenna(g2, h2, { vh, K, maa, kyltit }); { const [lh, lc] = D.laiturit.find(l => l[1][0] < 640 && l[1][0] > 600), g3 = new Kasa(), h3 = new Kasa(); KES.rakenna(g3, h3, { vh, K, maa, kyltit, korkeus, siltaLev: KANNET.filter(k => k.katu).sort((a, b) => Math.hypot(a.x0 - 324, a.z0 + 854) - Math.hypot(b.x0 - 324, b.z0 + 854))[0].lev, laituriY: Math.max(...parit(lc).map(p => maa(...p))) + lh * .6 }); lisaa(g3.geometria(), rakM, 420, true).castShadow = true; lisaa(h3.geometria(), rakM, 110, true); } lisaa(g2.geometria(), rakM, 420, true).castShadow = true; lisaa(h2.geometria(), rakM, 110, true).castShadow = true; lisaa(g.geometria(), rakM, 420, true).castShadow = true; lisaa(h.geometria(), rakM, 110, true).castShadow = true; }
  const PENSAS = vh(kausi.pensas), PUU = vh(0x6d5a48), SINK = vh(0x8f9494);
  for (const [k, c] of D.aidat) { const q = parit(c), h = [1.15, 1.35, .75, 1.1, 2.6][k]; for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .1) continue; const g = kasa(...a), ya = korkeus(...a), yb = korkeus(...b), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (k === 1) { const m = Math.max(1, Math.round(l / (etaisyys(...a) < 40 ? .55 : 2.5))), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, kuh = (x, z, o) => .82 + .3 * Math.abs(Math.sin(x * 5.3 + z * 3.1 + o * 2.7) * Math.sin(x * 1.9 - z * 4.7 + o)), PR_ = [[1, -.1, .42], [1, .5, .52], [1, .92, .4], [0, 1.02, 0], [-1, .92, .4], [-1, .5, .52], [-1, -.1, .42]], rivi = t => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = ya + (yb - ya) * t; return PR_.map(([s, hh, w], o) => { const q = kuh(x, z, o); return [x + nx * s * w * q, y + (hh > 0 ? hh * h * (.9 + .12 * q) : hh), z + nz * s * w * q]; }); }; let e = rivi(0);
        for (let j = 1; j <= m; j++) { const f = rivi(j / m), s0 = (j - 1) / m * l + a[0], s1 = j / m * l + a[0]; for (let o = 0; o < 6; o++) g.nelio(e[o], f[o], f[o + 1], e[o + 1], PENSAS, K.pensas, [s0, o * .45, s1, o * .45, s1, o * .45 + .45, s0, o * .45 + .45]); e = f; } }
      else if (k === 4) { const m = Math.max(1, Math.round(l / 3)), LAUTA = vh(0x7b5f45), P = (t, y) => [a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t + y, a[1] + (b[1] - a[1]) * t], kork = d => 1.3 + 1 * Math.min(1, d / 6), pit = q.reduce((s, p, n) => n ? s + Math.hypot(p[0] - q[n - 1][0], p[1] - q[n - 1][1]) : 0, 0), alku = q.slice(0, i).reduce((s, p, n) => n ? s + Math.hypot(p[0] - q[n - 1][0], p[1] - q[n - 1][1]) : 0, 0); // meluaita: puupaneelit tolppien välissä, betonisokkeli, päät alenevat
        for (let j = 0; j < m; j++) { const t0 = j / m, t1 = (j + 1) / m, d = alku + l * (t0 + t1) / 2, H = kork(Math.min(d, pit - d)), c = P((t0 + t1) / 2, 0), y0 = Math.min(P(t0, 0)[1], P(t1, 0)[1]); g.laatikko(c[0], c[2], y0 - .4, c[1] + .3, l / m, .16, an, BET); g.laatikko(c[0], c[2], c[1] + .3, c[1] + H, l / m, .09, an, LAUTA, K.vaaka); g.laatikko(c[0], c[2], c[1] + H, c[1] + H + .06, l / m + .04, .2, an, PUU); for (const t of j === m - 1 ? [t0, t1] : [t0]) { const e = P(t, 0); g.laatikko(e[0], e[2], e[1] - .3, e[1] + H + .1, .16, .2, an, PUU); } } }
      else { const y = k === 2 ? .45 : -.1; g.nelio([a[0], ya + y, a[1]], [b[0], yb + y, b[1]], [b[0], yb + h, b[1]], [a[0], ya + h, a[1]], k >= 3 ? BET : SINK, k === 0 ? K.verkko : k === 2 ? K.metalli : 0, [0, 0, l, 0, l, h, 0, h]); g.laatikko(a[0], a[1], ya - .1, ya + h, .08, .08, an, k === 0 ? PUU : SINK); } } }
  for (const k of KANNET) { const g = kasa(k.x0, k.z0), an = Math.atan2(k.uz, k.ux), y = Math.min(k.h0, k.h1), mx = k.x0 + k.ux * k.L / 2, mz = k.z0 + k.uz * k.L / 2, pak = k.rata ? 1.1 : k.katu ? .8 : .5;
    for (const s of [1, -1]) { const nx = -k.uz * s, nz = k.ux * s, w = k.lev / 2, P = (d, h, o = 0) => [k.x0 + k.ux * d + nx * (w + o), k.h0 + (k.h1 - k.h0) * d / k.L + h, k.z0 + k.uz * d + nz * (w + o)], e = 3.5; g.nelio(P(e, -pak), P(k.L - e, -pak), P(k.L - e, .18), P(e, .18), BET, 0, [0, 0, k.L, 0, k.L, 1, 0, 1]); g.nelio(P(e, .18), P(k.L - e, .18), P(k.L - e, .18, -.3), P(e, .18, -.3), BET, 0); g.nelio(P(e, .0, -.3), P(k.L - e, 0, -.3), P(k.L - e, .18, -.3), P(e, .18, -.3), BET, 0);
      if (!k.rata) { for (const h of [.55, .85, 1.15]) g.nelio(P(e, h - .035, -.12), P(k.L - e, h - .035, -.12), P(k.L - e, h + .035, -.12), P(e, h + .035, -.12), SINK, K.metalli); for (let d = e; d <= k.L - e + .01; d += (k.L - 2 * e) / Math.round((k.L - 2 * e) / 2)) { const q = P(d, 0, -.12); g.laatikko(q[0], q[2], q[1] + .1, q[1] + 1.17, .07, .07, an, SINK, K.metalli); } } }
    const q = (d, o) => [k.x0 + k.ux * d - k.uz * o, k.h0 + (k.h1 - k.h0) * d / k.L - pak, k.z0 + k.uz * d + k.ux * o], w = k.lev / 2; g.nelio(q(3.5, w), q(3.5, -w), q(k.L - 3.5, -w), q(k.L - 3.5, w), BET, 0); }
  for (const [h, c] of D.laiturit) { let q = parit(c); if (ala(q) < 0) q = q.reverse(); const y = Math.max(...q.map(p => maa(...p))) + h * .6, g = kasa(...q[0]); g.taso(q, y, vh(0x77766f), K.elementti); for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; g.nelio([b[0], y - 1.2, b[1]], [a[0], y - 1.2, a[1]], [a[0], y, a[1]], [b[0], y, b[1]], BET, 0); const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 40) { const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, P = (p, o) => [p[0] - nx * o, y + .015, p[1] - nz * o]; g.nelio(P(b, .75), P(b, .87), P(a, .87), P(a, .75), vh(0xd9b32a), 0);
          for (let s = 12; s < l - 8; s += 34) { const px = a[0] + (b[0] - a[0]) * s / l - nx * 2.2, pz = a[1] + (b[1] - a[1]) * s / l - nz * 2.2; g.laatikko(px, pz, y, y + 5, .1, .1, 0, SINK, K.metalli); g.laatikko(px, pz, y + 4.95, y + 5.05, .9, .22, Math.atan2(b[1] - a[1], b[0] - a[0]), SINK, K.metalli); if (s % 68 < 34) { const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (const o of [.07, -.07]) { const f = Math.sign(o), A = [px + ux * 1.2 * f + nx * o, y + 2.5, pz + uz * 1.2 * f + nz * o], B = [px - ux * 1.2 * f + nx * o, y + 2.5, pz - uz * 1.2 * f + nz * o]; kyltit.push({ a: A, b: B, h: .38, nx: nx * f, nz: nz * f, kk: 9 }); } } } } } }

  // raiteet, pylväät ja ajolangat
  { const kaikki = D.raiteet.map(([s, c, h]) => ({ s, q: parit(c), h })), kisko = vh(0x6a5a50), kilto = vh(0x9ea2a4), lanka = [], mastot = [], rv = (x, z, oma) => { let m = 1e9; for (const r of kaikki) if (r !== oma) for (let i = 1; i < r.q.length; i++) { const a = r.q[i - 1], b = r.q[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z)); } return m; };
    for (const r of kaikki) { let s = 0; for (let i = 1; i < r.q.length; i++) { const a = r.q[i - 1], b = r.q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) continue; const ya = r.h[i - 1] + .22, yb = r.h[i] + .22, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, g = kasa(...a), P = (p, y, o) => [p[0] + nx * o, y, p[1] + nz * o];
        g.nelio(P(a, ya - .5, 2.3), P(b, yb - .5, 2.3), P(b, yb, 1.5), P(a, ya, 1.5), HARMAA, K.polkky, [2.3, s, 2.3, s + l, 1.5, s + l, 1.5, s]); g.nelio(P(a, ya, 1.5), P(b, yb, 1.5), P(b, yb, -1.5), P(a, ya, -1.5), HARMAA, K.polkky, [1.5, s, 1.5, s + l, -1.5, s + l, -1.5, s]); g.nelio(P(a, ya, -1.5), P(b, yb, -1.5), P(b, yb - .5, -2.3), P(a, ya - .5, -2.3), HARMAA, K.polkky, [-1.5, s, -1.5, s + l, -2.3, s + l, -2.3, s]);
        for (const o of [.79, -.79]) { g.nelio(P(a, ya, o + .045), P(b, yb, o + .045), P(b, yb + .16, o + .035), P(a, ya + .16, o + .035), kisko, 0); g.nelio(P(b, yb, o - .045), P(a, ya, o - .045), P(a, ya + .16, o - .035), P(b, yb + .16, o - .035), kisko, 0); g.nelio(P(a, ya + .16, o + .036), P(b, yb + .16, o + .036), P(b, yb + .16, o - .036), P(a, ya + .16, o - .036), kilto, K.metalli); }
        if (r.s) { lanka.push(a[0], ya + 5.75, a[1], b[0], yb + 5.75, b[1], a[0], ya + 7, a[1], b[0], yb + 7, b[1]); }
        s += l; } }
    const sahko = kaikki.filter(r => r.s), kohdat = (x, z) => sahko.map(r => { let e = [1e9]; for (let i = 1; i < r.q.length; i++) { const a = r.q[i - 1], b = r.q[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), X = a[0] + dx * t, Z = a[1] + dz * t, d = Math.hypot(X - x, Z - z); if (d < e[0]) e = [d, X, Z, r.h[i - 1] + (r.h[i] - r.h[i - 1]) * t + .22]; } return e; }).filter(e => e[0] < 9).sort((a, b) => a[0] - b[0]);
    const pylvas = (px, pz, y) => { kasa(px, pz).laatikko(px, pz, maa(px, pz) - .3, y + 8, .26, .26, 0, SINK, K.metalli); pylvaat.push({ x: px, z: pz, r: .2 }); };
    for (const [px, pz] of D.mastot) { const e = kohdat(px, pz); if (!e.length) continue; pylvas(px, pz, e[0][3]); const suu = []; for (const [d, X, Z, y] of e.slice(0, 2)) { if (d > 5.5 || suu.some(s => s[0] * (X - px) + s[1] * (Z - pz) > 0)) continue; suu.push([X - px, Z - pz]); const an = Math.atan2(Z - pz, X - px); for (const [h, w] of [[7, .08], [5.8, .06]]) kasa(px, pz).laatikko((px + X) / 2, (pz + Z) / 2, y + h, y + h + w, d, .07, an, SINK, K.metalli); } }
    for (const [x0, z0, x1, z1] of D.portaalit) { const e = kohdat((x0 + x1) / 2, (z0 + z1) / 2), y = e[0]?.[3] ?? maa(x0, z0) + .5; pylvas(x0, z0, y); pylvas(x1, z1, y); kasa(x0, z0).laatikko((x0 + x1) / 2, (z0 + z1) / 2, y + 7.4, y + 7.8, Math.hypot(x1 - x0, z1 - z0), .3, Math.atan2(z1 - z0, x1 - x0), SINK, K.metalli); }
    // sähkölinjat puutolppien välillä (arvio)
    for (const [i, j] of D.johdot) { const [ax_, az_, , h0] = D.valot[i], [bx_, bz_, , h1] = D.valot[j], y0 = maa(ax_, az_) + h0 + .5, y1 = maa(bx_, bz_) + h1 + .5; for (const o of [0, -.35]) for (let q = 0; q < 6; q++) { const f = t => [ax_ + (bx_ - ax_) * t, y0 + (y1 - y0) * t + o - 2.4 * t * (1 - t), az_ + (bz_ - az_) * t]; lanka.push(...f(q / 6), ...f((q + 1) / 6)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lanka, 3)); const o = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2b2d2e, transparent: true, opacity: .7 })); o.matrixAutoUpdate = false; ryhma.add(o); }
  // puutolpat ja postilaatikot
  { const T = new Set(D.johdot.flat()), PL = [0xd9a514, 0x23344f, 0xc9cbc8, 0x2f5a3a, 0x7a2420].map(vh); for (const i of T) { const [x, z, , h] = D.valot[i]; kasa(x, z).laatikko(x, z, maa(x, z) - .3, maa(x, z) + h + .7, .24, .24, .4, PUU, K.pysty); }
    D.posti.forEach(([x, z, s, n], i) => { const ux = Math.cos(s), uz = -Math.sin(s), g = kasa(x, z), y = maa(x, z), an = Math.atan2(uz, ux); g.laatikko(x, z, y + .82, y + .9, n * .42 + .1, .3, an, PUU, K.vaaka); for (const o of [-1, 1]) g.laatikko(x + ux * o * n * .15, z + uz * o * n * .15, y - .2, y + .84, .09, .09, an, PUU, K.pysty); for (let j = 0; j < n; j++) { const o = (j - (n - 1) / 2) * .42; g.laatikko(x + ux * o, z + uz * o, y + .9, y + 1.28, .36, .42, an, PL[(i * 3 + j * 2) % 5], K.metalli); g.laatikko(x + ux * o, z + uz * o, y + 1.28, y + 1.32, .39, .47, an, PL[(i * 3 + j * 2) % 5], K.metalli); } }); }
  for (const g of kasat.values()) if (g.i.length) lisaa(g.geometria(), rakM, 470, true).castShadow = true;
  for (const g of hienot.values()) if (g.i.length) lisaa(g.geometria(), rakM, 75, true); // ei varjoja

  // pysäköidyt autot
  if (D.autot.length) { const g = new Kasa(), V = vh(0xffffff), L_ = vh(0x111416), REN = vh(0x15161a), VANNE = vh(0x9a9c9e), ETU = vh(0xd9dcd8), TAKA = vh(0x8c1712), nel = (a, b, c, d, v) => g.nelio(a, b, c, d, v, K.metalli);
    // kori: poikkileikkaukset keulasta perään [z, alareuna, vyötärö, puolileveys alhaalla, vyötäröllä]; hytti erikseen lasista ja katosta
    const kori = [[-2.22, .34, .56, .62, .66], [-2.12, .26, .70, .78, .80], [-1.75, .24, .82, .86, .86], [-.95, .22, .93, .89, .88], [.6, .22, .95, .89, .88], [1.75, .24, .97, .88, .86], [2.12, .3, .93, .82, .80], [2.24, .42, .8, .7, .72]];
    for (let i = 1; i < kori.length; i++) { const [a, b] = [kori[i - 1], kori[i]]; for (const s of [1, -1]) { const A = q => [s * q[3], q[1], q[0]], B = q => [s * (q[4] + .02), q[1] + (q[2] - q[1]) * .55, q[0]], C = q => [s * q[4], q[2], q[0]]; nel(A(a), A(b), B(b), B(a), V); nel(B(a), B(b), C(b), C(a), V); } nel([-a[4], a[2], a[0]], [a[4], a[2], a[0]], [b[4], b[2], b[0]], [-b[4], b[2], b[0]], V); }
    for (const q of [kori[0], kori.at(-1)]) nel([-q[3], q[1], q[0]], [q[3], q[1], q[0]], [q[4], q[2], q[0]], [-q[4], q[2], q[0]], V);
    const E1 = [[-1.02, .93, .84], [-.28, 1.40, .66], [1.15, 1.43, .65], [1.82, .97, .80]], P = ([z, y, w], s, o = 0) => [s * (w + o), y, z]; nel(P(E1[0], -1), P(E1[0], 1), P(E1[1], 1), P(E1[1], -1), L_); nel(P(E1[1], -1), P(E1[1], 1), P(E1[2], 1), P(E1[2], -1), V); nel(P(E1[2], -1), P(E1[2], 1), P(E1[3], 1), P(E1[3], -1), L_);
    for (const s of [1, -1]) { nel(P(E1[0], s), P(E1[3], s), P(E1[2], s), P(E1[1], s), L_); for (const [z0, z1] of [[-1.02, -.28], [.32, .34], [1.82, 1.15]]) nel([s * .85, .94, z0 - .04], [s * .85, .94, z0 + .06], [s * .67, 1.41, z1 + .05], [s * .67, 1.41, z1 - .05], V);
      for (const z of [-1.38, 1.36]) { const R_ = .31, x = s * .9, S = (t, r, o) => [x + s * o, R_ + Math.sin(t) * r, z + Math.cos(t) * r]; for (let k = 0; k < 10; k++) { const t = k * Math.PI / 5, u = t + Math.PI / 5; nel(S(t, R_, .012), S(u, R_, .012), S(u, .2, .014), S(t, .2, .014), REN); nel(S(t, R_, .012), S(u, R_, .012), S(u, R_, -.2), S(t, R_, -.2), REN); if (k < 4 && k % 2 === 0 || k === 5) nel(S(k * Math.PI / 5, .2, .016), S((k + 1) * Math.PI / 5, .2, .016), S((k + 4) * Math.PI / 5, .2, .016), S((k + 6) * Math.PI / 5, .2, .016), VANNE); } }
      nel([s * .42, .6, -2.235], [s * .74, .6, -2.13], [s * .76, .72, -2.10], [s * .42, .69, -2.2], ETU); nel([s * .5, .72, 2.235], [s * .78, .72, 2.15], [s * .78, .9, 2.13], [s * .5, .86, 2.23], TAKA); g.laatikko(s * .97, -.72, .95, 1.06, .16, .1, 0, L_); }
    nel([-.36, .4, -2.235], [.36, .4, -2.235], [.36, .54, -2.23], [-.36, .54, -2.23], L_);
    const geo = g.geometria(), M = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), C = [0xb9bcbe, 0x222426, 0x5a5f63, 0xdadcdb, 0x233a5c, 0x7a1f1c, 0x3c4a3e, 0x8f8776].map(vh), ryh = new Map(); for (const a of D.autot) { const k = lohko(a[0], a[1]); if (!ryh.has(k)) ryh.set(k, []); ryh.get(k).push(a); }
    for (const L of ryh.values()) { const o = new THREE.InstancedMesh(geo, rakM, L.length); o.castShadow = o.receiveShadow = true; L.forEach(([x, z, s, v], i) => { M.compose(new THREE.Vector3(x, maa(x, z), z), Q.setFromAxisAngle(Y, s), new THREE.Vector3(1, 1, 1)); o.setMatrixAt(i, M); o.setColorAt(i, C[v % C.length]); }); o.computeBoundingSphere(); ryhma.add(o); const c = o.boundingSphere; kaukana.push({ o, x: c.center.x, z: c.center.z, r: c.radius, raja: 170 }); } }

  // katuvalot
  { const g = new Kasa(); g.laatikko(0, 0, -.4, .78, .16, .16, 0, SINK, K.metalli, false); g.laatikko(0, 0, .7, 1, .1, .1, 0, SINK, K.metalli); const o1 = g.geometria(), p = o1.attributes.position; // y 0..1 skaalataan
    const v = new Kasa(); v.laatikko(0, -.75, -.03, .03, .06, 1.5, 0, SINK, K.metalli); v.laatikko(0, -1.65, -.05, .06, .26, .62, 0, vh(0x6c7072), K.metalli); void p;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), vg = v.geometria(), osat = new Map(); for (const q of D.valot) { const k = Math.floor((q[1] + 60) / 230); if (!osat.has(k)) osat.set(k, []); osat.get(k).push(q); }
    for (const L of osat.values()) { const a = new THREE.InstancedMesh(o1, rakM, L.length), b = new THREE.InstancedMesh(vg, rakM, L.length); L.forEach(([x, z, s, h], i) => { const y = maa(x, z); M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(Y, s ?? 0), new THREE.Vector3(1, h, 1)); a.setMatrixAt(i, M); M.compose(new THREE.Vector3(x, y + h, z), Q, new THREE.Vector3(1, 1, s === null ? .35 : 1)); b.setMatrixAt(i, M); }); for (const o of [a, b]) { o.computeBoundingSphere(); o.castShadow = o === a; ryhma.add(o); } } }

  // liikennemerkit ja kaupan kyltit
  { const p = [], n = [], u = [], ix = [], nel = (P, nx, nz, U) => { const j = p.length / 3; P.forEach((q, k) => { p.push(...q); n.push(nx, 0, nz); u.push(U[k][0], U[k][1]); }); ix.push(j, j + 1, j + 2, j, j + 2, j + 3); }, harm = [7.5 / 8, .03], H4 = [harm, harm, harm, harm];
    const paalla = []; for (const [x, z, s, laji] of D.merkit) { const fx = -Math.sin(s), fz = -Math.cos(s), rx = -fz, rz = fx, y = maa(x, z), k = laji === 'kolmio' || laji === 'toyssy' || laji === 'lapsia' || laji === 'vaara' ? .42 : laji === 'kaarre' ? .5 : .32, i = MERKKI.indexOf(laji), pal = paalla.filter(q => Math.hypot(q[0] - x, q[1] - z) < .75).length, yk = laji === 'jakaja' || laji === 'kaarre' ? 1.15 : 2.35 + pal * .68, U = merkkiuv(i), Q = (a, h, o) => [x + rx * a + fx * o, y + h, z + rz * a + fz * o];
      nel([Q(-k, yk - k, -.05), Q(k, yk - k, -.05), Q(k, yk + k, -.05), Q(-k, yk + k, -.05)], -fx, -fz, U); paalla.push([x, z]); if (laji === 'suojatie' || laji === 'bussi') { const j = laji === 'suojatie' ? 1 : i; nel([Q(k, yk - k, -.03), Q(-k, yk - k, -.03), Q(-k, yk + k, -.03), Q(k, yk + k, -.03)], fx, fz, merkkiuv(j)); }
      for (const [a, b, c, d, mx, mz] of [[-.03, -.03, .03, -.03, -fx, -fz], [.03, .03, -.03, .03, fx, fz], [.03, -.03, .03, .03, rx, rz], [-.03, .03, -.03, -.03, -rx, -rz]]) nel([Q(a, -.2, b), Q(c, -.2, d), Q(c, yk + k, d), Q(a, yk + k, b)], mx, mz, H4); }
    for (const { a, b, h, nx, nz, kk } of kyltit) { const x = kk % 4 / 4, y = 1 - (640 + (kk / 4 | 0) * 102.4) / 1024, y2 = y - 40 / 1024; nel([a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]]], nx, nz, [[x, y2], [x + .25, y2], [x + .25, y], [x, y]]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const mm = new THREE.MeshStandardMaterial({ map: merkkikuva(), alphaTest: .5, roughness: .45, side: THREE.DoubleSide }); mm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.25,.26,.26);'); }; lisaa(g, mm, 0, true).castShadow = true; }

  // puut ja heinikko
  { const R = siemen(99), lista = puut.map(p => { const k = R(); return { laji: LAJI(p, k), x: p.x, z: p.z, y: maa(p.x, p.z) - .08, korkeus: p.h, kierto: R() * 6.283 }; }); for (const p of [...PIHA.puut, ...PYS.puut]) lista.push({ ...p, y: maa(p.x, p.z) - .06 }); if (puumallit) { const matala = p => p.laji === 'pensas' || p.laji === 'tiheikko', aukio = p => { const a = p.x + 312.8, b = p.z + 1563.2, s = -.692 * a - .7219 * b, o = .7219 * a - .692 * b; return s > -30 && s < 140 && o > -1 && o < 18; }, /* tarinan junakohtauksen paikka radan vieressä: ei pensaita kameran edessä */ pg = puumallit.istuta(lista.filter(p => matala(p) && !aukio(p))); pg.traverse(o => { o.castShadow = false; }); ryhma.add(puumallit.istuta(lista.filter(p => !matala(p))), pg); }
    // heinikkoa kameran ympärille: paikat tulevat ruudukosta, joten tupsut pysyvät paikallaan
    const HR = 34, HV = .95, HMAX = 2600, hk = document.createElement('canvas'); hk.width = 128; hk.height = 64; { const g = hk.getContext('2d'); for (let i = 0; i < 95; i++) { const x = 8 + R() * 112, h = 18 + R() * 44, k = (R() - .5) * 26; g.strokeStyle = `hsl(${50 + R() * 32},${22 + R() * 18}%,${13 + R() * 19}%)`; g.lineWidth = 1 + R() * 1.5; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + k * .2, 64 - h * .6, x + k, 64 - h); g.stroke(); } }
    const ht = new THREE.CanvasTexture(hk); ht.colorSpace = THREE.SRGBColorSpace; const hg = new THREE.BufferGeometry(); { const p = [], n = [], u = [], ix = []; for (let i = 0; i < 2; i++) { const c = Math.cos(i * 1.6) * .5, s = Math.sin(i * 1.6) * .5, j = i * 4; p.push(-c, -.02, -s, c, -.02, s, c, 1, s, -c, 1, -s); for (let k = 0; k < 4; k++) n.push(0, 1, 0); u.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(j, j + 1, j + 2, j, j + 2, j + 3); } hg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); hg.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); hg.setIndex(ix); }
    const hm = new THREE.MeshStandardMaterial({ map: ht, color: kausi.heina, alphaTest: .4, roughness: 1, side: THREE.DoubleSide }); hm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 q=texture2D(map,vMapUv);q.rgb/=max(q.a,.35);diffuseColor*=q;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'transformed*=smoothstep(33.,20.,distance(cameraPosition.xz,instanceMatrix[3].xz));\n#include <project_vertex>'); };
    const heina = new THREE.InstancedMesh(hg, hm, HMAX); heina.frustumCulled = false; heina.count = 0; heina.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ryhma.add(heina); const HK = { nurmi: [.13, .24, .16], piha: [.13, .24, .16], muu: [.08, .34, .8], piennar: [.05, .16, .3], metsa: [.08, .28, .35] };
    const kylva = () => { let n = 0; const i0 = Math.floor(kp.x / HV), j0 = Math.floor(kp.z / HV), m = Math.ceil(HR / HV); for (let j = -m; j <= m && n < HMAX; j++) for (let i = -m; i <= m && n < HMAX; i++) { if (i * i + j * j > m * m) continue; const a = i0 + i, b = j0 + j, h = Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5) % 1, h2 = h * 97.3 % 1, h3 = h * 551.7 % 1, x = (a + h) * HV, z = (b + h2) * HV, o = etsi(x, z); if (o.t < 0) continue; const k = HK[D.pinnat[LUO[o.t]]]; if (!k || h3 > k[2]) continue; const y = o.y, kasa_ = Math.abs(Math.sin(a * .31 + b * .17) + Math.sin(b * .43 - a * .11)) > 1.25, s = (k[0] + (k[1] - k[0]) * (h3 / k[2])) * (k === HK.muu || k === HK.metsa || k === HK.piennar ? kasa_ ? 2.3 : 1 : 1); const le = Math.min(1, s * 2.4) * (.75 + h2 * .5); M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, h * 40), A.set(le, s, le)); heina.setMatrixAt(n++, M); } heina.count = n; heina.visible = n > 0; heina.instanceMatrix.needsUpdate = true; };
    // koukku: joka kuvassa piirtyvä tyhjä kappale päivittää lähipuut ja lohkojen näkyvyyden kameran mukaan
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), A = new THREE.Vector3() , ed = new THREE.Vector3(1e9, 0, 0), kp = new THREE.Vector3(), kou = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); kou.frustumCulled = false;
    const paivita = kam => { kam.getWorldPosition(kp); if (Math.hypot(kp.x - ed.x, kp.z - ed.z) < 3) return; ed.copy(kp); kylva(); for (const k of kaukana) k.o.visible = Math.hypot(k.x - kp.x, k.z - kp.z) - k.r < k.raja; };
    kou.onBeforeRender = (r, s, kam) => { if (kam.isPerspectiveCamera) paivita(kam); }; ryhma.add(kou); tulos.paivita = paivita;
  }
  tulos.ryhma = ryhma; tulos.tilasto = { rakennuksia: D.rakennukset.length, puita: puut.length, merkkeja: D.merkit.length, valoja: D.valot.length };
  return tulos;
}
