
import math
from pathlib import Path

from PIL import Image, ImageOps

# Configuration
INPUT_DIR = Path("images")
OUTPUT_DIR = Path("output")

GRID_SIZE = 4
SUPPORTED_FORMATS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}

def natural_sort_key(path):
    """Sort filenames naturally (image2 before image10)."""
    import re
    return [
        int(part) if part.isdigit() else part.lower()
        for part in re.split(r"(\d+)", path.name)
    ]

def main():
    OUTPUT_DIR.mkdir(exist_ok=True)

    # Find and sort images
    files = sorted(
        [
            f for f in INPUT_DIR.iterdir()
            if f.is_file() and f.suffix.lower() in SUPPORTED_FORMATS
        ],
        key=natural_sort_key
    )

    if not files:
        print("No images found in the images folder!")
        return

    print(f"Found {len(files)} images.")

    # Load images and check dimensions
    images = []

    for file in files:
        with Image.open(file) as img:
            img = ImageOps.exif_transpose(img)
            img.load()

            if img.size != (500, 384):
                raise ValueError(
                    f"{file.name} has dimensions {img.size}, "
                    "expected (500, 384)."
                )

            images.append(img.convert("RGBA"))

    # Create composite images in batches
    batch_size = GRID_SIZE * GRID_SIZE
    total_batches = math.ceil(len(images) / batch_size)

    for batch_index in range(total_batches):
        batch = images[
            batch_index * batch_size:
            (batch_index + 1) * batch_size
        ]

        # Determine grid dimensions
        columns = GRID_SIZE
        rows = math.ceil(len(batch) / columns)

        width = columns * 500
        height = rows * 384

        # Transparent canvas for unused spaces in final batch
        composite = Image.new(
            "RGBA",
            (width, height),
            (0, 0, 0, 0)
        )

        for i, img in enumerate(batch):
            row = i // columns
            col = i % columns

            # Center an incomplete final row
            images_in_row = min(
                columns,
                len(batch) - row * columns
            )

            x_offset = (
                (columns - images_in_row) * 500 // 2
                if row == rows - 1 and images_in_row < columns
                else 0
            )

            x = col * 500 + x_offset
            y = row * 384

            composite.alpha_composite(img, (x, y))

        # Export as PNG (lossless)
        output_file = OUTPUT_DIR / (
            f"composite_{batch_index + 1:03d}.png"
        )

        composite.save(output_file, optimize=True)

        print(
            f"Created {output_file.name} "
            f"({len(batch)} images, {width}x{height})"
        )

    print("\nAll composites created successfully!")
    print(f"Output folder: {OUTPUT_DIR.resolve()}")

if __name__ == "__main__":
    main()
