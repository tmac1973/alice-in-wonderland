// The lie of the land: regions, paths, terrain, ground shader, grass, water, sky.
import * as THREE from 'three';
import { U, V, clamp, lerp, smooth, noise, fbm, rng, TAU } from './core.js';

export const W = 420, N = 301, MN = 1024;
const C = h => new THREE.Color(h);
// top/mid/hor: sky; fog: colour + density; sun: colour, intensity, direction; amb: sky/ground colour, intensity
export const ZONES = {
  meadow: { name: 'The Riverbank Meadow', sub: 'where every adventure begins', x: 0, z: 70, r: 18, y: 1.6, ground: 0x7fae4a,
    top: 0x4f9fd6, mid: 0x9fd4e6, hor: 0xffeccb, fog: 0xcfe3dc, fd: .0052, sun: 0xfff0cf, si: 3.2, sd: [.55, .8, .45], as: 0xbfe0ff, ag: 0x8a9a58, ai: 1.5, night: 0, key: 0 },
  house: { name: "The White Rabbit's House", sub: 'W. RABBIT, engraved on brass', x: -32, z: 84, r: 12, y: 2, ground: 0x84b34e, like: 'meadow' },
  pool: { name: 'The Pool of Tears', sub: 'a Caucus-race is in progress', x: 40, z: 86, r: 17, y: 1.2, ground: 0x86b063, like: 'meadow' },
  cross: { name: 'The Crossroads', sub: 'it depends where you want to get to', x: 0, z: 0, r: 14, y: 2.6, ground: 0x5f9a58,
    top: 0x5a6fc0, mid: 0xb79bd0, hor: 0xffcfae, fog: 0xc9b2c9, fd: .0062, sun: 0xffd9b0, si: 2.7, sd: [.6, .5, .5], as: 0xc3b4ff, ag: 0x6e7a5a, ai: 1.4, night: .15, key: 1 },
  mushroom: { name: 'The Mushroom Glade', sub: 'one side makes you taller', x: -64, z: 38, r: 22, y: 1.8, ground: 0x3f7f7c,
    top: 0x2b2a6b, mid: 0x5b4fa6, hor: 0x59b7b5, fog: 0x5a6fa8, fd: .0125, sun: 0xb7c8ff, si: 1.5, sd: [-.4, .8, .3], as: 0x8f8cf0, ag: 0x2f7a74, ai: 1.5, night: .55, key: 2 },
  tea: { name: 'The Mad Tea-Party', sub: "it is always six o'clock", x: 62, z: 36, r: 22, y: 2.2, ground: 0xa3a848,
    top: 0x6a76b8, mid: 0xf0a878, hor: 0xffd27a, fog: 0xf0bd8a, fd: .0068, sun: 0xffb765, si: 2.9, sd: [.75, .38, .35], as: 0xffd0b0, ag: 0x94743c, ai: 1.3, night: .05, key: 3 },
  duchess: { name: "The Duchess's Kitchen", sub: 'there is certainly too much pepper', x: 58, z: -54, r: 16, y: 2.6, ground: 0x7d9a4c,
    top: 0x6088a8, mid: 0xb8c4b0, hor: 0xefe0b0, fog: 0xc8c6a6, fd: .010, sun: 0xffe6b0, si: 2.5, sd: [.4, .7, .5], as: 0xd5dcc8, ag: 0x7c7448, ai: 1.4, night: 0, key: 1 },
  beach: { name: 'The Shore of Lessons', sub: 'will you, won’t you, join the dance?', x: 108, z: -14, r: 21, y: 1, ground: 0xe6cf9c,
    top: 0x5577b0, mid: 0xc9b8d6, hor: 0xffd3c4, fog: 0xd9c6d2, fd: .0055, sun: 0xffd0b4, si: 2.8, sd: [.8, .42, -.1], as: 0xd6cfff, ag: 0xb39a78, ai: 1.5, night: .1, key: 4 },
  queen: { name: "The Queen's Croquet-Ground", sub: 'mind your head', x: 0, z: -90, r: 42, y: 2.4, ground: 0x5fae48,
    top: 0x2f86d8, mid: 0x93cdf0, hor: 0xffe3e0, fog: 0xe4d2dc, fd: .0052, sun: 0xfff4dc, si: 2.8, sd: [.45, .85, .55], as: 0xcfe6ff, ag: 0x7a9a50, ai: 1.5, night: 0, key: 5 },
  mirror: { name: 'Looking-Glass Land', sub: 'all the running you can do, to stay in one place', x: -112, z: -10, r: 34, y: 1.6, ground: 0x8fa89a,
    top: 0x3b3f8c, mid: 0xa58fd0, hor: 0xf4d6ee, fog: 0xb7a8d6, fd: .0072, sun: 0xf3e2ff, si: 2.7, sd: [-.55, .6, .4], as: 0xd9c9ff, ag: 0x7f86a0, ai: 1.5, night: .3, key: 6 },
  tulgey: { name: 'The Tulgey Wood', sub: 'beware the Jabberwock, my son', x: -74, z: -96, r: 30, y: 1.4, ground: 0x333f2e,
    top: 0x070b16, mid: 0x15292c, hor: 0x3f6650, fog: 0x1e332f, fd: .0175, sun: 0xa9d8c0, si: 1.7, sd: [-.35, .75, -.5], as: 0x5b8a86, ag: 0x23302a, ai: 1.25, night: 1, key: 7 },
};
for (const k in ZONES) { const z = ZONES[k]; z.id = k; if (z.like) ZONES[k] = { ...ZONES[z.like], ...z }; }

