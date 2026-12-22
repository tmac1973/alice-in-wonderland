// Shared helpers: uniforms, the "coloured engraving" material, geometry primitives and the Rig builder.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const hash2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };

// ---------- shared uniforms ----------
export const U = {
  uTime: { value: 0 }, uPlayer: { value: V() }, uSunI: { value: 3 }, uRim: { value: new THREE.Color(0xffffff) },
  uHeight: { value: null }, uMask: { value: null }, uCol: { value: null }, uNight: { value: 0 }
};

// ---------- materials ----------
const ramp = (() => {
  const d = new Uint8Array([70, 70, 112, 205, 240, 255, 255, 255]), t = new THREE.DataTexture(d, 8, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
const SWAY = `
  #ifdef USE_INSTANCING
    vec3 ip = (instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
  #else
    vec3 ip = (modelMatrix*vec4(0.,0.,0.,1.)).xyz;
  #endif
  float sw = max(position.y-.4,0.)*SWAYAMT;
  transformed.x += sin(uTime*1.1+ip.x*.3+ip.z*.2+position.y*.25)*sw + sin(uTime*2.7+position.z*1.4+ip.x)*sw*.3;
  transformed.z += cos(uTime*.9+ip.z*.3+position.y*.2)*sw*.7;`;

export function inkMat({ sway = 0, hatch = 16, dissolve = null, side = THREE.FrontSide, map = null, vertexColors = true } = {}) {
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors, side, map });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.uTime, uSunI: U.uSunI, uRim: U.uRim });
    if (dissolve) s.uniforms.uDis = dissolve;
    s.vertexShader = `uniform float uTime; varying vec3 vObj; varying float vG; ${vertexColors ? 'attribute float aG;' : ''}\n` +
      s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vObj = position; vG = ${vertexColors ? 'aG' : '0.'}; ${sway ? SWAY.replaceAll('SWAYAMT', sway.toFixed(4)) : ''}`);
    s.fragmentShader = `uniform float uTime,uSunI; uniform vec3 uRim; varying vec3 vObj; varying float vG; ${dissolve ? 'uniform float uDis;' : ''}
      float inkLine(float f){ float w=fwidth(f); return (1.-smoothstep(.13,.13+w*1.6,abs(fract(f)-.5)))*(1.-smoothstep(.2,.55,w)); }
      ` + s.fragmentShader
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${dissolve ? `float dn = fract(sin(dot(floor(vObj*26.),vec3(12.99,78.23,37.7)))*43758.5)*.45 + (.5+.5*sin(vObj.x*9.+vObj.y*7.+uTime*2.))*.55; if(dn < uDis*1.02) discard;` : ''}`)
        .replace('#include <opaque_fragment>', `
        float lm = dot(reflectedLight.directDiffuse,vec3(.333))/(dot(diffuseColor.rgb,vec3(.333))+.002);
        float shade = 1.-smoothstep(.25,.8,lm*3.1416/max(uSunI,.01));
        float hf = ${hatch.toFixed(1)};
        float hl = inkLine(dot(vObj,vec3(1.,1.25,.55))*hf);
        float hl2 = inkLine(dot(vObj,vec3(-1.1,.9,.7))*hf*.93);
        outgoingLight *= 1.-shade*(.30*hl+.16*hl2);
        float rim = pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        outgoingLight += rim*uRim*(diffuseColor.rgb*.8+.08);
        outgoingLight = mix(outgoingLight, diffuseColor.rgb*max(vG,1.), min(vG,1.));
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `ink${sway}_${hatch}_${!!dissolve}_${vertexColors}`;
  return m;
}
export function lineMat({ sway = 0, color = 0x2b1a2c, width = 1 } = {}) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = U.uTime;
    s.vertexShader = 'uniform float uTime; attribute vec3 sn;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 oq = vec4(position,1.); float isc = 1.;
      #ifdef USE_INSTANCING
        oq = instanceMatrix*oq; isc = length(instanceMatrix[0].xyz);
      #endif
      isc *= length(modelMatrix[0].xyz);
      float od = clamp(-(modelViewMatrix*oq).z,.5,60.);
      transformed += sn*(.003+.0019*od)*${width.toFixed(2)}/max(isc,.05);
      ${sway ? SWAY.replaceAll('SWAYAMT', sway.toFixed(4)) : ''}`);
  };
  m.customProgramCacheKey = () => `line${sway}_${width}`;
  return m;
}
export const INK = inkMat(), LINE = lineMat();
export const INK_BIG = inkMat({ hatch: 5 });

