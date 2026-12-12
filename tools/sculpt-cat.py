"""Bake the continuous RoleVRGO character meshes and optionally export editable GLBs.

Dependencies: numpy, scipy, scikit-image, fast-simplification, trimesh.
Usage: python tools/sculpt-cat.py [--glb-dir PATH]
"""
import argparse
import base64
import json
from pathlib import Path

import fast_simplification
import numpy as np
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
import trimesh


def smooth_union(first, second, blend):
    seam = np.maximum(blend - np.abs(first - second), 0) / blend
    return np.minimum(first, second) - seam * seam * blend * 0.25


def ellipsoid(grid, center, radii, tilt=0.0):
    x, y, z = (axis - anchor for axis, anchor in zip(grid, center))
    if tilt:
        x, y = x * np.cos(tilt) + y * np.sin(tilt), -x * np.sin(tilt) + y * np.cos(tilt)
    rx, ry, rz = radii
    return (np.sqrt((x / rx)**2 + (y / ry)**2 + (z / rz)**2) - 1) * min(radii)


def ear_field(grid):
    x, y, z = grid
    t = np.clip((y - 1.055) / 0.257, 0, 1)
    curve = np.abs(x) - (0.151 + t * 0.080)
    half_width = 0.113 * (1 - t)**0.76 + 0.004
    half_depth = 0.074 * (1 - t)**0.66 + 0.008
    front = (z + 0.031 - t * 0.018)
    outline = (np.sqrt((curve / half_width)**2 + (front / half_depth)**2) - 1) * half_depth
    outline = np.maximum(outline, np.maximum(1.053 - y, y - 1.317))
    hollow = ellipsoid((np.abs(x), y, z), (0.198, 1.178, -0.095), (0.064, 0.103, 0.042), -0.39)
    return -smooth_union(-outline, hollow, 0.011)


def build(dog):
    step = 0.009
    lower = np.array([-0.45, -0.025, -0.40])
    upper = (0.45, 1.41, 0.55)
    x, y, z = grid = np.ogrid[lower[0]:upper[0]:step, lower[1]:upper[1]:step, lower[2]:upper[2]:step]
    field = ellipsoid(grid, (0, .493, .032), (.201, .244, .156))
    volumes = [
        ((0, .645, .008), (.194, .153, .142), .09),
        ((0, .752, .007), (.131, .139, .115), .08),
        ((0, .950, -.026), (.244, .189, .194), .08),
        ((0, .882, -.086), (.215, .104, .165), .065),
        ((0, .835, -.132), (.127, .067, .12), .065),
        ((0, .884, -.190), (.085, .051, .089 if dog else .068), .043),
    ]
    for center, radii, blend in volumes:
        field = smooth_union(field, ellipsoid(grid, center, radii), blend)

    for side in (-1, 1):
        for center, radii, tilt, blend in [
            ((side * .084, .882, -.173), (.111, .074, .097), side * .22, .060),
            ((side * .113, .257, .012), (.090, .156, .087), side * .1, .070),
            ((side * .126, .134, -.006), (.065, .108, .070), -side * .055, .050),
            ((side * .126, .067, -.075), (.083, .065, .120), 0, .052),
        ]:
            field = smooth_union(field, ellipsoid(grid, center, radii, tilt), blend)
        if dog:
            ear = ellipsoid(grid, (side * .221, 1.035, -.021), (.061, .136, .057), side * .23)
            field = smooth_union(field, ear, .053)
        for toe in (-1, 1):
            crease = ellipsoid(grid, (side * .126 + toe * .026, .064, -.192), (.006, .036, .021))
            field = -smooth_union(-field, crease, .004)
        socket = ellipsoid(grid, (side * .105, .975, -.224), (.053, .046, .035), -side * .13)
        field = -smooth_union(-field, socket, .011)

    if not dog:
        field = smooth_union(field, ear_field(grid), .026)

    for t in np.linspace(0, 1, 34):
        if dog:
            anchor = (.075 * t, .405 + .18 * t, .143 + .16 * np.sin(t * np.pi * .86))
        else:
            anchor = (.174 * t * t, .405 + .395 * t**1.48, .144 + .315 * np.sin(t * 1.88))
        radius = (.066 if dog else .070) * (1 - .54 * t)
        field = smooth_union(field, ellipsoid(grid, anchor, (radius, radius, radius)), .011)

    field = gaussian_filter(field, .68)
    vertices, faces, *_ = marching_cubes(field, 0, spacing=(step, step, step), allow_degenerate=False)
    vertices += lower
    vertices, faces = fast_simplification.simplify(vertices, faces, target_count=3200, agg=5)
    model = trimesh.Trimesh(vertices=vertices, faces=faces, process=False)
    model.fix_normals()
    if not model.is_watertight or len(model.split(only_watertight=False)) != 1:
        raise ValueError("A silhueta precisa ser uma malha fechada e contínua.")
    return model


def pack(model):
    def encode(values, dtype):
        return base64.b64encode(values.astype(dtype).tobytes()).decode("ascii")

    return {
        "positions": encode(np.round(model.vertices * 20000), "<i2"),
        "normals": encode(np.round(np.clip(model.vertex_normals, -1, 1) * 127), "i1"),
        "indices": encode(model.faces, "<u2"),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--glb-dir", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parent.parent
    output = {}
    if args.glb_dir:
        args.glb_dir.mkdir(parents=True, exist_ok=True)
    for key, dog in (("cat", False), ("dog", True)):
        model = build(dog)
        output[key] = pack(model)
        if args.glb_dir:
            model.visual.vertex_colors = [190, 130, 94, 255] if dog else [224, 165, 112, 255]
            model.export(args.glb_dir / f"RoleVRGO-{key}-sculpt.glb")
        print(key, len(model.vertices), "vertices,", len(model.faces), "triangulos")
    (root / "src" / "cat-sculpt.json").write_text(json.dumps(output, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

