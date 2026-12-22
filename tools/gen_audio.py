#!/usr/bin/env python3
"""Make the music and sound effects with the generation server.
Raw takes go to the folder given as argv[1]; re-running skips the ones already there."""
import json, os, sys, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
BASE = os.environ.get('AUDIO_API', 'http://localhost:3000'); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
INST = ', instrumental, no vocals, storybook film score, high quality recording'
MUSIC = {
 'meadow': ('Whimsical pastoral waltz, solo flute and clarinet melody over pizzicato strings, harp and celesta, sunny English riverbank, curious and light-hearted', 96, 'G major', '3', 80),
 'cross': ('Dreamy mysterious jazz-tinged waltz, purring bass clarinet, vibraphone, soft upright bass, music box, sly and mischievous, twilight', 84, 'D minor', '3', 80),
 'mushroom': ('Psychedelic slow ambient, sitar and tanpura drone, bansuri flute, bubbling marimba, glassy pads, smoky hypnotic, glowing mushrooms', 68, 'E minor', '4', 80),
 'tea': ('Manic comedic circus waltz, honky-tonk piano, bassoon, accordion, tuba, clinking percussion, xylophone runs, tipsy and absurd tea party', 138, 'C major', '3', 80),
 'beach': ('Melancholy sea shanty turned into a graceful quadrille, concertina, fiddle, acoustic guitar, gentle brushed percussion, wistful seaside', 92, 'A minor', '4', 80),
 'queen': ('Pompous baroque royal march, bright trumpets, harpsichord, snare drum, timpani, strutting strings, imperious and comic', 112, 'Bb major', '4', 80),
 'mirror': ('Enchanted mirror world, celesta and glass harmonica, reversed piano, harp arpeggios, high strings, clockwork ticking, elegant and strange', 76, 'F# minor', '4', 80),
 'tulgey': ('Dark haunted forest ambience score, low cellos, contrabass clarinet, distant choir hum, creaking bowed metal, detuned music box, ominous suspense', 56, 'C minor', '4', 80),
 'jabber': ('Epic frightening monster battle music, pounding taiko drums, brass stabs, frantic low strings ostinato, dissonant choir, relentless', 148, 'C minor', '4', 70),
 'fall': ('Swirling magical descent, spiralling harp glissandos, tumbling celesta, wind chimes, swelling strings, floating slowly down a tunnel, wonder', 90, 'E major', '3', 40),
}
S, M = 'stable-audio', 'moss-soundeffect-v2'
SFX = {  # name: (model, prompt, seconds, takes)
 'amb_meadow': (S, 'Peaceful countryside meadow ambience, songbirds chirping, light breeze through grass, bees, a small stream', 24, 2),
 'amb_night': (S, 'Creepy dark forest at night ambience, owls, wind moaning through dead trees, creaking wood, distant strange animal calls', 24, 2),
 'amb_sea': (S, 'Gentle ocean waves rolling on a sandy beach with distant seagulls, ambience', 24, 2),
 'amb_cave': (S, 'Magical glowing cave ambience, slow water drips with echo, soft shimmering chimes, crickets', 24, 2),
 'amb_crowd': (S, 'Small outdoor garden party murmuring crowd, light laughter, teacups and spoons clinking', 20, 2),
 'roar': (M, 'A gigantic dragon monster roars furiously, deep guttural bellow with screeching overtones, echoing in a forest', 4, 3),
 'burble': (M, 'A huge monster breathing and burbling low in its throat, wet guttural growl', 4, 3),
 'flap': (S, 'One heavy flap of enormous leathery dragon wings, deep whoosh', 1.2, 3),
 'fall_beast': (M, 'A giant beast collapses to the ground with a dying groan and a heavy earth-shaking thud', 4, 3),
 'step': (S, 'Single soft footstep on grass, close, dry', .5, 4), 'stepstone': (S, 'Single light shoe footstep on cobblestone, close, dry', .5, 4),
 'jump': (S, 'Quick light cloth whoosh of a small jump', .6, 3), 'land': (S, 'Soft thump landing on grass with fabric rustle', .6, 3),
 'splash': (S, 'Small splash of a foot stepping into shallow water', .8, 3), 'glide': (S, 'Cloth parachute fluttering in the wind', 4, 2),
 'gulp': (S, 'Cartoon gulp drinking from a small glass bottle', 1.2, 3), 'munch': (S, 'Biting and chewing a crunchy cake, close', 1.5, 3),
 'shrink': (S, 'Magical shrinking sound, descending sparkling glissando, cartoon', 2, 3), 'grow': (S, 'Magical growing sound, rising sparkling glissando with stretching, cartoon', 2, 3),
 'discover': (S, 'Short magical discovery chime, bright celesta and harp flourish', 2.2, 4), 'page': (S, 'Turning one page of an old thick paper book', .9, 3),
 'cat': (S, 'Magical shimmering appearance, airy reverse chime, mysterious', 2, 3), 'purr': (M, 'A large cat purring loudly and contentedly, close up', 5, 2),
 'smash': (S, 'A ceramic plate smashing on a stone floor', 1.4, 4), 'sneeze': (M, 'A person sneezes loudly, achoo', 1.6, 3), 'oink': (M, 'A baby piglet squeals and grunts', 2, 3),
 'clink': (S, 'A single teacup placed on a saucer, porcelain clink', .8, 4), 'watch': (S, 'Pocket watch ticking quickly, close', 3, 2),
 'hop': (S, 'Quick light animal running steps on a dirt path', 2, 3), 'mallet': (S, 'Wooden croquet mallet hits a wooden ball', .6, 3),
 'march': (S, 'Small troop of soldiers marching in step on grass, light armour', 4, 2), 'fanfare': (S, 'Short royal trumpet fanfare, three heralds', 3, 4),
 'gavel': (M, 'An angry queen stamps her foot and thumps a wooden sceptre on the floor twice', 1.5, 3),
 'sword': (S, 'Magic sword drawn from stone, long ringing metallic shing', 2.2, 4), 'slash': (S, 'Fast sword swing whoosh', .6, 4), 'hit': (S, 'Sword blade striking a huge scaly monster, heavy impact', .9, 4),
 'screech': (M, 'A gryphon eagle screech, large bird of prey cry', 2, 3), 'rocket': (S, 'Cartoon chimney pop and rocket whistle going up into the sky', 2.2, 3), 'hookah': (S, 'Water pipe bubbling gently', 3, 2),
 'mirror': (S, 'Walking through a magical mirror, glassy liquid shimmer whoosh', 2.2, 3), 'victory': (S, 'Triumphant short orchestral victory flourish with cymbal and bells', 4, 4), 'neigh': (M, 'A horse neighs and snorts', 2, 2), 'croak': (M, 'One deep frog croak', 1, 3), 'crab': (S, 'Oyster shells clacking and tapping rhythmically like castanets', 2.5, 2),
}
def req(m, p, b=None):
    r = urllib.request.Request(BASE + p, method=m, data=json.dumps(b).encode() if b else None, headers={'Content-Type': 'application/json'}); return urllib.request.urlopen(r, timeout=120)