// ---------- primitives ----------
export const sph = (r = 1, w = 18, h = 13) => new THREE.SphereGeometry(r, w, h);
export const half = (r = 1, w = 18) => new THREE.SphereGeometry(r, w, 8, 0, TAU, 0, Math.PI / 2);
export const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const tor = (R, r, a = TAU, n = 24) => new THREE.TorusGeometry(R, r, 7, n, a);
// profile points may run up or down; the surface always ends up facing outward (raw keeps the given order)
export const lathe = (pts, n = 20, raw = false) => {
  let a = 0; const q = [[0, pts[0][1]], ...pts, [0, pts[pts.length - 1][1]]]; q.forEach((p, i) => { const o = q[(i + 1) % q.length]; a += p[0] * o[1] - o[0] * p[1]; });
  return new THREE.LatheGeometry((a < 0 && !raw ? [...pts].reverse() : pts).map(p => new THREE.Vector2(p[0], p[1])), n);
};
export function extr(shape, depth = .05, bevel = .01, cs = 8) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: cs });
  g.translate(0, 0, -depth / 2); return g;
}
export function poly(pts) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return s; }
export function heartS(s = 1) {
  const h = new THREE.Shape(); h.moveTo(0, -.9 * s);
  h.bezierCurveTo(-.25 * s, -.5 * s, -1 * s, -.1 * s, -1 * s, .4 * s); h.bezierCurveTo(-1 * s, .95 * s, -.25 * s, 1 * s, 0, .45 * s);
  h.bezierCurveTo(.25 * s, 1 * s, 1 * s, .95 * s, 1 * s, .4 * s); h.bezierCurveTo(1 * s, -.1 * s, .25 * s, -.5 * s, 0, -.9 * s); return h;
}
export function leafS(l, w) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w, l * .45, 0, l); s.quadraticCurveTo(-w, l * .45, 0, 0); return s; }
export function rrectS(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
// tapered tube through points; radii is a number, an array spread along the length, or a function of t
export function tube(pts, radii, seg = 14, rad = 9) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p))), fr = c.computeFrenetFrames(seg, false);
  const R = typeof radii === 'function' ? radii : Array.isArray(radii)
    ? t => { const f = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)); return lerp(radii[i], radii[i + 1], f - i); } : () => radii;
  const pos = [], nor = [], idx = [];
  const ring = (P, N, B, T, r, tn) => { for (let j = 0; j <= rad; j++) { const a = j / rad * TAU, s = Math.sin(a), k = Math.cos(a), n = V().addScaledVector(N, k).addScaledVector(B, s); pos.push(P.x + n.x * r, P.y + n.y * r, P.z + n.z * r); if (tn) n.multiplyScalar(.5).addScaledVector(T, tn).normalize(); nor.push(n.x, n.y, n.z); } };
  const p0 = c.getPointAt(0), p1 = c.getPointAt(1), T0 = fr.tangents[0], T1 = fr.tangents[seg];
  ring(p0.clone().addScaledVector(T0, -R(0) * .7), fr.normals[0], fr.binormals[0], T0, .0001, -1);
  for (let i = 0; i <= seg; i++) ring(c.getPointAt(i / seg), fr.normals[i], fr.binormals[i], T0, Math.max(R(i / seg), .0005), 0);
  ring(p1.clone().addScaledVector(T1, R(1) * .7), fr.normals[seg], fr.binormals[seg], T1, .0001, 1);
  const n = seg + 3, w = rad + 1;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < rad; j++) { const a = i * w + j, b = a + w; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  // make sure faces point outward (compare the first side face with its normal)
  const P = i => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), k = Math.floor(n / 2) * w, a = P(k), f = P(k + 1).sub(a).cross(P(k + w).sub(a));
  if (f.dot(V(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2])) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  g.setIndex(idx); return g;
}

