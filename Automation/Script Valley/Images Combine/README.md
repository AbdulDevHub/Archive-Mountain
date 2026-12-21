# Images Combine

Combines a folder of same-size images into PNG grid sheets. Put the images in `images/` here, then run one of the scripts from this folder:

```bash
uv run combine_images.py
```

| Script | Image size | Grid | Output |
| --- | --- | --- | --- |
| `combine_images.py` | 500×384 | 4×4 | `output/` |
| `combine_images_labeled.py` | 500×384 | 4×4, with filename labels | `output_labeled/` |
| `combine_images_16_9.py` | 640×360 | 3×3, with filename labels | `output_labeled/` |

The sizes and grid are constants at the top of each script. Images of any other size stop the script with an error.
