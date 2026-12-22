# Wonderland

A small Alice in Wonderland world to walk through, made with three.js. There is no build step.

**Play it: https://tmac1973.github.io/alice-in-wonderland/**

    python3 -m http.server 8000     # then open http://localhost:8000

`?zone=tulgey` skips the fall and starts in a region (meadow, house, pool, cross, mushroom, tea, duchess, beach, queen, mirror, tulgey).

| File | What it holds |
| --- | --- |
| `js/core.js` | ink-and-hatch materials, geometry helpers, the `Rig` builder |
| `js/world.js` | regions and their moods, paths, terrain, grass, water, sky |
| `js/nature.js` | trees, mushrooms, insects, birds, drifting particles |
| `js/places.js` | buildings and set pieces |
| `js/rigs.js` | character models |
| `js/cast.js` | where characters stand, how they behave, what they say |
| `js/audio.js` | music, ambience, effects |
| `js/main.js` | Alice, the camera, input, journal, main loop |
| `tools/gen_audio.py` | makes raw music and effects with the generation server |
| `tools/pack_audio.py` | trims and encodes them into `audio/` |

The audio scripts need `ffmpeg` and a llama-toolchest server; set its address in `AUDIO_API`.

    AUDIO_API=http://localhost:3000 python3 tools/gen_audio.py raw && python3 tools/pack_audio.py raw

Music by ACE Music. Sound effects powered by Stability AI, and MOSS. Words by Lewis Carroll.
