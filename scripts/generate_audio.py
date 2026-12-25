"""Generate every sound in the video: Thai voiceover, SFX, music and lip-sync data.

Writes public/audio/*.mp3, public/audio/*.wav and public/audio/manifest.json.
The Remotion timeline is computed from the manifest, so after changing a line
here just run this script again and every scene re-times itself.

    python scripts/generate_audio.py            # everything
    python scripts/generate_audio.py --sfx-only # only SFX and music
"""

import argparse
import asyncio
import json
from pathlib import Path

import edge_tts
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

OUT = Path(__file__).resolve().parent.parent / "public" / "audio"
FPS = 30
SR = 44100

NIWAT = "th-TH-NiwatNeural"
PREMWADEE = "th-TH-PremwadeeNeural"
NARRATOR = dict(voice=NIWAT, rate="-10%", pitch="-10Hz")
WARM = dict(voice=NIWAT, rate="+0%", pitch="+4Hz")
MOM = dict(voice=PREMWADEE, rate="+0%", pitch="+5Hz")
SANTA = dict(voice=NIWAT, rate="+10%", pitch="+12Hz")

# Each caption is one subtitle on screen. Together they are the spoken line.
LINES = [
    dict(id="s1", **NARRATOR, captions=[
        "คืนวันคริสต์มาส...", "บ้านนี้เงียบสงัด...", "สองสามีภรรยายังคงนั่งรอ...",
        "แต่สิ่งที่พวกเขาไม่รู้ก็คือ..."]),
    dict(id="s2", **MOM, captions=[
        "นี่พ่อ...", "ปีนี้ลูกเรามันจะกลับมา", "กินข้าวหรือเปล่า", "หรือมัวแต่ทำคอมอยู่..."]),
    dict(id="s3", **SANTA, captions=["สวัสดีจ้าาาา...", "บ้านนี้มีเด็กดีไหมจ๊ะ"]),
    dict(id="s4", **SANTA, captions=[
        "คือเงี้ยแม่...", "ลูกชายแม่มันฝากบอกมาว่า", "คืนนี้ติดปั่นโปรเจกต์",
        "แก้บั๊กอยู่หน้าจอ", "เลยส่งซานต้ามาแทน..."]),
    dict(id="s5a", **SANTA, captions=[
        "แต่ไม่ต้องห่วงนะพ่อนะแม่...", "ปีนี้ไม่ได้เอากล่องของขวัญมา..."]),
    dict(id="s5b", **SANTA, captions=["แต่ลูกชายฝากบอกว่า..."]),
    dict(id="s5c", **SANTA, captions=["ส่งรายงานสหกิจครบแล้วจ้าาาา!", "แถมตั้งใจเรียนขึ้นด้วย!"]),
    dict(id="s6", **WARM, captions=["สุขสันต์วันคริสต์มาสนะพ่อกับแม่", "รักนะจุ๊บๆ"]),
]


# ---------------------------------------------------------------- voiceover

async def speak(line: dict) -> list[dict]:
    """Save one line as MP3 and return its word boundaries. Retries, because
    the free endpoint sometimes closes the connection before sending audio."""
    for attempt in range(1, 16):
        audio, words = bytearray(), []
        try:
            tts = edge_tts.Communicate(
                " ".join(line["captions"]), line["voice"], rate=line["rate"],
                pitch=line["pitch"], boundary="WordBoundary")
            async for chunk in tts.stream():
                if chunk["type"] == "audio":
                    audio += chunk["data"]
                elif chunk["type"] == "WordBoundary":
                    words.append(dict(text=chunk["text"], start=chunk["offset"] / 1e7,
                                      end=(chunk["offset"] + chunk["duration"]) / 1e7))
            if audio:
                (OUT / f"{line['id']}.mp3").write_bytes(audio)
                return words
        except Exception as error:
            print(f"  {line['id']}: attempt {attempt} failed ({type(error).__name__}), retrying")
        await asyncio.sleep(min(attempt, 4))
    raise SystemExit(f"edge-tts could not produce {line['id']}. Check the network and run again.")


def letters(text: str) -> int:
    return sum(ch not in " .!?" for ch in text)


