"""Structural validation for the generated native NPC GLB assets."""
import json
import math
import struct
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "native-android/app/src/main/assets/models"
MODEL_NAMES = ("mae_thazin.glb", "ko_aung_khant.glb", "daw_khin_yi.glb")


def read_glb(path):
    data = path.read_bytes()
    if len(data) < 20:
        raise AssertionError(f"{path.name}: GLB is truncated")
    magic, version, total_length = struct.unpack_from("<III", data, 0)
    if (magic, version, total_length) != (0x46546C67, 2, len(data)):
        raise AssertionError(f"{path.name}: invalid GLB header")
    json_length, json_type = struct.unpack_from("<II", data, 12)
    if json_type != 0x4E4F534A:
        raise AssertionError(f"{path.name}: JSON chunk is missing")
    json_start = 20
    json_end = json_start + json_length
    document = json.loads(data[json_start:json_end].decode("utf-8").rstrip(" "))
    bin_length, bin_type = struct.unpack_from("<II", data, json_end)
    if bin_type != 0x004E4942:
        raise AssertionError(f"{path.name}: BIN chunk is missing")
    binary_start = json_end + 8
    binary_end = binary_start + bin_length
    if binary_end != len(data):
        raise AssertionError(f"{path.name}: chunk lengths do not match file size")
    return document, data[binary_start:binary_end]


class GeneratedNpcGlbTest(unittest.TestCase):
    def test_all_three_models_are_valid_glb_files(self):
        self.assertTrue(ASSET_DIR.is_dir(), "NPC asset directory was not generated")
        self.assertEqual(3, len(MODEL_NAMES))
        for name in MODEL_NAMES:
            with self.subTest(model=name):
                path = ASSET_DIR / name
                self.assertTrue(path.is_file(), f"{name} was not generated")
                document, binary = read_glb(path)
                self.assertEqual("2.0", document["asset"]["version"])
                self.assertEqual(1, len(document["meshes"]))
                self.assertGreaterEqual(len(document["materials"]), 3)
                self.assertTrue(document["meshes"][0]["primitives"])
                self.assertGreater(len(binary), 0)
                self._validate_mesh(document, binary)

    def _validate_mesh(self, document, binary):
        views = document["bufferViews"]
        accessors = document["accessors"]
        for view in views:
            start = view.get("byteOffset", 0)
            self.assertGreaterEqual(start, 0)
            self.assertGreater(view["byteLength"], 0)
            self.assertLessEqual(start + view["byteLength"], len(binary))
        for primitive in document["meshes"][0]["primitives"]:
            attributes = primitive["attributes"]
            position = accessors[attributes["POSITION"]]
            normal = accessors[attributes["NORMAL"]]
            indices = accessors[primitive["indices"]]
            self.assertEqual("VEC3", position["type"])
            self.assertEqual("VEC3", normal["type"])
            self.assertEqual(position["count"], normal["count"])
            self.assertGreater(position["count"], 0)
            self.assertEqual("SCALAR", indices["type"])
            self.assertEqual(position["count"], indices["count"])
            self.assertEqual(5123, indices["componentType"])
            view = views[indices["bufferView"]]
            offset = view.get("byteOffset", 0)
            values = struct.unpack_from("<" + "H" * indices["count"], binary, offset)
            self.assertEqual(list(range(position["count"])), list(values))
            p_view = views[position["bufferView"]]
            p_offset = p_view.get("byteOffset", 0)
            coords = struct.unpack_from("<" + "f" * (position["count"] * 3), binary, p_offset)
            self.assertTrue(all(math.isfinite(value) for value in coords))
            for axis in range(3):
                axis_values = coords[axis::3]
                self.assertAlmostEqual(min(axis_values), position["min"][axis], places=5)
                self.assertAlmostEqual(max(axis_values), position["max"][axis], places=5)

    def test_npc_models_have_distinct_material_palettes(self):
        palettes = []
        for name in MODEL_NAMES:
            document, _ = read_glb(ASSET_DIR / name)
            palettes.append(tuple(
                tuple(material["pbrMetallicRoughness"]["baseColorFactor"])
                for material in document["materials"]
            ))
        self.assertEqual(3, len(set(palettes)), "NPCs should not share identical palettes")


if __name__ == "__main__":
    unittest.main()