const P = (...a) => a;
export const PATHS = {
  main: [P(0, 72), P(5, 56), P(-5, 38), P(4, 20), P(0, 0)],
  house: [P(0, 70), P(-12, 74), P(-22, 75), P(-30, 78)],
  pool: [P(0, 70), P(12, 72), P(22, 78), P(29, 83)],
  mush: [P(0, 0), P(-16, 6), P(-28, 20), P(-44, 26), P(-60, 34)],
  tea: [P(0, 0), P(16, 5), P(30, 18), P(42, 24), P(53, 31)],
  queen: [P(0, 0), P(-6, -16), P(5, -32), P(0, -48), P(0, -78), P(0, -103)],
  duch: [P(0, 0), P(14, -14), P(30, -24), P(42, -40), P(54, -47)],
  duchBeach: [P(54, -47), P(74, -46), P(88, -32), P(102, -20)],
  teaBeach: [P(62, 27), P(80, 20), P(92, 6), P(102, -8)],
  mirror: [P(-60, 34), P(-78, 24), P(-86, 8), P(-98, -4)],
  tulMir: [P(-104, -26), P(-108, -48), P(-98, -68), P(-82, -84)],
  tulQueen: [P(0, -61.5), P(-12, -62), P(-21, -63.4), P(-31, -67), P(-44, -70), P(-58, -78), P(-68, -88)],
};
export const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1])));
const brook = curve([P(46, 88), P(64, 90), P(84, 76), P(98, 58), P(116, 50), P(150, 44)]).getSpacedPoints(120);

