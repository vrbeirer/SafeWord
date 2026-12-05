"""Prepare the local sample-call footage and original score for Hyperframes."""

import json
from pathlib import Path
import shutil
import subprocess
import wave

import imageio_ffmpeg
import numpy as np


capture = Path('.qa/recording')
composition = Path('.qa/film')
composition.mkdir(parents=True, exist_ok=True)
shutil.copyfile('film/index.html', composition / 'index.html')
shutil.copyfile('node_modules/gsap/dist/gsap.min.js', composition / 'gsap.min.js')
shutil.copyfile('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', composition / 'manrope.woff2')
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()

frames = json.loads((capture / 'timing.json').read_text())
manifest = []
for frame, following in zip(frames, frames[1:]):
    duration = max(.001, following['timestamp'] - frame['timestamp'])
    manifest.extend((f"file '{frame['file']}'", f'duration {duration:.6f}'))
manifest.extend((f"file '{frames[-1]['file']}'", 'duration 5.0', f"file '{frames[-1]['file']}'"))
(capture / 'edit.txt').write_text('\n'.join(manifest) + '\n')
subprocess.run([
    ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'edit.txt',
    '-t', '21', '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '18',
    '-pix_fmt', 'yuv420p', str((composition / 'capture.mp4').resolve()),
], cwd=capture, check=True)

rate = 48000
t = np.arange(rate * 30) / rate
score = np.zeros_like(t)


def tone(at, duration, frequency, volume, decay=4):
    elapsed = t - at
    active = (elapsed >= 0) & (elapsed < duration)
    local = elapsed[active]
    envelope = np.minimum(1, local / .05) * np.exp(-local * decay)
    score[active] += volume * envelope * (np.sin(2 * np.pi * frequency * local) + .13 * np.sin(4 * np.pi * frequency * local))


tones = [110, 130.81, 164.81, 146.83, 174.61, 196]
for beat in np.arange(0, 30, .48):
    index = round(beat / .48)
    if 11.05 < beat < 13.2:
        continue
    tone(beat, 1.0, tones[index % len(tones)] * (2 if index % 3 else 1), .065, 5)
    if index % 4 == 0:
        tone(beat, 1.4, tones[index % len(tones)] / 2, .085, 3)
for time, frequency, volume in [(0.12, 380, .1), (5.5, 460, .095), (8.82, 515, .1), (11.35, 61, .26), (19.9, 392, .085), (25, 220, .12), (25.14, 329.63, .11)]:
    tone(time, 1.6, frequency, volume, 4)
score *= np.minimum(1, (30 - t) / .5)
with wave.open(str(composition / 'score.wav'), 'wb') as wav:
    wav.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
    wav.writeframes((score * 32767).astype('<i2').tobytes())
