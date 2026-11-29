#!/usr/bin/env python3
"""Generate compact original Myanmar NPC GLB models using only Python stdlib."""
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "native-android/app/src/main/assets/models"


class Character:
    def __init__(self):
        self.groups = {}

    def add_tri(self, color, vertices, normals):
        group = self.groups.setdefault(color, [[], []])
        group[0].extend(vertices)
        group[1].extend(normals)

    def box(self, color, center, size):
        cx, cy, cz = center
        sx, sy, sz = (v / 2 for v in size)
        faces = [
            ((0, 0, -1), [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1)]),
            ((0, 0, 1), [(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]),
            ((-1, 0, 0), [(-1,-1,1),(-1,-1,-1),(-1,1,-1),(-1,1,1)]),
            ((1, 0, 0), [(1,-1,-1),(1,-1,1),(1,1,1),(1,1,-1)]),
            ((0, -1, 0), [(-1,-1,1),(1,-1,1),(1,-1,-1),(-1,-1,-1)]),
            ((0, 1, 0), [(-1,1,-1),(1,1,-1),(1,1,1),(-1,1,1)])
        ]
        for normal, corners in faces:
            points = [(cx+x*sx, cy+y*sy, cz+z*sz) for x,y,z in corners]
            for ids in ((0,1,2),(0,2,3)):
                self.add_tri(color, [points[i] for i in ids], [normal]*3)

    def sphere(self, color, center, radius, rings=7, segments=10):
        cx, cy, cz = center
        for r in range(rings):
            p0 = -math.pi/2 + math.pi*r/rings
            p1 = -math.pi/2 + math.pi*(r+1)/rings
            for s in range(segments):
                a0 = 2*math.pi*s/segments
                a1 = 2*math.pi*(s+1)/segments
                def point(p, a):
                    n = (math.cos(p)*math.cos(a), math.sin(p), math.cos(p)*math.sin(a))
                    return (cx+radius*n[0], cy+radius*n[1], cz+radius*n[2]), n
                v00,n00 = point(p0,a0)
                v01,n01 = point(p0,a1)
                v10,n10 = point(p1,a0)
                v11,n11 = point(p1,a1)
                self.add_tri(color,[v00,v10,v11],[n00,n10,n11])
                self.add_tri(color,[v00,v11,v01],[n00,n11,n01])

    def cylinder(self, color, center, radius, height, segments=10):
        cx,cy,cz = center
        y0,y1 = cy-height/2,cy+height/2
        for i in range(segments):
            a0,a1 = 2*math.pi*i/segments,2*math.pi*(i+1)/segments
            n0,n1 = (math.cos(a0),0,math.sin(a0)),(math.cos(a1),0,math.sin(a1))
            b0=(cx+radius*n0[0],y0,cz+radius*n0[2])
            b1=(cx+radius*n1[0],y0,cz+radius*n1[2])
            t0=(cx+radius*n0[0],y1,cz+radius*n0[2])
            t1=(cx+radius*n1[0],y1,cz+radius*n1[2])
            self.add_tri(color,[b0,b1,t1],[n0,n1,n1])
            self.add_tri(color,[b0,t1,t0],[n0,n1,n0])
            self.add_tri(color,[(cx,y0,cz),b1,b0],[(0,-1,0)]*3)
            self.add_tri(color,[(cx,y1,cz),t0,t1],[(0,1,0)]*3)

    def build(self, filename):
        OUT.mkdir(parents=True, exist_ok=True)
        materials, views, accessors, primitives = [], [], [], []
        binary = bytearray()
        for color, (positions, normals) in self.groups.items():
            material_index = len(materials)
            materials.append({
                "name": f"palette_{material_index}",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [c/255 for c in color],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.82
                }
            })
            # Convert authoring Z-up/front +Y to glTF Y-up/front +Z.
            positions = [(-p[0], p[2], p[1]) for p in positions]
            normals = [(-n[0], n[2], n[1]) for n in normals]
            vertex_count = len(positions)
            flat_positions = [v for p in positions for v in p]
            flat_normals = [v for n in normals for v in n]
            while len(binary) % 4:
                binary.append(0)
            offset = len(binary)
            binary.extend(struct.pack("<" + "f"*len(flat_positions), *flat_positions))
            view = len(views)
            views.append({"buffer":0,"byteOffset":offset,"byteLength":len(flat_positions)*4,"target":34962})
            accessor = len(accessors)
            accessors.append({
                "bufferView":view,"componentType":5126,"count":vertex_count,"type":"VEC3",
                "min":[min(p[i] for p in positions) for i in range(3)],
                "max":[max(p[i] for p in positions) for i in range(3)]
            })
            while len(binary) % 4:
                binary.append(0)
            offset = len(binary)
            binary.extend(struct.pack("<" + "f"*len(flat_normals), *flat_normals))
            normal_view = len(views)
            views.append({"buffer":0,"byteOffset":offset,"byteLength":len(flat_normals)*4,"target":34962})
            normal_accessor = len(accessors)
            accessors.append({"bufferView":normal_view,"componentType":5126,"count":vertex_count,"type":"VEC3"})
            indices = list(range(vertex_count))
            while len(binary) % 4:
                binary.append(0)
            offset = len(binary)
            binary.extend(struct.pack("<" + "H"*len(indices), *indices))
            index_view = len(views)
            views.append({"buffer":0,"byteOffset":offset,"byteLength":len(indices)*2,"target":34963})
            index_accessor = len(accessors)
            accessors.append({"bufferView":index_view,"componentType":5123,"count":len(indices),"type":"SCALAR"})
            primitives.append({
                "attributes":{"POSITION":accessor,"NORMAL":normal_accessor},
                "indices":index_accessor,"material":material_index,"mode":4
            })
        document = {
            "asset":{"version":"2.0","generator":"GOLDEN ROUTES procedural NPC studio"},
            "scene":0,"scenes":[{"nodes":[0]}],
            "nodes":[{"name":filename[:-4],"mesh":0}],
            "meshes":[{"name":"Myanmar_NPC","primitives":primitives}],
            "materials":materials,"buffers":[{"byteLength":len(binary)}],"bufferViews":views,"accessors":accessors
        }
        json_chunk = json.dumps(document,separators=(",",":"),ensure_ascii=False).encode("utf-8")
        while len(json_chunk) % 4:
            json_chunk += b" "
        while len(binary) % 4:
            binary.append(0)
        total = 12 + 8 + len(json_chunk) + 8 + len(binary)
        glb = (
            struct.pack("<III",0x46546C67,2,total)
            + struct.pack("<II",len(json_chunk),0x4E4F534A) + json_chunk
            + struct.pack("<II",len(binary),0x004E4942) + binary
        )
        (OUT/filename).write_bytes(glb)


