"""Generator dataset sintetis kecil (5 kelas bentuk sederhana) untuk tes otomatis CNN.

Menghasilkan pemisahan train/test 80/20 berstrata di folder data/synthetic/.
Data uji disimpan terpisah dan TIDAK PERNAH boleh dipakai untuk melatih model.
"""

import os
import random
from pathlib import Path
from PIL import Image, ImageDraw

CLASSES = ["lingkaran", "persegi", "segitiga", "silang", "belah_ketupat"]
IMAGES_PER_CLASS = 10  # 8 train + 2 test = 40 train / 10 test (80/20 berstrata)
IMG_SIZE = 100
SEED = 42


def draw_shape(cls_name: str, rng: random.Random) -> Image.Image:
    bg = (rng.randint(235, 250), rng.randint(235, 250), rng.randint(235, 250))
    img = Image.new("RGB", (IMG_SIZE, IMG_SIZE), bg)
    draw = ImageDraw.Draw(img)

    margin = rng.randint(14, 24)
    color = (rng.randint(20, 180), rng.randint(30, 150), rng.randint(60, 200))
    x0, y0 = margin, margin
    x1, y1 = IMG_SIZE - margin, IMG_SIZE - margin
    mid = IMG_SIZE // 2

    if cls_name == "lingkaran":
        draw.ellipse((x0, y0, x1, y1), fill=color)
    elif cls_name == "persegi":
        draw.rectangle((x0, y0, x1, y1), fill=color)
    elif cls_name == "segitiga":
        draw.polygon([(mid, y0), (x1, y1), (x0, y1)], fill=color)
    elif cls_name == "silang":
        t = rng.randint(7, 11)
        draw.rectangle((mid - t, y0, mid + t, y1), fill=color)
        draw.rectangle((x0, mid - t, x1, mid + t), fill=color)
    elif cls_name == "belah_ketupat":
        draw.polygon([(mid, y0), (x1, mid), (mid, y1), (x0, mid)], fill=color)

    return img


def generate(output_root: str = "data/synthetic") -> None:
    rng = random.Random(SEED)
    root = Path(output_root)

    for split in ("train", "test"):
        for cls_name in CLASSES:
            (root / split / cls_name).mkdir(parents=True, exist_ok=True)

    train_count = 0
    test_count = 0
    for cls_name in CLASSES:
        indices = list(range(IMAGES_PER_CLASS))
        rng.shuffle(indices)
        split_at = int(IMAGES_PER_CLASS * 0.8)  # 8 train, 2 test
        train_idx = set(indices[:split_at])

        for i in range(IMAGES_PER_CLASS):
            split = "train" if i in train_idx else "test"
            img = draw_shape(cls_name, rng)
            img.save(root / split / cls_name / f"{cls_name}_{i:02d}.png")
            if split == "train":
                train_count += 1
            else:
                test_count += 1

    print(
        f"Selesai membuat dataset sintetis di {os.path.abspath(output_root)}: "
        f"{train_count} train, {test_count} test ({len(CLASSES)} kelas, 80/20 berstrata)."
    )


if __name__ == "__main__":
    generate()