function rawHeight(x, z) {
  let h = .7 + 11 * Math.pow(fbm(x * .014 + 40, z * .014 + 7), 1.7) + fbm(x * .06, z * .06, 2) * 1.1;
  for (const k in ZONES) { const q = ZONES[k], d = Math.hypot(x - q.x, z - q.z); if (d < q.r * 1.7) h = lerp(h, q.y + (fbm(x * .09, z * .09, 2) - .4) * .35, smooth(q.r * 1.7, q.r * .85, d)); }
  let bd = 1e9; if (x > 35 && z > 25) for (const b of brook) bd = Math.min(bd, Math.hypot(x - b.x, z - b.z));
  if (bd < 16) { h = lerp(h, .7, smooth(16, 5, bd)); h = lerp(h, -.9, smooth(4.2, 1.2, bd)); }
  const pd = Math.hypot((x - 42) / 1.25, z - 88); h = lerp(h, -1.5, smooth(9, 5.5, pd));
  const sea = smooth(112, 146, x + (noise(z * .06, 3) - .5) * 14); h = lerp(h, -7, sea);
  const d = Math.hypot(x, z); h += Math.pow(smooth(148, 206, d), 1.4) * 46 * (1 - sea) * (.6 + .8 * fbm(x * .03, z * .03, 3));
  return h;
}
const H = new Float32Array(N * N), mask = new Float32Array(MN * MN).fill(99);
export function height(x, z) {
  const u = clamp((x / W + .5) * (N - 1), 0, N - 1.001), v = clamp((z / W + .5) * (N - 1), 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i;
  return lerp(lerp(H[k], H[k + 1], a), lerp(H[k + N], H[k + N + 1], a), b);
}
export const pathDist = (x, z) => mask[clamp((z / W + .5) * MN | 0, 0, MN - 1) * MN + clamp((x / W + .5) * MN | 0, 0, MN - 1)];
// areas kept free of grass and trees: [x, z, r]
export const bare = [[62, 36, 9], [0, -90, 0], [58, -58, 7], [-32, 87, 5]];
export const zoneW = (id, x, z, k = 1.5) => { const q = ZONES[id]; return smooth(q.r * k, q.r * .7, Math.hypot(x - q.x, z - q.z)); };

export function buildTerrain(scene) {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = rawHeight((i / (N - 1) - .5) * W, (j / (N - 1) - .5) * W);
  const cell = W / MN, R = Math.ceil(6 / cell);
  for (const k in PATHS) for (const p of curve(PATHS[k]).getSpacedPoints(160)) {
    const ci = (p.x / W + .5) * MN | 0, cj = (p.z / W + .5) * MN | 0;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const q = (cj + j) * MN + ci + i; if (q >= 0 && q < mask.length) { const d = Math.hypot(i, j) * cell; if (d < mask[q]) mask[q] = d; } }
  }
  // textures shared by ground, grass and water
  const hh = new Uint16Array(N * N); for (let i = 0; i < hh.length; i++) hh[i] = THREE.DataUtils.toHalfFloat(H[i]);
  const tex = (d, n, f, t) => { const x = new THREE.DataTexture(d, n, n, f, t); x.minFilter = x.magFilter = THREE.LinearFilter; x.needsUpdate = true; return x; };
  U.uHeight.value = tex(hh, N, THREE.RedFormat, THREE.HalfFloatType);
  const md = new Uint8Array(MN * MN * 4), cn = 512, cd = new Uint8Array(cn * cn * 4), col = C(0), c2 = C(0);
  for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) {
    const x = ((i + .5) / MN - .5) * W, z = ((j + .5) / MN - .5) * W, k = (j * MN + i) * 4;
    let b = 0; for (const q of bare) if (q[2]) b = Math.max(b, smooth(q[2] * 1.15, q[2] * .85, Math.hypot(x - q[0], z - q[1])));
    const chess = smooth(33, 27, Math.hypot(x + 112, z + 10) + (noise(x * .2, z * .2) - .5) * 8), croq = smooth(30, 28, Math.max(Math.abs(x) * 1.15, Math.abs(z + 86) * 1.0));
    md[k] = clamp(mask[j * MN + i] / 6) * 255; md[k + 1] = b * 255; md[k + 2] = chess * 255; md[k + 3] = croq * 255;
  }
  for (let j = 0; j < cn; j++) for (let i = 0; i < cn; i++) {
    const x = ((i + .5) / cn - .5) * W, z = ((j + .5) / cn - .5) * W, k = (j * cn + i) * 4, n = fbm(x * .03, z * .03);
    col.set(0x5c9646).lerp(c2.set(0x9ab54e), clamp(n * 1.6 - .35));
    for (const id in ZONES) { const q = ZONES[id]; col.lerp(c2.set(q.ground), smooth(q.r * 1.9, q.r * .7, Math.hypot(x - q.x, z - q.z) + (n - .5) * 14) * .9); }
    const h = height(x, z); col.lerp(c2.set(0xe8d3a2), smooth(1.15, .55, h) * .95); col.lerp(c2.set(0x5d7f86), smooth(-.2, -2, h) * .8);
    col.lerp(c2.set(0x5b7a78), smooth(12, 34, h) * .7);
    col.convertLinearToSRGB(); cd[k] = col.r * 255; cd[k + 1] = col.g * 255; cd[k + 2] = col.b * 255; cd[k + 3] = smooth(.75, 1.2, h) * (1 - zoneW('beach', x, z, 1.35)) * 255;
  }
  U.uMask.value = tex(md, MN, THREE.RGBAFormat, THREE.UnsignedByteType);
  U.uCol.value = tex(cd, cn, THREE.RGBAFormat, THREE.UnsignedByteType);

  const g = new THREE.PlaneGeometry(W, W, N - 1, N - 1).rotateX(-Math.PI / 2), pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) pa.setY(i, H[i]); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMask: U.uMask, uCol: U.uCol, uTime: U.uTime });
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=position;');
    s.fragmentShader = `varying vec3 vW; uniform sampler2D uMask,uCol; uniform float uTime;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      vec2 vor(vec2 p){vec2 b=floor(p),f=fract(p);float a=8.,c=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=vec2(h2(b+g),h2(b+g+37.))*.7+.15;float d=length(g+o-f);if(d<a){c=a;a=d;}else if(d<c)c=d;}return vec2(a,c-a);}
      ` + s.fragmentShader.replace('#include <color_fragment>', `
      vec2 uvw=vW.xz/${W.toFixed(1)}+.5; vec4 mk=texture2D(uMask,uvw); vec3 gc=pow(texture2D(uCol,uvw).rgb,vec3(2.2));
      float n1=vn(vW.xz*.6),n2=vn(vW.xz*3.3),dist=length(vViewPosition),near=1.-smoothstep(20.,55.,dist);
      gc*=.82+.22*n1+.16*n2*near;
      // mown stripes on the croquet lawn
      float st=smoothstep(-.12,.12,sin(vW.x*1.05)); gc=mix(gc,mix(vec3(.10,.36,.07),vec3(.20,.50,.10),st)*(.92+.1*n2),mk.a);
      // the chessboard country
      vec2 q=(vW.xz-vec2(-112.,-10.))/5.; vec2 fq=abs(fract(q)-.5); float ck=mod(floor(q.x)+floor(q.y),2.);
      vec3 cb=mix(vec3(.90,.84,.88),vec3(.22,.12,.30),ck)*(.86+.2*n1); float grout=smoothstep(.485,.5,max(fq.x,fq.y)); cb*=1.-.5*grout*near;
      gc=mix(gc,cb,smoothstep(.35,.62,mk.b+(n2-.5)*.35));
      // cobbled paths
      float pd=mk.r*6.+(n1-.5)*1.1+(n2-.5)*.45; float pw=max(1.-smoothstep(1.25,1.7,pd),smoothstep(.4,.6,mk.g+(n2-.5)*.3));
      vec2 vv=vor(vW.xz*1.55); float stn=smoothstep(.05,.16,vv.y); vec3 pc=mix(gc*.35+vec3(.10,.07,.05),mix(vec3(.62,.52,.40),vec3(.74,.66,.55),h2(floor(vv.xx*9.)))*(.75+.35*n1),mix(.75,stn,near));
      float inkE=smoothstep(.0,.5,pw)*(1.-smoothstep(.5,1.,pw)); gc=mix(gc,pc,pw*(1.-smoothstep(.6,.9,mk.b)*.0)); gc*=1.-.35*inkE;
      diffuseColor.rgb=gc;`);
  };
  const t = new THREE.Mesh(g, m); t.receiveShadow = true; scene.add(t);
}

