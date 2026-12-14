/* S B & Sons — 3D story: gold dust becomes a ring, a diamond is set into it */
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const S = window.__story || { t: 0, mouseX: 0, mouseY: 0 };
const canvas = document.getElementById("gl");
// The canvas always covers the LARGE viewport (address bar hidden). Phones show/hide their toolbars while
// scrolling; sizing to innerHeight left an empty strip at the bottom until the next resize.
const vhProbe = Object.assign(document.createElement("div"), { style: "position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none" });
document.documentElement.appendChild(vhProbe);
let VH = Math.max(innerHeight, vhProbe.offsetHeight);
const readVH = () => (VH = Math.max(innerHeight, vhProbe.offsetHeight));
const isPhone = matchMedia("(pointer: coarse)").matches && Math.min(innerWidth, innerHeight) < 820;
// no graphics card (software rendering, e.g. hardware acceleration switched off): every pixel is drawn by the
// CPU, so such devices get the light tier at 1x; devices with a GPU are unaffected
const SOFT = (() => { try { const c = document.createElement("canvas"); const g = c.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) || c.getContext("webgl", { failIfMajorPerformanceCaveat: true });
  if (!g) return true; const x = g.getExtension("WEBGL_lose_context"); x && x.loseContext(); return false; } catch (e) { return false; } })();
// let the browser breathe between heavy setup steps, so loading never freezes the page in one long block
const yieldTask = () => (globalThis.scheduler && scheduler.yield) ? scheduler.yield() : new Promise((r) => setTimeout(r, 0));
const lowPower = SOFT || isPhone || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || innerWidth < 700;
/* quality tier, chosen once from the device: screen resolution, memory, cores, and the visitor's connection
   (the 3D is computed on the device and downloads nothing, so a connection only matters when the visitor asked
   to save data or is on 2G: then the light tier keeps the phone cool and the page quick).
   2 = ultra (desktops / strong laptops), 1 = standard (phones, modest laptops), 0 = light */
const NET = navigator.connection || {};
const saveData = !!NET.saveData || /(^|-)2g$/.test(NET.effectiveType || "");
const MEM = navigator.deviceMemory || 8, CORES = navigator.hardwareConcurrency || 8;
const TIER = (SOFT || MEM <= 2 || CORES <= 2 || saveData) ? 0 : lowPower ? 1 : 2;
const Q = [
  { prCap: 1.5, budget: 2.0e6, samples: 2, bounces: 4, cube: 256,  bloomScale: .6, envLod: 0, seg: 1, goldEnv: 256 },
  { prCap: 2,   budget: 3.6e6, samples: 4, bounces: 5, cube: 512,  bloomScale: .6, envLod: .3, seg: 1.5, goldEnv: 512 },
  { prCap: 2,   budget: 8.4e6, samples: 4, bounces: 7, cube: 1024, bloomScale: 1, minPR: 1.5, envLod: .7, seg: 2, goldEnv: 512 }
][TIER];
if (SOFT) { Q.prCap = 1; Q.bloomScale = .5; }
// pixel budget: full sharpness on retina screens, capped so 4K / huge phones stay smooth
function pickPR() {
  // ultra renders 1x screens at 1.5x and scales down (supersampling) so fine facet sparkle stays clean
  let pr = Math.min(Math.max(devicePixelRatio || 1, Q.minPR || 1), Q.prCap);
  while (pr > 1 && innerWidth * innerHeight * pr * pr > Q.budget) pr -= 0.25;
  return pr;
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (e) {
  document.documentElement.classList.add("no-gl");
  canvas.style.display = "none";
  window.__sceneReady = true;
  dispatchEvent(new Event("scene-ready"));
  throw e;
}
renderer.setPixelRatio(pickPR());
renderer.setSize(innerWidth, VH);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.setClearColor(0x070608, 1);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070608);
const camera = new THREE.PerspectiveCamera(32, innerWidth / VH, 0.1, 100);
camera.position.set(0, 0, 8);

/* ---------- Studio environment: black room with softboxes (crisp facet highlights) ---------- */
function makeEnv() {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x141216);
  const box = (w, h, color, k, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); env.add(m);
  };
  const O = [0, 0, 0];
  box(6, 1.2, 0xffffff, 9, [0, 6, 2], O);
  box(1, 7, 0xffffff, 6, [-6, 1, 1], O);
  box(1, 7, 0xffffff, 6, [6, 1, -1], O);
  box(3, 0.4, 0xffffff, 12, [2, 3, 6], O);
  box(3, 0.4, 0xffffff, 12, [-3, -1, 6], O);
  box(4, 1.5, 0xffd9a0, 5, [0, -5, 3], O);
  box(2, 6, 0xffe3b0, 3, [-4, 0, -6], O);
  box(2, 6, 0xbcd4ff, 2.5, [4, 2, -6], O);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    box(0.25, 0.25, 0xffffff, 20, [Math.cos(a) * 7, Math.sin(i * 1.3) * 4, Math.sin(a) * 7], O);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.015);
  pm.dispose();
  return rt.texture;
}
await yieldTask();
const envMap = makeEnv();
await yieldTask();
scene.environment = envMap;

// diamond studio cube: a jeweller's light box — dark surround, big soft panels, hard strip lights
function makeDiamondCube() {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x060608);
  let seedv = 11; const rnd = () => ((seedv = (seedv * 16807) % 2147483647) / 2147483647);
  const add = (w, h, hex, k, pos, rz = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); m.rotateZ(rz); env.add(m);
  };
  // key softboxes
  add(9, 3.5, 0xffffff, 2.2, [0, 8, 3]);
  add(3, 9, 0xfff4e6, 1.6, [-8, 1.5, 3]);
  add(3, 9, 0xeef3ff, 1.3, [8, 0.5, 2]);
  add(7, 2.2, 0xffffff, 1.2, [0, 2, 9]);
  add(10, 3, 0x2a2830, 1.0, [0, -8, 1]);
  // hard strips for scintillation
  for (let i = 0; i < 60; i++) {
    const v = new THREE.Vector3().setFromSphericalCoords(8.5, Math.acos(2 * rnd() - 1), rnd() * Math.PI * 2);
    const pick = rnd();
    const hex = pick < 0.1 ? 0xffd7a0 : pick < 0.18 ? 0xc0d4ff : 0xffffff;
    add(0.25 + rnd() * 1.6, 0.08 + rnd() * 0.25, hex, 2 + rnd() * 6, [v.x, v.y, v.z], rnd() * Math.PI);
  }
  const rt = new THREE.WebGLCubeRenderTarget(Q.cube, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  new THREE.CubeCamera(0.1, 50, rt).update(renderer, env);
  return rt.texture;
}
const diamondCube = makeDiamondCube();
await yieldTask();

