import { katoksessa, tolppa } from './jokela_piha.js';
import * as THREE from 'three';
import { uusiTila, askel, vaihda, AUTO } from './fysiikka.js';
import { lataaAuto } from './auto.js';
import { teePeilit } from './peilit.js';
import { teeTormays } from './tormays.js';
import { lataaPuut } from './puut.js';
import { lataaKuski } from './kuski.js';
import { teeAanet } from './aanet.js';
import { teeTarkkuus } from './tarkkuus.js';
import { lataaKoti } from './koti.js';
import { teeAsetukset } from './asetukset.js';
import { teePutki } from './putki.js';
import { teeKentta } from './kentta.js';
import { teeSaato } from './saato.js';
import { teePatsas } from './patsas.js';
import { teeTarina, KEITTIO, TAULUT } from './tarina.js';
import { teeTarinaKuva, lataaPoliisiauto } from './tarina_kuva.js';
// Nettiversiossa jokaisella mallilla ja äänellä on sisältönsä mukainen tunnus (window.TIEDOSTOT), ettei välimuistin vanha tiedosto sekoitu uuteen koodiin
{ const T = window.TIEDOSTOT || {}, juuri = new URL('./', location.href).href, tunnus = u => { if (typeof u !== 'string' || /^(blob|data):/.test(u)) return u; const o = new URL(u, juuri); if (o.search || !o.href.startsWith(juuri)) return u; const h = T[decodeURIComponent(o.href.slice(juuri.length))]; return h ? o.href + '?h=' + h : u; };
  THREE.DefaultLoadingManager.setURLModifier(tunnus); const f = window.fetch.bind(window); window.fetch = (u, o) => f(tunnus(u instanceof URL ? u.href : u), o); }