// ---------- grass and little flowers: patches that wrap round the player ----------
const FIELD = `
  vec2 wp = mod(aOff - uPlayer.xz + SZ*.5, SZ) - SZ*.5 + uPlayer.xz; vec2 guv = wp/${W.toFixed(1)}+.5;
  vec4 mk = texture2D(uMask,guv), gcol = texture2D(uCol,guv); float gh = texture2D(uHeight,guv*${((N - 1) / N).toFixed(6)}+${(.5 / N).toFixed(6)}).r;
  float edge = 1.-smoothstep(SZ*.34,SZ*.5,length(wp-uPlayer.xz));
  float keep = smoothstep(.27,.42,mk.r+(aR.x-.5)*.12)*(1.-smoothstep(.2,.5,mk.g))*(1.-smoothstep(.15,.5,mk.b))*gcol.a*edge*smoothstep(.5,1.7,length(wp-cameraPosition.xz)+max(cameraPosition.y-gh-1.6,0.));
  float gust = sin(wp.x*.18+uTime*1.3)*cos(wp.y*.15+uTime*.9)+.5*sin(uTime*2.6+wp.x*.7+wp.y*.4);
  vec2 aw = wp-uPlayer.xz; float al=length(aw); vec2 push = al<1.1 ? aw/max(al,.05)*(1.1-al)*.75 : vec2(0.);`;
