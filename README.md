# AirStrings

The fun part is deciding where the strings go. Put a few close together so one swipe plays a chord, or stretch a single string across the whole screen and let it ring.

## Try it

Click **Start camera** and allow video. Hold your hand up, pinch your thumb and index finger together, then move and release. You’ll see the note change as you stretch the string. Sweep a fingertip across it to play.

For a two-handed stretch, pinch with both hands and pull them apart. If you lose track of a hand, open your fingers and try again in even light.

You can also play without a camera. Drag to draw, click to pluck, or run the pointer across several strings. On the starting layout, keys **1–4** play the left side and **5–8** play the right.

| Left | Right |
| --- | --- |
| 1 · E6 | 5 · E5 |
| 2 · D♯6 | 6 · D♯5 |
| 3 · C♯6 | 7 · C♯5 |
| 4 · A5 | 8 · G♯5 |

Turn up **Echo** for longer repeats. **Clear** gives you an empty space to draw in, and **Reset layout** brings the eight strings back. Changing the tuning only affects strings you draw next.

## Under the hood

MediaPipe tracks your hands in the browser. The camera stays off until you start it, and AirStrings doesn’t upload your video or request microphone access. The hand tracker downloads from jsDelivr and Google Storage.

The strings are drawn on a canvas. Web Audio plays nine individual plucks sampled from the reference clip and synthesizes the other pitches. Space Grotesk and Playfair Display are included with their font licenses.

## Run locally

From this folder, run `python -m http.server 8000 --bind 127.0.0.1` and open [localhost:8000](http://localhost:8000) in Edge or Chrome. Run `node test.mjs` to check the tuning, pinch gestures and simulated hand movements.