// ---------- merged-geometry builder ----------
const _c = new THREE.Color(), _c2 = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export class Bag {
  constructor() { this.p = []; this.n = []; this.s = []; this.c = []; this.g = []; this.i = []; }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const g = geo, s = o.s ?? 1;
    _m.compose(V(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ')), V((o.sx ?? 1) * s, (o.sy ?? 1) * s, (o.sz ?? 1) * s));
    const flip = _m.determinant() < 0, P = g.attributes.position; g.computeBoundingBox();
    const y0 = g.boundingBox.min.y, yr = (g.boundingBox.max.y - y0) || 1;
    _c.set(color); _c2.set(o.top ?? color);
    const base = this.p.length / 3, nm = new THREE.Matrix3().getNormalMatrix(_m), v = V(), n = V(), acc = new Map(), keys = [];
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const t = (v.y - y0) / yr;
      this.c.push(lerp(_c.r, _c2.r, t), lerp(_c.g, _c2.g, t), lerp(_c.b, _c2.b, t));
      v.applyMatrix4(_m); n.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize();
      this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.g.push(o.glow || 0);
      const k = Math.round(v.x * 2e3) + '_' + Math.round(v.y * 2e3) + '_' + Math.round(v.z * 2e3); keys.push(k);
      const a = acc.get(k); if (a) a.add(n); else acc.set(k, n.clone());
    }
    for (const a of acc.values()) a.normalize();
    for (const k of keys) { const a = acc.get(k); this.s.push(a.x, a.y, a.z); }
    const I = g.index, cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2; flip ? this.i.push(base + b, base + a, base + c) : this.i.push(base + a, base + b, base + c); }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('sn', f(this.s, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aG', f(this.g, 1)); g.setIndex(this.i);
    g.computeBoundingSphere(); return g;
  }
  mesh({ mat = INK, line = LINE, shadow = true } = {}) {
    const g = this.geometry(), m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true;
    if (line) { const l = new THREE.Mesh(g, line); l.userData.line = true; m.add(l); } return m;
  }
}
export class Rig {
  constructor() { this.root = new THREE.Group(); this.J = { root: this.root }; this.bags = {}; this.mats = {}; this.lines = []; }
  joint(name, parent = 'root', x = 0, y = 0, z = 0) { const j = new THREE.Group(); j.position.set(x, y, z); j.userData.home = V(x, y, z); this.J[parent].add(j); this.J[name] = j; return j; }
  add(j, geo, color, x, y, z, o) { (this.bags[j] ??= new Bag()).add(geo, color, x, y, z, o); return this; }
  build({ mat = INK, line = LINE } = {}) {
    for (const k in this.bags) { const m = this.bags[k].mesh({ mat: this.mats[k] || mat, line }); this.J[k].add(m); if (line) this.lines.push(m.children[0]); }
    this.bags = {}; return this;
  }
}

// ---------- canvas labels ----------
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function label(text, w, h, { bg = '#e9cf98', fg = '#2b1a2c', size = 64, font = '"IM Fell English SC", Georgia, serif', border = true } = {}) {
  const W = 512, H = Math.round(512 * h / w), t = canvasTex(W, H, () => { });
  const paint = () => {
    const g = t.image.getContext('2d'); g.clearRect(0, 0, W, H); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
    if (border) { g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(14, 14, W - 28, H - 28); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`;
    const L = text.split('\n'); L.forEach((s, i) => g.fillText(s, W / 2, H / 2 + (i - (L.length - 1) / 2) * size * 1.05, W - 50)); t.needsUpdate = true;
  };
  paint(); document.fonts?.ready.then(paint);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, transparent: !bg }));
}
