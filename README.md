# ละครคุณธรรมคริสต์มาส

A 1080x1920, 30 fps Thai moral drama Christmas parody, made entirely from code with
[Remotion](https://www.remotion.dev). Mom, Dad, Son and Santa are SVG characters rigged in
React. Voices come from `edge-tts`. Sound effects and music are synthesized with `numpy`.

## Run it (Windows PowerShell)

Needs Node.js 18+ and Python 3.10 to 3.13.

```powershell
npm install
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r scripts/requirements.txt

python scripts/generate_audio.py     # voices, SFX, music, manifest.json
python scripts/prepare_assets.py     # optional: photo stickers from Raw/
npm run dev                          # preview in Remotion Studio
npm run render                       # out/christmas_drama.mp4 (1080x1920, high bitrate)
npm run cover                        # out/cover.png
npm run render:4k                    # out/christmas_drama_4k.mp4 (2160x3840)
```

On macOS or Linux, activate with `source .venv/bin/activate`.

## Change the script

Edit `LINES` in `scripts/generate_audio.py` and run it again. It measures every MP3 and writes
`public/audio/manifest.json` with durations, caption times and lip-sync data. `src/timeline.ts`
turns that into scene lengths, so nothing else needs re-timing. Three texts are on screen only:
the cover title, the punchline and the final card, all in `src/ChristmasDrama.tsx`.

## Family photos stay private

`Raw/`, `public/assets/` and `out/` are in `.gitignore`. Without the photos the video still
renders, with the drawn characters in the photo shots.

## Files

| File | Job |
| --- | --- |
| `scripts/generate_audio.py` | Voiceover, SFX, music, caption timing, lip-sync |
| `scripts/prepare_assets.py` | Background removal and sticker borders |
| `src/timeline.ts` | Every cue, computed from the audio |
| `src/ChristmasDrama.tsx` | The six scenes |
| `src/components/Characters.tsx` | The character rig and the cast |
| `src/components/Backgrounds.tsx` | Living room, front door, coding desk |
| `src/components/DramaEffects.tsx` | Snap zoom, shake, speed lines, lightning, snow, confetti |
| `src/components/Subtitle.tsx` | Captions |

Font: Kanit, SIL Open Font License (`public/fonts/OFL.txt`).