def create(filename, skin, shirt, longyi, hair, gold, female=False, hat=False):
    c = Character()
    c.box(longyi,(-.13,0,.42),(.15,.22,.50))
    c.box(longyi,(.13,0,.42),(.15,.22,.50))
    c.box((45,42,38,255),(-.13,.015,.12),(.18,.28,.12))
    c.box((45,42,38,255),(.13,.015,.12),(.18,.28,.12))
    c.cylinder(shirt,(0,0,1.15),.29,.66,12)
    for x in (-.38,.38):
        c.cylinder(shirt,(x,0,1.18),.085,.55,8)
        c.sphere(skin,(x,0,.88),.09,5,8)
    c.cylinder(skin,(0,0,1.53),.09,.14,8)
    c.sphere(skin,(0,0,1.80),.22,8,12)
    c.sphere(hair,(0,.025,1.92),.235,6,10)
    if female:
        c.box(hair,(0,.11,1.73),(.38,.18,.30))
    for x in (-.075,.075):
        c.sphere((25,22,20,255),(x,.205,1.82),.022,4,6)
    c.box((125,54,49,255),(0,.222,1.73),(.07,.018,.016))
    c.cylinder(gold,(0,0,.87),.30,.09,12)
    c.box(gold,(0,.275,1.42),(.14,.03,.05))
    c.box(gold,(.17,.28,1.24),(.08,.025,.09))
    if hat:
        c.cylinder(gold,(0,0,2.08),.24,.06,12)
        c.cylinder(hair,(0,0,2.17),.17,.13,10)
    c.build(filename)


if __name__ == "__main__":
    create("mae_thazin.glb",(194,139,105,255),(52,118,145,255),(93,67,110,255),(35,30,28,255),(232,184,83,255),True,False)
    create("ko_aung_khant.glb",(180,124,91,255),(74,116,83,255),(68,61,55,255),(30,24,20,255),(222,167,77,255),False,True)
    create("daw_khin_yi.glb",(166,117,87,255),(129,71,91,255),(90,72,104,255),(39,29,27,255),(230,190,111,255),True,True)
    print("Generated 3 original Myanmar NPC GLB models:", OUT)
