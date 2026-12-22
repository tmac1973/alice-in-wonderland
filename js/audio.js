// Sound: streamed themes that crossfade by region, ambience beds, positional effects and nonsense voices.
import { clamp, damp } from './core.js';
const AMB = { meadow: 'amb_meadow', house: 'amb_meadow', pool: 'amb_meadow', cross: 'amb_meadow', mushroom: 'amb_cave', tea: 'amb_crowd', duchess: 'amb_meadow', beach: 'amb_sea', queen: 'amb_crowd', mirror: 'amb_cave', tulgey: 'amb_night' };
const MUS = { meadow: 'meadow', house: 'meadow', pool: 'meadow', cross: 'cross', mushroom: 'mushroom', tea: 'tea', duchess: 'cross', beach: 'beach', queen: 'queen', mirror: 'mirror', tulgey: 'tulgey' };
export function makeAudio() {
  let ac, master, mus, fx, man = null, vol = .8, muted = false; const bufs = {}, tracks = {}, last = {}; const ear = { x: 0, y: 0, z: 0, yaw: 0 };
  const A = { force: null, zone: 'meadow',
    async start() {
      if (ac) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : vol; const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .55; mus.connect(master); fx = ac.createGain(); fx.connect(master);
      try { man = await (await fetch('audio/manifest.json')).json(); } catch { return; }
      const load = async f => ac.decodeAudioData(await (await fetch('audio/' + f)).arrayBuffer());
      load('sfx.mp3').then(b => { const d = b.getChannelData(0), r = b.sampleRate; for (const k in man.sfx) bufs[k] = man.sfx[k].map(([at, len]) => { const c = ac.createBuffer(1, Math.ceil(len * r), r); c.copyToChannel(d.subarray(Math.floor(at * r), Math.floor(at * r) + c.length), 0); return c; }); }).catch(() => { });
      for (const k in man.beds) load(man.beds[k]).then(b => { bufs[k] = [b]; }).catch(() => { });
    },
    track(k, kind) { if (tracks[k]) return tracks[k]; const g = ac.createGain(); g.gain.value = 0; g.connect(kind === 'amb' ? fx : mus); const T = tracks[k] = { g, v: 0, kind, el: null }; if (kind === 'mus') { const el = new Audio('audio/' + man.music[k]); el.loop = true; el.preload = 'auto'; el.crossOrigin = 'anonymous'; ac.createMediaElementSource(el).connect(g); T.el = el; } return T; },
    update(dt) {
      if (!ac || !man) return; const m = A.force || MUS[A.zone], a = AMB[A.zone]; if (man.music[m]) A.track(m, 'mus'); if (bufs[a]?.length && !tracks[a]) { const T = A.track(a, 'amb'), loop = () => { const b = bufs[a][Math.random() * bufs[a].length | 0], s = ac.createBufferSource(), g = ac.createGain(), n = ac.currentTime; s.buffer = b; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(1, n + 2.5); g.gain.setValueAtTime(1, n + b.duration - 2.5); g.gain.linearRampToValueAtTime(0, n + b.duration); s.connect(g); g.connect(T.g); s.start(); setTimeout(loop, (b.duration - 2.5) * 1000); }; loop(); }
      for (const k in tracks) { const T = tracks[k], w = k === m || k === a ? (T.kind === 'amb' ? .3 : 1) : 0; T.v = damp(T.v, w, w ? .9 : 1.3, dt); T.g.gain.value = T.v < .004 ? 0 : T.v; if (T.el) { if (w && T.el.paused && !document.hidden) T.el.play().catch(() => { }); else if (!w && T.v < .004 && !T.el.paused) T.el.pause(); } }
    },
    sfx(n, p, v = 1, rate = 0) { const b = bufs[n]; if (!ac || !b?.length) return; let i = Math.random() * b.length | 0; if (b.length > 1 && i === last[n]) i = (i + 1) % b.length; last[n] = i; const s = ac.createBufferSource(), g = ac.createGain(), pan = ac.createStereoPanner(); s.buffer = b[i]; s.playbackRate.value = (rate || 1) * (.94 + Math.random() * .12); let k = v, q = 0; if (p) { const dx = p.x - ear.x, dz = p.z - ear.z, d = Math.hypot(dx, dz, p.y - ear.y); k = v / (1 + Math.pow(d / 7, 1.7)); q = clamp((dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / Math.max(d, 4), -1, 1) * .7; } if (k < .012) return; g.gain.value = Math.min(k, 1.3); pan.pan.value = q; s.connect(g); g.connect(pan); pan.connect(fx); s.start(); },
    voice(text, pitch = 1) { // a little mumbled tune, one note to a syllable
      if (!ac) return; const n = Math.min(26, Math.ceil(text.length / 4)), t0 = ac.currentTime + .02, f0 = 190 * pitch; for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), t = t0 + i * .082 + Math.random() * .015, c = text.charCodeAt(i * 4 % text.length); o.type = 'triangle'; o.frequency.setValueAtTime(f0 * (1 + (c % 7) * .06 - i / n * .12), t); o.frequency.linearRampToValueAtTime(f0 * (.95 + (c % 5) * .06), t + .07); f.type = 'bandpass'; f.frequency.value = 500 + (c % 9) * 170; f.Q.value = 2.2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .078); o.connect(f); f.connect(g); g.connect(fx); o.start(t); o.stop(t + .09); } },
    listen(x, y, z, yaw) { ear.x = x; ear.y = y; ear.z = z; ear.yaw = yaw; }, mute() { muted = !muted; if (master) master.gain.value = muted ? 0 : vol; return muted; }, hide(h) { if (ac) h ? ac.suspend() : ac.resume(); }
  }; return A;
}
