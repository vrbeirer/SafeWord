"""Edit captured browser screens into the SafeWord submission cut."""

import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import wave

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('captures', type=Path)
parser.add_argument('sample', type=Path, help='WAV of the fake demo OTP')
parser.add_argument('output', type=Path)
parser.add_argument('--live-audio', action='store_true', help='Captures came from the on-device speech test')
args = parser.parse_args()

size = (1280, 720)
paper = '#f4f1e7'
ink = '#1c2d25'
pine = '#245441'
fonts = Path('C:/Windows/Fonts')
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()


def typeface(name, size):
    return ImageFont.truetype(str(fonts / name), size)


def title(draw, xy, text, size=86, fill=ink):
    draw.multiline_text(xy, text, font=typeface('georgia.ttf', size), fill=fill, spacing=-2)


def label(draw, xy, text, size=28, fill=ink):
    draw.multiline_text(xy, text, font=typeface('segoeui.ttf', size), fill=fill, spacing=10)


def wordmark(draw, xy, size, fill=ink):
    first = typeface('seguisb.ttf', size)
    second = typeface('segoeui.ttf', size)
    draw.text(xy, 'Safe', font=first, fill=fill)
    draw.text((xy[0] + round(draw.textlength('Safe', font=first)), xy[1]), 'Word', font=second, fill=fill)


def editorial(background, heading, detail='', logo=False):
    frame = Image.new('RGB', size, background)
    draw = ImageDraw.Draw(frame)
    foreground = paper if background == pine else ink
    if logo:
        wordmark(draw, (90, 260), 134, fill=foreground)
        return frame
    draw.line((92, 139, 1186, 139), fill=foreground, width=1)
    title(draw, (90, 187), heading, fill=foreground)
    if detail:
        label(draw, (94, 486), detail, size=30, fill=foreground)
    return frame


def demo(screen, heading, detail=''):
    frame = Image.new('RGB', size, pine if screen == 'interrupt' else paper)
    draw = ImageDraw.Draw(frame)
    foreground = paper if screen == 'interrupt' else ink
    preview = Image.open(args.captures / f'{screen}.png').convert('RGB')
    preview.thumbnail((410, 632), Image.Resampling.LANCZOS)
    x = 1190 - preview.width
    y = (720 - preview.height) // 2
    draw.rectangle((x - 1, y - 1, 1190, y + preview.height), outline=foreground)
    frame.paste(preview, (x, y))
    wordmark(draw, (92, 90), 31, fill=foreground)
    draw.line((92, 139, x - 58, 139), fill=foreground, width=1)
    title(draw, (90, 209), heading, size=66, fill=foreground)
    if detail:
        label(draw, (94, 439), detail, fill=foreground)
    return frame


def soundtrack(path, duration):
    rate = 48000
    t = np.arange(int(duration * rate)) / rate
    track = np.zeros_like(t)
    progression = [(48, 55, 59, 64), (45, 52, 55, 60), (41, 48, 52, 57), (43, 50, 57, 62)]
    for index, start in enumerate(np.arange(-2, duration, 4)):
        local = t - start
        active = (local >= 0) & (local < 6)
        n = local[active]
        envelope = np.minimum(n / 1.15, 1) * np.clip((6 - n) / 2.4, 0, 1)
        for midi in progression[index % len(progression)]:
            phase = 2 * np.pi * (440 * 2 ** ((midi - 69) / 12)) * n
            track[active] += envelope * (np.sin(phase) + .12 * np.sin(2 * phase)) * .014
    track *= np.minimum((duration - t) / .3, 1)
    with path.open('wb') as raw:
        with wave.open(raw, 'wb') as wav:
            wav.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
            wav.writeframes((track * 32767).astype('<i2').tobytes())


sample_label = 'Four nine two seven six one' if args.live_audio else 'Four nine two seven six one\nSpeech-event replay'
scenes = [
    (5, editorial(pine, '₹647 crore lost.\nIn 8 months.', 'Digital arrest fraud in India · January–August 2026')),
    (7, editorial(paper, 'The pressure comes\nduring the call.', 'Spam filters help before the call.\nReporting helps afterward.')),
    (4, demo('idle', 'Start listening', 'SafeWord uses your microphone.')),
    (5, demo('listening', 'Read a fake OTP', sample_label)),
    (4, demo('interrupt', 'Stop and pause', 'SafeWord catches the digit sequence.')),
    (5, demo('verify', 'Ask your private\nquestion', 'You decide whether they knew the answer.')),
    (4, demo('escape', 'Make room\nto hang up', 'One tap shows a simulated call drop.')),
    (6, demo('drop', 'Take a breath', 'The SMS confirmation is simulated.')),
    (11, editorial(pine, 'Your call audio\nstays on your device.')),
    (4, editorial(paper, '', logo=True)),
]

with TemporaryDirectory(prefix='safeword-video-') as workspace:
    work = Path(workspace)
    manifest = []
    for index, (duration, frame) in enumerate(scenes):
        name = f'{index:02}.png'
        frame.save(work / name)
        manifest.extend((f"file '{name}'", f'duration {duration}'))
    manifest.append(f"file '{name}'")
    (work / 'edit.txt').write_text('\n'.join(manifest) + '\n')
    score = work / 'music.wav'
    soundtrack(score, 55)
    subprocess.run([
        ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0',
        '-i', 'edit.txt', '-i', score.name, '-i', str(args.sample.resolve()),
        '-filter_complex', '[2:a]volume=0.85,adelay=16900:all=1[otp];[1:a][otp]amix=inputs=2:duration=first:normalize=0[audio]',
        '-map', '0:v', '-map', '[audio]', '-t', '55', '-r', '24', '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p', '-crf', '18', '-c:a', 'aac', '-b:a', '160k',
        '-movflags', '+faststart', str(args.output.resolve()),
    ], cwd=work, check=True)
