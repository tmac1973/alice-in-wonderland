// Trees, giant mushrooms, ferns, rocks and the small flying things.
import * as THREE from 'three';
import { U, V, TAU, rng, lerp, clamp, noise, Bag, inkMat, lineMat, sph, half, cyl, cone, tor, lathe, tube, extr, heartS, leafS, smooth } from './core.js';
import { height, pathDist, ZONES, zoneW, bare } from './world.js';

export const spiral = (x, y, z, R, turns, dir = 1, n = 16, ry = 0) => { const a = []; for (let i = 0; i <= n; i++) { const t = i / n, r = R * (1 - t * .85), k = Math.PI + dir * t * turns * TAU; const px = R * dir + Math.cos(k) * r * dir, py = Math.sin(k) * r * -1 * dir; a.push(V(x + px * Math.cos(ry), y + py, z + px * Math.sin(ry))); } return a; };

function oak(b, seed, bark, l1, l2) {
  const r = rng(seed), k = (r() - .5) * 1.4; b.add(tube([[0, -.4, 0], [.25 * k, 1.2, .1], [-.25 * k, 2.6, -.1], [.1, 4.1, 0]], [.5, .3, .24, .16], 10, 9), bark, 0, 0, 0, { top: 0x8a6a58 });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r(); b.add(tube([[0, .35, 0], [Math.cos(a) * .5, .1, Math.sin(a) * .5], [Math.cos(a) * 1, -.25, Math.sin(a) * 1]], [.2, .13, .04], 5, 6), bark); }
  b.add(tube([[-.2 * k, 2.4, 0], [.9, 3.2, .2], [1.3, 3.9, .1]], [.13, .1, .05], 6, 6), bark); b.add(tube([[0, 2.8, 0], [-.8, 3.3, -.3], [-1.2, 3.9, -.2]], [.12, .09, .05], 6, 6), bark);
  const blobs = [[0, 5.1, 0, 1.55], [1.35, 4.4, .3, 1.05], [-1.3, 4.4, -.2, 1.1], [.2, 4.3, 1.15, 1], [-.1, 4.4, -1.2, 1.05], [.4, 6.2, .1, .95]];
  for (const q of blobs) b.add(sph(q[3], 13, 9), l1, q[0], q[1], q[2], { top: l2, sy: .84, ry: r() * 6 });
  b.add(tube(spiral(-.9, 5.4, 1.35, .42, 1.6, 1, 14), .05, 14, 5), l2); b.add(tube(spiral(1.5, 4.6, 1.2, .32, 1.5, -1, 14), .045, 12, 5), l2); b.add(tube(spiral(.4, 5.1, -1.55, .4, 1.5, 1, 14), .05, 12, 5), l2);
}
function poplar(b, seed, c1, c2) { b.add(tube([[0, -.3, 0], [.08, 1, 0], [0, 2, 0]], [.26, .17, .15], 6, 8), 0x6b4a44); for (let i = 0; i < 6; i++) b.add(sph(1.15 - i * .155, 12, 8), c1, Math.sin(i * 1.7) * .14, 2 + i * 1.02, Math.cos(i * 1.7) * .14, { top: c2, sy: .86 }); b.add(tube(spiral(0, 7.75, 0, .28, 1.4, 1, 12), .06, 12, 5), c2); }
export function shroom(b, h, R, c1, c2, spot, glow = 0, bend = .2) {
  b.add(tube([[0, -.3, 0], [bend * .5, h * .4, 0], [bend, h * .8, 0], [bend, h, 0]], [R * .2, R * .13, R * .11, R * .15], 9, 11), 0xe8d9c4, 0, 0, 0, { top: 0xfff2dc });
  b.add(lathe([[R * .1, h * .72], [R * .24, h * .735], [R * .2, h * .77], [R * .1, h * .78]], 16), 0xf5e6cf, bend, 0, 0);
  b.add(lathe([[0, 0], [R * .5, -.02 * R], [R * .98, -.13 * R], [R * 1.02, -.06 * R], [R * .93, .17 * R], [R * .66, .4 * R], [R * .32, .53 * R], [0, .57 * R]], 26), c1, bend, h, 0, { top: c2 });
  b.add(lathe([[R * .12, -.03 * R], [R * .5, -.045 * R], [R * .97, -.14 * R]], 26, true), glow ? 0x9ff5e2 : 0xf2dcc0, bend, h - .015 * R, 0, { glow });
  const n = 11; for (let i = 0; i < n; i++) { const a = i * 2.4, q = .25 + .62 * (i / n), y = .57 * Math.sqrt(Math.max(0, 1 - Math.pow(q, 2.3))); b.add(sph(R * (.065 + .055 * ((i * 7) % 5) / 5), 9, 7), spot, bend + Math.cos(a) * q * R, h + y * R * .97, Math.sin(a) * q * R, { sy: .55, glow: glow ? .7 : 0 }); }
}
function dead(b, seed) {
  const r = rng(seed), bk = 0x2c2a33, tp = 0x4a4a55; b.add(tube([[0, -.5, 0], [.5, 1.6, .1], [-.3, 3.6, .2], [.35, 5.6, -.1], [0, 7.4, 0]], [.75, .42, .34, .25, .1], 16, 9), bk, 0, 0, 0, { top: tp });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r() * .5; b.add(tube([[0, .6, 0], [Math.cos(a) * .8, .25, Math.sin(a) * .8], [Math.cos(a) * 1.8, -.3, Math.sin(a) * 1.8]], [.3, .2, .05], 6, 6), bk); }
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + r(), y = 3 + i * .62, L = 2.6 - i * .2, c = Math.cos(a), s = Math.sin(a); b.add(tube([[0, y, 0], [c * L * .5, y + .5, s * L * .5], [c * L, y + .3 + r() * .8, s * L], [c * L * 1.25, y + 1.1, s * L * 1.25], [c * L * 1.05, y + 1.5, s * L * 1.05], [c * L * .9, y + 1.15, s * L * .9]], [.17, .11, .07, .045, .035, .02], 14, 6), bk, 0, 0, 0, { top: tp }); }
}
function fern(b, c1, c2) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, h = 1 + (i % 3) * .45; const p = [[0, 0, 0], [.18, h * .5, 0], [.32, h, 0]].map(q => V(...q)); const s = spiral(.32, h, 0, .17 + (i % 3) * .05, 1.5, 1, 11); b.add(tube([...p, ...s.slice(1)], [.05, .04, .035, .02], 20, 5), c1, 0, 0, 0, { ry: a, top: c2 }); } }
function rock(b, seed) { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .75 + noise(p.getX(i) * 1.3 + seed * 9, p.getY(i) * 1.3 + p.getZ(i)) * .55; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .72, p.getZ(i) * k); } g.computeVertexNormals(); b.add(g, 0x8b8794, 0, .15, 0, { top: 0xbdb4b4 }); }
function heartTree(b) { b.add(cyl(.13, .2, 1.4), 0x7a5444, 0, .6, 0); b.add(cyl(.55, .62, .5, 12), 0xb5573b, 0, .2, 0); b.add(extr(heartS(1.15), .7, .22, 10), 0x2f7d3a, 0, 2.35, 0, { top: 0x5fb04a }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.sin(a) ** 3 * .9, y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17 * .85; for (const s of [-1, 1]) b.add(sph(.13, 8, 6), 0xd81f3a, x * .85, 2.38 + y, s * .6); } }
function tulip(b, c1, c2) { b.add(tube([[0, 0, 0], [.1, 1, 0], [0, 2.1, .1]], [.09, .06, .06], 8, 6), 0x4c8a3c); for (let i = 0; i < 6; i++) b.add(extr(leafS(1, .42), .05, .03, 5), c1, 0, 2.05, .1, { ry: i / 6 * TAU, rx: .28 + (i % 2) * .15, order: 'YXZ', top: c2 }); for (const s of [0, 2.2]) b.add(extr(leafS(1.3, .3), .03, .02, 5), 0x4c8a3c, 0, .05, 0, { ry: s, rx: .55, order: 'YXZ', top: 0x86b84e }); b.add(sph(.16), 0xffd34d, 0, 2.25, .1); }

