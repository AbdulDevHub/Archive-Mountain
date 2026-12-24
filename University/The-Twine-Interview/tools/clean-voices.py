"""Clears up the recordings: reads "Scene Recordings/", which stays as it was, and writes "Voices/".

The originals sound muffled because their low tones are 20 to 50 dB louder than the high ones that make speech
crisp. For every speaker in every file this measures the tone, moves it towards that of a voice close to a studio microphone, evens
out how loud each person is, and quietens the gaps. The voices themselves are not replaced or re-spoken.

Run from this project's folder:
  uv run --no-project --with librosa --with pyloudnorm --with soundfile tools/clean-voices.py [part of a file name ...]
"""
import json
import sys
from pathlib import Path

import librosa
import numpy as np
import pyloudnorm
import soundfile
from scipy.ndimage import gaussian_filter1d, maximum_filter1d, minimum_filter1d

ROOT = Path(__file__).resolve().parent.parent
RATE = 44100
LOUDNESS = -16  # LUFS, the usual level for speech on the web
# Average speech, one value per third of an octave (Byrne and others, 1994)
BANDS = [100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500]
SPEECH = [55, 57.7, 56.8, 60.2, 60.3, 59, 62.1, 62.1, 60.5, 56.8, 53.7, 53, 52, 48.7, 48.1, 46.8, 45.6, 44.5, 44.3, 43.7, 43.4, 41.3]
# What a close microphone in a studio adds to that: less boom, more clarity
STUDIO = [-2, -2, -2, -3, -3, -2, -2, -1, 0, 1, 2, 2, 3, 4, 5, 5, 6, 6, 6, 6, 6, 5]
MOST_CUT, MOST_LIFT = -12, 22
FFT, HOP = 2048, 512


def tone_change(spectrum: np.ndarray, freqs: np.ndarray) -> np.ndarray:
    """How much to turn each frequency up or down, as a factor"""
    power = np.mean(np.abs(spectrum) ** 2, axis=1)
    now = [10 * np.log10(power[(freqs >= b / 2 ** (1 / 6)) & (freqs < b * 2 ** (1 / 6))].sum() + 1e-12) for b in BANDS]
    wish = np.array(SPEECH) + np.array(STUDIO) - np.array(now)
    wish -= np.median(wish[4:11])  # leave the middle of the voice where it is
    wish = gaussian_filter1d(np.clip(wish, MOST_CUT, MOST_LIFT) * 0.95, 0.6)
    change = np.interp(np.log(np.maximum(freqs, 1)), np.log(BANDS), wish)
    change[freqs < 70] = -30  # rumble
    change[freqs > 14000] -= 12
    return 10 ** (change / 20)


def clean(source: Path, spans: list) -> np.ndarray:
    sound, _ = librosa.load(source, sr=RATE, mono=True)
    spectrum = librosa.stft(sound, n_fft=FFT, hop_length=HOP)
    freqs = librosa.fft_frequencies(sr=RATE, n_fft=FFT)
    times = librosa.frames_to_time(np.arange(spectrum.shape[1]), sr=RATE, hop_length=HOP)
    level = librosa.feature.rms(S=np.abs(spectrum), frame_length=FFT)[0]
    level_db = 20 * np.log10(level + 1e-9)
    speaking = level_db > np.percentile(level_db, 95) - 28

    # One setting per spoken line, blended in the pauses between them
    spans = [s for s in spans if s] or [[0, times[-1]]]
    edges = [0] + [(a[1] + b[0]) / 2 for a, b in zip(spans, spans[1:])] + [times[-1] + 1]
    gain = np.zeros_like(np.abs(spectrum))
    for start, end in zip(edges, edges[1:]):
        inside = (times >= start) & (times < end)
        change = tone_change(spectrum[:, inside & speaking], freqs)
        loudness = np.sqrt(np.mean(np.sum((np.abs(spectrum[:, inside & speaking]) * change[:, None]) ** 2, axis=0)))
        gain[:, inside] = (change / loudness)[:, None]
    gain = gaussian_filter1d(gain, 3, axis=1)

    # Quieten what lies between the words, without cutting their ends off
    is_open = maximum_filter1d((level_db > np.percentile(level_db, 95) - 38).astype(float), 17)
    gain *= gaussian_filter1d(0.22 + 0.78 * is_open, 3)
    out = librosa.istft(spectrum * gain, hop_length=HOP, length=len(sound))

    out *= 10 ** ((LOUDNESS - pyloudnorm.Meter(RATE).integrated_loudness(out)) / 20)
    # Round off the few loud peaks instead of clipping them
    peak = maximum_filter1d(np.abs(out), int(RATE * 0.004))
    turn_down = gaussian_filter1d(minimum_filter1d(np.minimum(1, 0.8 / np.maximum(peak, 1e-6)), int(RATE * 0.004)), RATE * 0.001)
    return np.clip(out * turn_down, -0.95, 0.95)


if __name__ == "__main__":
    lines = json.loads((ROOT / "tools/line-times.json").read_text("utf-8"))
    for name, spans in lines.items():
        if sys.argv[1:] and not any(part in name for part in sys.argv[1:]):
            continue
        target = ROOT / name.replace("Scene Recordings/", "Voices/")
        target.parent.mkdir(parents=True, exist_ok=True)
        soundfile.write(target, clean(ROOT / name, spans), RATE, format="MP3", bitrate_mode="VARIABLE", compression_level=0.35)
        print(target.relative_to(ROOT))
