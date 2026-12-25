"""Cut the family out of the photos in Raw/ and save stickers for the video.

Writes public/assets/{mom,dad,son}.png, photo1.jpg, photo2.jpg and assets.json.
These files are ignored by git. Without them the video still renders, using the
drawn characters everywhere.

    python scripts/prepare_assets.py
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from rembg import new_session, remove
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "Raw"
OUT = ROOT / "public" / "assets"
SCALE = 2  # stickers fill the screen, so enlarge them once with a good filter
BORDER = 13 * SCALE

# crop = the person in the photo; hide = polygons (in crop pixels) covering someone else
PEOPLE = {
    "mom": dict(file="S__22011918_0.jpg", crop=(50, 1450, 800, 2330)),
    "dad": dict(file="S__22011919_0.jpg", crop=(0, 1350, 800, 2300)),
    "son": dict(file="S__22011926.jpg", crop=(150, 1000, 1774, 2364), hide=[
        [(0, 0), (466, 0), (466, 532), (421, 585), (414, 745), (356, 745), (169, 887), (10, 1224), (0, 1364)],
        [(1100, 480), (1624, 480), (1624, 1150), (1558, 1142), (1384, 1112), (1264, 1037), (1160, 812), (1115, 700)]]),
}
PHOTOS = {"photo1": ("S__22011928.jpg", (0, 900, 1536, 2436)),
          "photo2": ("S__22011915_0.jpg", (130, 760, 1650, 2280))}


def load(name: str) -> Image.Image:
    return ImageOps.exif_transpose(Image.open(RAW / name)).convert("RGB")


def sticker(person: dict, session) -> Image.Image:
    cut = remove(load(person["file"]).crop(person["crop"]), session=session)
    alpha = np.clip((np.asarray(cut.getchannel("A"), dtype=float) - 110) / 110, 0, 1)
    if "hide" in person:
        mask = Image.new("L", cut.size, 255)
        for polygon in person["hide"]:
            ImageDraw.Draw(mask).polygon(polygon, fill=0)
        alpha *= np.asarray(mask) / 255
    labels, count = ndimage.label(alpha > 0.5)
    if count > 1:
        biggest = 1 + int(np.argmax(ndimage.sum(alpha > 0.5, labels, range(1, count + 1))))
        alpha *= ndimage.binary_dilation(labels == biggest, iterations=3)
    cut.putalpha(Image.fromarray((alpha * 255).astype("uint8")))

    colour = cut.convert("RGB").resize((cut.width * SCALE, cut.height * SCALE), Image.LANCZOS)
    colour = colour.filter(ImageFilter.UnsharpMask(radius=2.6, percent=45, threshold=2))
    edge = cut.getchannel("A").resize(colour.size, Image.BICUBIC)
    cut = colour.convert("RGBA")
    cut.putalpha(edge)

    # White die-cut border, like a printed sticker. The bottom edge stays straight.
    pad = BORDER * 2
    canvas = Image.new("RGBA", (cut.width + pad * 2, cut.height + pad), (255, 255, 255, 0))
    canvas.paste(cut, (pad, pad), cut)
    outside = np.asarray(canvas.getchannel("A")) < 128
    distance = ndimage.distance_transform_edt(outside)
    border = Image.fromarray((np.clip(BORDER + 0.5 - distance, 0, 1) * 255).astype("uint8"))
    result = Image.new("RGBA", canvas.size, (255, 255, 255, 0))
    result.putalpha(border)
    return Image.alpha_composite(result, canvas)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    found: dict[str, str] = {}
    session = new_session("isnet-general-use")
    for name, person in PEOPLE.items():
        if (RAW / person["file"]).exists():
            sticker(person, session).save(OUT / f"{name}.png")
            found[name] = f"assets/{name}.png"
            print(f"  {name}.png")
        else:
            print(f"  {name}: Raw/{person['file']} not found, the drawn character will be used")
    for name, (file, crop) in PHOTOS.items():
        if (RAW / file).exists():
            load(file).crop(crop).resize((1000, 1000), Image.LANCZOS).save(OUT / f"{name}.jpg", quality=92)
            found[name] = f"assets/{name}.jpg"
            print(f"  {name}.jpg")
    (OUT / "assets.json").write_text(json.dumps(found), encoding="utf-8")


if __name__ == "__main__":
    main()