export function buildFlora(ctx) {
  const { scene, collide } = ctx, r = rng(77), K = {};
  const kind = (n, f, sway, hatch, col) => { const b = new Bag(); f(b); K[n] = { g: b.geometry(), mat: inkMat({ sway, hatch }), line: lineMat({ sway }), list: [], col }; };
  kind('oakA', b => oak(b, 1, 0x5c4038, 0x3f7a3a, 0x9cc24c), .008, 5, .5); kind('oakB', b => oak(b, 5, 0x5a3f42, 0x2f6e52, 0x74b86a), .008, 5, .5);
  kind('oakP', b => oak(b, 9, 0x5b3d4a, 0xc2577a, 0xffb0b8), .008, 5, .5); kind('oakG', b => oak(b, 13, 0x6a4632, 0xc97a24, 0xffd65a), .008, 5, .5);
  kind('pop', b => poplar(b, 3, 0x2f7050, 0x8cc060), .006, 5, .5); kind('popV', b => poplar(b, 3, 0x5c4a96, 0xc79ae0), .006, 5, .5);
  kind('shR', b => shroom(b, 4.4, 2.3, 0xb52a3e, 0xff6a50, 0xfff3dc, .9), .003, 7, .45); kind('shV', b => shroom(b, 6.2, 2.9, 0x4b3aa8, 0xa878ee, 0xbdf7ea, 1.3, -.5), .003, 6, .5);
  kind('shT', b => shroom(b, 2.6, 1.4, 0x1f8a90, 0x7fe6c8, 0xfff6c8, 1.3, .3), .004, 9, .3); kind('shS', b => { shroom(b, .55, .34, 0xd8562e, 0xffa85a, 0xfff0d0, .8, .06); const c = new Bag(); shroom(c, .34, .22, 0xd8562e, 0xffa85a, 0xfff0d0, .8, .03); for (let i = 0; i < c.p.length; i += 3) c.p[i] += .4; const o = b.p.length / 3; for (const k of ['p', 'n', 's', 'c', 'g']) for (const v of c[k]) b[k].push(v); for (const v of c.i) b.i.push(v + o); }, 0, 20, 0);
  kind('dead', b => dead(b, 4), .004, 6, .6); kind('dead2', b => dead(b, 21), .004, 6, .6);
  kind('fern', b => fern(b, 0x2f6b46, 0x8fc65a), .02, 14, 0); kind('fernD', b => fern(b, 0x28423f, 0x5a8f7a), .02, 14, 0); kind('rock', b => rock(b, 2), 0, 8, .8);
  kind('heart', heartTree, .003, 9, .6); kind('tulR', b => tulip(b, 0xc42a48, 0xff9aa0), .016, 12, .15); kind('tulY', b => tulip(b, 0xe08a20, 0xffe27a), .016, 12, .15); kind('tulV', b => tulip(b, 0x5a4ac0, 0xd0a8ff), .016, 12, .15);
  const put = (k, x, z, s, ry = r() * TAU, dy = 0) => { K[k].list.push([x, height(x, z) + dy, z, s, ry]); if (K[k].col) collide(x, z, K[k].col * s, 5 * s); };
  const used = []; const free = (x, z, d) => { for (const u of used) if ((u[0] - x) ** 2 + (u[1] - z) ** 2 < (u[2] + d) ** 2 * .3) return false; return true; };
  const pick = a => a[r() * a.length | 0], keepOut = ctx.keepOut || [];
  const clear = (x, z) => { for (const q of keepOut) if (Math.hypot(x - q[0], z - q[1]) < q[2]) return false; return true; };
  // woods
  for (let i = 0; i < 5200; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 200, x = Math.cos(a) * d, z = Math.sin(a) * d, h = height(x, z); if (h < .9 || pathDist(x, z) < 3.1) continue; if (!clear(x, z)) continue;
    let k, s = .75 + r() * .7, sp = 3.6, p = .3 + .5 * smooth(.42, .6, noise(x * .03 + 5, z * .03));
    let inZ = null; for (const id in ZONES) if (Math.hypot(x - ZONES[id].x, z - ZONES[id].z) < ZONES[id].r * .92) inZ = id;
    const wM = zoneW('mushroom', x, z, 1.9), wT = zoneW('tulgey', x, z, 1.9), wB = zoneW('tea', x, z, 2), wQ = zoneW('queen', x, z, 1.7), wL = zoneW('mirror', x, z, 1.8);
    if (inZ && inZ !== 'tulgey' && inZ !== 'mushroom') continue;
    if (wT > .15) { k = pick(['dead', 'dead2', 'dead']); s = .8 + r() * .75; sp = 3; p = .95; if (Math.hypot(x + 74, z + 96) < 17) continue; }
    else if (wM > .12) { k = pick(['shR', 'shV', 'shT', 'shT', 'shV']); s = .6 + r() * 1; sp = 3; p = .8; if (Math.hypot(x + 64, z - 38) < 8.5) continue; }
    else if (wB > .2) k = pick(['oakG', 'oakG', 'oakA']); else if (wQ > .15) k = pick(['oakP', 'oakP', 'pop']); else if (wL > .15) k = pick(['popV', 'popV', 'oakP']); else k = pick(['oakA', 'oakB', 'oakA', 'pop', 'oakB', 'oakP']);
    if (d > 150) { s *= 1.25; sp = 5; p = .7; } if (r() > p || !free(x, z, sp * s)) continue; used.push([x, z, sp * s]); put(k, x, z, s, undefined, -.1);
  }
  // undergrowth
  for (let i = 0; i < 1500; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 150, x = Math.cos(a) * d, z = Math.sin(a) * d, h = height(x, z), pd = pathDist(x, z); if (h < 1 || pd < 2) continue;
    if (Math.max(Math.abs(x) * 1.15, Math.abs(z + 86)) < 31 || Math.hypot(x + 112, z + 10) < 33) continue; if (bare.some(b => Math.hypot(x - b[0], z - b[1]) < b[2])) continue; if (!clear(x, z)) continue;
    const wM = zoneW('mushroom', x, z, 1.7), wT = zoneW('tulgey', x, z, 1.7), q = r();
    if (wT > .3) { if (Math.hypot(x + 74, z + 96) > 13) put(q < .6 ? 'fernD' : q < .8 ? 'rock' : 'shS', x, z, .5 + r() * .9); }
    else if (wM > .3) put(q < .5 ? 'shS' : q < .8 ? 'fern' : 'tulV', x, z, .6 + r() * .9);
    else if (q < .3) put('fern', x, z, .5 + r() * .6); else if (q < .4) put('rock', x, z, .3 + r() * .7, undefined, -.1); else if (q < .55) put('shS', x, z, .5 + r() * .7); else if (q < .68 && pd < 9) put(pick(['tulR', 'tulY', 'tulV']), x, z, .5 + r() * .6);
  }
  // clipped heart trees along the Queen's avenue
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) put('heart', s * 4.6, -50 - i * 6.3 - (i > 1 ? 1 : 0), 1, 0);
  ctx.put = put;
  const o = new THREE.Object3D();
  ctx.finishFlora = () => {
    for (const k in K) {
      const { g, mat, line, list } = K[k], cells = {}; for (const q of list) (cells[Math.floor(q[0] / 70) + '_' + Math.floor(q[2] / 70)] ??= []).push(q);
      for (const c in cells) { const L = cells[c], m = new THREE.InstancedMesh(g, mat, L.length), n = new THREE.InstancedMesh(g, line, L.length); L.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[4], 0); o.scale.setScalar(q[3]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); n.instanceMatrix = m.instanceMatrix; m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); n.boundingSphere = m.boundingSphere; scene.add(m, n); ctx.outlined.push([n, m.boundingSphere.center, m.boundingSphere.radius]); }
    }
  };
}