def job(path, body, save):
    while True:
        try: j = json.load(req('POST', path, body)); break
        except urllib.error.HTTPError as e:
            if e.code != 429: raise RuntimeError(e.read().decode()[:400])
            time.sleep(30)
    while j['status'] not in ('succeeded', 'failed', 'cancelled'): time.sleep(2); j = json.load(req('GET', f"{path}/{j['id']}"))
    if j['status'] != 'succeeded': raise RuntimeError(json.dumps(j)[:500])
    save(j)
def get(p, f): open(f, 'wb').write(req('GET', p).read())
def music(k):
    f = f'{OUT}/m_{k}.mp3'
    if os.path.exists(f): return
    c, bpm, key, ts, d = MUSIC[k]; job('/v1/music/jobs', dict(model='acemusic-v1-flash', caption=c + INST, lyrics='[instrumental]', bpm=bpm, keyscale=key, timesignature=ts, duration=d, seed=7, output_format='mp3'), lambda j: get(f"/v1/music/jobs/{j['id']}/audio", f))
def sfx(k):
    mo, p, d, n = SFX[k]
    if os.path.exists(f'{OUT}/s_{k}_{n-1}.wav'): return
    b = dict(model=mo, prompt=p, duration=d, takes=n, seed=40)
    if mo == M: b['negative_prompt'] = 'music, speech, low quality, hiss'
    job('/v1/sound/jobs', b, lambda j: [get(f"/v1/sound/jobs/{j['id']}/takes/{i}/audio", f'{OUT}/s_{k}_{i}.wav') for i in range(n)])
def run(a):
    f, k = a
    try: f(k); print('ok', k, flush=True)
    except Exception as e: print('FAIL', k, e, flush=True)
with ThreadPoolExecutor(6) as ex: list(ex.map(run, [(music, k) for k in MUSIC][:3] + [(sfx, k) for k in SFX] + [(music, k) for k in MUSIC][3:]))