const $ = i => document.getElementById(i), kosketus = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (kosketus) document.body.classList.add('kosketus');
const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); document.body.prepend(r.domElement);
r.setPixelRatio(Math.min(devicePixelRatio, kosketus ? 1.6 : 2)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.22; r.shadowMap.enabled = true;
const sc = new THREE.Scene(), kam = new THREE.PerspectiveCamera(58, 1, .08, 1600); sc.fog = new THREE.FogExp2(0xc3cbd6, .0021); const AURINKO = new THREE.Vector3(-.62, .36, -.45).normalize();
// pilvinen syystaivas: sama taivas sekä näkyy että heijastuu maalipinnasta
const taivas = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 s;void main(){s=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  uniforms: { a: { value: AURINKO } }, fragmentShader: `varying vec3 s;uniform vec3 a;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float v=0.,k=.5;for(int i=0;i<5;i++){v+=k*n(p);p=p*2.07+3.1;k*=.5;}return v;}
  void main(){vec3 d=normalize(s);float y=max(d.y,0.),u=max(dot(d,a),0.);vec3 c=mix(vec3(.62,.70,.80),vec3(.16,.33,.62),pow(smoothstep(0.,.75,y),.62));
  c+=vec3(1.,.72,.42)*(pow(u,6.)*.16+pow(u,48.)*.35);vec2 q=d.xz/(y+.14);float p=smoothstep(.46,.86,fb(q*vec2(.55,1.5)+fb(q*.8)*.9));c=mix(c,vec3(.93,.94,.96)+vec3(.25,.16,.06)*pow(u,4.),p*.62*smoothstep(.02,.2,y));
  c=mix(vec3(.56,.62,.69)+vec3(.30,.19,.08)*pow(u,5.),c,smoothstep(0.,.13,y));c+=vec3(1.,.9,.7)*smoothstep(.9993,.9998,u)*6.;if(d.y<0.)c=mix(c,vec3(.10,.10,.09),smoothstep(0.,.12,-d.y));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }));
sc.add(taivas);
{ const e = new THREE.Scene(), t = taivas.clone(); t.material = taivas.material.clone(); t.material.fragmentShader = t.material.fragmentShader.replace('vec3(.16,.33,.62)', 'vec3(.40,.47,.56)'); e.add(t); const reuna = new THREE.Mesh(new THREE.CylinderGeometry(300, 300, 46, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x23271a, side: THREE.BackSide })); e.add(reuna); const p = new THREE.PMREMGenerator(r); sc.environment = p.fromScene(e, .015, 1, 2000).texture; sc.environmentIntensity = 1.05; }
// Pilvien laskeminen joka kuvapisteelle oli kuvan raskain yksittäinen osa, joten taivas piirretään kerran kuutiokuvaksi. Se näytetään viimeisenä vain siellä, missä edessä ei ole mitään.
{ const K = kosketus ? 768 : 1024, ku = new THREE.WebGLCubeRenderTarget(K, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter }), e = new THREE.Scene(), l = taivas.clone(); e.add(l); new THREE.CubeCamera(1, 2000, ku).update(r, e); taivas.material.dispose();
  taivas.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { k: { value: ku.texture } }, vertexShader: 'varying vec3 s;void main(){s=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}',
    fragmentShader: 'varying vec3 s;uniform samplerCube k;void main(){vec3 d=normalize(s);gl_FragColor=vec4(textureCube(k,d).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); taivas.renderOrder = 50; }
// varjoalue kulkee auton mukana ja painottuu ajosuuntaan
const aurinko = new THREE.DirectionalLight(0xffdcae, 3.1), VK = kosketus ? 1024 : 2048, VA = kosketus ? 42 : 60; aurinko.castShadow = true; aurinko.shadow.mapSize.set(VK, VK); aurinko.shadow.bias = -.0004; aurinko.shadow.normalBias = .04;
Object.assign(aurinko.shadow.camera, { left: -VA, right: VA, top: VA, bottom: -VA, near: 1, far: 260 }); sc.add(aurinko, aurinko.target);

const RATA = /[?&]rata/.test(location.search); // testirata: ?rata
const ennenRataa = new Set(sc.children), [puut, auto, koti, M, poliisiauto] = await Promise.all([lataaPuut(RATA ? { kevyt: kosketus } : { kevyt: kosketus, lahi: 10, keski: 26 }), lataaAuto(kosketus), lataaKoti(kosketus), import(RATA ? './rata.js' : './jokela.js'), lataaPoliisiauto()]), rata = RATA ? M.teeRata(sc, puut) : M.teeJokela(sc, puut), maisema = sc.children.filter(o => !ennenRataa.has(o)), kentta = teeKentta(sc, rata), tormays = teeTormays(rata), maa = rata.korkeus || (() => 0);
if (M.tekijat) $('tekija').insertAdjacentHTML('beforeend', '. Kartta: ' + M.tekijat); sc.add(auto.ryhma); auto.valot(false);
const kuski = await lataaKuski(auto), aanet = teeAanet(), putki = teePutki(sc, auto, kosketus), peilit = teePeilit(auto, kosketus); aanet.liekki = v => putki.leimahda(v); sc.add(kuski.ulko); let jalan = false, musta = 0, sisalla = false;
// tarina: kulku tarina.js, näkyvä puoli tarina_kuva.js. ?auto, testirata ja testikenttä ovat vapaata ajoa
const TARINA_AANET = { ovi: () => aanet.ovi(true), isku: v => aanet.isku(v), leikkaus: () => { musta = 1.4; }, sammuta: () => aanet.sammuta(), kohtaus: () => { maasto(1); edellinen = null; }, puhe: a => aanet.puhe(a), viesti: a => aanet.puhe(a) }, tarina = teeTarina({ taulupuhe: true, rata, tapahtuma: (n, a) => TARINA_AANET[n]?.(a) }), tarinaKuva = teeTarinaKuva({ pa: poliisiauto, sc, koti, auto, kuski, tarina, kosketus, toimi: () => tarina.toimi(), valitse: i => tarinaValitse(i) });
function maasto(k) { const s = Math.sin(t.suunta), c = Math.cos(t.suunta), q = (e, o) => maa(t.x - s * e - c * o, t.z - c * e + s * o, t.y + .5), a = q(1.4, .77), b = q(1.4, -.77), d = q(-1.4, .77), e = q(-1.4, -.77);
  t.y += ((a + b + d + e) / 4 - t.y) * k; t.nousu = (t.nousu || 0) + (Math.atan((a + b - d - e) / 5.6) - (t.nousu || 0)) * k * .5; t.kallistus = (t.kallistus || 0) + (Math.atan((b + e - a - d) / 3.08) - (t.kallistus || 0)) * k * .5; }
let AS = {}, valikko = null, saato = null, kenttatila = false, t, edellinen = null, kamera = 0; const alkuun = () => { if (sisalla || tarina.lukossa) return; tarina.autoAlkuun(); if (jalan) sisaan(); const d = t?.dsc ?? true, df = !!t?.drift; { const a = kenttatila ? kentta.alku : rata.alku; t = uusiTila(a.x, a.z, a.suunta); } edellinen = null; t.dsc = d; t.drift = df; t.manuaali = !!AS.manuaali; t.parkissa = true; t.y = maa(t.x, t.z); maasto(1); kp.set(0, 0, 0); };
function kentalle(v) { if (v === undefined) return kenttatila; if (v === kenttatila) return; if (sisalla) { sisalla = false; sc.add(kuski.ulko); kuski.nayta(false); } if (jalan) sisaan(); kenttatila = v; tarina.vapaa(); kentta.nayta(v, maisema); alkuun(); kat.yaw = kat.pitch = 0; musta = 1; return v; } // tasainen testikenttä
const kp = new THREE.Vector3(); alkuun();
// ---- katse: hiiri (klikkaus vie osoittimen piiloon, Esc palauttaa) tai sormi ruudulla kiertää kameraa. Jalan suunta on maailman, autossa poikkeama keulasta
const kat = { yaw: 0, pitch: .12, lepo: 9 }, HERK = .0023; let sormi = null;
function katso(dx, dy, k = HERK) { k *= AS.hiiri / 100; dx = Math.max(-160, Math.min(160, dx)); dy = Math.max(-160, Math.min(160, dy)); kat.yaw -= dx * k; kat.pitch = Math.max(-.55, Math.min(1.25, kat.pitch + dy * k)); if (!jalan) kat.yaw = Math.atan2(Math.sin(kat.yaw), Math.cos(kat.yaw)); kat.lepo = 0; }
const lukossa = () => document.pointerLockElement === r.domElement; let vapaaKatse = false; // jos selain ei anna lukita hiirtä, kamera seuraa silti pelkkää liikettä
const merkitse = () => document.body.classList.toggle('lukossa', lukossa() || vapaaKatse), eiLukkoa = e => { peliVirhe = String(e?.name || e?.type || e); if (!lukossa()) { vapaaKatse = true; merkitse(); } }; let peliVirhe = '';
let lukitusYritys = 0; function lukitse(uusinta) { lukitusYritys = uusinta ? 1 : 0; const virhe = x => { if (lukitusYritys) { lukitusYritys = 0; setTimeout(() => { if (!valikko.nakyy && !lukossa()) lukitse(); }, 1400); } else eiLukkoa(x); }; try { const p = r.domElement.requestPointerLock(); if (p?.catch) p.catch(virhe); } catch (x) { virhe(x); } } // selain estää uuden lukituksen hetkeksi Escin jälkeen
r.domElement.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !lukossa() && !saato.nakyy) lukitse();  sormi = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => { if (lukossa() || (vapaaKatse && e.pointerType === 'mouse')) katso(e.movementX, e.movementY); else if (sormi && e.pointerId === sormi.id) { katso(e.clientX - sormi.x, e.clientY - sormi.y, .005); sormi.x = e.clientX; sormi.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (sormi?.id === e.pointerId) sormi = null; });
document.addEventListener('pointerlockchange', () => { if (lukossa()) vapaaKatse = false; else { sormi = null; if (document.hasFocus() && !saato.nakyy) valikko.auki(); } merkitse(); });
addEventListener('keydown', e => { if (e.code !== 'Escape' || e.repeat) return; if (valikko.nakyy) valikko.kiinni(true); else { vapaaKatse = false; merkitse(); valikko.auki(); } });
saato = teeSaato({ AUTO, tila: () => t, herkkyys: v => { if (v !== undefined) valikko.aseta('ohjaus', v); return AS.ohjaus; }, kentta: kentalle,
  aukesi() { vapaaKatse = false; if (lukossa()) document.exitPointerLock(); merkitse(); document.body.classList.add('saadossa'); }, sulkeutui() { document.body.classList.remove('saadossa'); if (!kosketus && !valikko.nakyy) lukitse(true); } });
valikko = teeAsetukset({ lisanapit: [[() => tarina.kaynnissa ? 'Tarina alusta' : 'Aloita tarina', kiinni => { tarinaAlusta(); kiinni(true); }], [() => 'Vapaa ajo', kiinni => { tarina.vapaa(); if (!jalan) aanet.kaynnista(); kiinni(true); }], [() => kenttatila ? 'Takaisin Jokelaan' : 'Testikenttä', kiinni => { kentalle(!kenttatila); kiinni(true); }], [() => 'Säädä fysiikkaa', kiinni => { kiinni(false); saato.avaa(); }]], alkuun: () => alkuun(), auto: (n, v) => { if (v !== undefined) t[n] = v; return !!t[n]; },
  auki() { alas.clear(); for (const k in nappi) nappi[k] = 0; vapaaKatse = false; if (lukossa()) document.exitPointerLock(); merkitse(); }, kiinni(napista) { aanet.lopeta(); ed = performance.now(); if (napista && !kosketus && !saato.nakyy) lukitse(true); },
  muuttui: (a, n, valmis) => { saada(a); if (n === 'paukut' && valmis) aanet.pauke(1); if (n === 'aani') aanet.moottoriksi(a.aani).then(() => { if (valikko.nakyy) aanet.nayte(); }); else if (!n) aanet.moottoriksi(a.aani); }, kuuntele: () => aanet.nayte() });
const tarkkuus = teeTarkkuus({ yla: Math.min(2.4, devicePixelRatio), aseta: v => { r.setPixelRatio(v); koko(); } });
function saada(a) { AS = a; const k = v => (v / 100) ** 1.5; aanet.saada({ kaikki: k(a.kaikki) * 1.1, moottori: k(a.moottori), turbo: k(a.turbo), paukut: k(a.paukut), renkaat: k(a.renkaat) }); t.manuaali = a.manuaali; document.body.classList.toggle('manuaali', a.manuaali); $('ohje').hidden = !a.ohje; $('fps').hidden = !a.fps;
  r.setPixelRatio(Math.min(devicePixelRatio, a.kuva === 'kevyt' ? .8 : a.kuva === 'paras' ? 2 : kosketus ? tarkkuus.arvo : 1.5)); if (aurinko.castShadow !== a.varjot) aurinko.castShadow = a.varjot; koko(); }
$('valikkonappi').onclick = () => valikko.auki();
const alas = new Set(), nappi = { vasen: 0, oikea: 0, kaasu: 0, jarru: 0, kasi: 0, hyppy: 0 }, vaihdaKamera = () => kamera = (kamera + 1) % 3, vaihdettu = n => { if (!jalan && t.manuaali) vaihda(t, n); }, manuaaliin = () => { if (!jalan) valikko.aseta('manuaali', !AS.manuaali); }, vaihdeTeksti = () => t.parkissa ? 'P' : t.vaihde < 0 ? 'R' : (t.manuaali ? 'M' : 'D') + t.vaihde, driftiin = () => { if (jalan) return; t.drift = !t.drift; };
// ---- autosta ulos ja takaisin
const ovella = () => { const s = Math.sin(t.suunta), c = Math.cos(t.suunta); return { x: t.x - c * 1.35 + s * .05, z: t.z + s * 1.35 + c * .05 }; };
function ulos() { const p = ovella(); jalan = true; { const q = tormays.pois(p.x, p.z, .26); kuski.ulos(q.x, q.z, t.suunta + .12); kuski.tila.y = maa(q.x, q.z, t.y + .5); kat.yaw = t.suunta + .12; kat.pitch = .12; } t.parkissa = true; aanet.sammuta(); aanet.ovi(true); kp.set(0, 0, 0); musta = 1; document.body.classList.add('jalan'); napit(); }
function napit() { $('kaasu').textContent = jalan ? 'Eteen' : 'Kaasu'; $('jarru').textContent = jalan ? 'Taakse' : 'Jarru'; document.body.classList.toggle('sisalla', sisalla); }
// ---- koti: peli alkaa sieltä, ulko-ovesta pihalle
const pihaovi = () => rata.koti ?? { x: rata.alku.x - 7, z: rata.alku.z + 5, suunta: rata.alku.suunta - .9 };
function kotiin(ovelta) { if (!jalan) ulos(); sisalla = true; koti.sc.add(kuski.ulko); const a = ovelta ? { x: .35, z: koti.ovet.ovi_ulko.z, suunta: -Math.PI / 2 } : tarina.kaynnissa ? KEITTIO : koti.alku; kuski.ulos(a.x, a.z, a.suunta); kat.yaw = a.suunta; kat.pitch = .08; musta = 1; napit(); }
function pihalle() { sisalla = false; sc.add(kuski.ulko); const o = pihaovi(); kuski.ulos(o.x, o.z, o.suunta); kat.yaw = o.suunta; kat.pitch = .12; kuski.tila.y = maa(o.x, o.z); kuski.nayta(true); kp.set(0, 0, 0); musta = 1; aanet.ovi(true); napit(); }
const patsas = teePatsas({ rata, r, kevyt: kosketus, tanssija: () => { const o = kuski.teeKavelija(); sc.add(o.ulko); return o; }, aani: (l, v, viive) => { if (l === 'lapsy') aanet.isku(.5); else if (l === 'raketti') aanet.raketti(v, viive); } }), patsaalla = () => jalan && !sisalla && !kenttatila && !patsas.kaynnissa && patsas.lahella(kuski.tila);
const kotiovella = () => { const o = pihaovi(); return Math.hypot(o.x - kuski.tila.x, o.z - kuski.tila.z) < 1.5; };
function sisaan() { jalan = false; kat.yaw = kat.pitch = 0; kuski.sisaan(); aanet.ovi(false); aanet.kaynnista(); kp.set(0, 0, 0); musta = 1; document.body.classList.remove('jalan'); napit(); }
const oviLahella = () => { const p = ovella(); return Math.hypot(p.x - kuski.tila.x, p.z - kuski.tila.z) < 1.6; };
const tarinaAlusta = () => { if (kenttatila) kentalle(false); tarina.vapaa(); if (sisalla) { sisalla = false; sc.add(kuski.ulko); } alkuun(); tarina.aloita(); kotiin(false); }, tarinaValitse = i => { if (tarina.vaihe !== 'loppu') return tarina.valitse(i); if (i) { tarina.vapaa(); aanet.kaynnista(); } else tarinaAlusta(); return true; };
const oviNappi = () => { if (tarina.toimi() || sisalla) return; if (jalan) { if (oviLahella()) sisaan(); else if (patsaalla()) { if (!kuski.tila.ilmassa) patsas.taputa(kuski.tila); } else if (kotiovella()) { aanet.ovi(true); kotiin(true); } } else if (Math.abs(t.vx) < 1) ulos(); };
const kavelyeste = (x, z) => { let p = este(x, z); p = tormays.pois(p.x, p.z, .26); return { ...p, y: maa(p.x, p.z, (kuski.tila.y || 0) + .5) }; };
// kävelijä ei mene auton läpi
function este(x, z) { const s = Math.sin(t.suunta), c = Math.cos(t.suunta), dx = x - t.x, dz = z - t.z; let a = dx * c - dz * s, b = dx * s + dz * c; const la = 1.16, lb = 2.55; if (Math.abs(a) < la && Math.abs(b) < lb) { if (la - Math.abs(a) < lb - Math.abs(b)) a = Math.sign(a) * la; else b = Math.sign(b) * lb; return { x: t.x + a * c + b * s, z: t.z - a * s + b * c }; } return { x, z }; }
let herannyt = false; const heraa = () => { aanet.heraa(); if (!herannyt) { herannyt = true; if (!jalan) aanet.kaynnista(); } }; for (const n of kosketus ? ['touchend', 'click'] : ['pointerdown', 'pointerup', 'click']) addEventListener(n, heraa); // iPhone sallii äänen vasta, kun sormi nousee; liian aikaisin luotu ääni voi jäädä jumiin
addEventListener('keydown', e => { if (valikko.nakyy) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat || e.code === 'Escape') return; alas.add(e.code); heraa(); if (e.code === 'KeyF') oviNappi(); if (/^(Digit|Numpad)[12]$/.test(e.code)) tarinaValitse(+e.code.at(-1) - 1); if (e.code === 'KeyE') vaihdettu(1); if (e.code === 'KeyQ') vaihdettu(-1); if (e.code === 'KeyX') manuaaliin(); if (e.code === 'KeyP') { if (saato.nakyy) saato.sulje(); else saato.avaa(); } if (e.code === 'KeyM') aanet.mykista(); if (e.code === 'KeyC') vaihdaKamera(); if (e.code === 'KeyR') alkuun(); if (e.code === 'KeyL') auto.valot(!auto.valot()); if (e.code === 'KeyT') t.dsc = !t.dsc; if (e.code === 'KeyG') driftiin(); setTimeout(() => $('ohje').style.opacity = 0, 12000); });
addEventListener('keyup', e => alas.delete(e.code)); addEventListener('blur', () => { alas.clear(); for (const k in nappi) nappi[k] = 0; }); addEventListener('contextmenu', e => e.preventDefault());
// nappi vapautuu varmasti sormen noustessa, vaikka se olisi ehtinyt kadota näkyvistä kesken painalluksen (muuten jarru jää pohjaan ja kumoaa kaasun)
const sormet = {}, vapauta = id => { for (const k in sormet) if (id === undefined || sormet[k] === id) { delete sormet[k]; nappi[k] = 0; $(k).classList.remove('pohjassa'); if (k === 'vasen' || k === 'oikea') for (const q of ['vasen', 'oikea']) { nappi[q] = 0; $(q).classList.remove('pohjassa'); } } };
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => vapauta(e.pointerId), true); for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { if (!e.touches.length) vapauta(); }, true); document.addEventListener('visibilitychange', () => vapauta());
for (const k in nappi) { const b = $(k), a = v => e => { e.preventDefault(); if (v) sormet[k] = e.pointerId; nappi[k] = v; b.classList.toggle('pohjassa', !!v); if (v) try { b.setPointerCapture(e.pointerId); } catch {} }; b.addEventListener('pointerdown', a(1)); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, a(0)); }
// iPhonen Safari ei tottele zoomauskieltoa: kaksoisnapautus ja nipistys estetään itse. Muut kuin ajonapit saavat painalluksensa, vaikka toinen napautus tulisi nopeasti.
// Kosketus pysäytetään jo alkuunsa, jolloin selain ei ehdi tulkita sitä kaksoisnapautukseksi. Tavallisten nappien painallus tehdään siksi itse, kun sormi nousee.
{ const valikossa = e => e.target.closest?.('#valikko,#saato'); let ed = 0;
  document.addEventListener('touchstart', e => { if (e.cancelable && !valikossa(e)) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchend', e => { const n = performance.now(), nopea = n - ed < 500, o = e.target.closest?.('button,a,input,select,label'), nappula = o?.tagName === 'BUTTON' && nappi[o.id] === undefined; ed = n; if (!e.cancelable) return;
    if (valikossa(e) && (!nopea || (o && !nappula))) return;
    e.preventDefault(); if (nappula) { const c = e.changedTouches[0]; if (o.contains(document.elementFromPoint(c.clientX, c.clientY))) o.click(); } }, { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault()); for (const n of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => { if (e.cancelable && (e.touches.length > 1 || !e.target.closest?.('#valikko,#saato'))) e.preventDefault(); }, { passive: false }); }
// peukalo voi liukua nuolelta toiselle nostamatta sormea
for (const k of ['vasen', 'oikea']) $(k).addEventListener('pointermove', e => { if (!nappi.vasen && !nappi.oikea) return; const a = $('vasen').getBoundingClientRect(), b = $('oikea').getBoundingClientRect(), o = e.clientX > (a.right + b.left) / 2; nappi.vasen = o ? 0 : 1; nappi.oikea = o ? 1 : 0; $('vasen').classList.toggle('pohjassa', !o); $('oikea').classList.toggle('pohjassa', o); });
for (const k of ['vasen', 'oikea']) for (const n of ['pointerup', 'pointercancel']) $(k).addEventListener(n, () => { nappi.vasen = nappi.oikea = 0; $('vasen').classList.remove('pohjassa'); $('oikea').classList.remove('pohjassa'); });
$('kamera').onclick = vaihdaKamera; $('nollaa').onclick = alkuun; $('ovi').onclick = oviNappi; $('alasv').onclick = () => vaihdettu(-1); $('ylosv').onclick = () => vaihdettu(1); $('drift').onclick = driftiin;
const syote = { kaasu: 0, jarru: 0, ohjaus: 0, kasijarru: false }, on = (...k) => k.some(x => alas.has(x)) ? 1 : 0; let pakko = null;
// peliohjain: vasen tatti ohjaa, liipaisimet kaasu ja jarru, oikea tatti kääntää kameraa; A käsijarru, B drift, X ovi, Y kuvakulma, LB ja RB vaihteet, Back manuaali, Start valikko
const ohjain = { ohjaus: 0, kaasu: 0, jarru: 0, kasi: false, eteen: 0, ed: [], kaytossa: false }; function lueOhjain(dt) {
  const g = [...(navigator.getGamepads?.() || [])].find(q => q?.connected && q.mapping === 'standard'); if (!g) { if (ohjain.ed.length) Object.assign(ohjain, { ohjaus: 0, kaasu: 0, jarru: 0, kasi: false, eteen: 0, ed: [] }); return; }
  const kuollut = v => Math.abs(v) < .12 ? 0 : Math.sign(v) * (Math.abs(v) - .12) / .88, b = i => g.buttons[i]?.value || 0, x = kuollut(g.axes[0] || 0), nyt = g.buttons.map(q => q.pressed), uusi = i => nyt[i] && !ohjain.ed[i];
  if (uusi(9)) { if (valikko.nakyy) valikko.kiinni(false); else valikko.auki(); } if (!valikko.nakyy) { if (uusi(1) && !tarinaValitse(1)) driftiin(); if (uusi(4)) vaihdettu(-1); if (uusi(5)) vaihdettu(1); if (uusi(8)) manuaaliin(); if (uusi(2) && !tarinaValitse(0)) oviNappi(); if (uusi(3)) vaihdaKamera(); const kx = kuollut(g.axes[2] || 0), ky = kuollut(g.axes[3] || 0); if (kx || ky) katso(kx * dt * 1100, ky * dt * 700); if (nyt.some(Boolean)) heraa(); }
  Object.assign(ohjain, { ohjaus: -Math.sign(x) * Math.abs(x) ** 1.5, kaasu: b(7), jarru: b(6), kasi: !!nyt[0], eteen: -kuollut(g.axes[1] || 0), ed: nyt });
}
const lahesty = (a, b, m) => a + Math.max(-m, Math.min(m, b - a));
function simuloi(dt) {
  const k = on('KeyW', 'ArrowUp') || nappi.kaasu || (jalan ? Math.max(0, ohjain.eteen) : ohjain.kaasu), j = on('KeyS', 'ArrowDown') || nappi.jarru || (jalan ? Math.max(0, -ohjain.eteen) : ohjain.jarru), o = (on('KeyA', 'ArrowLeft') || nappi.vasen) - (on('KeyD', 'ArrowRight') || nappi.oikea) || ohjain.ohjaus;
  const jatkaa = jalan && kosketus && nappi.hyppy && kuski.tila.v > 1 ? 1 : 0; // puhelimella hyppynappi pitää juoksun yllä, peukalo ei yletä kahteen nappiin
  const poljin = (a, b, y, l) => lahesty(a, b, dt * (jalan || (b % 1) ? 8 : b > a ? y : l)); syote.kaasu = poljin(syote.kaasu, k, 3.6, 6); syote.jarru = poljin(syote.jarru, j, 9, 10); if (on('KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight') || nappi.vasen || nappi.oikea) ohjain.kaytossa = false; else if (ohjain.ohjaus) ohjain.kaytossa = true; syote.analoginen = ohjain.kaytossa; syote.ohjaus = o; syote.herkkyys = ohjain.kaytossa ? 1 : AS.ohjaus / 100; /* peliohjaimen tuntuma pysyy ennallaan */ if (!jalan && (k || j || pakko)) t.parkissa = false; syote.kasijarru = !!on('Space') || (!!nappi.kasi && !jalan) || (ohjain.kasi && !jalan) || !!t.parkissa; if (!jalan && tarina.hidastaa) syote.kaasu = 0; if (!jalan && tarina.ajaaItse) { t.parkissa = false; Object.assign(syote, { kaasu: .1, jarru: 0, ohjaus: 0, kasijarru: false }); } if (tarina.lukossa && !jalan) vapauta(); if (tarina.lukossa && !jalan && !(tarina.kohtaus?.vauhti > .05)) { const l = t.vx > .8; Object.assign(syote, { kaasu: 0, jarru: l ? .8 : 0, ohjaus: 0, kasijarru: !l }); if (!l) t.parkissa = true; } // pysäytyksessä auto pysyy paikallaan
  if (jalan) { const q = pakko || {}; let ee = q.eteen, kk = q.kaanto, toive = q.toive;
    if (ee === undefined) { // kävely kameran suuntaan; kosketusnapeilla nuolet kiertävät kameraa
      const e = jatkaa || k - j, sivu = kosketus ? 0 : o; if (kosketus && o) { kat.yaw += o * dt * 2.3; } ee = e || sivu ? 1 : 0; kk = 0;
      if (ee) { toive = kat.yaw + Math.atan2(sivu, e); let d = toive - kuski.tila.suunta; d = Math.atan2(Math.sin(d), Math.cos(d)); kk = Math.max(-4, Math.min(4, d * 5)); }
    }
    if (patsas.kaynnissa) { ee = kk = 0; toive = undefined; } // taputtaja seisoo paikallaan
    kuski.kavele(ee, kk ?? 0, q.juoksu ?? (on('ShiftLeft', 'ShiftRight') || ((nappi.kaasu || jatkaa) && !sisalla)), dt, sisalla ? (x, z) => tarina.kotieste(koti.este(x, z)) : kavelyeste, !patsas.kaynnissa && (q.hyppy ?? !!(on('Space') || nappi.hyppy || ohjain.kasi)), toive); if (sisalla && koti.ulkona(kuski.tila.x)) pihalle(); Object.assign(syote, { kaasu: 0, jarru: 0, ohjaus: 0, kasijarru: true }); }
  const ohj = pakko && !jalan && !tarina.lukossa && !tarina.ajaaItse ? { ...syote, ...pakko } : syote; askel(t, ohj, dt, (rata.tiella ? !rata.tiella(t.x, t.z, t.y + .5) : rata.etaisyys(t.x, t.z) > 4.6) ? { pito: .72 * AS.pito / 100, vastus: .055 } : { pito: (t.drift ? .95 : 1.08) * AS.pito / 100, vastus: 0 });
  if (t.jarruttaa && !jalan && Math.abs(t.vx) > .3) { // tehokkaammat jarrut: hidastaa yli renkaiden pidon, ohjaus säilyy ennallaan
    const j = t.vaihde < 0 && !t.manuaali ? ohj.kaasu : ohj.jarru, h = 9.8 * (AS.jarrut / 100 - 1) * j * (kovalla() ? 1 : .6) * dt; t.vx -= Math.sign(t.vx) * Math.min(h, Math.abs(t.vx) - .2); }
  saato.mittaa(dt, pakko?.jarru ?? syote.jarru); if (Math.abs(t.vx) > .3 && !syote.kasijarru) t.vx -= 9.81 * Math.sin(t.nousu || 0) * dt; { const i = tormays.auto(t); if (i > 1.2) aanet.isku(i); } if (rata.korkeus) maasto(1 - Math.exp(-dt * 22)); tarina.paivita(dt, t, { sisalla, jalan, kx: kuski.tila.x, kz: kuski.tila.z, katse: kat.yaw });
}
const seur = { yaw: 0, d: 0, y: null, veto: 0 }; let pakkinosto = 0; const YLOS = new THREE.Vector3(0, 1, 0); // renkaiden luisto äänelle ja savulle: kaarre, sutiminen ja kova jarrutus
const luisto = () => { const v = Math.abs(t.vx); if (Math.hypot(t.vx, t.vy) < 1.5) return t.luistoTaka >= .25 ? Math.max(.3, t.luistoTaka) : 0; return Math.max(t.luistoEtu, t.luistoTaka, t.kiihtyvyys < -7.5 && v > 4 ? .15 : 0, syote.kasijarru && !t.parkissa && v > 2 ? .3 : 0); };
const kovalla = () => rata.pinta ? !/nurmi|sora|metsa|pelto|piennar|maa/.test(rata.pinta(t.x, t.z, t.y + .5) || 'nurmi') : rata.etaisyys(t.x, t.z) < 4.6;
const savu = teeSavu(); function teeSavu() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, '#fff8'); g.addColorStop(.5, '#fff3'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); const kuva = new THREE.CanvasTexture(cv);
  const L = [...Array(kosketus ? 24 : 48)].map(() => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: kuva, color: 0xd9dbde, transparent: true, depthWrite: false, opacity: 0 })); o.renderOrder = 20; o.visible = false; o.ika = 9; sc.add(o); return o; }); let i = 0, kello = 0;
  return dt => { const l = jalan || !kovalla() ? 0 : luisto(); kello -= dt; if (l > .24 && kello < 0) { kello = .035; for (const s of [-.78, .78]) { const o = L[i = (i + 1) % L.length], a = Math.sin(t.suunta), b = Math.cos(t.suunta); o.position.set(t.x + a * 1.4 + b * s, t.y + .15, t.z + b * 1.4 - a * s); o.ika = 0; o.voima = Math.min(.55, (l - .2) * 1.6); o.visible = true; } }
    for (const o of L) if (o.visible) { o.ika += dt; const k = o.ika / 1.5; if (k > 1) { o.visible = false; continue; } o.position.y += dt * .7; o.scale.setScalar(.7 + k * 3.2); o.material.opacity = o.voima * (1 - k) * Math.min(1, k * 8); } };
}
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
// sivun tekstejä kosketaan vain arvon muuttuessa, muuten selain asettelee ne uudelleen joka kuvassa
const domVanha = {}; function dom(id, mika, v) { const n = id + mika; if (domVanha[n] === v) return; domVanha[n] = v; const e = id === 'palkki' ? $('kierros').firstChild : $(id); if (mika[0] === '.') e.classList.toggle(mika.slice(1), v); else if (mika === 'opacity' || mika === 'transform') e.style[mika] = v; else e[mika] = v; }
// repliikin ajaksi katse zoomaa kohteeseen: katoksen tolppa tai ruokakaupan kyltti
const zoomi = { v: 0, k: 0, fov: 0, laji: '', p: new THREE.Vector3(), kam: null, q: new THREE.Quaternion() }; function zoomaa(dt) {
  const n = tarina.katse; if (n && n !== zoomi.laji) { zoomi.laji = n; zoomi.v = 0; if (n === 'tolppa') { const h = kuski.tila, y = maa(tolppa.x, tolppa.z), s = (h.x - tolppa.x) * -.0965 + (h.z - tolppa.z) * -.9953 > 0 ? -1 : 1; zoomi.p.set(tolppa.x, y + .62, tolppa.z); zoomi.kam = new THREE.Vector3(tolppa.x + .9953 * 1.55 - .0965 * s * .75, y + 1.2, tolppa.z - .0965 * 1.55 - .9953 * s * .75); zoomi.fov = 46; } else if (n === 'taulut') { zoomi.p.set(TAULUT.x, 1.5, 0); zoomi.kam = new THREE.Vector3(TAULUT.x, 1.5, 2.35); zoomi.fov = 40; } else { const k = rata.kauppa.kyltti; zoomi.p.set(...k); zoomi.kam = null; zoomi.fov = 24; } }
  zoomi.v += Math.max(-dt / .7, Math.min(dt / .9, (n ? 1 : 0) - zoomi.v)); zoomi.k = zoomi.v * zoomi.v * (3 - 2 * zoomi.v); if (zoomi.v <= 0) { zoomi.k = 0; zoomi.laji = ''; return; }
  if (zoomi.kam) kam.position.lerp(zoomi.kam, zoomi.k); zoomi.q.copy(kam.quaternion); kam.lookAt(zoomi.p); kam.quaternion.slerpQuaternions(zoomi.q, kam.quaternion.clone(), zoomi.k); if (jalan && kam.position.distanceTo(v1.set(kuski.tila.x, kuski.tila.y + 1.3, kuski.tila.z)) < .7) kuski.nayta(false);
}
function piirra(dt) {
  kat.lepo += dt; if (!jalan && kat.lepo > 1.6 && Math.abs(t.vx) > 2.5) { const k = 1 - Math.exp(-dt * 2.6); kat.yaw -= kat.yaw * k; kat.pitch -= kat.pitch * k; } // ajaessa katse palaa itsestään eteen
  tarinaKuva.paivita(dt, sisalla); if (sisalla) return piirraKoti(dt);
  patsas.paivita(dt, kam, r.domElement.height * .9); kuski.ohjaa(auto.ratti.rotation.z); if (jalan) kuski.paivita(dt); kuski.paa(!tarinaKuva.silmista && !(kamera === 2 && !jalan && !window.peli?.vapaa && !tarina.lukossa));
  auto.paivita(t, dt); auto.ryhma.updateMatrixWorld(true);
  const vapaa = window.peli?.vapaa || (jalan ? null : tarinaKuva.kamera(t));
  if (vapaa) { if (jalan) kuski.nayta(true); kam.position.set(...vapaa[0]).add(auto.ryhma.position); kam.lookAt(v2.set(...vapaa[1]).add(auto.ryhma.position)); }
  else if (jalan) {
    const h = kuski.tila; { const sy = Math.sin(kat.yaw), cy = Math.cos(kat.yaw), cp = Math.cos(kat.pitch), sp = Math.sin(kat.pitch); let l = .5; while (l < 3.2 && !tormays.osuma(h.x + sy * cp * (l + .15), h.z + cy * cp * (l + .15), .2, 1.4 + sp * l)) l += .1; v1.set(h.x + sy * cp * l, h.y + 1.45 + sp * l, h.z + cy * cp * l); } { const e = este(v1.x, v1.z); v1.x = e.x; v1.z = e.z; v1.y = Math.max(v1.y, maa(v1.x, v1.z, h.y + .5) + .3); } if (kp.lengthSq() === 0) kp.copy(v1); kp.lerp(v1, 1 - Math.exp(-dt * (kat.lepo < .4 ? 30 : 12))); { const e = este(kp.x, kp.z); kp.x = e.x; kp.z = e.z; } if (rata.koti && katoksessa(kp.x, kp.z)) kp.y = Math.min(kp.y, maa(kp.x, kp.z, h.y + .5) + 2.1); kam.position.copy(kp); kuski.nayta(Math.hypot(kp.x - h.x, kp.z - h.z) > .95); kam.lookAt(v2.set(h.x - Math.sin(kat.yaw) * .1, h.y + 1.45, h.z - Math.cos(kat.yaw) * .1));
  }
  else if (kamera === 0) {
    const liuku = Math.abs(t.vx) > 3 ? Math.atan2(t.vy, Math.abs(t.vx)) * .55 : 0, tk = t.suunta + liuku; if (kp.lengthSq() === 0) { seur.yaw = tk; seur.d = 0; seur.y = null; } { const e = Math.atan2(Math.sin(tk - seur.yaw), Math.cos(tk - seur.yaw)); seur.yaw += Math.abs(e) > 2 ? e : e * (1 - Math.exp(-dt * 9)); } const s = seur.yaw + kat.yaw, d0 = (5.7 + Math.min(1.4, Math.abs(t.vx) * .025)) * AS.etaisyys / 100; let d = 2.7; while (d < d0 && !tormays.osuma(t.x + Math.sin(s) * (d + .3), t.z + Math.cos(s) * (d + .3), .3, 1.6)) d += .15; d = Math.min(d, d0); seur.veto += (Math.max(-6, Math.min(5, t.kiihtyvyys)) * .07 - seur.veto) * (1 - Math.exp(-dt * 4)); if (!seur.d) seur.d = d; seur.d += (d - seur.d) * (1 - Math.exp(-dt * (d < seur.d ? 25 : 4))); d = seur.d + (seur.d > d0 - .4 ? seur.veto : 0);
    pakkinosto += ((t.vaihde < 0 && !t.parkissa ? 1.3 : 0) - pakkinosto) * Math.min(1, dt * 2.5);
    const kp1 = Math.max(-.02, Math.min(1.3, kat.pitch + .16)), dv = d * Math.cos(kp1); v1.set(t.x + Math.sin(s) * dv, 0, t.z + Math.cos(s) * dv); v1.y = Math.max(t.y - Math.sin(t.nousu) * d * .7 * Math.cos(kat.yaw), maa(v1.x, v1.z, t.y + .5)) + .95 + d * Math.sin(kp1) + pakkinosto + (d0 - d) * .32; seur.y = seur.y === null ? v1.y : seur.y + (v1.y - seur.y) * (1 - Math.exp(-dt * (kat.lepo < .4 ? 30 : 10))); kp.set(v1.x, seur.y, v1.z); if (rata.koti && katoksessa(kp.x, kp.z)) kp.y = Math.min(kp.y, maa(kp.x, kp.z, t.y + .5) + 2.05);
    kam.position.copy(kp); { const e = 1.4 * Math.max(0, Math.cos(kat.yaw)); v2.set(t.x - Math.sin(t.suunta) * e, t.y + .95, t.z - Math.cos(t.suunta) * e); } kam.up.set(0, 1, 0); kam.lookAt(v2);
  } else {
    const [p, q] = kamera === 1 ? [[0, 1.22, -.72], [0, .95, -14]] : [[-.3625, 1.125, .24], [-.33, .30, -5]];
    kam.position.copy(auto.kori.localToWorld(v1.set(...p))); kam.lookAt(auto.kori.localToWorld(v2.set(...q))); kam.rotateOnWorldAxis(YLOS, Math.max(-2.3, Math.min(2.3, kat.yaw))); kam.rotateX(-Math.max(-.6, Math.min(.7, kat.pitch)));
  }
  kuski.jatti(jalan ? patsas.kasi : null); if (!vapaa) { zoomaa(dt); if (jalan) { patsas.kameraksi(kam, dt, Math.abs(kuski.tila.v) > .2 || kuski.tila.ilmassa || kat.lepo < .2); if (patsas.kaynnissa) kuski.nayta(true); } } const fov = vapaa ? vapaa[2] || 45 : ((kamera === 2 ? 62 : 55) + Math.min(14, Math.abs(t.vx) * .2)) * AS.nakokentta / 100 * (1 - zoomi.k) + (zoomi.fov || 0) * zoomi.k; if (Math.abs(kam.fov - fov) > .05) { kam.fov = fov; kam.updateProjectionMatrix(); }
  taivas.position.copy(kam.position); { const e = VA * .55, ru = VA * 2 / VK * 4, f = jalan ? { x: kuski.tila.x, z: kuski.tila.z, suunta: kat.yaw } : t, tx = Math.round((f.x - Math.sin(f.suunta) * e) / ru) * ru, tz = Math.round((f.z - Math.cos(f.suunta) * e) / ru) * ru, ty = maa(tx, tz); aurinko.target.position.set(tx, ty, tz); aurinko.position.set(tx, ty, tz).addScaledVector(AURINKO, 130); }
  const km = Math.round(Math.abs(t.vx) * 3.6), ra = rata.rajoitus?.(t.x, t.z) || 0;
  if (tarina.kohtaus?.pimea) musta = 1.4; musta = Math.max(0, musta - dt * 2.2); dom('musta', 'opacity', Math.min(1, musta * 1.4));
  { const v = tarina.ruutu.toiminto || (tarina.autossaPysyy ? '' : jalan ? oviLahella() ? 'Autoon' : patsaalla() ? 'Taputa vatsaa' : kotiovella() ? 'Kotiin' : '' : km < 3 ? 'Ulos' : ''); dom('ovi', 'textContent', v); dom('ovi', '.nakyy', !!v); dom('oviohje', 'textContent', v && 'F  ' + (v === 'Ulos' ? 'ulos autosta' : v.toLowerCase())); }
  aanet.paivita({ rpm: t.rpm, kaasu: pakko?.kaasu ?? syote.kaasu, nopeus: Math.hypot(t.vx, t.vy), luisto: luisto(), asfaltti: kovalla(), vaihde: t.vaihde, vaihtaa: t.vaihtoAika > 0, sisalla: !jalan && kamera === 2, etaisyys: kam.position.distanceTo(auto.ryhma.position) * .35 });
  dom('nopeus', 'textContent', km); dom('vaihde', 'textContent', vaihdeTeksti()); dom('kierros', '.vaihda', !!t.manuaali && t.rpm > 4300); dom('raja', 'textContent', ra || ''); dom('raja', 'hidden', !ra); dom('mittari', '.yli', ra > 0 && km > ra + 3); dom('dsc', 'hidden', !!t.dsc && !t.drift); dom('dsc', 'textContent', t.drift ? 'Drift, takaveto' : 'Luistonesto pois'); dom('drift', '.pohjassa', !!t.drift); dom('palkki', 'transform', `scaleX(${(Math.round(Math.min(1, t.rpm / AUTO.punainen) * 100) / 100)})`);
  auto.mittaristo.paivita({ kmh: Math.abs(t.vx) * 3.6, rpm: t.rpm, vaihde: vaihdeTeksti(), valot: auto.valot(), dsc: t.dsc, raja: ra }, dt, kamera === 2 || !!vapaa);
  { const q = tarina.poliisi; aanet.sireeni(tarina.vaihe === 'perassa' && q.pillit, Math.hypot(q.x - kam.position.x, q.z - kam.position.z), !jalan && kamera === 2, dt); aanet.juna(valikko.nakyy || tarina.kohtaus?.pimea ? null : tarina.kohtaus?.a, tarinaKuva.silmista); }
  savu(dt); putki.paivita(dt, { kaasu: jalan ? 0 : t.vaihtoAika > 0 ? 0 : t.vaihde < 0 && !t.manuaali ? syote.jarru : pakko?.kaasu ?? syote.kaasu, rpm: t.rpm, ahto: t.sauhu = (t.sauhu || 0) + ((syote.kaasu > .4 ? 1 : 0) - (t.sauhu || 0)) * (1 - Math.exp(-dt * (syote.kaasu > .4 ? 1.1 : 3))), vauhti: t.vx, kay: !jalan && !t.parkissa, savu: AS.savu && AS.aani !== 'd' }); { const p = tarinaKuva.silmista || kamera === 2 && !jalan && !vapaa; puut.paivita(kam, p); peilit.paivita(r, sc, p); } r.render(sc, kam);
}
function piirraKoti(dt) {
  const vapaa = window.peli?.vapaa; koti.paivita(dt, kuski.tila); kuski.paivita(dt); const n = koti.kamera(kam, kuski.tila, dt, kat.yaw, kat.pitch); kuski.nayta(n || !!vapaa); if (vapaa) { kam.position.set(...vapaa[0]); kam.lookAt(v2.set(...vapaa[1])); }
  if (!vapaa) zoomaa(dt); const f = vapaa ? vapaa[2] || 60 : 64 * (1 - zoomi.k) + zoomi.fov * zoomi.k; if (Math.abs(kam.fov - f) > .05) { kam.fov = f; kam.updateProjectionMatrix(); }
  musta = Math.max(0, musta - dt * 2.2); dom('musta', 'opacity', Math.min(1, musta * 1.4)); { const v = tarina.ruutu.toiminto; dom('ovi', 'textContent', v); dom('ovi', '.nakyy', !!v); dom('oviohje', 'textContent', v && 'F  ' + v.toLowerCase()); }
  aanet.sireeni(false); aanet.juna(null); aanet.paivita({ rpm: t.rpm, kaasu: 0, nopeus: 0, sisalla: true, etaisyys: 9 }); r.render(koti.sc, kam);
}
function koko() { r.setSize(innerWidth, innerHeight, false); kam.aspect = innerWidth / innerHeight; kam.updateProjectionMatrix(); } addEventListener('resize', koko); koko(); addEventListener('orientationchange', () => { for (const m of [100, 400, 1000]) setTimeout(koko, m); }); // iPhone ilmoittaa uuden koon myöhässä
let ed = performance.now(), vara = 0; const H = 1 / 120;
// fysiikka askeltaa 120 kertaa sekunnissa, näyttö omaan tahtiinsa: kuvaan piirretään kahden viimeisen askeleen välitila, muuten liike nykii
const LUVUT = ['x', 'y', 'z', 'nousu', 'kallistus', 'pyora', 'ohjaus', 'vx', 'vy']; const kuvaTila = o => { const q = {}; for (const n of LUVUT) if (o[n] !== undefined) q[n] = o[n]; q.suunta = o.suunta; return q; };
function valiin(o, e, a) { const nyt = kuvaTila(o); if (!e || Math.hypot(nyt.x - e.x, nyt.z - e.z) > 2) return nyt; for (const n in nyt) if (e[n] !== undefined) o[n] = n === 'suunta' ? e[n] + Math.atan2(Math.sin(nyt[n] - e[n]), Math.cos(nyt[n] - e[n])) * a : e[n] + (nyt[n] - e[n]) * a; return nyt; }
let edKuski = null, fpsN = 0, fpsT = 0;
function silmukka(n) {
  requestAnimationFrame(silmukka); const dt = Math.max(0, Math.min(.1, (n - ed) / 1000)); ed = n; lueOhjain(dt); fpsN++; if (kosketus && AS.kuva === 'normaali' && !valikko.nakyy && !document.hidden) tarkkuus.kuva(dt); if (n - fpsT > 500) { if (AS.fps) $('fps').textContent = Math.round(fpsN * 1000 / (n - fpsT)) + ' kuvaa/s, tarkkuus ' + r.getPixelRatio().toFixed(1); fpsN = 0; fpsT = n; }
  if (valikko.nakyy) { piirra(1e-4); return; } vara += dt * tarina.tahti; while (vara >= H) { edellinen = kuvaTila(t); edKuski = kuvaTila(kuski.tila); simuloi(H); vara -= H; }
  const auto_ = t, a = valiin(t, edellinen, vara / H), b = jalan ? valiin(kuski.tila, edKuski, vara / H) : null; piirra(dt || H); if (t === auto_) Object.assign(t, a); if (b) Object.assign(kuski.tila, b);
}
{ const o = pihaovi(); koti.kuvaa(r, sc, v1.set(o.x + Math.sin(o.suunta) * (RATA ? 0 : 5), maa(o.x, o.z) + 1.5, o.z + Math.cos(o.suunta) * (RATA ? 0 : 5)), o.suunta, RATA ? .3 : 5, k => puut.paivita({ position: k.position, getWorldDirection: q => q.set(0, 0, 0) })); } if (!/[?&]auto/.test(location.search)) { if (!RATA) tarina.aloita(); kotiin(false); }
saada(valikko.arvot); aanet.moottoriksi(AS.aani); { const p = document.createElement('p'); p.id = 'aanitila'; document.querySelector('#valikko > *').append(p); document.querySelector('#valikko > *').append($('tekija')); // tekijätiedot vain valikossa, eivät ruudulla kesken pelin
  setInterval(() => { if (valikko.nakyy) p.textContent = 'Äänet: ' + aanet.kuvaus + ' · versio ' + (window.VERSIO || 'kehitys'); }, 400); } // piirto-ohjelmat valmiiksi latausruudussa, jotta peli ei nyi ensimmäisellä kerralla pihalla, autossa tai peilejä piirrettäessä
  { const odota = Promise.all([null, peilit.kohde].map(k => { if (k === undefined) return; r.setRenderTarget(k); const o = r.compileAsync(sc, kam); r.setRenderTarget(null); return o; })); await Promise.race([odota, new Promise(s => setTimeout(s, 9000))]).catch(() => {}); ed = performance.now(); }
  $('lataus').remove(); try { sessionStorage.removeItem('uusinta'); } catch {} requestAnimationFrame(silmukka);
window.peli = { valikko, patsas, tarina, tarinaAlusta, tarinaValitse, oviNappi, saato, kentalle, AUTO, saada, get asetukset() { return AS; }, get katseTila() { return [lukossa(), vapaaKatse, peliVirhe]; }, kat, katso, sim(s, sek) { pakko = s; for (let i = 0; i < sek * 120; i++) simuloi(H); pakko = null; }, koti, kotiin, pihalle, get sisalla() { return sisalla; }, puut, get tila() { return t; }, kuski, aanet, tormays, maasto, ulos, sisaan, get jalan() { return jalan; }, r, sc, kam, auto, rata, putki, kamera: k => kamera = k, aja(s, sek) { pakko = s; for (let i = 0; i < sek * 120; i++) simuloi(H); pakko = null; for (let i = 0; i < 40; i++) piirra(1 / 30); } };
