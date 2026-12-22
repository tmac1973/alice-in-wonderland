#!/usr/bin/env python3
"""Trim, level and encode the raw takes (argv[1]) into audio/, and write audio/manifest.json."""
import glob, json, os, re, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
RAW, OUT = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'audio'); os.makedirs(OUT, exist_ok=True)
def ff(*a): return subprocess.run(['ffmpeg', '-nostdin', '-y', '-hide_banner', '-threads', '1', *a], capture_output=True, text=True)
def stat(f): m = re.search(r'mean_volume: (\S+) dB', ff('-i', f, '-af', 'volumedetect', '-f', 'null', '-').stderr); d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout or 0); return d, float(m[1]) if m else -99
def one(f):  # one trimmed take, as a mono wav beside the raw file; ambience beds become files of their own
    n = os.path.basename(f)[2:-4]; k = n.rsplit('_', 1)[0]
    if k.startswith('amb_'):
        if n.endswith('_0'): ff('-i', f, '-af', 'loudnorm=I=-22:TP=-2', '-ar', '44100', '-ac', '2', '-b:a', '80k', f'{OUT}/{k}.mp3')
        return k, None, n, 'bed'
    o = f'{RAW}/t_{n}.wav'; r = ff('-i', f, '-af', 'silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.01,alimiter=limit=0.9', '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', o)
    if r.returncode: return k, None, n, r.stderr[-200:]
    d, v = stat(o); return k, o if d > .12 and v > -48 else None, n, f'{d:.2f}s {v:.0f}dB'
def song(f):
    n = os.path.basename(f)[2:-4]; o = f'{OUT}/music_{n}.mp3'
    if not os.path.exists(o) or os.path.getmtime(o) < os.path.getmtime(f): ff('-i', f, '-af', 'loudnorm=I=-18:TP=-1.5', '-ar', '44100', '-b:a', '112k', o)
    return n, f'music_{n}.mp3', stat(o)
with ThreadPoolExecutor(6) as ex: S = list(ex.map(one, sorted(glob.glob(RAW + '/s_*.wav')))); M = list(ex.map(song, sorted(glob.glob(RAW + '/m_*.mp3'))))
man = {'music': {n: f for n, f, _ in M}, 'beds': {k: k + '.mp3' for k in sorted({k for k, *_ in S if k.startswith('amb_')})}, 'sfx': {}}
at, GAP, tmp = 0, .15, RAW + '/sprite.wav'  # every effect goes into one file; the manifest holds [start, length]
with wave.open(tmp, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(44100)
    for k, f, n, note in S:
        print(('' if f or note == 'bed' else 'DROP ') + n, note, end=' | ')
        if not f: continue
        with wave.open(f) as q: c = q.getnframes(); w.writeframes(q.readframes(c))
        w.writeframes(bytes(2 * int(GAP * 44100))); man['sfx'].setdefault(k, []).append([round(at / 44100, 4), round(c / 44100, 4)]); at += c + int(GAP * 44100)
ff('-i', tmp, '-b:a', '80k', f'{OUT}/sfx.mp3'); json.dump(man, open(OUT + '/manifest.json', 'w')); print(); print(len(man['sfx']), 'effects,', len(man['music']), 'songs,', [m[2] for m in M])
