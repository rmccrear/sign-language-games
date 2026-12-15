#!/usr/bin/env python3
"""Run MediaPipe Hands over a folder of letter images and write landmarks as JSONL.

Uses the same @mediapipe/tasks-vision 1.4.0 hand_landmarker.task model the web
app ships, so the points match what players' browsers produce.

Expected layout: <root>/<split...>/<LETTER>/<image>.jpg  (letter = folder name)
Output line: {"split","letter","file","source","handedness","score","landmarks":[[x,y,z]*21]}
The output lives under data/external/ (gitignored): it is derived from a
third-party dataset and is not committed. See data/README.md.

usage: python scripts/extract-landmarks.py --model hand_landmarker.task \
         --root data/external/mendeley-asl/imgs --out data/external/mendeley-asl/landmarks.jsonl \
         [--letters ABCD] [--upscale 2]
"""
import argparse
import json
import re
import sys
import time
from pathlib import Path

import mediapipe as mp
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import HandLandmarker, HandLandmarkerOptions, RunningMode


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--root", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--letters", default="ABCD")
    ap.add_argument("--stride", type=int, default=1, help="keep every Nth image per folder (video frames are near-duplicates)")
    ap.add_argument("--upscale", type=int, default=1, help="integer upscale before detection (small images)")
    args = ap.parse_args()

    root = Path(args.root)
    letters = set(args.letters.upper())
    images = sorted(
        p for p in root.rglob("*")
        if p.suffix.lower() in {".jpg", ".jpeg", ".png"} and p.parent.name.upper() in letters
    )
    if args.stride > 1:
        by_dir: dict[Path, list[Path]] = {}
        for p in images:
            by_dir.setdefault(p.parent, []).append(p)
        images = [p for group in by_dir.values() for p in group[:: args.stride]]
    if not images:
        sys.exit(f"no images for {sorted(letters)} under {root}")

    options = HandLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=args.model),
        running_mode=RunningMode.IMAGE,
        num_hands=1,
        min_hand_detection_confidence=0.3,
    )
    found = 0
    start = time.time()
    with HandLandmarker.create_from_options(options) as landmarker, open(args.out, "w") as out:
        for i, path in enumerate(images, 1):
            image = mp.Image.create_from_file(str(path))
            if args.upscale > 1:
                import numpy as np  # mediapipe depends on numpy

                arr = np.repeat(np.repeat(image.numpy_view(), args.upscale, 0), args.upscale, 1)
                image = mp.Image(image_format=image.image_format, data=np.ascontiguousarray(arr))
            result = landmarker.detect(image)
            if result.hand_landmarks:
                found += 1
                hand = result.handedness[0][0] if result.handedness else None
                rel = path.relative_to(root)
                out.write(json.dumps({
                    "split": rel.parts[0] if len(rel.parts) > 2 else "",
                    "letter": path.parent.name.upper(),
                    "file": str(rel),
                    # frames are named like A1.mp4-img-12.jpg: group by source clip
                    "source": re.sub(r"-img-\d+\.\w+$", "", path.name),
                    "handedness": hand.category_name if hand else None,
                    "score": round(hand.score, 4) if hand else None,
                    "landmarks": [[round(p.x, 5), round(p.y, 5), round(p.z, 5)] for p in result.hand_landmarks[0]],
                }) + "\n")
            if i % 1000 == 0 or i == len(images):
                print(f"{i}/{len(images)} images, hands found in {found} ({found / i:.0%}), {time.time() - start:.0f}s", flush=True)


if __name__ == "__main__":
    main()
