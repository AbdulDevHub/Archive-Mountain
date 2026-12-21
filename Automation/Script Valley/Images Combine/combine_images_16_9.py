
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

# ---------------- SETTINGS ----------------

INPUT_FOLDER = Path("images")
OUTPUT_FOLDER = Path("output_labeled")

GRID_SIZE = 3
IMAGE_WIDTH = 640
IMAGE_HEIGHT = 360

FONT_SIZE = 18
LABEL_PADDING = 5
LABEL_MARGIN = 8
BACKGROUND_ALPHA = 170

# -------------------------------------------

OUTPUT_FOLDER.mkdir(exist_ok=True)

CELL_WIDTH = IMAGE_WIDTH
CELL_HEIGHT = IMAGE_HEIGHT

COMPOSITE_WIDTH = GRID_SIZE * CELL_WIDTH
COMPOSITE_HEIGHT = GRID_SIZE * CELL_HEIGHT

IMAGES_PER_COMPOSITE = GRID_SIZE * GRID_SIZE


def natural_sort_key(path):
    return [
        int(part) if part.isdigit() else part.lower()
        for part in re.split(r"(\d+)", path.stem)
    ]


def load_font(size):
    try:
        return ImageFont.truetype("arial.ttf", size)
    except OSError:
        return ImageFont.load_default()


def get_label(filename):
    return (
        Path(filename)
        .stem
        .replace("_", " ")
        .replace("-", " ")
        .title()
    )


def draw_label(image, text, font):
    draw = ImageDraw.Draw(image)

    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]

    x = IMAGE_WIDTH - text_width - LABEL_PADDING * 2 - LABEL_MARGIN
    y = IMAGE_HEIGHT - text_height - LABEL_PADDING * 2 - LABEL_MARGIN

    draw.rounded_rectangle(
        (
            x,
            y,
            x + text_width + LABEL_PADDING * 2,
            y + text_height + LABEL_PADDING * 2,
        ),
        radius=5,
        fill=(0, 0, 0, BACKGROUND_ALPHA),
    )

    draw.text(
        (x + LABEL_PADDING, y + LABEL_PADDING - bbox[1]),
        text,
        font=font,
        fill="white",
    )


def distribute_images(images):
    """
    Keep full 3x3 composites.
    If there are leftovers, pull one full batch back and split
    (that batch + leftovers) evenly across two final composites.
    e.g. 262 images -> 28 batches of 9 + 2 batches of 5.
    """
    count = len(images)
    full_batches, remainder = divmod(count, IMAGES_PER_COMPOSITE)

    # Borrow one full batch so the final two composites are balanced.
    if remainder and full_batches > 0:
        full_batches -= 1
        remainder += IMAGES_PER_COMPOSITE

    batches = []

    # Add all complete 3x3 batches.
    for i in range(full_batches):
        start = i * IMAGES_PER_COMPOSITE
        batches.append(images[start:start + IMAGES_PER_COMPOSITE])

    # Split leftovers across two final batches.
    if remainder:
        midpoint = (remainder + 1) // 2
        start = full_batches * IMAGES_PER_COMPOSITE

        batches.append(images[start:start + midpoint])
        if images[start + midpoint:]:
            batches.append(images[start + midpoint:])

    return batches


def get_position(image_index, batch_size):
    """
    Full batches: normal 3x3 layout.

    Five-image batches:
    Row 1: 3 images
    Row 2: 2 horizontally centered images
    Row 3: empty
    """
    if batch_size == 5:
        if image_index < 3:
            row = 0
            col = image_index
            x = col * CELL_WIDTH
        else:
            row = 1
            col = image_index - 3

            # Center the two images in the second row.
            x = CELL_WIDTH // 2 + col * CELL_WIDTH

        y = row * CELL_HEIGHT

    else:
        row = image_index // GRID_SIZE
        col = image_index % GRID_SIZE

        x = col * CELL_WIDTH
        y = row * CELL_HEIGHT

    return x, y


# ---------------- MAIN ----------------

images = sorted(
    [
        p for p in INPUT_FOLDER.iterdir()
        if p.suffix.lower() in [".png", ".jpg", ".jpeg", ".webp"]
    ],
    key=natural_sort_key,
)

if not images:
    raise SystemExit("No images found.")

print(f"Found {len(images)} images.")

batches = distribute_images(images)
font = load_font(FONT_SIZE)

for batch_index, batch in enumerate(batches, start=1):

    # Five-image batches only need two rows.
    if len(batch) == 5:
        composite_height = 2 * CELL_HEIGHT
    else:
        composite_height = COMPOSITE_HEIGHT

    composite = Image.new(
        "RGBA",
        (COMPOSITE_WIDTH, composite_height),
        (0, 0, 0, 0),
    )

    for image_index, image_path in enumerate(batch):

        with Image.open(image_path) as source:
            image = ImageOps.exif_transpose(source).convert("RGBA")

            if image.size != (IMAGE_WIDTH, IMAGE_HEIGHT):
                raise ValueError(
                    f"{image_path.name} has size {image.size}, "
                    f"expected {(IMAGE_WIDTH, IMAGE_HEIGHT)}"
                )

            # Add filename label.
            draw_label(
                image,
                get_label(image_path.name),
                font,
            )

            # Calculate placement.
            x, y = get_position(image_index, len(batch))

            # Paste into composite.
            composite.alpha_composite(image, (x, y))

    output_path = OUTPUT_FOLDER / f"composite_{batch_index:03d}.png"

    composite.save(output_path)

    print(
        f"Created {output_path} "
        f"({len(batch)} images)"
    )

print(f"\nDone! Created {len(batches)} composites.")