/* ---------- Round brilliant: 57 facets, ideal-cut proportions ---------- */
// table 57%, crown 34.5°, pavilion 40.75°, star 50%, lower-girdle 80%; kites built exactly planar
function brilliant() {
  const TAU = Math.PI * 2, c22 = Math.cos(Math.PI / 8);
  const v = (r, y, a) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  const gT = 0.016, gB = -0.016;
  const tR = 0.57, tY = gT + (1 - tR) * Math.tan(THREE.MathUtils.degToRad(34.5));
  const cR = 0.785 / c22 * c22 + 0.0; // star tips radius along their own azimuth
  const cY = tY + ((cR * c22) - tR) / (1 - tR) * (gT - tY); // keeps bezel kites planar
  const culY = gB - Math.tan(THREE.MathUtils.degToRad(40.75));
  const lR = 0.2 / c22;
  const lY = gB + (1 - lR * c22) * (culY - gB);               // keeps pavilion mains planar
  const T = [], C = [], GT = [], GB = [], L = [];
  for (let k = 0; k < 8; k++) { T.push(v(tR, tY, k / 8 * TAU)); C.push(v(cR, cY, (k + .5) / 8 * TAU)); L.push(v(lR, lY, (k + .5) / 8 * TAU)); }
  for (let k = 0; k < 16; k++) { GT.push(v(1, gT, k / 16 * TAU)); GB.push(v(1, gB, k / 16 * TAU)); }
  const cul = new THREE.Vector3(0, culY, 0);
  const m8 = (i) => (i + 8) % 8, m16 = (i) => (i + 16) % 16;
  const polys = [];
  polys.push(T.slice());                                                     // table
  for (let k = 0; k < 8; k++) {
    polys.push([T[k], T[m8(k + 1)], C[k]]);                                  // 8 star
    polys.push([T[k], C[m8(k - 1)], GT[m16(2 * k)], C[k]]);                  // 8 bezel kites
    polys.push([C[k], GT[m16(2 * k)], GT[m16(2 * k + 1)]]);                  // 16 upper girdle
    polys.push([C[k], GT[m16(2 * k + 1)], GT[m16(2 * k + 2)]]);
    polys.push([L[k], GB[m16(2 * k)], GB[m16(2 * k + 1)]]);                  // 16 lower girdle
    polys.push([L[k], GB[m16(2 * k + 1)], GB[m16(2 * k + 2)]]);
    polys.push([GB[m16(2 * k)], L[m8(k - 1)], cul, L[k]]);                   // 8 pavilion mains
  }
  for (let k = 0; k < 16; k++) polys.push([GT[k], GT[m16(k + 1)], GB[m16(k + 1)], GB[k]]); // girdle
  const ctr = new THREE.Vector3(0, -0.2, 0);
  const pos = [], nor = [], planes = [];
  for (const P of polys) {
    const n = new THREE.Vector3();
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); }
    n.normalize();
    const cen = P.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / P.length);
    if (n.dot(cen.clone().sub(ctr)) < 0) n.negate();
    planes.push(new THREE.Vector4(n.x, n.y, n.z, n.dot(P[0])));
    for (let i = 1; i < P.length - 1; i++) {
      let tri = [P[0], P[i], P[i + 1]];
      const tn = new THREE.Vector3().subVectors(tri[1], tri[0]).cross(new THREE.Vector3().subVectors(tri[2], tri[0]));
      if (tn.dot(n) < 0) tri = [tri[0], tri[2], tri[1]];
      for (const q of tri) { pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.computeBoundingSphere();
  return { geo: g, planes };
}
await yieldTask();
const { geo: diamondGeo, planes: diamondPlanes } = brilliant();
const BOUNCES = Q.bounces;

// Ray-traced gem shader: light enters a facet, bounces off the real pavilion/crown planes
// (total internal reflection), and leaves with per-channel dispersion = brilliance + fire.
const diamondMat = new THREE.ShaderMaterial({
  defines: { NP: diamondPlanes.length, BOUNCES, ENV_LOD: Q.envLod.toFixed(2) },
  uniforms: {
    uEnv: { value: diamondCube }, uPlanes: { value: diamondPlanes },
    uCam: { value: new THREE.Vector3() }, uRot: { value: new THREE.Matrix3() },
    uExposure: { value: 1.0 }, uOpacity: { value: 1 },
  },
  vertexShader: /* glsl */`
    varying vec3 vOP; varying vec3 vON;
    void main(){ vOP = position; vON = normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */`
    uniform samplerCube uEnv; uniform vec4 uPlanes[NP]; uniform vec3 uCam; uniform mat3 uRot;
    uniform float uExposure, uOpacity;
    varying vec3 vOP; varying vec3 vON;
    // explicit detail level: every pixel traces its own light path, so neighbours hit different facets and the
    // GPU's automatic level choice dropped to tiny mips, painting the fire as blocky coloured squares
    vec3 env(vec3 d){ return textureLod(uEnv, normalize(uRot*d), ENV_LOD).rgb; }
    float fres(float c, float n1, float n2){ float r=(n1-n2)/(n1+n2); r*=r; return r+(1.-r)*pow(1.-clamp(c,0.,1.),5.); }
    void main(){
      vec3 N = normalize(vON);
      vec3 V = normalize(vOP - uCam);
      float ci = dot(-V, N);
      if(ci < 0.){ N = -N; ci = -ci; }
      float F = fres(ci, 1., 2.42);
      vec3 col = env(reflect(V, N)) * F;
      vec3 thr = vec3(1. - F);
      vec3 T = refract(V, N, 1./2.42);
      vec3 p = vOP;
      for(int b=0; b<BOUNCES; b++){
        float tmin = 1e4; vec3 nx = vec3(0.,1.,0.);
        for(int j=0; j<NP; j++){
          vec3 n = uPlanes[j].xyz; float den = dot(n, T);
          if(den > 1e-5){
            float t = (uPlanes[j].w - dot(n, p)) / den;
            if(t > 1e-4 && t < tmin){ tmin = t; nx = n; }
          }
        }
        p += T * tmin;
        float c = dot(T, nx);
        vec3 To = refract(T, -nx, 2.42);
        if(dot(To,To) > 0.){
          float Fe = fres(c, 2.42, 1.);
          vec3 tr = refract(T, -nx, 2.395), tb = refract(T, -nx, 2.465);
          if(dot(tr,tr) < .5) tr = To; if(dot(tb,tb) < .5) tb = To;
          vec3 e = vec3(env(tr).r, env(To).g, env(tb).b);
          col += thr * (1. - Fe) * e;
          thr *= Fe;
        }
        T = reflect(T, nx);
      }
      col += thr * env(T) * .6;
      col *= uExposure;
      gl_FragColor = vec4(col, uOpacity);
    }`,
  transparent: true,
});
const diamond = new THREE.Group();
const dOuter = new THREE.Mesh(diamondGeo, diamondMat);
const _inv = new THREE.Matrix4();
dOuter.onBeforeRender = (r, sc, cam) => {
  _inv.copy(dOuter.matrixWorld).invert();
  diamondMat.uniforms.uCam.value.copy(cam.position).applyMatrix4(_inv);
  diamondMat.uniforms.uRot.value.setFromMatrix4(dOuter.matrixWorld);
};
diamond.add(dOuter);
scene.add(diamond);

/* glints: thin four-point stars, no halo */
function starTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 18);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.globalCompositeOperation = "lighter";
  const ray = (len, th, ang) => {
    x.save(); x.translate(128, 128); x.rotate(ang);
    const lg = x.createLinearGradient(-len, 0, len, 0);
    lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(.5, "rgba(255,255,255,.95)"); lg.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = lg; x.beginPath(); x.moveTo(-len, 0); x.lineTo(0, -th); x.lineTo(len, 0); x.lineTo(0, th); x.fill(); x.restore();
  };
  ray(128, 2.2, 0); ray(128, 2.2, Math.PI / 2); ray(60, 1.2, Math.PI / 4); ray(60, 1.2, -Math.PI / 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const starTex = starTexture();
const glints = [];
const facetPts = diamondGeo.attributes.position;
for (let i = 0; i < 6; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, color: 0xfffaf0, opacity: 0.85 }));
  const idx = Math.floor((i * 53 + 7) % facetPts.count);
  s.position.fromBufferAttribute(facetPts, idx);
  if (s.position.y < 0) s.position.y = -s.position.y * 0.2 + 0.05; // keep on the crown, where light exits
  s.userData = { phase: i * 2.1, speed: 0.35 + (i % 3) * 0.2 };
  diamond.add(s); glints.push(s);
}

/* ---------- Hero orbits: fine gold lines circling the stone ---------- */
const orbits = new THREE.Group();
const orbitMat = new THREE.LineBasicMaterial({ color: 0xd8b46a, transparent: true, opacity: 0.55, depthWrite: false });
const beads = [];
const beadMat = new THREE.SpriteMaterial({ map: starTex, color: 0xf4dca0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
[[1.75, 1.25, 0.15, 0.12], [2.15, -1.05, -0.35, -0.08], [2.6, 1.42, 0.6, 0.05]].forEach(([r, rx, rz, sp], i) => {
  const pts = new THREE.EllipseCurve(0, 0, r, r).getPoints(256).map((q) => new THREE.Vector3(q.x, q.y, 0));
  const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), i === 2 ? new THREE.LineDashedMaterial({ color: 0xd8b46a, transparent: true, opacity: 0.35, dashSize: 0.05, gapSize: 0.07, depthWrite: false }) : orbitMat);
  if (i === 2) line.computeLineDistances();
  const holder = new THREE.Group(); holder.rotation.set(rx, 0, rz); holder.add(line);
  const bead = new THREE.Sprite(beadMat); bead.scale.setScalar(0.22); holder.add(bead);
  beads.push({ bead, r, sp, ph: i * 2.2 });
  orbits.add(holder);
});
scene.add(orbits);

/* ---------- Gold ring (solitaire) ---------- */
// its own jeweller's studio: a dark room with long hard strip lights and big soft boxes, so polished gold shows
// crisp highlight lines and deep contrast instead of soft blobs (like product photography of rings)
function makeGoldEnv() {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x1a171c);
  let sv = 7; const rnd = () => ((sv = (sv * 16807) % 2147483647) / 2147483647);
  const add = (w, h, hex, k, pos, rz = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); m.rotateZ(rz); env.add(m);
  };
  add(10, 2.2, 0xffffff, 4.5, [0, 8, 2]);            // top softbox
  add(5, 9, 0xfff0dc, 1.5, [-6, 1, -4]);             // big soft fills behind the sides keep the gold rich, not brown
  add(5, 9, 0xf4f1ff, 1.3, [6, -1, -4]);
  add(8, 5, 0xffe9cc, 1.1, [0, 1, 9]);
  add(1.1, 12, 0xfff3e0, 4.5, [-7, 0, 3]);           // tall strips, left / right: long lines down the band
  add(1.1, 12, 0xf2f5ff, 3.6, [7, 0.5, 2]);
  add(0.5, 10, 0xffffff, 7, [-3, 0, 8]);             // thin front strips: the bright pinstripe highlights
  add(0.5, 10, 0xffffff, 6, [3.5, 0, 7.5]);
  add(9, 1.4, 0xffe2b8, 1.6, [0, -7, 3]);            // warm floor bounce
  add(6, 8, 0x1a1720, 1, [0, 0, -9]);                // dark back wall keeps contrast
  for (let i = 0; i < 26; i++) {                     // small kickers for sparkle along the edges
    const v = new THREE.Vector3().setFromSphericalCoords(9, Math.acos(2 * rnd() - 1), rnd() * Math.PI * 2);
    add(0.2 + rnd() * 1.2, 0.06 + rnd() * 0.16, rnd() < .2 ? 0xffd9a8 : 0xffffff, 3 + rnd() * 7, [v.x, v.y, v.z], rnd() * Math.PI);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.004, 0.1, 100, { size: Q.goldEnv });
  pm.dispose();
  return rt.texture;
}
await yieldTask();
const gold = new THREE.MeshPhysicalMaterial({
  color: new THREE.Color(1.0, 0.74, 0.36), metalness: 1, roughness: 0.09, envMapIntensity: 1.6,
  clearcoat: 0.6, clearcoatRoughness: 0.04, transparent: true, opacity: 0,
  envMap: makeGoldEnv(),
});
const SG = (n) => Math.round(n * Q.seg); // geometry detail per quality tier
const ring = new THREE.Group();
const R = 1, TUBE = 0.085;
const band = new THREE.Mesh(new THREE.TorusGeometry(R, TUBE, SG(48), SG(160)), gold);
band.scale.z = 1.7;
ring.add(band);
// cathedral shoulders
const shoulderGeo = new THREE.TorusGeometry(0.2, 0.04, SG(20), SG(48), Math.PI);
for (const sx of [-1, 1]) {
  const sh = new THREE.Mesh(shoulderGeo, gold);
  sh.position.set(sx * 0.0, R + 0.02, 0);
  sh.rotation.set(0, sx > 0 ? 0 : Math.PI, 0);
  sh.scale.set(0.9, 0.7, 1);
  ring.add(sh);
}
// head: collar + 4 prongs
const SEAT_Y = R + TUBE + 0.25, D_SCALE = 0.28;
const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, SG(16), SG(64)), gold);
collar.rotation.x = Math.PI / 2; collar.position.y = R + TUBE + 0.06; ring.add(collar);
const collar2 = collar.clone(); collar2.scale.setScalar(1.45); collar2.position.y = SEAT_Y - 0.06; ring.add(collar2);
function prong(a) {
  const b = new THREE.Vector3(Math.cos(a) * 0.1, R + TUBE - 0.02, Math.sin(a) * 0.1);
  const t = new THREE.Vector3(Math.cos(a) * D_SCALE * 0.98, SEAT_Y + 0.07, Math.sin(a) * D_SCALE * 0.98);
  const len = b.distanceTo(t);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, len, SG(16)), gold);
  m.position.copy(b).lerp(t, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t.clone().sub(b).normalize());
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, SG(16), SG(12)), gold); tip.position.copy(t);
  ring.add(m, tip);
}
for (let k = 0; k < 4; k++) prong(Math.PI / 4 + (k * Math.PI) / 2);
const seat = new THREE.Object3D(); seat.position.y = SEAT_Y; ring.add(seat);
const headParts = ring.children.filter((c) => c !== band && c !== seat).map((c) => ({ o: c, s: c.scale.clone() }));
scene.add(ring);

/* ---------- Gold dust that becomes the ring ---------- */
await yieldTask();
const N = lowPower ? 1600 : 3200;
const pGeo = new THREE.BufferGeometry();
const scatter = new Float32Array(N * 3), target = new Float32Array(N * 3), seed = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const r = 2.5 + Math.random() * 6.5, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
  scatter.set([Math.sin(ph) * Math.cos(th) * r * 1.3, Math.cos(ph) * r * 0.6, Math.sin(ph) * Math.sin(th) * r - 2], i * 3);
  const u = Math.random() * Math.PI * 2, w = Math.random() * Math.PI * 2;
  target.set([(R + TUBE * Math.cos(w)) * Math.cos(u), (R + TUBE * Math.cos(w)) * Math.sin(u), TUBE * 1.7 * Math.sin(w)], i * 3);
  seed[i] = Math.random();
}
pGeo.setAttribute("position", new THREE.BufferAttribute(scatter, 3));
pGeo.setAttribute("aTarget", new THREE.BufferAttribute(target, 3));
pGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 }, uConverge: { value: 0 }, uAlpha: { value: 1 }, uPR: { value: renderer.getPixelRatio() },
    uRing: { value: new THREE.Matrix4() }, uColor: { value: new THREE.Color(1.0, 0.78, 0.42) },
  },
  vertexShader: /* glsl */`
    attribute vec3 aTarget; attribute float aSeed;
    uniform float uTime, uConverge, uPR; uniform mat4 uRing;
    varying float vTw; varying float vD;
    void main(){
      float d = clamp(uConverge*1.45 - aSeed*0.45, 0., 1.); d = d*d*(3.-2.*d);
      vec3 s = position; float a = uTime*0.04*(0.4+aSeed);
      s.xz = mat2(cos(a),-sin(a),sin(a),cos(a))*s.xz;
      s.y += sin(uTime*0.4 + aSeed*30.)*0.2;
      vec3 t = (uRing*vec4(aTarget,1.)).xyz;
      // spiral in
      vec3 p = mix(s, t, d);
      p += (1.-d)*d*4.*vec3(sin(aSeed*40.+uTime), cos(aSeed*33.+uTime), 0.)*0.6;
      vec4 mv = viewMatrix*vec4(p,1.);
      gl_Position = projectionMatrix*mv;
      vTw = 0.45 + 0.55*pow(0.5+0.5*sin(uTime*(1.5+aSeed*2.) + aSeed*60.), 3.);
      vD = d;
      gl_PointSize = min((24. + aSeed*30.) * uPR / -mv.z * mix(1., .85, d), 11.*uPR);
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uColor; uniform float uAlpha;
    varying float vTw; varying float vD;
    void main(){
      float r = length(gl_PointCoord-.5);
      float a = smoothstep(.5, 0., r); a *= a;
      vec3 c = mix(uColor, vec3(1.,.95,.85), vTw*.5);
      gl_FragColor = vec4(c*(.9+vTw*1.2), a*uAlpha*(.5+vTw*.5));
    }`,
});
const dust = new THREE.Points(pGeo, pMat);
dust.frustumCulled = false;
scene.add(dust);

/* ---------- Backdrop: slow, warm gradient light instead of flat black ---------- */
const bgMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { uTime: { value: 0 }, uAspect: { value: innerWidth / VH }, uHero: { value: 1 }, uTitle: { value: 1 }, uMouse: { value: new THREE.Vector2() }, uDer: { value: 260 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.); }`,
  fragmentShader: /* glsl */`
    uniform float uTime, uAspect; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float v = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
      for(int i = 0; i < 4; i++){ v += a*noise(p); p = m*p; a *= .5; } return v; }
    void main(){
      vec2 p = (vUv - .5) * vec2(uAspect, 1.) * 1.5;
      float t = uTime * .045;
      // domain-warped folds: slow liquid silk
      vec2 q = vec2(fbm(p + vec2(0., t)), fbm(p + vec2(5.2, 1.3) - t));
      vec2 r = vec2(fbm(p + 2.6*q + vec2(1.7, 9.2) + t*.8), fbm(p + 2.6*q + vec2(8.3, 2.8) - t*.6));
      float h = fbm(p + 2.2*r);
      // the expensive part ends here: store the fold height and the flow; lighting happens at full resolution
      gl_FragColor = vec4(h, r.x, 0., 1.);
    }`,
});
const bgScene = new THREE.Scene();
/* The silk is soft by nature, so it is drawn into a half-resolution buffer (a quarter of the pixels to shade)
   and stretched onto the screen; on screen it looks the same. ?bg=full draws it at full resolution, to compare. */
const SILK_SCALE = /[?&]bg=full/.test(location.search) ? 1 : 0.5;
const silkRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const silkScene = new THREE.Scene();
const silkQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
silkQuad.frustumCulled = false; silkScene.add(silkQuad);
const silkBlit = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { uTex: { value: silkRT.texture }, uTexel: { value: new THREE.Vector2() },
    uTime: bgMat.uniforms.uTime, uAspect: bgMat.uniforms.uAspect, uHero: bgMat.uniforms.uHero, uTitle: bgMat.uniforms.uTitle,
    uMouse: bgMat.uniforms.uMouse, uDer: bgMat.uniforms.uDer },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uTex; uniform vec2 uTexel, uMouse; uniform float uTime, uAspect, uHero, uTitle, uDer; varying vec2 vUv;
    void main(){
      vec2 hr = texture2D(uTex, vUv).xy; float h = hr.x;
      vec2 p = (vUv - .5) * vec2(uAspect, 1.) * 1.5;
      // slope from neighbouring stored heights (smooth, unlike per-pixel derivatives of a low-res image)
      float hx = texture2D(uTex, vUv + vec2(uTexel.x, 0.)).x - texture2D(uTex, vUv - vec2(uTexel.x, 0.)).x;
      float hy = texture2D(uTex, vUv + vec2(0., uTexel.y)).x - texture2D(uTex, vUv - vec2(0., uTexel.y)).x;
      vec3 nrm = normalize(vec3(-hx * uDer, -hy * uDer, 1.));
      vec3 L = normalize(vec3(uMouse * vec2(.9, .7) + vec2(.25, .45), .85));
      float diff = max(dot(nrm, L), 0.);
      float spec = pow(max(dot(reflect(-L, nrm), vec3(0., 0., 1.)), 0.), 22.);
      float sheen = pow(diff, 6.);
      // gold in the warm folds, silver on the cool ridges
      vec3 gold = vec3(.95, .64, .28), silver = vec3(.78, .84, .95);
      float flowMix = smoothstep(.38, .72, hr.y + .25*sin(uTime*.08 + p.x));
      float side = smoothstep(.32, .78, vUv.x);                 // silver takes over toward the right
      vec3 tint = mix(gold, silver, clamp(flowMix * .45 + side * .85, 0., 1.));
      vec3 col = vec3(.008, .0068, .0085) + tint * (sheen * .18 + spec * .64) * smoothstep(.15, .72, h);
      // keep it quiet behind the name and dark at the edges
      float title = exp(-pow((vUv.y - .52) / .16, 2.)) * exp(-pow((vUv.x - .5) / .38, 2.));
      col *= 1. - .38 * title * uTitle;
      col *= 1. - .45 * smoothstep(.5, 1.1, length((vUv - .5) * vec2(uAspect * .75, 1.)));
      gl_FragColor = vec4(col * uHero, 1.);
    }`,
});
function sizeSilk() {
  const pr = renderer.getPixelRatio();
  silkRT.setSize(Math.max(4, Math.round(innerWidth * pr * SILK_SCALE)), Math.max(4, Math.round(VH * pr * SILK_SCALE)));
  silkBlit.uniforms.uTexel.value.set(1 / silkRT.width, 1 / silkRT.height);
  // the stored-height difference spans two stored pixels = 2/SILK_SCALE screen pixels; match the original per-pixel slope gain
  bgMat.uniforms.uDer.value = 260 * SILK_SCALE / 2;
}
function drawSilk() {
  renderer.setRenderTarget(silkRT);
  renderer.render(silkScene, camera);
  renderer.setRenderTarget(null);
}
const bgQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), silkBlit);
bgQuad.frustumCulled = false; bgQuad.renderOrder = -100;
scene.add(bgQuad);

/* ---------- Carbon dust that crystallises into the diamond ---------- */
await yieldTask();
const CN = isPhone ? 13000 : lowPower ? 18000 : 34000;
const cGeo = new THREE.BufferGeometry();
const cWord = new Float32Array(CN * 3), cScatter = new Float32Array(CN * 3), cTarget = new Float32Array(CN * 3), cSeed = new Float32Array(CN);
{
  const P = diamondGeo.attributes.position, tris = [], areas = [];
  let total = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < P.count; i += 3) {
    A.fromBufferAttribute(P, i); B.fromBufferAttribute(P, i + 1); C.fromBufferAttribute(P, i + 2);
    const ar = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)).length() / 2;
    tris.push([A.clone(), B.clone(), C.clone()]); total += ar; areas.push(total);
  }
  for (let i = 0; i < CN; i++) {
    const r = 3 + Math.random() * 7, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    cScatter.set([Math.sin(ph) * Math.cos(th) * r * 1.2, Math.cos(ph) * r * 0.8, Math.sin(ph) * Math.sin(th) * r - 1], i * 3);
    let q;
    if (i % 10 < 7) { // most trace the facet edges for a crisp wireframe-of-light
      const t = tris[Math.floor(Math.random() * tris.length)], e = Math.floor(Math.random() * 3), u = Math.random();
      q = t[e].clone().lerp(t[(e + 1) % 3], u);
    } else {
      const x = Math.random() * total; let k = areas.findIndex((v) => v >= x); if (k < 0) k = 0;
      const [a, b, c] = tris[k]; let u = Math.random(), w = Math.random(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
      q = a.clone().add(b.clone().sub(a).multiplyScalar(u)).add(c.clone().sub(a).multiplyScalar(w));
    }
    cTarget.set([q.x, q.y, q.z], i * 3);
    cSeed[i] = Math.random();
  }
}
cGeo.setAttribute("position", new THREE.BufferAttribute(cScatter, 3));
cGeo.setAttribute("aTarget", new THREE.BufferAttribute(cTarget, 3));
cGeo.setAttribute("aSeed", new THREE.BufferAttribute(cSeed, 1));
cGeo.setAttribute("aWord", new THREE.BufferAttribute(cWord, 3));
const cMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, uConverge: { value: 0 }, uAlpha: { value: 0 }, uWord: { value: 0 }, uIntro: { value: 0 }, uMouse: { value: new THREE.Vector2(99, 99) }, uPR: { value: renderer.getPixelRatio() }, uGem: { value: new THREE.Matrix4() }, uTone: { value: new THREE.Vector3(1, 0, 0) }, uWG: { value: 1 }, uQS: { value: 1 } },
  vertexShader: /* glsl */`
    attribute vec3 aTarget; attribute float aSeed; attribute vec3 aWord;
    uniform float uTime, uConverge, uPR, uWord, uIntro; uniform vec2 uMouse; uniform mat4 uGem;
    varying float vTw; varying float vD; varying float vSeed; varying vec2 vW; varying float vGl; varying float vHov;
    void main(){
      float d = clamp(uConverge*1.5 - aSeed*0.5, 0., 1.); d = 1. - pow(1. - d, 3.);
      vec3 s = position;
      // pressure: a tightening vortex around the forming stone
      float a = uTime*0.35*(0.5+aSeed) + d*6.;
      s.xz = mat2(cos(a),-sin(a),sin(a),cos(a))*s.xz;
      vec3 t = (uGem*vec4(aTarget,1.)).xyz;
      vec3 centre = (uGem*vec4(0.,0.,0.,1.)).xyz;
      // the name: start exactly on the letters, then spiral in
      vec3 w = aWord - centre;
      float aw = d * 5. * (0.6 + aSeed * 0.8);
      w.xz = mat2(cos(aw),-sin(aw),sin(aw),cos(aw)) * w.xz;
      // intro: the dust gathers into the name; at rest it breathes; the cursor parts it like a brush
      float ii = clamp(uIntro*1.7 - aSeed*.7, 0., 1.); ii = 1. - pow(1. - ii, 3.);
      vec3 home = aWord + vec3(sin(uTime*1.3 + aSeed*40.), cos(uTime*1.1 + aSeed*31.), 0.) * .006;
      vec3 wordPos = mix(centre + s * 1.4, home, ii);
      // hover: grains lift toward you, swirl round the cursor and ripple outward
      vec2 dm = wordPos.xy - uMouse;
      float r2 = dot(dm, dm), rr = sqrt(r2);
      float hov = exp(-r2 / .2) * (1. - d) * uWord;
      vec2 dir = dm / max(rr, 1e-4), tang = vec2(-dir.y, dir.x);
      float ripple = .5 + .5 * sin(rr * 16. - uTime * 5.);
      wordPos.xy += (dir * (.05 + ripple * .035) + tang * .1 * (aSeed - .5)) * hov;
      wordPos.z += hov * (.2 + .4 * aSeed);
      vec3 start = mix(centre + s, wordPos + (centre + w - aWord) * step(.0001, d), uWord);
      vec3 p = mix(start, t, d);
      p += (1.-d)*d*3.*normalize(vec3(sin(aSeed*91.), cos(aSeed*47.), sin(aSeed*13.)))*0.7;
      vec4 mv = viewMatrix*vec4(p,1.);
      gl_Position = projectionMatrix*mv;
      vTw = 0.5 + 0.5*sin(uTime*(3.+aSeed*4.) + aSeed*80.);
      vD = d; vSeed = aSeed; vW = aWord.xy; vHov = hov;
      // jewel glints: a few grains flash as four-point stars (more under the cursor)
      float gw = uWord * (1. - smoothstep(.05, .4, d));
      float rate = .6 + fract(aSeed * 91.7) * 1.4;
      float pulse = pow(max(0., sin(uTime * rate + aSeed * 311.)), 16.);
      float gl = step(.976, fract(aSeed * 57.3)) * pulse + hov * step(.88, fract(aSeed * 37.1)) * pow(max(0., sin(uTime * 4. + aSeed * 97.)), 6.);
      vGl = gl * gw;
      float sz = (20. + aSeed*20.) * uPR / -mv.z * mix(1., .7, d) * mix(1., mix(.5, 1., d), uWord);
      gl_PointSize = min(sz * (1. + vGl * 6. + hov * .5), (8. + vGl * 35.) * uPR);
    }`,
  fragmentShader: /* glsl */`
    uniform float uAlpha, uWord, uTime, uWG, uQS; uniform vec3 uTone; // title finish weights: mix, gold, silver
    varying float vTw; varying float vD; varying float vSeed; varying vec2 vW; varying float vGl; varying float vHov;
    void main(){
      vec2 pc = gl_PointCoord - .5;
      float r = length(pc);
      float a = smoothstep(.5, 0., r); a *= a;
      // star glint shape: thin cross + hot core
      float star = exp(-abs(pc.x) * 60.) * exp(-abs(pc.y) * 7.) + exp(-abs(pc.y) * 60.) * exp(-abs(pc.x) * 7.);
      float core = exp(-dot(pc, pc) * 90.);
      float gk = smoothstep(.0, .25, vGl);
      a = mix(a, star * .74 + core * .87, gk);
      vec3 ice = mix(vec3(.72,.84,1.), vec3(1.), vTw);
      vec3 fire = vSeed > .93 ? vec3(1.,.55,.7) : (vSeed > .86 ? vec3(.55,.9,1.) : ice); // occasional spectral sparks
      // flowing gold <-> silver metal with a moving brushed texture and a light sweep
      vec2 q = vW * uQS;   // pattern scaled to the word, so small screens get the same gold-silver flow as desktop
      float n = sin(q.x*3.1 + uTime*.55) * sin(q.y*4.3 - uTime*.4) + .6*sin((q.x + q.y)*1.7 + uTime*.3) + .35*sin(q.x*9. - q.y*2. + uTime*1.1);
      float band = .5 + .5*sin(q.x*.75 - q.y*.5 + uTime*.35 + n*.9);
      vec3 gold = vec3(1., .72, .34), champ = vec3(1., .9, .7), silver = vec3(.82, .87, .98);
      float sv = uTone.x * smoothstep(.3, .8, band) + uTone.z;    // gold-only pins this to 0, silver-only to 1
      vec3 metal = mix(gold, silver, sv);
      metal = mix(metal, champ, .35*smoothstep(.4, .9, .5 + .5*n) * (1. - uTone.z));
      metal = mix(metal, vec3(1., .58, .16), .62 * uTone.y);         // gold-only: rich, saturated yellow gold
      metal *= 1. - .1 * uTone.y;                                    // a touch less exposure so it never washes to white
      float sweep = exp(-pow((q.x - q.y*.35 - (mod(uTime*.9, 16.) - 8.)) / .55, 2.));
      metal *= .75 + .35*(.5 + .5*n);
      metal += sweep * .78 * vec3(1., .97, .9);
      float g = uWord * (1. - smoothstep(.15, .75, vD));
      vec3 col = mix(fire*(1.1+vTw*.9), metal*(1.05 + vTw*.4) * (1. + vHov * .7), g);
      col = mix(col, vec3(1.25, 1.18, 1.05) * 2.1, gk * g);
      // uWG: small letters on phones pack grains densely; weaker grains keep the gold/silver from summing to white
      gl_FragColor = vec4(col, a*uAlpha*mix(.5+.5*vTw, (.66 + .25*vTw + sweep*.17 + vHov*.25 + gk*.87) * mix(1., uWG, 1. - gk), g));
    }`,
});
function buildWord() {
  const lines = document.querySelectorAll(".hero__line");
  if (!lines.length) return;
  const W = innerWidth, H = VH, sc = 0.5;
  const cv = document.createElement("canvas"); cv.width = Math.ceil(W * sc); cv.height = Math.ceil(H * sc);
  const x = cv.getContext("2d"); x.scale(sc, sc); x.fillStyle = "#fff";
  // measure against the hero (pinned at the top of the page), so scroll position never matters
  const heroBox = document.querySelector(".hero").getBoundingClientRect();
  lines.forEach((el) => {
    const cs = getComputedStyle(el), rr = el.getBoundingClientRect();
    const r = { left: rr.left - heroBox.left, top: rr.top - heroBox.top, width: rr.width, height: rr.height };
    const fs = parseFloat(cs.fontSize);
    x.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    if ("letterSpacing" in x) x.letterSpacing = cs.letterSpacing;
    x.textBaseline = "alphabetic";
    const m = x.measureText("S");
    const asc = m.fontBoundingBoxAscent || fs * .9, desc = m.fontBoundingBoxDescent || fs * .25;
    const pl = parseFloat(cs.paddingLeft) || 0, pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    const ih = r.height - pt - pb;
    const mt = cs.transform && cs.transform !== "none" ? new DOMMatrix(cs.transform) : null; // ignore the reveal slide
    const oy = mt ? mt.m42 : 0, ox = mt ? mt.m41 : 0;
    const base = r.top - oy + pt + (ih - (asc + desc)) / 2 + asc;
    x.fillText(el.textContent.toUpperCase(), r.left - ox + pl, base);
  });
  const data = x.getImageData(0, 0, cv.width, cv.height).data, pts = [];
  for (let y = 0; y < cv.height; y++) for (let i = 0; i < cv.width; i++) if (data[(y * cv.width + i) * 4 + 3] > 110) pts.push(i, y);
  if (!pts.length) return;
  const camZ = 8 + (S.mobile ? 1.6 : 0), hh = camZ * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), hw = hh * camera.aspect;
  const n = pts.length / 2;
  for (let i = 0; i < CN; i++) {
    const j = Math.floor(Math.random() * n) * 2;
    const px = (pts[j] + Math.random()) / sc, py = (pts[j + 1] + Math.random()) / sc;
    cWord.set([(px / W * 2 - 1) * hw, (1 - py / H * 2) * hh, (Math.random() - .5) * .06], i * 3);
  }
  cGeo.attributes.aWord.needsUpdate = true;
  let x0 = 1e9, x1 = -1e9;
  for (let i = 0; i < CN; i++) { const v = cWord[i * 3]; if (v < x0) x0 = v; if (v > x1) x1 = v; }
  cMat.uniforms.uQS.value = x1 > x0 ? Math.max(1, 4.6 / (x1 - x0)) : 1; // desktop word (~4.6 units) keeps its tuned look
  cMat.uniforms.uWord.value = 1;
  wordReady = true;
}
let wordReady = false;
let wordTimer = 0;
const queueWord = () => { clearTimeout(wordTimer); wordTimer = setTimeout(buildWord, 250); };
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { queueWord(); setTimeout(buildWord, 2500); });
addEventListener("resize", queueWord);

const carbon = new THREE.Points(cGeo, cMat);
carbon.frustumCulled = false;
scene.add(carbon);

// crystallisation flash + shockwave
const flashTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(220,235,255,.35)"); g.addColorStop(1, "rgba(200,220,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
scene.add(flash);
const shock = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(0, 0, 1, 1).getPoints(160).map((q) => new THREE.Vector3(q.x, q.y, 0))), new THREE.LineBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: 0, depthWrite: false }));
scene.add(shock);

/* ---------- Ch II: the ring stands in for the "o" of "diamond", then flies on into the setting ---------- */
const ringO = document.querySelector(".ring-o");
let oMetrics = null;
function measureO() {
  if (!ringO) return;
  const cs = getComputedStyle(ringO), x = document.createElement("canvas").getContext("2d");
  x.font = `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily}`;
  const m = x.measureText("o");
  oMetrics = { fbAsc: (m.fontBoundingBoxAscent || 90) / 100, aAsc: m.actualBoundingBoxAscent / 100, aDesc: m.actualBoundingBoxDescent / 100, w: (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 100 };
}
(document.fonts ? document.fonts.ready : Promise.resolve()).then(measureO);
const _o = new THREE.Vector3(), _dir = new THREE.Vector3(), _oPos = new THREE.Vector3();
function ringAsLetter(time) {
  if (!ringO || !oMetrics) return;
  // uses the smoothed story position st
  if (st < 1.45 || st > 2.62) { headParts.forEach((h) => h.o.scale.copy(h.s)); return; }
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const inO = sm((st - 1.55) / 0.2);            // appears with the heading
  const wp = inO * (1 - sm((st - 2.08) / 0.45)); // then hands over to the next movement
  if (inO <= 0.001) return;
  // where the "o" glyph sits on screen right now (follows the heading's scroll motion)
  const r = ringO.getBoundingClientRect(), fs = parseFloat(getComputedStyle(ringO).fontSize);
  const base = r.top + oMetrics.fbAsc * fs;
  const cy = base - (oMetrics.aAsc - oMetrics.aDesc) * fs / 2, cx = r.left + r.width / 2;
  const dpx = Math.max(oMetrics.aAsc + oMetrics.aDesc, oMetrics.w) * fs;
  _o.set(cx / innerWidth * 2 - 1, 1 - cy / VH * 2, 0.5).unproject(camera);
  _dir.copy(_o).sub(camera.position).normalize();
  const planeZ = 2.2, dist = (planeZ - camera.position.z) / _dir.z;
  _oPos.copy(camera.position).addScaledVector(_dir, dist);
  const worldD = dpx / VH * 2 * Math.abs(dist * _dir.z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const sO = (worldD / 2) / (R + TUBE * 0.6);
  // blend from the keyframed pose to the letter pose
  ring.position.lerp(_oPos, wp);
  ring.scale.setScalar(THREE.MathUtils.lerp(ring.scale.x, sO, wp));
  const wob = Math.sin(time * 0.9) * 0.45, TAU = Math.PI * 2;
  const yT = wob + Math.round((ring.rotation.y - wob) / TAU) * TAU; // nearest equivalent angle: no whirl
  ring.rotation.set(THREE.MathUtils.lerp(ring.rotation.x, 0.08, wp), THREE.MathUtils.lerp(ring.rotation.y, yT, wp), ring.rotation.z * (1 - wp));
  headParts.forEach((h) => h.o.scale.copy(h.s).multiplyScalar(Math.max(0.001, 1 - wp)));
  ring.updateMatrixWorld();
  const op = Math.max(gold.opacity * (1 - inO), inO);
  gold.opacity = op; gold.depthWrite = op > 0.95;
  gold.envMapIntensity = 1.6 * op * op; gold.clearcoat = 0.6 * op;
  ring.visible = op > 0.01;
}
addEventListener("resize", measureO);

/* ---------- Footer: the name again, in the same gold-silver grains, with a faint reflection ---------- */
const footEl = document.querySelector(".foot__giant");
await yieldTask();
const FN = isPhone ? 10000 : lowPower ? 16000 : 32000;
const fGeo = new THREE.BufferGeometry();
const fPos = new Float32Array(FN * 3), fSeed = new Float32Array(FN), fScat = new Float32Array(FN * 3);
for (let i = 0; i < FN; i++) {
  fSeed[i] = Math.random();
  const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
  fScat.set([Math.sin(ph) * Math.cos(th) * 1.4, Math.cos(ph) * 0.9, Math.sin(ph) * Math.sin(th)], i * 3);
}
fGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
fGeo.setAttribute("aSeed", new THREE.BufferAttribute(fSeed, 1));
fGeo.setAttribute("aScat", new THREE.BufferAttribute(fScat, 3));
const fUniforms = {
  uTime: { value: 0 }, uIntro: { value: 0 }, uAlpha: { value: 0 }, uPR: { value: renderer.getPixelRatio() },
  uOrigin: { value: new THREE.Vector3() }, uScale: { value: 0.01 }, uBase: { value: 0 }, uGain: { value: 1 }, uQS: { value: 1 }, uMouse: { value: new THREE.Vector2(99, 99) },
};
const fVert = /* glsl */`
  attribute float aSeed; attribute vec3 aScat;
  uniform float uTime, uIntro, uPR, uScale, uBase, uGain, uQS; uniform vec3 uOrigin; uniform vec2 uMouse;
  varying float vTw; varying float vGl; varying float vHov; varying vec2 vW; varying float vFade;
  void main(){
    vec2 px = position.xy;
    #ifdef MIRROR
      px.y = 2. * uBase - px.y;               // reflect about the baseline
      vFade = 1. - smoothstep(0., .55, (px.y - uBase) / (uBase * 2. + 1e-3) * 2.);
    #else
      vFade = 1.;
    #endif
    vec3 loc = vec3(px.x * uScale, -px.y * uScale, 0.);
    float ii = clamp(uIntro * 1.6 - aSeed * .6, 0., 1.); ii = 1. - pow(1. - ii, 3.);
    vec3 home = uOrigin + loc + vec3(sin(uTime*1.3 + aSeed*40.), cos(uTime*1.1 + aSeed*31.), 0.) * .006;
    vec3 from = uOrigin + aScat * (2.2 + aSeed * 3.) + vec3(0., -1.5, 0.);
    vec3 p = mix(from, home, ii);
    vec2 dm = p.xy - uMouse; float r2 = dot(dm, dm), rr = sqrt(r2);
    float hov = exp(-r2 / .2) * ii;
    #ifdef MIRROR
      hov = 0.;
    #endif
    vec2 dir = dm / max(rr, 1e-4), tang = vec2(-dir.y, dir.x);
    float ripple = .5 + .5 * sin(rr * 16. - uTime * 5.);
    p.xy += (dir * (.05 + ripple * .035) + tang * .1 * (aSeed - .5)) * hov;
    p.z += hov * (.2 + .4 * aSeed);
    vec4 mv = viewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    vTw = .5 + .5 * sin(uTime * (3. + aSeed * 4.) + aSeed * 80.);
    vHov = hov; vW = loc.xy * uQS;   // metal pattern sized to the word, like the hero title
    float rate = .6 + fract(aSeed * 91.7) * 1.4;
    float pulse = pow(max(0., sin(uTime * rate + aSeed * 311.)), 16.);
    vGl = (step(.972, fract(aSeed * 57.3)) * pulse + hov * step(.88, fract(aSeed * 37.1)) * pow(max(0., sin(uTime * 4. + aSeed * 97.)), 6.)) * ii;
    #ifdef MIRROR
      vGl *= .4;
    #endif
    float sz = (20. + aSeed * 20.) * uPR / -mv.z * .5 * mix(1., 1.3, step(1.2, uGain));
    gl_PointSize = min(sz * (1. + vGl * 7. + hov * .5), (8. + vGl * 40.) * uPR);
  }`;
const fFrag = /* glsl */`
  uniform float uAlpha, uTime, uGain;
  varying float vTw; varying float vGl; varying float vHov; varying vec2 vW; varying float vFade;
  void main(){
    vec2 pc = gl_PointCoord - .5; float r = length(pc);
    float a = smoothstep(.5, 0., r); a *= a;
    float star = exp(-abs(pc.x) * 60.) * exp(-abs(pc.y) * 7.) + exp(-abs(pc.y) * 60.) * exp(-abs(pc.x) * 7.);
    float core = exp(-dot(pc, pc) * 90.);
    float gk = smoothstep(0., .25, vGl);
    a = mix(a, star * .85 + core, gk);
    vec2 q = vW;
    float n = sin(q.x*3.1 + uTime*.55) * sin(q.y*4.3 - uTime*.4) + .6*sin((q.x + q.y)*1.7 + uTime*.3) + .35*sin(q.x*9. - q.y*2. + uTime*1.1);
    float band = .5 + .5*sin(q.x*.75 - q.y*.5 + uTime*.35 + n*.9);
    // gold on the left flowing into silver on the right, with the moving bands riding on top
    float side = smoothstep(-3., 3.2, q.x + .8*sin(uTime*.25 + q.y));
    vec3 metal = mix(vec3(1., .68, .28), vec3(.82, .87, .98), clamp(.45*smoothstep(.3, .8, band) + .75*side - .12, 0., 1.));
    metal = mix(metal, vec3(1., .9, .7), .35*smoothstep(.4, .9, .5 + .5*n));
    float sweep = exp(-pow((q.x - q.y*.35 - (mod(uTime*.9, 16.) - 8.)) / .55, 2.));
    metal *= .75 + .35*(.5 + .5*n);
    metal += sweep * .9 * vec3(1., .97, .9);
    vec3 col = metal * (1.05 + vTw * .4) * (1. + vHov * .7);
    col = mix(col, vec3(1.25, 1.18, 1.05) * 2.4, gk);
    float al = a * uAlpha * uGain * (.85 + .3*vTw + sweep*.2 + vHov*.25 + gk);
    #ifdef MIRROR
      al *= .16 * vFade;
    #endif
    gl_FragColor = vec4(col, al);
  }`;
// normal blending: overlapping grains keep their gold / silver colour instead of summing to white
const fMat = new THREE.ShaderMaterial({ uniforms: fUniforms, vertexShader: fVert, fragmentShader: fFrag, transparent: true, depthWrite: false, depthTest: false, blending: THREE.NormalBlending });
const fMatM = new THREE.ShaderMaterial({ uniforms: fUniforms, vertexShader: fVert, fragmentShader: fFrag, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, defines: { MIRROR: 1 } });
const footPts = new THREE.Points(fGeo, fMat), footRefl = new THREE.Points(fGeo, fMatM);
footPts.frustumCulled = footRefl.frustumCulled = false;
footPts.renderOrder = footRefl.renderOrder = 5;
bgScene.add(footRefl, footPts);
let footReady = false;
function buildFoot() {
  if (!footEl) return;
  const cs = getComputedStyle(footEl), r = footEl.getBoundingClientRect();
  if (!r.width) return;
  const sc = 0.5, W = Math.ceil(r.width * sc), H = Math.ceil(r.height * sc);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d"); x.scale(sc, sc); x.fillStyle = "#fff";
  const fs = parseFloat(cs.fontSize);
  x.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
  if ("letterSpacing" in x) x.letterSpacing = cs.letterSpacing;
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  const m = x.measureText("S");
  const asc = m.fontBoundingBoxAscent || fs * .9, desc = m.fontBoundingBoxDescent || fs * .25;
  const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0, ih = r.height - pt - pb;
  const base = pt + (ih - (asc + desc)) / 2 + asc;
  const ls = parseFloat(cs.letterSpacing) || 0;
  x.fillText(footEl.textContent, r.width / 2 + ls / 2, base);
  const d = x.getImageData(0, 0, W, H).data, pts = [];
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (d[(y * W + i) * 4 + 3] > 110) pts.push(i, y);
  if (!pts.length) return;
  const n = pts.length / 2;
  for (let i = 0; i < FN; i++) {
    const j = Math.floor(Math.random() * n) * 2;
    fPos.set([(pts[j] + Math.random()) / sc - r.width / 2, (pts[j + 1] + Math.random()) / sc - r.height / 2, 0], i * 3);
  }
  fGeo.attributes.position.needsUpdate = true;
  fUniforms.uBase.value = base - r.height / 2;
  footReady = true;
}
let footTimer = 0;
const queueFoot = () => { clearTimeout(footTimer); footTimer = setTimeout(buildFoot, 300); };
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { queueFoot(); setTimeout(buildFoot, 3000); });
addEventListener("resize", queueFoot);
const _fo = new THREE.Vector3(), _fd = new THREE.Vector3();
let footSeen = false;
function updateFoot(time, dt) {
  if (!footEl || !footReady) { footPts.visible = footRefl.visible = false; return false; }
  const r = footEl.getBoundingClientRect();
  const vis = r.bottom > -innerHeight * 0.2 && r.top < innerHeight * 1.1;
  footPts.visible = footRefl.visible = vis;
  if (!vis) return false;
  if (r.top < innerHeight * 0.8) footSeen = true;
  fUniforms.uIntro.value = footSeen ? Math.min(1, fUniforms.uIntro.value + dt / 1.3) : 0;
  fUniforms.uAlpha.value = Math.min(1, fUniforms.uIntro.value * 3);
  fUniforms.uGain.value = innerWidth < 700 ? 1.2 : 1;
  fMat.blending = innerWidth < 700 ? THREE.NormalBlending : THREE.AdditiveBlending; // small letters: keep colour; big letters: glow
  fUniforms.uTime.value = time;
  // element centre -> point on the z = 0 plane; pixels -> world units at that depth
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  _fo.set(cx / innerWidth * 2 - 1, 1 - cy / VH * 2, 0.5).unproject(camera);
  _fd.copy(_fo).sub(camera.position).normalize();
  const dist = -camera.position.z / _fd.z;
  fUniforms.uOrigin.value.copy(camera.position).addScaledVector(_fd, dist);
  fUniforms.uScale.value = 2 * Math.abs(dist * _fd.z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / VH;
  fUniforms.uQS.value = 8 / Math.max(1e-3, r.width * fUniforms.uScale.value); // same gold-silver band count as the hero word
  const hh = camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  fUniforms.uMouse.value.set(S.mobile ? 99 : S.mouseX * hh * camera.aspect, S.mobile ? 99 : -S.mouseY * hh);
  return true;
}

/* ---------- Post ---------- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, VH, { type: THREE.HalfFloatType, samples: Q.samples }));
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, VH), 0.14, 0.3, 0.96);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------- Keyframes (t = chapter position) ---------- */
// d = diamond free pose, r = ring pose, seat = 0..1 diamond set into ring, conv = dust converging, rOp = ring opacity
const K = [
  // hero (pinned): no diamond -> carbon dust gathers -> light silhouette -> crystallises -> spins -> lifts away
  { t: 0,    d: [0, -0.45, 0.4, 0.82, 0.2, 0.0],  dSpin: 0.25, dOp: 0, r: [1.55, 0, 0, 1.05, 1.0, 0.2],   rOp: 0, conv: 0,   dust: 0.0, carb: 0,   carbA: 1, seat: 0, cam: [0, 0, 8] },
  { t: 0.035, d: [0, -0.45, 0.4, 0.82, 0.2, 0.0], dSpin: 0.25, dOp: 0, r: [1.55, 0, 0, 1.05, 1.0, 0.2],   rOp: 0, conv: 0,   dust: 0.0, carb: 0,   carbA: 1, seat: 0, cam: [0, 0, 8] },
  { t: 0.07, d: [0, -0.45, 0.4, 0.82, 0.2, 0.0],  dSpin: 0.25, dOp: 0, r: [1.55, 0, 0, 1.05, 1.0, 0.2],   rOp: 0, conv: 0,   dust: 0.0, carb: 0.02, carbA: 1, seat: 0, cam: [0, 0, 8] },
  { t: 0.3,  d: [0, -0.4, 0.4, 0.82, 0.2, 0.0],   dSpin: 0.25, dOp: 0, r: [1.55, 0, 0, 1.05, 1.0, 0.2],   rOp: 0, conv: 0,   dust: 0.0, carb: 1,   carbA: 1,   seat: 0, cam: [0, 0, 8] },
  { t: 0.36, d: [0, -0.4, 0.4, 0.82, 0.25, 0.0],  dSpin: 0.25, dOp: 0, r: [1.55, 0, 0, 1.05, 1.0, 0.2],   rOp: 0, conv: 0,   dust: 0.0, carb: 1,   carbA: 1,   seat: 0, cam: [0, 0, 8] },
  { t: 0.44, d: [0, -0.35, 0.6, 0.86, 0.55, 0.08], dSpin: 0.25, dOp: 1, r: [1.55, 0, 0, 1.05, 1.0, 0.2],   rOp: 0, conv: 0,   dust: 0.0, carb: 1,   carbA: 0, seat: 0, cam: [0, 0, 8] },
  { t: 0.58, d: [0, -0.1, 1.2, 1.0, 0.6, 0.1],    dSpin: 0.25, dOp: 1, r: [1.55, 0, 0, 1.05, 1.0, 0.2],   rOp: 0, conv: 0.15, dust: 0.35, carb: 1,  carbA: 0,   seat: 0, cam: [0, 0, 8] },
  // ch I: diamond rises out; gold dust spirals in and holds as a glowing ring of dust, then turns solid
  { t: 0.78, d: [-0.8, 2.9, -2.5, 0.5, 1.0, 0],   dSpin: 0.3,  dOp: 1, r: [1.55, 0, 0, 1.05, 1.0, 0.2],   rOp: 0, conv: 0.85, dust: 1,  carb: 1,   carbA: 0,   seat: 0, cam: [0, 0, 8] },
  { t: 0.92, d: [-0.9, 3.6, -3.5, 0.4, 1.0, 0],   dSpin: 0.3,  dOp: 0, r: [1.55, 0, 0, 1.05, 0.98, 0.18], rOp: 0, conv: 1,   dust: 1,   carb: 1,   carbA: 0,   seat: 0, cam: [0, 0, 7.8] },
  { t: 1.08, d: [-0.9, 3.6, -3.5, 0.4, 1.0, 0],   dSpin: 0.3,  dOp: 0, r: [1.55, 0, 0, 1.05, 0.95, 0.15], rOp: 1, conv: 1,   dust: 0, carb: 1,  carbA: 0,   seat: 0, cam: [0, 0, 7.6] },
  // ch II: the finished diamond descends into its showcase
  { t: 1.4,  d: [-1.75, 2.6, -0.5, 0.7, 0.3, 0.0], dSpin: 0.35, dOp: 1, r: [3.4, -0.6, -3.0, 0.9, 0.7, 0.2], rOp: 0.25, conv: 0, dust: 0, carb: 1,   carbA: 0,   seat: 0, cam: [0, 0, 7.6] },
  { t: 1.75, d: [-1.75, 0.1, 0.4, 0.95, 0.9, 0.1], dSpin: 0.35, dOp: 1, r: [4.8, -1.0, -5, 0.8, 0.5, 0.3],  rOp: 0, conv: 0,   dust: 0, carb: 1,   carbA: 0,   seat: 0, cam: [0, 0, 7.4] },
  { t: 2,    d: [-1.75, 0.0, 0.4, 0.92, 1.35, 0.15], dSpin: 0.35, dOp: 1, r: [4.8, -1.0, -5, 0.8, 0.5, 0.3], rOp: 0, conv: 0,   dust: 0, carb: 1,  carbA: 0,   seat: 0, cam: [0, 0, 7.4] },
  { t: 2.6,  d: [0.4, 0.9, 0.6, 0.5, 0.6, 0],        dSpin: 0.3,  dOp: 1, r: [1.5, -0.45, 0.4, 1.0, 0.22, 0],    rOp: 1,   conv: 0,   dust: 0,  carb: 1,    carbA: 0,   seat: 0.55, cam: [0, 0.1, 7] },
  { t: 3,    d: [1.4, 0.4, 0.5, 0.3, 0, 0],          dSpin: 0.3,  dOp: 1, r: [1.5, -0.55, 0.6, 0.98, 0.2, 0],    rOp: 1,   conv: 0,   dust: 0, carb: 1,    carbA: 0,   seat: 1, cam: [0, 0.1, 6.8] },
  { t: 4,    d: [0, 0.8, 0, 0.3, 0, 0],              dSpin: 0.3,  dOp: 1, r: [0, 0.78, -0.5, 0.58, -0.15, 0],    rOp: 1,   conv: 0,   dust: 0,  carb: 1,    carbA: 0,   seat: 1, cam: [0, 0, 7.4] },
  { t: 5,    d: [0, 1.6, 0, 0.3, 0, 0],              dSpin: 0.3,  dOp: 0, r: [0, 1.6, -1, 0.6, -0.6, 0],        rOp: 0,   conv: 0,   dust: 0,  carb: 1,    carbA: 0,   seat: 1, cam: [0, 0, 8] },
];
const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10);
const lerp = (a, b, k) => a + (b - a) * k;
function sample(t) {
  t = Math.max(0, Math.min(K[K.length - 1].t, t));
  let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
  const A = K[i], B = K[i + 1], k = ease((t - A.t) / (B.t - A.t));
  const o = {};
  for (const key in A) {
    if (key === "t") continue;
    o[key] = Array.isArray(A[key]) ? A[key].map((v, j) => lerp(v, B[key][j], k)) : lerp(A[key], B[key], k);
  }
  return o;
}

/* phones: which piece the current chapter is about, and where it sits in its keyframes.
   The scene is shifted so that piece lands in the free band; everything else keeps its relative motion. */
const K4 = sample(4);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function focusY(st, k) {
  const kk = st > 4 ? K4 : k;
  const w1 = sstep(0.82, 1.02, st) * (1 - sstep(1.5, 1.72, st));  // Ch I: the ring
  const w2 = sstep(1.5, 1.72, st) * (1 - sstep(2.3, 2.6, st));    // Ch II: the diamond
  const w3 = sstep(2.3, 2.6, st) * (1 - sstep(3.4, 3.75, st));    // Ch III: ring with the stone seated on top
  const w4 = sstep(3.4, 3.75, st);                                  // Ch IV: the finished ring
  return w1 * (kk.r[1] + 0.12) + w2 * kk.d[1] + w3 * (kk.r[1] + 0.3) + w4 * (kk.r[1] + 0.18);
}

/* ---------- Loop ---------- */
const clock = new THREE.Clock();
let introP = 0, st = 0, dSpin = 0, rSpin = 0, mx = 0, my = 0;
let seatLock = false, hvx = 99, hvy = 99, wasBgOnly = false, frameN = 0;
// phones: the chapter text sits at the bottom, so the 3D piece is centred in the free space above it
const chapterEls = [...document.querySelectorAll(".chapter")];
let mobNdc = 0.55, mobNdcT = 0.55, mobH = 0.6, mobHT = 0.6, mobMeasT = 0, ringRad = 0, diaRad = 0;
function measureMobileBand() {
  const vh = VH; // pinned chapters are 100vh = the large viewport, same frame as the canvas
  let top = vh * 0.6;
  for (const c of chapterEls) {
    const r = c.getBoundingClientRect();
    if (r.top < vh * 0.5 && r.bottom > vh * 0.5) {
      // resting layout position (ignores the scroll drift transform on the text)
      const pin = c.querySelector(".chapter__pin"), txt = c.querySelector(".chapter__text"), num = c.querySelector(".chapter__num");
      top = Math.min(vh * 0.72, txt.offsetTop + (num ? num.offsetTop : 0) + 4); // as laid out when pinned: stable through transitions
      break;
    }
  }
  const a = 78, b = Math.max(a + 130, top - 34); // under the header, above the chapter label
  mobNdcT = 1 - (a + b) / vh;
  mobHT = 2 * (b - a) / vh;
}
const coverEls = [".wall"].map((q) => document.querySelector(q)).filter(Boolean);
const qRel0 = new THREE.Quaternion(), qRel = new THREE.Quaternion(), qId = new THREE.Quaternion(), qLock = new THREE.Quaternion();
const qFree = new THREE.Quaternion(), qSeat = new THREE.Quaternion(), eul = new THREE.Euler(), vSeat = new THREE.Vector3(), qSpin = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

// adaptive quality: only judged once the opening has finished and things have settled (loading and the
// opening are always slow and used to drag quality down for good); steps down gently when frames are slow
// and climbs back when there is headroom. Edge smoothing (MSAA) is never switched off.
let perfAcc = 0, perfN = 0, qLevel = 0, fastRuns = 0, settledAt = 0;
const basePR = renderer.getPixelRatio();
function applyQ() {
  const prs = [basePR, basePR * 0.85, Math.max(1, basePR * 0.7), 1, 0.85];
  renderer.setPixelRatio(Math.min(basePR, prs[qLevel]));
  const b = qLevel >= 3 ? Math.max(3, Q.bounces - 2) : Q.bounces;
  if (diamondMat.defines.BOUNCES !== b) { diamondMat.defines.BOUNCES = b; diamondMat.needsUpdate = true; }
  bloom.enabled = qLevel < 4;
  resize(true);
}
window.__quality = () => ({ tier: TIER, level: qLevel, pr: renderer.getPixelRatio(), bounces: diamondMat.defines.BOUNCES });
function adapt(rawDt) {
  if (document.body.classList.contains("is-loading")) { settledAt = 0; return; }
  const now = performance.now();
  if (!settledAt) { settledAt = now; perfAcc = 0; perfN = 0; return; }
  if (now - settledAt < 2000 || rawDt > 0.25) return;          // warm-up, and ignore one-off hitches
  perfAcc += rawDt; perfN++;
  if (perfN < 60) return;
  const avg = perfAcc / perfN; perfAcc = 0; perfN = 0;
  if (avg > 0.034 && qLevel < 4) { qLevel++; fastRuns = 0; applyQ(); }
  else if (avg < 0.019 && qLevel > 0) { if (++fastRuns >= 3) { qLevel--; fastRuns = 0; applyQ(); } }
  else fastRuns = 0;
}
function frame() {
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05), time = clock.elapsedTime;
  if (!document.hidden) adapt(rawDt);
  st += (S.t - st) * Math.min(1, dt * 6);
  const k = sample(st);
  const mob = S.mobile;
  let ringOut = 1;
  if (mob && st > 1.08 && st < 1.75) {
    // phones: the ring stays centred and fully bright while Ch I is read, then shrinks away quickly as the copy leaves
    const o = sstep(1.3, 1.52, st);
    k.rOp = 1 - o; ringOut = 1 - 0.35 * o;
  }
  if (mob) {
    const now = performance.now();
    if (now - mobMeasT > 100) { mobMeasT = now; measureMobileBand(); }
    mobNdc += (mobNdcT - mobNdc) * Math.min(1, dt * 5); mobH += (mobHT - mobH) * Math.min(1, dt * 5);
    if (!ringRad) { // unit-scale bounding radii, measured once
      const sph = new THREE.Sphere(), sc = ring.scale.x, dsc = diamond.scale.x;
      ring.scale.setScalar(1); diamond.scale.setScalar(1); ring.updateMatrixWorld(true); diamond.updateMatrixWorld(true);
      new THREE.Box3().setFromObject(ring).getBoundingSphere(sph); ringRad = sph.radius * 0.85;
      new THREE.Box3().setFromObject(diamond).getBoundingSphere(sph); diaRad = sph.radius * 0.8;
      ring.scale.setScalar(sc); diamond.scale.setScalar(dsc);
    }
  }
  // world units per NDC unit at the origin plane (camera sits at z ~ 7-9.6, looking at the origin)
  const mobRamp = Math.min(1, st / 0.7);
  const yOff = mob ? mobRamp * mobNdc * (k.cam[2] + 1.6) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) - focusY(st, k) : 0;
  const xF = mob ? 0 : 1, sF = mob ? 0.9 : 1;
  // largest scale that keeps a piece of radius rad (at depth z) inside the free band
  const fitCap = (rad, z) => !mob || !rad ? 1e9 : lerp(1e3, (1.0 * mobH * (camera.position.z - z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / (2 * rad), mobRamp);

  // camera with pointer parallax
  mx += (S.mouseX - mx) * 0.04; my += (S.mouseY - my) * 0.04;
  const pk = S.t > 4.85 ? 0 : Math.max(0, Math.min(1, (st - 0.07) / 0.25));
  camera.position.set(k.cam[0] + mx * 0.35 * pk, k.cam[1] - my * 0.25 * pk, k.cam[2] + (mob ? 1.6 : 0));
  camera.lookAt(0, 0, 0);

  // ring
  rSpin += dt * (0.25 + Math.abs(S.t - st) * 0.5) * (st > 2.5 ? 0.6 : 1);
  // phones: an opaque piece sits centred; while it fades it slides out along its desktop path instead of dimming in place
  ring.position.set(k.r[0] * xF, k.r[1] + yOff, k.r[2]);
  ring.scale.setScalar(Math.min(k.r[3] * sF, fitCap(ringRad, k.r[2])) * ringOut);
  const spinW = Math.max(0, Math.min(1, (st - 1.15) / 0.5));
  const sway = 0.35 + 0.4 * Math.sin(time * 0.35);
  ring.rotation.set(k.r[4] * (1 - spinW * 0) - 0.55 * (1 - spinW), lerp(sway, rSpin, spinW) + k.r[5], 0);
  ring.updateMatrixWorld();
  gold.opacity = k.rOp; gold.depthWrite = k.rOp > 0.95;
  gold.envMapIntensity = 1.6 * k.rOp * k.rOp; gold.clearcoat = 0.6 * k.rOp;
  ring.visible = k.rOp > 0.01;
  ringAsLetter(time);

  // diamond: free pose → seated pose
  dSpin += dt * k.dSpin;
  diamond.position.set(k.d[0] * xF, k.d[1] + yOff, k.d[2]);
  const dFree = Math.min(k.d[3] * sF, fitCap(diaRad, k.d[2]));
  diamond.scale.setScalar(dFree);
  eul.set(k.d[4], dSpin + Math.max(0, Math.min(st, 1) - 0.34) * 7, k.d[5]); qFree.setFromEuler(eul);
  if (k.seat > 0.0005) {
    seat.getWorldPosition(vSeat);
    ring.getWorldQuaternion(qSeat);
    qSpin.setFromAxisAngle(UP, dSpin * 0.5); qSeat.multiply(qSpin);
    if (!seatLock) { qRel0.copy(qSeat).invert().multiply(qFree); seatLock = true; }
    const s = k.seat;
    diamond.position.lerp(vSeat, s);
    diamond.scale.setScalar(lerp(dFree, D_SCALE * ring.scale.x, s));
    qRel.copy(qRel0).slerp(qId, s); // fixed path from the captured offset to seated: no flips
    qLock.copy(qSeat).multiply(qRel);
    const u = Math.min(1, s / 0.15); qFree.slerp(qLock, u * u * (3 - 2 * u)); // seamless in both scroll directions
  } else seatLock = false;
  diamond.quaternion.copy(qFree);

  // glints twinkle
  for (const g of glints) {
    const p = Math.max(0, Math.sin(time * g.userData.speed * 2 + g.userData.phase));
    g.scale.setScalar(Math.pow(p, 14) * 0.42);
  }
  const heroK = Math.max(0, Math.min(1, 1 - (st - 0.42) / 0.3));
  orbits.visible = false;
  if (orbits.visible) {
    orbits.position.copy(diamond.position);
    orbits.scale.setScalar((mob ? 0.62 : 1) * (1 + (1 - heroK) * 0.6));
    orbits.rotation.y = time * 0.05;
    orbitMat.opacity = 0.5 * heroK;
    orbits.children[2].children[0].material.opacity = 0.32 * heroK;
    beadMat.opacity = heroK;
    for (const b of beads) { const a = time * b.sp * 2 + b.ph; b.bead.position.set(Math.cos(a) * b.r, Math.sin(a) * b.r, 0); }
  }

  // diamond opacity + carbon crystallisation
  diamondMat.uniforms.uOpacity.value = k.dOp;
  diamondMat.depthWrite = k.dOp > 0.98;
  dOuter.visible = k.dOp > 0.005;
  for (const g of glints) g.material.opacity = 0.85 * k.dOp * k.dOp;
  diamond.updateMatrixWorld();
  cMat.uniforms.uTime.value = time;
  cMat.uniforms.uWG.value = innerWidth < 700 ? 0.6 : innerWidth < 1100 ? 0.8 : 1;
  { // ease the title between Mix / Gold / Silver
    const tn = S.tone | 0, tv = cMat.uniforms.uTone.value, e = Math.min(1, dt * 4);
    tv.x += ((tn === 0 ? 1 : 0) - tv.x) * e; tv.y += ((tn === 1 ? 1 : 0) - tv.y) * e; tv.z += ((tn === 2 ? 1 : 0) - tv.z) * e;
  }
  cMat.uniforms.uConverge.value = k.carb;
  if (wordReady && document.querySelector(".hero.revealed")) cMat.uniforms.uIntro.value = Math.min(1, cMat.uniforms.uIntro.value + dt / 1.05);
  window.__heroIntro = wordReady ? cMat.uniforms.uIntro.value : 0;
  {
    const camZ = 8 + (S.mobile ? 1.6 : 0), hh = camZ * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const on = st < 0.1 && !S.mobile;
    hvx += (S.mouseX * hh * camera.aspect - hvx) * 0.14; hvy += (-S.mouseY * hh - hvy) * 0.14;
    cMat.uniforms.uMouse.value.set(on ? hvx : 99, on ? hvy : 99);
  }
  cMat.uniforms.uAlpha.value = k.carbA * (wordReady ? 1 : 0) * Math.min(1, cMat.uniforms.uIntro.value * 3);
  cMat.uniforms.uGem.value.copy(diamond.matrixWorld);
  carbon.visible = k.carbA > 0.005;
  const fk = (st > 0.3 && st < 0.55 ? Math.sin(Math.PI * Math.min(1, Math.max(0, k.dOp))) : 0);
  flash.position.copy(diamond.position);
  flash.scale.setScalar(diamond.scale.x * (1.0 + fk * 1.0));
  flash.material.opacity = fk * 0.4;
  shock.position.copy(diamond.position); shock.quaternion.copy(camera.quaternion);
  shock.scale.setScalar(diamond.scale.x * (1.05 + k.dOp * 1.4));
  shock.material.opacity = fk * 0.3;

  // dust
  pMat.uniforms.uTime.value = time;
  bgMat.uniforms.uTime.value = time;
  // silk everywhere: full in the hero, calmer behind the chapters and the sections after the story
  bgMat.uniforms.uHero.value = 1 - 0.42 * Math.max(0, Math.min(1, (st - 0.55) / 0.3));
  bgMat.uniforms.uTitle.value = 1 - Math.max(0, Math.min(1, st / 0.12));
  bgMat.uniforms.uMouse.value.set(mx, -my);
  bgMat.uniforms.uAspect.value = innerWidth / VH;
  pMat.uniforms.uConverge.value = k.conv;
  pMat.uniforms.uAlpha.value = k.dust;
  dust.visible = k.dust > 0.005;
  pMat.uniforms.uRing.value.copy(ring.matrixWorld);

  // after the story the 3D cast leaves; only the silk keeps rendering (no bloom), behind the remaining sections
  const bgOnly = S.t > 4.85;
  const footOn = updateFoot(time, dt);
  // skip frames the user cannot see: the Instagram wall and footer cover the canvas completely
  if (coverEls.some((el) => { const r = el.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; })) { requestAnimationFrame(frame); return; }
  // the silk alone moves slowly: 30 fps is plenty and halves the GPU work behind the sections
  // 30 fps where it cannot be seen to matter: the slow silk alone on weak devices, and anything drawn without a GPU
  if (((bgOnly && lowPower) || SOFT) && (frameN++ & 1)) { requestAnimationFrame(frame); return; }
  if (bgOnly !== wasBgOnly) {
    wasBgOnly = bgOnly;
    (bgOnly ? bgScene : scene).add(bgQuad);
    renderPass.scene = bgOnly ? bgScene : scene;
  }
  bloom.enabled = qLevel < 3 && (!bgOnly || footOn);
  canvas.style.opacity = 1;
  drawSilk();
  composer.render();
  requestAnimationFrame(frame);
}

let lastW = 0, lastVH = 0;
function resize(force) {
  readVH();
  // toolbar show/hide only changes innerHeight, not the large viewport: nothing to redo
  if (force !== true && innerWidth === lastW && VH === lastVH) return;
  lastW = innerWidth; lastVH = VH;
  camera.aspect = innerWidth / VH;
  camera.fov = innerWidth < VH ? 44 : 32;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, VH);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(innerWidth, VH);
  const bs = Q.bloomScale; // reduced-res glow looks identical, costs a third
  bloom.setSize(Math.round(innerWidth * bs), Math.round(VH * bs));
  sizeSilk();
}
addEventListener("resize", resize);
resize();

// warm up shaders then announce: compiled in parallel where the browser supports it, so the page keeps responding
await yieldTask();
try { await renderer.compileAsync(scene, camera); await renderer.compileAsync(silkScene, camera); await renderer.compileAsync(bgScene, camera); }
catch (e) { renderer.compile(scene, camera); }
await yieldTask();
drawSilk();
await yieldTask();
composer.render();
window.__three = { scene, pMat, cMat, bloom, diamondMat, gold, renderer, diamond };
window.__sceneReady = true;
dispatchEvent(new Event("scene-ready"));
requestAnimationFrame(frame);
