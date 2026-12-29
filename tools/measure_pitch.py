# Measures the median fundamental frequency (F0) of clips, so "does this sound
# like a child" stops being a matter of opinion. A child of five to seven speaks
# around 250-320 Hz; an adult woman reads around 175-220 Hz.
#
# Two estimators were tried and thrown away before this one:
#
#   * Plain autocorrelation reports an octave too high whenever the second
#     harmonic is stronger than the fundamental, which is common in bright
#     synthetic voices. It read a 174 Hz clip as 348 Hz.
#   * YIN with a first-dip threshold has the same failure for the same reason:
#     a waveform whose even harmonics dominate repeats almost exactly at half
#     its period, so the shortest dip wins.
#
# Harmonic summation does not have that failure. For every candidate F0 the
# energy at 2f, 3f, 4f ... is added up; the true fundamental collects a
# contribution from every harmonic it owns, while the octave-up candidate
# collects only half as many. The winner is therefore the fundamental even when
# it is the quietest partial in the spectrum.
#
# Usage:
#   python tools/measure_pitch.py src/audio/zh-CN
#   python tools/measure_pitch.py sample.mp3
import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 16000
FRAME = 2048         # 128 ms: enough resolution to separate harmonics 20 Hz apart.
HOP = 512
F0_MIN, F0_MAX = 80, 500
HARMONICS = 8


def decode(path: Path) -> np.ndarray:
    """Mono 16 kHz samples, via the ffmpeg that already ships with the bake."""
    import imageio_ffmpeg

    exe = imageio_ffmpeg.get_ffmpeg_exe()
    result = subprocess.run(
        [exe, '-v', 'error', '-i', str(path), '-f', 's16le', '-ac', '1', '-ar', str(RATE), '-'],
        capture_output=True)
    if result.returncode != 0:
        raise RuntimeError(result.stderr.decode('utf-8', 'replace')[:200])
    return np.frombuffer(result.stdout, dtype='<i2').astype(np.float32) / 32768.0


def _bins() -> tuple[np.ndarray, np.ndarray]:
    """Spectrum bin and weight for every (candidate, harmonic) pair.

    Computed once, so a frame costs a handful of gathers instead of thousands of
    Python-level lookups: measuring 339 clips with the naive loop took over six
    minutes, this runs in seconds.
    """
    bin_hz = RATE / FRAME
    candidates = np.arange(F0_MIN, F0_MAX, 1.0)
    last = FRAME // 2 - 1
    index = np.empty((len(candidates), HARMONICS), dtype=np.int32)
    weight = np.zeros((len(candidates), HARMONICS), dtype=np.float32)
    for i, f0 in enumerate(candidates):
        for k in range(1, HARMONICS + 1):
            target = f0 * k
            index[i, k - 1] = min(int(round(target / bin_hz)), last)
            # Higher harmonics are weaker and noisier, so they vote less.
            weight[i, k - 1] = 1.0 / k if target < RATE / 2 - 20 else 0.0
    return candidates, (index, weight)


CANDIDATES, TABLE = _bins()
INDEX, WEIGHT = TABLE


def pitches(samples: np.ndarray) -> np.ndarray:
    """F0 per frame, unvoiced and silent frames dropped."""
    starts = list(range(0, len(samples) - FRAME, HOP))
    if not starts:
        return np.array([])
    frames = np.stack([samples[s:s + FRAME] for s in starts])
    frames = frames - frames.mean(axis=1, keepdims=True)
    # Silence and pauses carry no pitch; scoring them would return noise.
    loud = np.sqrt((frames ** 2).mean(axis=1)) >= 0.01
    frames = frames[loud]
    if not len(frames):
        return np.array([])
    spectrum = np.abs(np.fft.rfft(frames * np.hanning(FRAME), axis=1))
    # Log magnitude, so a loud harmonic does not drown out the quiet ones that
    # are the whole point: the fundamental is often the weakest partial.
    log_spec = np.log1p(spectrum * 1000)
    # A harmonic rarely lands exactly on a bin, so each one is read as the
    # loudest of its bin and the two beside it.
    score = np.zeros((len(frames), len(CANDIDATES)), dtype=np.float32)
    for k in range(HARMONICS):
        centre = INDEX[:, k]
        value = np.maximum(log_spec[:, centre], log_spec[:, np.maximum(centre - 1, 0)])
        value = np.maximum(value, log_spec[:, np.minimum(centre + 1, log_spec.shape[1] - 1)])
        score += value * WEIGHT[:, k]
    return CANDIDATES[np.argmax(score, axis=1)]


def report(path: Path) -> float | None:
    track = pitches(decode(path))
    if len(track) < 5:
        return None
    return float(np.median(track))


def main() -> int:
    targets = [Path(arg) for arg in sys.argv[1:]] or [Path('src/audio/zh-CN')]
    values, names = [], []
    for target in targets:
        for path in ([target] if target.is_file() else sorted(target.glob('*.mp3'))):
            value = report(path)
            if value:
                values.append(value)
                names.append(path.stem)
    if not values:
        print('没有可测量的音频。')
        return 1
    values = np.array(values)
    if len(values) == 1:
        print(f'{names[0]}  中位 F0 {values[0]:.0f} Hz')
        return 0
    print(f'文件数 {len(values)}')
    print(f'中位 F0  {np.median(values):.0f} Hz')
    print(f'四分位   {np.percentile(values, 25):.0f} – {np.percentile(values, 75):.0f} Hz')
    print(f'范围     {values.min():.0f} – {values.max():.0f} Hz')
    # A child's speaking voice sits here. Below it, the clips read as an adult.
    inside = np.mean((values >= 240) & (values <= 340))
    print(f'落在童声区间的比例 {inside:.0%}')
    return 0


if __name__ == '__main__':
    sys.exit(main())