def time_captions(captions: list[str], words: list[dict], speech: tuple[float, float]) -> list[dict]:
    """Place each caption at the moment its first letter is spoken."""
    chars, times = [0.0], [words[0]["start"] if words else speech[0]]
    for word in words:
        chars.append(chars[-1] + letters(word["text"]))
        times.append(word["end"])
    if not words:
        chars.append(1.0)
        times.append(speech[1])
    total = sum(map(letters, captions))
    starts, seen = [], 0
    for caption in captions:
        position = seen / total * chars[-1]
        nxt = next((w["start"] for w, c in zip(words, chars) if c >= position - 0.5), None)
        starts.append(nxt if nxt is not None else float(np.interp(position, chars, times)))
        seen += letters(caption)
    return [dict(text=c, start=round(s, 3), end=round(e, 3))
            for c, s, e in zip(captions, starts, starts[1:] + [speech[1] + 0.25])]


def lip_sync(samples: np.ndarray, rate: int) -> tuple[list[list[float]], tuple[float, float]]:
    """Per-frame [open, wide]: loudness opens the jaw, brightness spreads the lips.
    Works for any language, because it listens to sound and not to words."""
    hop = rate / FPS
    size = int(hop * 1.5)
    window = np.hanning(size)
    freqs = np.fft.rfftfreq(size, 1 / rate)
    voice_band = (freqs > 200) & (freqs < 4500)
    loud, bright = [], []
    padded = np.pad(samples, (size // 2, size))
    for i in range(int(np.ceil(len(samples) / hop))):
        frame = padded[int(i * hop):int(i * hop) + size]
        spectrum = np.abs(np.fft.rfft(frame * window))[voice_band]
        loud.append(np.sqrt(np.mean(frame ** 2)))
        bright.append(np.sum(freqs[voice_band] * spectrum) / (np.sum(spectrum) + 1e-9))
    loud, bright = np.array(loud), np.array(bright)
    voiced = loud > 0.12 * np.percentile(loud, 95)
    opened = np.clip(loud / np.percentile(loud, 92), 0, 1) ** 0.75 * voiced
    low, high = np.percentile(bright[voiced], [10, 90])
    wide = np.clip((bright - low) / (high - low), 0, 1)
    wide = np.convolve(np.pad(wide, 1, mode="edge"), [0.25, 0.5, 0.25], "valid")
    active = np.flatnonzero(voiced)
    speech = (float(active[0] / FPS), float((active[-1] + 1) / FPS))
    return [[round(float(o), 2), round(float(w), 2)] for o, w in zip(opened, wide)], speech


async def make_voices() -> dict:
    manifest = {}
    for line, words in zip(LINES, await asyncio.gather(*map(speak, LINES))):
        samples, rate = sf.read(OUT / f"{line['id']}.mp3")
        samples = samples if samples.ndim == 1 else samples.mean(axis=1)
        mouth, speech = lip_sync(samples, rate)
        manifest[line["id"]] = dict(
            file=f"audio/{line['id']}.mp3", duration=round(len(samples) / rate, 3),
            speechEnd=round(speech[1], 3),
            captions=time_captions(line["captions"], words, speech), mouth=mouth)
        print(f"  {line['id']}: {len(samples) / rate:.2f}s, {len(words)} words")
    return manifest


# ------------------------------------------------------------ SFX and music

rng = np.random.default_rng(2512)


def t(seconds: float) -> np.ndarray:
    return np.arange(int(seconds * SR)) / SR


def noise(seconds: float) -> np.ndarray:
    return rng.standard_normal(int(seconds * SR))


def band(x: np.ndarray, low: float | None, high: float | None) -> np.ndarray:
    if low and high:
        return sosfilt(butter(2, [low, high], "band", fs=SR, output="sos"), x)
    return sosfilt(butter(2, low or high, "high" if low else "low", fs=SR, output="sos"), x)


def room(x: np.ndarray, seconds: float, mix: float) -> np.ndarray:
    """Convolution reverb with a synthetic decaying-noise room."""
    impulse = band(noise(seconds) * np.exp(-6 * t(seconds) / seconds), 150, 5000)
    size = len(x) + len(impulse)
    wet = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(impulse, size), size)
    return np.pad(x, (0, len(impulse))) + mix * wet / (np.abs(wet).max() + 1e-9) * np.abs(x).max()


def add(track: np.ndarray, sound: np.ndarray, at: float) -> None:
    start = int(at * SR)
    end = min(len(track), start + len(sound))
    if end > start:
        track[start:end] += sound[:end - start]


def save(name: str, x: np.ndarray, peak: float = 0.9) -> None:
    fade = min(len(x), int(0.02 * SR))
    x = x.copy()
    x[-fade:] *= np.linspace(1, 0, fade)
    sf.write(OUT / f"{name}.wav", x / np.abs(x).max() * peak, SR, subtype="PCM_16")


def knock() -> np.ndarray:
    s = t(0.22)
    body = np.sin(2 * np.pi * 165 * s) * np.exp(-32 * s) + 0.6 * np.sin(2 * np.pi * 390 * s) * np.exp(-55 * s)
    click = band(noise(0.22), 700, 3500) * np.exp(-130 * s)
    return room(np.tanh(2 * (body + 0.5 * click)), 0.5, 0.25)


def boom() -> np.ndarray:
    """The Thai-drama 'ตึ่ง!': a pitch-dropping sub, a brass stab and a clang."""
    s = t(1.7)
    sub = np.sin(2 * np.pi * (46 * s + 75 / 16 * (1 - np.exp(-16 * s)))) * np.exp(-2.7 * s)
    stab = sum(np.sign(np.sin(2 * np.pi * f * s)) for f in (98, 116.5, 138.6, 196)) * np.exp(-4.5 * s)
    stab = band(stab, 80, 1400)
    clang = sum(np.sin(2 * np.pi * f * s) * np.exp(-d * s) for f, d in ((523, 5), (741, 7), (1187, 9)))
    hit = band(noise(1.7), None, 900) * np.exp(-28 * s)
    return room(np.tanh(1.7 * (1.1 * sub + 0.24 * stab + 0.07 * clang + 0.6 * hit)), 1.4, 0.3)


def thunder() -> np.ndarray:
    s = t(2.2)
    crack = band(noise(2.2), 900, 7000) * np.exp(-22 * s)
    rumble = band(noise(2.2), 30, 190) * np.exp(-1.9 * s) * (1 + 0.5 * np.sin(2 * np.pi * 5.3 * s))
    return crack * 0.6 + rumble * 2.6


def whoosh() -> np.ndarray:
    s = t(0.45)
    shape = np.sin(np.pi * s / 0.45) ** 2
    sweep = np.linspace(0, 1, len(s))
    return (band(noise(0.45), 300, 1200) * (1 - sweep) + band(noise(0.45), 1500, 6000) * sweep) * shape


def crickets() -> np.ndarray:
    s = t(2.4)
    chirp = np.sin(2 * np.pi * 4300 * s) * (np.sin(2 * np.pi * 34 * s) > 0)
    return chirp * ((s % 0.62) < 0.26) * np.minimum(1, s * 8)


def pop() -> np.ndarray:
    s = t(0.14)
    return np.sin(2 * np.pi * (420 * s + 2600 * s ** 2)) * np.exp(-24 * s)


def bell(freq: float, seconds: float = 1.6) -> np.ndarray:
    s = t(seconds)
    parts = ((1, 1, 3), (2.76, 0.45, 5), (5.4, 0.22, 8), (2, 0.25, 4))
    return sum(a * np.sin(2 * np.pi * freq * r * s) * np.exp(-d * s) for r, a, d in parts)


def sparkle() -> np.ndarray:
    track = np.zeros(int(2.2 * SR))
    for i, note in enumerate((84, 88, 91, 96, 100, 103, 108)):
        add(track, bell(midi(note), 1.2) * 0.8, i * 0.07)
    return room(track, 1.0, 0.3)


def midi(note: float) -> float:
    return 440 * 2 ** ((note - 69) / 12)


def tension(seconds: float = 24) -> np.ndarray:
    """Minor-key strings, a heartbeat and a ticking clock."""
    s = t(seconds)
    track = np.zeros_like(s)
    chords = ((45, 52, 57, 60), (41, 48, 57, 60), (38, 50, 57, 62), (40, 52, 56, 62))
    for i in range(int(seconds / 4) + 1):
        c = t(4.6)
        env = np.minimum(1, c / 1.1) * np.minimum(1, (4.6 - c) / 0.9)
        pad = np.zeros_like(c)
        for note in chords[i % 4]:
            for detune in (-0.06, 0.06):
                pad += 2 * ((midi(note + detune) * c + 0.004 * np.sin(2 * np.pi * 5 * c)) % 1) - 1
        add(track, band(pad, None, 850) * env * 0.09, i * 4)
    b = t(0.3)
    for beat in np.arange(0, seconds, 1.0):
        add(track, np.sin(2 * np.pi * 52 * b) * np.exp(-14 * b) * 0.5, beat)
        add(track, band(noise(0.04), 2500, 6000) * np.exp(-160 * t(0.04)) * 0.12, beat + 0.5)
    return track


def sneaky(seconds: float = 24) -> np.ndarray:
    """Tiptoeing pizzicato under Santa's excuse."""
    track = np.zeros(int(seconds * SR))
    p = t(0.32)
    tune = (45, None, 52, None, 48, 51, 52, None, 45, None, 52, None, 56, 55, 52, None)
    for i in range(int(seconds / 0.27)):
        note = tune[i % len(tune)]
        if note:
            f = midi(note + 12)
            pluck = sum(np.sin(2 * np.pi * f * k * p) / k ** 1.4 * np.exp(-(9 + 5 * k) * p) for k in range(1, 7))
            add(track, pluck * 0.6, i * 0.27)
        if i % 4 == 2:
            add(track, band(noise(0.05), 5000, 11000) * np.exp(-90 * t(0.05)) * 0.12, i * 0.27)
    return track


def carol() -> np.ndarray:
    """'We Wish You a Merry Christmas' (traditional, public domain) on a music box."""
    beat = 0.36
    melody = ((67, 1), (72, 1), (72, .5), (74, .5), (72, .5), (71, .5), (69, 1), (69, 1), (69, 1),
              (74, 1), (74, .5), (76, .5), (74, .5), (72, .5), (71, 1), (67, 1), (67, 1),
              (76, 1), (76, .5), (77, .5), (76, .5), (74, .5), (72, 1), (69, 1), (67, .5), (67, .5),
              (69, 1), (74, 1), (71, 1), (72, 3))
    chords = (48, 53, 50, 55, 52, 57, 53, 48)
    track = np.zeros(int(13 * SR))
    now = 0.0
    for note, length in melody:
        add(track, bell(midi(note + 12), 1.5) * 0.5, now * beat)
        now += length
    b = t(0.6)
    for bar, root in enumerate(chords):
        third = 4 if root in (48, 53, 55) else 3
        for k, note in enumerate((root, root + third + 12, root + 19)):
            f = midi(note)
            soft = (np.sin(2 * np.pi * f * b) + 0.3 * np.sin(4 * np.pi * f * b)) * np.exp(-5 * b)
            add(track, soft * 0.45, (1 + bar * 3 + k) * beat)
    jingle = band(noise(0.1), 6000, 14000) * np.exp(-38 * t(0.1))
    for i in range(int(now)):
        add(track, jingle * 0.14, i * beat)
    return room(track, 1.2, 0.22)


def make_sfx() -> None:
    for name, sound, peak in (
            ("knock", knock(), 0.9), ("boom", boom(), 0.95), ("thunder", thunder(), 0.85),
            ("whoosh", whoosh(), 0.6), ("crickets", crickets(), 0.35), ("pop", pop(), 0.6),
            ("sparkle", sparkle(), 0.6), ("bgm_tension", tension(), 0.6),
            ("bgm_sneaky", sneaky(), 0.6), ("bgm_carol", carol(), 0.7)):
        save(name, sound, peak)
        print(f"  {name}.wav")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sfx-only", action="store_true", help="skip the voiceover")
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    print("SFX and music")
    make_sfx()
    if not args.sfx_only:
        print("Voiceover")
        manifest = asyncio.run(make_voices())
        (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")
        print(f"Voice total {sum(v['duration'] for v in manifest.values()):.1f}s, wrote manifest.json")


if __name__ == "__main__":
    main()
