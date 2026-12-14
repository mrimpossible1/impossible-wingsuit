#!/usr/bin/env python3
"""
Builds a lean, 100% IMPOSSIBLE®-branded sculpted & bone-rigged real human athlete GLB
(/home/antigravity/impossible-wingsuit/public/models/impossible_athlete.glb) from the
ReadyPlayerMe Mixamo-rigged human mesh:
  - Keeps ONLY the real anatomical human meshes:
      Wolf3D_Head, Wolf3D_Body (neck + 5-finger hands), Wolf3D_Outfit_Top (fitted jacket/sleeves),
      Wolf3D_Outfit_Bottom (tailored pants w/ knee creases), Wolf3D_Outfit_Footwear (boots)
  - Strips cowboy hat (Wolf3D_Headwear), beard, teeth, eyes, and all non-brand diffuse/rough textures
  - Preserves ALL 67 Mixamo skeleton bones + skin weights + baked cloth/footwear/body normal maps
  - Shrinks total GLB from 1.8 MB -> ~500 KB for instant load & offline HTML packing!
"""
import json
import struct
from pathlib import Path

SRC = Path("/tmp/rpm.glb")
DST = Path("/home/antigravity/impossible-wingsuit/public/models/impossible_athlete.glb")
DST.parent.mkdir(parents=True, exist_ok=True)

KEEP_MESH_NAMES = {
    "Wolf3D_Head",
    "Wolf3D_Body",
    "Wolf3D_Outfit_Top",
    "Wolf3D_Outfit_Bottom",
    "Wolf3D_Outfit_Footwear",
}