function field(geo, count, size, seed, body, frag, side) {
  const r = rng(seed), g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal', 'color']) if (geo.attributes[k]) g.setAttribute(k, geo.attributes[k]);
  const o = new Float32Array(count * 2), q = new Float32Array(count * 4); for (let i = 0; i < count; i++) { o[i * 2] = r() * size; o[i * 2 + 1] = r() * size; for (let k = 0; k < 4; k++) q[i * 4 + k] = r(); }
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(o, 2)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(q, 4)); g.instanceCount = count;
  const m = new THREE.MeshLambertMaterial({ side });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMask: U.uMask, uCol: U.uCol, uHeight: U.uHeight, uPlayer: U.uPlayer, uTime: U.uTime, uNight: U.uNight });
    s.vertexShader = `attribute vec2 aOff; attribute vec4 aR; ${geo.attributes.color ? 'attribute vec3 color;' : ''} uniform sampler2D uMask,uCol,uHeight; uniform vec3 uPlayer; uniform float uTime,uNight; varying vec3 vGC; varying float vEm;\n` +
      s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', FIELD.replaceAll('SZ', size.toFixed(1)) + body);
    s.fragmentShader = 'varying vec3 vGC; varying float vEm;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=vGC;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);')
      .replace('#include <opaque_fragment>', 'outgoingLight+=vGC*vEm;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'field' + seed;
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; return mesh;
}
export function buildGrass(scene, dens = 1) {
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.36, .5, 0, .36, .5, 0, 0, 1, 0], 3)); b.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  scene.add(field(b, 52000 * dens | 0, 54, 11, `
    float hgt = (.24+.34*aR.y*aR.y)*keep*mix(1.,.3,mk.a); float a=aR.z*6.283; float y=position.y;
    vec2 dir=vec2(cos(a),sin(a)); vec2 lean=vec2(cos(a*3.),sin(a*3.))*.32+vec2(gust*.22,gust*.12)+push*2.2;
    vec3 transformed = vec3(wp.x,gh-.03,wp.y)+vec3(dir.x*position.x*.062,y*hgt,dir.y*position.x*.062)*(1.+0.*y); transformed.xz+=lean*y*y*hgt;
    vec3 base=pow(gcol.rgb,vec3(2.2)); vGC=base*mix(.5,1.35,y)*(.85+.3*aR.w)+vec3(.05,.05,.0)*y*max(gust,0.); vEm=0.;`, '', THREE.DoubleSide));
  // a five-petal flower with a stalk
  const p = [], c = [], ix = []; const push = (x, y, z, r, g, bb) => { p.push(x, y, z); c.push(r, g, bb); return p.length / 3 - 1; };
  let a0 = push(-.018, 0, 0, 0, 1, 0), a1 = push(.018, 0, 0, 0, 1, 0), a2 = push(0, 1, 0, 0, 1, 0); ix.push(a0, a1, a2);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, d = .5, o = push(0, 1, 0, .6, 0, 0), l = push(Math.cos(a - d) * .12, 1.03, Math.sin(a - d) * .12, 1, 0, 0), t = push(Math.cos(a) * .17, 1.0, Math.sin(a) * .17, 1, 0, 0), q = push(Math.cos(a + d) * .12, 1.03, Math.sin(a + d) * .12, 1, 0, 0); ix.push(o, l, t, o, t, q); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, b2 = (i + 1) / 5 * TAU; ix.push(push(0, 1.07, 0, 0, 0, 1), push(Math.cos(a) * .045, 1.04, Math.sin(a) * .045, 0, 0, 1), push(Math.cos(b2) * .045, 1.04, Math.sin(b2) * .045, 0, 0, 1)); }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); f.setIndex(ix);
  scene.add(field(f, 2600 * dens | 0, 54, 23, `
    float clump=step(.42,fract(sin(dot(floor(wp/3.),vec2(12.98,78.2)))*437.5)); float hgt=(.3+.3*aR.y)*keep*clump*(1.-mk.a); float sc=step(.02,hgt)*(.7+.6*aR.z)*step(uNight*1.28-.36,aR.z); hgt*=step(.001,sc);
    vec3 transformed=vec3(wp.x,gh,wp.y)+vec3(position.x*sc,position.y*hgt,position.z*sc); transformed.xz+=(vec2(gust*.1,gust*.06)+push)*position.y*position.y*hgt*1.4;
    vec3 pal = aR.w<.25?vec3(.95,.22,.25):aR.w<.45?vec3(1.,.72,.12):aR.w<.7?vec3(.95,.93,1.):aR.w<.85?vec3(.55,.35,.95):vec3(1.,.45,.7);
    vGC = color.g>.5?vec3(.12,.3,.08):color.b>.5?vec3(1.,.75,.1):pal*color.r; vEm=uNight*(1.-color.g)*.9;`, '', THREE.DoubleSide));
}

