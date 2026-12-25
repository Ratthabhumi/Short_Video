"""Cut the family out of the photos in Raw/ and save stickers for the video.

Writes public/assets/{mom,dad,son}.png, photo1.jpg to photo3.jpg and assets.json.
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

# crop = the person in the photo, hide = passers-by to remove, keep = parts of the
# person that the background remover takes away (bags, jacket). Both in crop pixels.
PEOPLE = {
    "mom": dict(
        file="S__15769635.jpg", crop=(250, 830, 869, 1519), keep=[],
        hide=[[(330, 0), (340, 55), (400, 61), (440, 74), (470, 88), (500, 108), (530, 136), (555, 165), (619, 165), (619, 0)],
              [(0, 0), (312, 0), (320, 60), (297, 86), (264, 98), (244, 130), (233, 180), (227, 240), (222, 300), (228, 330), (0, 330)]],
    ),
    "dad": dict(
        file="S__15769636.jpg", crop=(0, 480, 1108, 1477),
        keep=[[(0, 574), (468, 556), (473, 610), (470, 997), (0, 997)],
              [(853, 455), (880, 420), (925, 385), (945, 400), (950, 600), (1010, 640), (1000, 652), (930, 635), (853, 605)],
              [(930, 378), (960, 365), (985, 325), (1005, 310), (1035, 330), (1040, 350), (1072, 385), (1100, 440), (1108, 460),
               (1108, 540), (1078, 560), (945, 600), (942, 480)],
              [(1000, 585), (1068, 570), (1078, 620), (1010, 632)]],
        hide=[[(0, 0), (290, 0), (290, 238), (330, 262), (346, 288), (302, 303), (284, 335), (262, 360), (250, 370), (247, 345),
               (235, 340), (222, 350), (216, 370), (217, 400), (180, 397), (155, 403), (143, 418), (105, 570), (0, 570)],
              [(160, 425), (178, 422), (198, 455), (192, 475), (165, 500), (150, 545), (150, 470)]],
    ),
    "son": dict(
        file="S__15769633.jpg", crop=(0, 380, 869, 1882),
        keep=[[(0, 790), (700, 800), (735, 840), (757, 900), (764, 945), (790, 878), (822, 885), (802, 955), (848, 975), (850, 1010),
               (836, 1012), (800, 1150), (830, 1165), (842, 1200), (869, 1210), (869, 1502), (0, 1502)]],
        hide=[[(0, 0), (260, 0), (260, 250), (232, 330), (221, 380), (220, 440), (226, 485), (195, 483), (150, 495), (100, 505),
               (50, 530), (0, 550)]],
    ),
}
PHOTOS = {"photo1": ("S__15769636.jpg", (51, 440, 1088, 1477)),
          "photo2": ("S__15769634.jpg", (0, 790, 869, 1659)),
          "photo3": ("S__15769635.jpg", (130, 780, 869, 1519))}


def load(name: str) -> Image.Image:
    return ImageOps.exif_transpose(Image.open(RAW / name)).convert("RGB")


def area(polygons: list, size: tuple[int, int]) -> np.ndarray:
    """0..1 mask of the polygons with a soft edge."""
    mask = Image.new("L", size, 0)
    for polygon in polygons:
        ImageDraw.Draw(mask).polygon(polygon, fill=255)
    return np.asarray(mask.filter(ImageFilter.GaussianBlur(1.2)), dtype=float) / 255


def sticker(person: dict, session) -> Image.Image:
    photo = load(person["file"]).crop(person["crop"])
    cut = remove(photo, session=session)
    alpha = np.clip((np.asarray(cut.getchannel("A"), dtype=float) - 110) / 110, 0, 1)
    alpha *= 1 - area(person["hide"], cut.size)
    alpha = np.maximum(alpha, area(person["keep"], cut.size))
    labels, count = ndimage.label(alpha > 0.5)
    if count > 1:
        biggest = 1 + int(np.argmax(ndimage.sum(alpha > 0.5, labels, range(1, count + 1))))
        alpha *= ndimage.binary_dilation(labels == biggest, iterations=3)
    cut = photo.convert("RGBA")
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