// ---------- particles that follow the player: fireflies, petals, pepper, spores ----------
export function buildAir(ctx) {
  const n = 420, r = rng(5), g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), q = new Float32Array(n * 4); for (let i = 0; i < n; i++) { p[i * 3] = r() * 50; p[i * 3 + 1] = r() * 9; p[i * 3 + 2] = r() * 50; for (let k = 0; k < 4; k++) q[i * 4 + k] = r(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(q, 4));
  const u = { uTime: U.uTime, uPlayer: U.uPlayer, uFly: { value: 0 }, uPet: { value: 0 }, uC: { value: new THREE.Color(0xffe08a) }, uPC: { value: new THREE.Color(0xffb7c8) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aR; uniform float uTime,uFly,uPet; uniform vec3 uPlayer; varying float vK; varying float vA; varying float vS;
    void main(){ vK=step(.5,aR.x); vec3 q=position; vec3 fl=vec3(sin(uTime*.5+aR.y*40.)*1.6,sin(uTime*.7+aR.z*30.)*.6,cos(uTime*.4+aR.w*50.)*1.6); vec3 fa=vec3(uTime*(.5+aR.y*.4)+sin(uTime+aR.z*9.)*.6,-uTime*(.35+.3*aR.w),uTime*.25); q+=mix(fl,fa,vK);
      q.xz=mod(q.xz-uPlayer.xz+25.,50.)-25.+uPlayer.xz; q.y=mod(q.y,9.)+uPlayer.y-.6; if(vK<.5) q.y=uPlayer.y+.3+mod(position.y,4.)*.8+fl.y;
      vec4 mv=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv; vS=uTime*2.*(aR.y-.5)+aR.z*6.; vA=mix(uFly*(.35+.65*pow(.5+.5*sin(uTime*(1.+aR.y*2.)+aR.z*40.),2.)),uPet*step(aR.w,.8),vK)*smoothstep(25.,17.,length(q.xz-uPlayer.xz));
      gl_PointSize=mix(95.,85.,vK)*(.6+.6*aR.y)/max(-mv.z,.6)*(innerHeightK); }`.replace('innerHeightK', '1.6'),
    fragmentShader: `uniform vec3 uC,uPC; varying float vK,vA,vS; void main(){ vec2 p=gl_PointCoord-.5; float a; vec3 c; if(vK<.5){ float d=length(p); a=smoothstep(.5,0.,d)*.35+smoothstep(.12,.04,d); c=uC*(1.+2.*smoothstep(.12,.0,d)); } else { float s=sin(vS),k=cos(vS); p=mat2(k,-s,s,k)*p; p.x*=1.7+.8*sin(vS*1.7); a=smoothstep(.3,.26,length(p)); c=uPC*(.8+.5*p.y); } if(a*vA<.01) discard; gl_FragColor=vec4(c,a*vA); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3; ctx.scene.add(pts); return u;
}

// ---------- bread-and-butterflies, rocking-horse-flies and birds ----------
export function buildFlyers(ctx) {
  const r = rng(91), list = [], mat = inkMat({ hatch: 30, side: THREE.DoubleSide });
  const pal = [[0xf6e7bd, 0xc98a3a], [0x6fb7ff, 0x2f4fb0], [0xffa1c0, 0xb03a70], [0xffd35a, 0xd05a20], [0xc0a0ff, 0x5a3aa8]];
  const wing = (c, s) => { const b = new Bag(); b.add(extr(leafS(.2, .12), .004, 0, 5), c[0], 0, 0, .02, { rx: -Math.PI / 2, rz: -s * 1.0, order: 'YXZ', ry: 0, top: c[1] }); b.add(extr(leafS(.15, .1), .004, 0, 5), c[0], 0, 0, -.02, { rx: -Math.PI / 2, rz: -s * 2.1, order: 'YXZ', top: c[1] }); return b.mesh({ mat, line: null, shadow: false }); };
  const homes = []; for (const k of ['meadow', 'house', 'pool', 'cross', 'mushroom', 'tea', 'queen', 'queen', 'mirror', 'duchess']) for (let i = 0; i < 5; i++) homes.push(ZONES[k]);
  homes.forEach((z, i) => {
    const g = new THREE.Group(), c = pal[i % 5], horse = i % 9 === 4, b = new Bag();
    if (horse) { b.add(sph(.05, 8, 6), 0xa0522d, 0, 0, 0, { sz: 1.7 }); b.add(cyl(.02, .03, .1, 6), 0xa0522d, 0, .06, .07, { rx: .5 }); b.add(sph(.03, 7, 6), 0xa0522d, 0, .11, .11, { sz: 1.6 }); for (const s of [-1, 1]) b.add(tor(.13, .008, 1.7, 8), 0xd8a040, s * .04, .04, 0, { ry: Math.PI / 2, rz: -2.4 }); }
    else { b.add(sph(.02, 7, 5), 0x3a2430, 0, 0, 0, { sz: 4 }); for (const s of [-1, 1]) b.add(cyl(.003, .003, .09, 4), 0x3a2430, s * .02, .03, .09, { rx: .8, rz: -s * .3 }); }
    g.add(b.mesh({ line: null, shadow: false })); const L = wing(c, 1), R = wing(c, -1); g.add(L, R); g.scale.setScalar(horse ? 1.6 : 1.1 + r() * .5); ctx.scene.add(g);
    const a = r() * TAU, d = r() * z.r; list.push({ g, L, R, x: z.x + Math.cos(a) * d, z: z.z + Math.sin(a) * d, s: r() * 99, k: .5 + r() * .5 });
  });
  // rooks wheeling overhead
  const birds = []; for (let i = 0; i < 14; i++) { const g = new THREE.Group(), b = new Bag(); b.add(sph(.16, 8, 6), 0x2a2433, 0, 0, 0, { sz: 2.6 }); g.add(b.mesh({ line: null, shadow: false })); const w = [1, -1].map(s => { const q = new Bag(); q.add(extr(leafS(1, .24), .01, 0, 5), 0x2a2433, 0, 0, 0, { rx: -Math.PI / 2, rz: -s * 1.45, order: 'YXZ' }); const m = q.mesh({ mat, line: null, shadow: false }); g.add(m); return m; }); ctx.scene.add(g); birds.push({ g, w, a: r() * TAU, R: 30 + r() * 70, h: 26 + r() * 16, k: .05 + r() * .04, s: r() * 9 }); }
  ctx.tick((t, dt, pl) => {
    for (const f of list) { const T = t * f.k + f.s, x = f.x + Math.sin(T * .7) * 3 + Math.sin(T * 1.9) * 1.1, z = f.z + Math.cos(T * .6) * 3 + Math.cos(T * 2.3) * .9; const near = Math.abs(x - pl.x) + Math.abs(z - pl.z) < 60; f.g.visible = near; if (!near) continue; const y = height(x, z) + 1 + Math.sin(T * 1.7) * .5 + Math.sin(t * 6 + f.s) * .05; f.g.rotation.y = Math.atan2(x - f.g.position.x, z - f.g.position.z); f.g.position.set(x, y, z); const w = Math.sin(t * 17 + f.s) * .95 + .25; f.L.rotation.z = w; f.R.rotation.z = -w; }
    for (const b of birds) { const a = b.a + t * b.k; b.g.position.set(Math.cos(a) * b.R + 10, b.h + Math.sin(t * .4 + b.s) * 2, Math.sin(a) * b.R - 20); b.g.rotation.set(0, -a, -.25); const f = Math.sin(t * 5 + b.s) * (Math.sin(t * .6 + b.s) > -.2 ? .5 : .06); b.w[0].rotation.z = f; b.w[1].rotation.z = -f; }
  });
}