// ---------- water: one sheet; the ground dips below it for the sea, the pool and the brook ----------
export function buildWater(scene) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime, uHeight: U.uHeight, uSky: { value: C(0xffffff) }, uSunC: { value: C(0xffffff) }, uSunD: { value: V(0, 1, 0) }, uPl: U.uPlayer },
    vertexShader: `varying vec3 vW; uniform float uTime; #include <fog_pars_vertex>
      void main(){ vec3 p=position; vW=(modelMatrix*vec4(p,1.)).xyz; float far=smoothstep(118.,150.,vW.x); vW.y+=(sin(vW.x*.22+uTime*.9)*.22+sin(vW.z*.17-uTime*.7+vW.x*.1)*.2)*far; vec4 mvPosition=viewMatrix*vec4(vW,1.); gl_Position=projectionMatrix*mvPosition; #include <fog_vertex>
      }`.replace(/; #include/g, ';\n#include'),
    fragmentShader: `varying vec3 vW; uniform float uTime; uniform sampler2D uHeight; uniform vec3 uSky,uSunC,uSunD,uPl;
      #include <fog_pars_fragment>
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 uv=clamp(vW.xz/${W.toFixed(1)}+.5,0.,1.); float gh=texture2D(uHeight,uv).r; float d=vW.y-gh; float far=step(208.,abs(vW.x)); d=mix(d,7.,far);
        vec2 p=vW.xz; float n=vn(p*.5+uTime*.25)+.5*vn(p*1.3-uTime*.3); float e=.05; vec3 nn=normalize(vec3((vn((p+vec2(e,0))*1.1+uTime*.4)-vn((p-vec2(e,0))*1.1+uTime*.4))*2.2,1.,(vn((p+vec2(0,e))*1.1+uTime*.4)-vn((p-vec2(0,e))*1.1+uTime*.4))*2.2));
        vec3 v=normalize(cameraPosition-vW); float fr=pow(1.-max(dot(v,nn),0.),3.);
        vec3 c=mix(vec3(.20,.62,.62),vec3(.05,.22,.36),smoothstep(.1,4.,d)); c=mix(c,uSky,fr*.75+.12);
        float w=d+sin(uTime*.8+p.y*.05)*.16; float foam=(1.-smoothstep(.0,.16,w-.06*n)) + smoothstep(.05,.0,abs(w-.42-.1*sin(uTime*.7+n))-.02*n)*.55 + smoothstep(1.27,1.36,n)*.5*smoothstep(1.,3.,d);
        float pr=length(p-uPl.xz); foam+=smoothstep(.06,.0,abs(fract(pr*1.2-uTime*1.4)-.5)-.02)*smoothstep(1.8,.4,pr)*.5*step(uPl.y,.1);
        c=mix(c,vec3(1.,.98,.95),clamp(foam,0.,1.)*.85); float sp=pow(max(dot(reflect(-normalize(uSunD),nn),v),0.),90.); c+=uSunC*step(.35,sp)*.7;
        gl_FragColor=vec4(c,smoothstep(-.02,.1,d)*mix(.72,.95,smoothstep(0.,2.5,d)));
        #include <fog_fragment>
      }`
  });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(1000, 800, 160, 120).rotateX(-Math.PI / 2), m); w.position.set(220, 0, 0); w.renderOrder = 2; scene.add(w); return m;
}

