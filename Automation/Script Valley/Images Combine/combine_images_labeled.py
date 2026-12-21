
import math
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

# Configuration
INPUT_DIR = Path("images")
OUTPUT_DIR = Path("output_labeled")

GRID_SIZE = 4
IMAGE_WIDTH = 500
IMAGE_HEIGHT = 384

# Adjust these to taste
FONT_SIZE = 18
LABEL_PADDING = 5
LABEL_MARGIN = 8
BACKGROUND_ALPHA = 170

SUPPORTED_FORMATS = {
    ".jpg", ".jpeg", ".png", ".webp", ".bmp"
}


def natural_sort_key(path):
    return [
        int(part) if part.isdigit() else part.lower()
        for part in re.split(r"(\d+)", path.name)
    ]


def get_display_name(path):
    """Convert filename into a clean Title Case label."""
    name = path.stem

    # Replace underscores and hyphens with spaces
    name = re.sub(r"[_-]+", " ", name)

    # Normalize whitespace and title case
    return " ".join(name.split()).title()


def load_font():
    """Load a TrueType font, falling back if unavailable."""
    font_paths = [
        "arial.ttf",
        "DejaVuSans.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ]

    for font_path in font_paths:
        try:
            return ImageFont.truetype(font_path, FONT_SIZE)
        except OSError:
            continue

    return ImageFont.load_default()


def add_label(image, label, font):
    """Draw a bottom-right filename label."""
    draw = ImageDraw.Draw(image, "RGBA")

    bbox = draw.textbbox((0, 0), label, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]

    box_width = text_width + LABEL_PADDING * 2
    box_height = text_height + LABEL_PADDING * 2

    x = image.width - box_width - LABEL_MARGIN
    y = image.height - box_height - LABEL_MARGIN

    # Semi-transparent dark background
    draw.rounded_rectangle(
        (
            x,
            y,
            x + box_width,
            y + box_height
        ),
        radius=4,
        fill=(0, 0, 0, BACKGROUND_ALPHA)
    )

    # White text
    draw.text(
        (
            x + LABEL_PADDING,
            y + LABEL_PADDING - bbox[1]
        ),
        label,
        font=font,
        fill=(255, 255, 255, 255)
    )


def main():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    files = sorted(
        [
            f for f in INPUT_DIR.iterdir()
            if f.is_file()
            and f.suffix.lower() in SUPPORTED_FORMATS
        ],
        key=natural_sort_key
    )

    if not files:
        print("No images found!")
        return

    print(f"Found {len(files)} images.")

    font = load_font()
    batch_size = GRID_SIZE * GRID_SIZE
    total_batches = math.ceil(len(files) / batch_size)

    for batch_index in range(total_batches):
        batch = files[
            batch_index * batch_size:
            (batch_index + 1) * batch_size
        ]

        rows = math.ceil(len(batch) / GRID_SIZE)

        composite = Image.new(
            "RGBA",
            (
                GRID_SIZE * IMAGE_WIDTH,
                rows * IMAGE_HEIGHT
            ),
            (0, 0, 0, 0)
        )

        for i, file in enumerate(batch):
            with Image.open(file) as source:
                img = ImageOps.exif_transpose(source)
                img.load()
                img = img.convert("RGBA")

            if img.size != (IMAGE_WIDTH, IMAGE_HEIGHT):
                raise ValueError(
                    f"{file.name}: unexpected dimensions {img.size}"
                )

            # Add filename label
            label = get_display_name(file)
            add_label(img, label, font)

            # Position in grid
            row = i // GRID_SIZE
            col = i % GRID_SIZE

            x = col * IMAGE_WIDTH
            y = row * IMAGE_HEIGHT

            composite.alpha_composite(img, (x, y))

        output_file = OUTPUT_DIR / (
            f"composite_{batch_index + 1:03d}.png"
        )

        composite.save(output_file, optimize=True)

        print(
            f"Created {output_file.name} "
            f"({len(batch)} images)"
        )

    print("\nAll labeled composites created!")


if __name__ == "__main__":
    main()
