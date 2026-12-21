"""Export a trained checkpoint so the demo page can run it in the browser.

python demo/export_onnx.py --ckpt checkpoints/lstm-lr3e-3-wd01.pt   (needs: pip install onnxscript onnxruntime)

The exported file includes local folder paths in its doc strings and metadata. Clear them before committing it.
"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime
import torch
from torch import nn

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))

from evaluate import load_checkpoint
from real_data import DATA_DIR


class LastMove(nn.Module):
    """Only the scores after the latest move are needed to pick a reply."""

    def __init__(self, model):
        super().__init__()
        self.model = model

    def forward(self, tokens):
        return self.model(tokens)[:, -1]


def export(model, path):
    model = LastMove(model).eval()
    example = torch.randint(2, 1000, (1, 12))
    torch.onnx.export(model, (example,), str(path), input_names=["tokens"], output_names=["logits"],
                      dynamic_shapes={"tokens": {1: torch.export.Dim("length", min=1, max=256)}},
                      dynamo=True, external_data=False)

    # the exported file must agree with PyTorch at lengths other than the example's
    session = onnxruntime.InferenceSession(str(path))
    for length in (1, 40, 256):
        tokens = torch.randint(2, 1000, (1, length))
        with torch.no_grad():
            expected = model(tokens).numpy()
        actual = session.run(None, {"tokens": tokens.numpy()})[0]
        np.testing.assert_allclose(actual, expected, atol=1e-3)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--ckpt", required=True)
    p.add_argument("--out-dir", default=str(ROOT / "demo" / "model"))
    args = p.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    model, _, _ = load_checkpoint(args.ckpt, torch.device("cpu"))
    export(model, out_dir / "model.onnx")
    (out_dir / "vocab.json").write_text((DATA_DIR / "vocab.json").read_text())
    size = (out_dir / "model.onnx").stat().st_size / 1e6
    print(f"saved {out_dir / 'model.onnx'} ({size:.0f} MB), vocab {json.loads((out_dir / 'vocab.json').read_text())['vocab_size']}")


if __name__ == "__main__":
    main()