// ---------- sky with curling clouds, stars and a grinning moon ----------
export function buildSky(scene) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { uTime: U.uTime, uTop: { value: C(0) }, uMid: { value: C(0) }, uHor: { value: C(0) }, uSunC: { value: C(0) }, uSunD: { value: V(0, 1, 0) }, uNight: U.uNight },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uTop,uMid,uHor,uSunC,uSunD; uniform float uTime,uNight;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c=mix(uHor,uMid,smoothstep(-.02,.22,y)); c=mix(c,uTop,smoothstep(.15,.75,y));
        float s=max(dot(d,normalize(uSunD)),0.); c+=uSunC*(pow(s,8.)*.22+pow(s,60.)*.25)*(1.-uNight*.8); c=mix(c,vec3(1.6,1.45,1.15),smoothstep(.9975,.998,s)*(1.-smoothstep(.2,.5,uNight)));
        // stars
        vec2 sp=d.xz/(abs(d.y)+.35)*42.; vec2 si=floor(sp),sf=fract(sp)-.5; float sr=h2(si); float tw=.6+.4*sin(uTime*2.+sr*60.); c+=vec3(1.,.95,.85)*smoothstep(.09,.0,length(sf-(vec2(h2(si+3.),h2(si+7.))-.5)*.6))*step(.86,sr)*tw*uNight*smoothstep(.03,.25,y)*1.4;
        // clouds in ribbons, warped into curls
        vec2 q=d.xz/(y+.16)*.85+uTime*.006; float w=fb(q*1.2); vec2 cu=vec2(sin(w*9.+q.y*2.),cos(w*9.+q.x*2.))*.22; float cl=fb(q*1.5+cu+w*.7);
        float body=smoothstep(.50,.60,cl)*smoothstep(.02,.2,y); float lineC=smoothstep(.018,.0,abs(cl-.525))*smoothstep(.05,.2,y)+.7*smoothstep(.012,.0,abs(cl-.60))*smoothstep(.05,.2,y);
        vec3 cc=mix(mix(uHor,vec3(1.),.45),mix(uMid,uTop,.35),smoothstep(.56,.78,cl)); c=mix(c,cc,body*mix(.8,.35,uNight)); c=mix(c,uTop*.55+uMid*.1,lineC*.30);
        // the moon is a grin
        vec3 M=normalize(vec3(-.40,.86,-.72)),X=normalize(cross(vec3(0,1,0),M)),Y=cross(M,X); vec2 g=vec2(dot(d,X),dot(d,Y))/.15; float fnt=step(0.,dot(d,M));
        float o1=length(g*vec2(1.,1.)-vec2(0.,.0)),o2=length(g*vec2(1.,1.)-vec2(0.,.62)); float cr=smoothstep(1.,.97,o1)*smoothstep(1.06,1.09,o2); float teeth=smoothstep(.0,.03,abs(fract(g.x*4.5)-.5)-.04);
        float mn=smoothstep(.25,.8,uNight)*fnt; c=mix(c,vec3(1.12,1.2,.95)*mix(.2,1.,teeth),cr*mn); c+=vec3(.35,.5,.35)*exp(-abs(length(g-vec2(0.,-.3)))*1.3)*mn*.6;
        gl_FragColor=vec4(c,1.); }`
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), m); s.frustumCulled = false; s.renderOrder = -10; scene.add(s); return m;
}