def main():
    raw = SRC.read_bytes()
    magic, version, total_len = struct.unpack_from("<4sII", raw, 0)
    assert magic == b"glTF", "Invalid GLB"
    jlen, jtype = struct.unpack_from("<I4s", raw, 12)
    assert jtype == b"JSON"
    gltf = json.loads(raw[20 : 20 + jlen].decode("utf-8"))
    blen, btype = struct.unpack_from("<I4s", raw, 20 + jlen)
    assert btype == b"BIN\x00"
    bin_src = raw[28 + jlen : 28 + jlen + blen]

    # 1. Identify kept mesh indices & strip unwanted mesh nodes from scene/children
    kept_mesh_old_indices = [
        i for i, m in enumerate(gltf.get("meshes", []))
        if m.get("name") in KEEP_MESH_NAMES
    ]
    kept_mesh_set = set(kept_mesh_old_indices)

    dropped_node_indices = {
        i for i, n in enumerate(gltf.get("nodes", []))
        if "mesh" in n and n["mesh"] not in kept_mesh_set
    }
    for n in gltf.get("nodes", []):
        if "children" in n:
            n["children"] = [c for c in n["children"] if c not in dropped_node_indices]
    for s in gltf.get("scenes", []):
        if "nodes" in s:
            s["nodes"] = [c for c in s["nodes"] if c not in dropped_node_indices]

    # Remap meshes list cleanly
    mesh_remap = {}
    new_meshes = []
    for old_idx in kept_mesh_old_indices:
        mesh_remap[old_idx] = len(new_meshes)
        new_meshes.append(gltf["meshes"][old_idx])
    gltf["meshes"] = new_meshes

    for i, n in enumerate(gltf.get("nodes", [])):
        if i in dropped_node_indices:
            n.pop("mesh", None)
            n.pop("skin", None)
        elif "mesh" in n:
            n["mesh"] = mesh_remap[n["mesh"]]

    # 2. Clean materials: keep ONLY the baked cloth/footwear/body normal maps (strip wedding/cowboy diffuse textures;
    #    Three.js flyer.js applies our custom IMPOSSIBLE® Navy/Royal-Blue/White/Carbon PBR materials at runtime!)
    kept_mat_old = sorted({
        p["material"]
        for m in gltf["meshes"]
        for p in m["primitives"]
        if "material" in p
    })
    mat_remap = {}
    new_mats = []
    used_textures = set()
    for old_m_idx in kept_mat_old:
        mat = dict(gltf["materials"][old_m_idx])
        name = mat.get("name", "")
        pbr = dict(mat.get("pbrMetallicRoughness", {}))
        pbr.pop("baseColorTexture", None)
        pbr.pop("metallicRoughnessTexture", None)
        if "Bottom" in name or "Top" in name:
            pbr["baseColorFactor"] = [0.051, 0.157, 0.337, 1.0]  # IMPOSSIBLE® Navy #0D2856
            pbr["roughnessFactor"] = 0.56
            pbr["metallicFactor"] = 0.08
        elif "Footwear" in name:
            pbr["baseColorFactor"] = [0.08, 0.09, 0.11, 1.0]     # Matte Black trail boots
            pbr["roughnessFactor"] = 0.72
            pbr["metallicFactor"] = 0.05
        elif "Body" in name:
            pbr["baseColorFactor"] = [0.07, 0.08, 0.10, 1.0]     # Carbon/neoprene tactical gloves & neck gaiter
            pbr["roughnessFactor"] = 0.62
            pbr["metallicFactor"] = 0.08
        else:
            # Head / balaclava under full-face helmet
            pbr["baseColorFactor"] = [0.06, 0.07, 0.09, 1.0]
            pbr["roughnessFactor"] = 0.78
            pbr["metallicFactor"] = 0.04
        mat["pbrMetallicRoughness"] = pbr
        mat.pop("occlusionTexture", None)
        mat.pop("emissiveTexture", None)
        # Keep baked cloth/body/footwear normal map!
        if "normalTexture" in mat and "Skin" not in name:
            used_textures.add(mat["normalTexture"]["index"])
        else:
            mat.pop("normalTexture", None)
        mat_remap[old_m_idx] = len(new_mats)
        new_mats.append(mat)
    gltf["materials"] = new_mats
    for m in gltf["meshes"]:
        for p in m["primitives"]:
            if "material" in p:
                p["material"] = mat_remap[p["material"]]

    # 3. Collect strictly used textures, images, accessors, and bufferViews -> repack compact BIN
    old_textures = gltf.get("textures", [])
    old_images = gltf.get("images", [])
    tex_remap = {}
    new_textures = []
    used_images = set()
    for t_idx in sorted(used_textures):
        tex = dict(old_textures[t_idx])
        used_images.add(tex["source"])
        tex_remap[t_idx] = len(new_textures)
        new_textures.append(tex)
    img_remap = {}
    new_images = []
    for i_idx in sorted(used_images):
        img_remap[i_idx] = len(new_images)
        new_images.append(dict(old_images[i_idx]))
    for tex in new_textures:
        tex["source"] = img_remap[tex["source"]]
    for mat in gltf["materials"]:
        if "normalTexture" in mat:
            mat["normalTexture"]["index"] = tex_remap[mat["normalTexture"]["index"]]
    gltf["textures"] = new_textures
    gltf["images"] = new_images

    # Collect used accessors (from kept meshes + skins; drop unused facial morph targets!)
    used_accessors = set()
    for m in gltf["meshes"]:
        m.pop("weights", None)
        for p in m["primitives"]:
            p.pop("targets", None)
            if "indices" in p:
                used_accessors.add(p["indices"])
            for acc_i in p["attributes"].values():
                used_accessors.add(acc_i)
    for sk in gltf.get("skins", []):
        if "inverseBindMatrices" in sk:
            used_accessors.add(sk["inverseBindMatrices"])

    old_accessors = gltf.get("accessors", [])
    acc_remap = {}
    new_accessors = []
    used_bvs = set()
    for a_idx in sorted(used_accessors):
        acc = dict(old_accessors[a_idx])
        if "bufferView" in acc:
            used_bvs.add(acc["bufferView"])
        acc_remap[a_idx] = len(new_accessors)
        new_accessors.append(acc)
    for img in new_images:
        if "bufferView" in img:
            used_bvs.add(img["bufferView"])

    # Remap accessor indices everywhere
    for m in gltf["meshes"]:
        for p in m["primitives"]:
            if "indices" in p:
                p["indices"] = acc_remap[p["indices"]]
            p["attributes"] = {k: acc_remap[v] for k, v in p["attributes"].items()}
            if "targets" in p:
                p["targets"] = [{k: acc_remap[v] for k, v in tgt.items()} for tgt in p["targets"]]
    for sk in gltf.get("skins", []):
        if "inverseBindMatrices" in sk:
            sk["inverseBindMatrices"] = acc_remap[sk["inverseBindMatrices"]]
    gltf["accessors"] = new_accessors

    # Repack ONLY used bufferViews into a fresh 4-byte-aligned binary chunk
    old_bvs = gltf.get("bufferViews", [])
    bv_remap = {}
    new_bvs = []
    bin_parts = []
    offset = 0
    for bv_idx in sorted(used_bvs):
        bv = dict(old_bvs[bv_idx])
        src_off = bv.get("byteOffset", 0)
        src_len = bv["byteLength"]
        chunk = bin_src[src_off : src_off + src_len]
        pad = (4 - (len(chunk) % 4)) % 4
        bv["buffer"] = 0
        bv["byteOffset"] = offset
        bv_remap[bv_idx] = len(new_bvs)
        new_bvs.append(bv)
        bin_parts.append(chunk + b"\x00" * pad)
        offset += len(chunk) + pad

    for acc in new_accessors:
        if "bufferView" in acc:
            acc["bufferView"] = bv_remap[acc["bufferView"]]
    for img in new_images:
        if "bufferView" in img:
            img["bufferView"] = bv_remap[img["bufferView"]]

    gltf["bufferViews"] = new_bvs
    gltf["buffers"] = [{"byteLength": offset}]
    gltf.pop("animations", None)

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    jpad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b" " * jpad
    bin_bytes = b"".join(bin_parts)
    bpad = (4 - (len(bin_bytes) % 4)) % 4
    bin_bytes += b"\x00" * bpad

    total = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
    out = bytearray()
    out += struct.pack("<4sII", b"glTF", 2, total)
    out += struct.pack("<I4s", len(json_bytes), b"JSON")
    out += json_bytes
    out += struct.pack("<I4s", len(bin_bytes), b"BIN\x00")
    out += bin_bytes

    DST.write_bytes(out)
    print(f"Built {DST}: {len(out)/1024:.1f} KB (meshes={len(new_meshes)}, mats={len(new_mats)}, imgs={len(new_images)}, bones={len(gltf['skins'][0]['joints'])})")

if __name__ == "__main__":
    main()
