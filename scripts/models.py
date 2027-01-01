#!/usr/bin/env python3
"""Writes _data/models.json, the catalogue of the local-models post, from the Ollama library.

Usage: python3 scripts/models.py   (standard library only, about a minute)
"""
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from functools import lru_cache
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

SITE = "https://ollama.com/library"
REGISTRY = "https://registry.ollama.ai/v2/library"
OUTPUT = Path(__file__).parent.parent / "_data" / "models.json"

TIERS = [8, 16, 24, 32, 48, 64, 96, 128]  # RAM of common PCs, in GB: above, the model is left out
OVERHEAD, SYSTEM = 1.1, 4  # RAM = download x overhead + system

QUANTIZATION = re.compile(r"-(gguf-)?(q\d\w*|fp16|f16|bf16|nvfp4|mxfp8)$|^(q\d\w*|f16|bf16)$")

# First match wins: the specific licences quote or extend the generic ones.
LICENCES = [
    (r"llama 4 (community|acceptable use)", "Llama 4"),
    (r"llama 3\.3 (community|acceptable use)", "Llama 3.3"),
    (r"llama 3\.2 (community|acceptable use)", "Llama 3.2"),
    (r"llama 3\.1 (community|acceptable use)", "Llama 3.1"),
    (r"llama 3 (community|acceptable use)", "Llama 3"),
    (r"llama 2 (community|acceptable use)", "Llama 2"),
    (r"gemma terms of use", "Gemma"),
    (r"(qwen|tongyi qianwen) research", "Qwen Research"),
    (r"(qwen|tongyi qianwen) license", "Qwen"),
    (r"mistral ai research", "Mistral Research"),
    (r"mistral ai non-production", "Mistral Non-Production"),
    (r"deepseek license", "DeepSeek"),
    (r"llama code acceptable use", "Llama 2"),
    (r"glm-4-9b license", "GLM-4"),
    (r"microsoft research license", "Microsoft Research"),
    (r"stability ai non-commercial", "Stability Non-Commercial"),
    (r"stable beluga non-commercial", "Stability Non-Commercial"),
    (r"databricks open model license", "Databricks Open Model"),
    (r"nexusflow\.ai license", "Nexusflow"),
    (r"mistral 5 ecosystem", "Mistral 5"),
    (r"muse glimmer", "Muse Glimmer"),
    (r"falcon.{0,40}license", "Falcon"),
    (r"exaone", "EXAONE"),
    (r"nvidia.{0,40}license", "NVIDIA"),
    (r"lfm.{0,20}license", "LFM"),
    (r"health ai developer", "Health AI Developer"),
    (r"bigcode open rail", "BigCode OpenRAIL-M"),
    (r"attribution-noncommercial-sharealike", "CC BY-NC-SA"),
    (r"attribution-noncommercial", "CC BY-NC"),
    (r"attribution-sharealike", "CC BY-SA"),
    (r"attribution 4\.0", "CC BY"),
    (r"apache license|apache-2\.0|apache 2\.0", "Apache 2.0"),
    (r"modified mit", "Modified MIT"),
    (r"\bmit license|permission is hereby granted, free of charge|^\W*mit(\W*$| \(declared)", "MIT"),
    (r"redistribution and use in source and binary forms", "BSD"),
]


def get(url):
    for attempt in range(4):
        try:
            with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=30) as response:
                return response.read().decode("utf-8", "replace")
        except HTTPError as error:
            if error.code == 404:
                raise
            failure = error
        except OSError as error:
            failure = error
        time.sleep(2**attempt)
    raise failure


@lru_cache(maxsize=None)
def licence_text(name, digest):
    return get(f"{REGISTRY}/{name}/blobs/{digest}")


def licence(name, layers):
    found = []
    for layer in layers:
        if not layer["mediaType"].endswith(".license"):
            continue
        # The start identifies the licence; further on, a text may quote another one.
        text = re.sub(r"[\s*#]+", " ", licence_text(name, layer["digest"]))[:600].lower()
        label = next((label for pattern, label in LICENCES if re.search(pattern, text)), None)
        if label is None:
            print(f"  unknown licence, {name}: {text[:150]}", file=sys.stderr)
        elif label not in found:
            found.append(label)
    return " + ".join(found)


def manifest(name, tag):
    """Layers of a version, or None without GGUF weights: MLX ones only run on a Mac."""
    try:
        layers = json.loads(get(f"{REGISTRY}/{name}/manifests/{tag}"))["layers"]
    except HTTPError:
        print(f"  no manifest: {name}:{tag}", file=sys.stderr)
        return None
    return layers if any(layer["mediaType"].endswith(".model") for layer in layers) else None


def weights(layers):
    return next(layer["digest"] for layer in layers if layer["mediaType"].endswith(".model"))


def one_per_size(versions):
    """Keeps a single quantization of each size: the default one, else the usual 4 bits, else the lightest."""
    groups = {}
    for tag, layers in versions.items():
        groups.setdefault(QUANTIZATION.sub("", tag), []).append(tag)

    def rank(tag):
        order = [not QUANTIZATION.search(tag), tag.lower().endswith("q4_k_m"), tag.endswith("q4_0")]
        return [not good for good in order], sum(layer["size"] for layer in versions[tag])

    kept, seen = [], set()
    # Groups with a default version first: the others may be the same files under a longer name.
    for base, tags in sorted(groups.items(), key=lambda group: (group[0] not in group[1], len(group[0]))):
        digests = {weights(versions[tag]) for tag in tags}
        if not digests & seen:
            kept.append(min(tags, key=rank))
        seen |= digests
    return kept


def model(name):
    page = get(f"{SITE}/{name}")
    uses = list(dict.fromkeys(re.findall(r'text-indigo-600[^>]*>\s*([a-z]+)\s*</span>', page)))
    if not {"embedding", "decision"} & set(uses):
        uses.insert(0, "text")
    tags = list(dict.fromkeys(re.findall(rf'value="{re.escape(name)}:([^"]+)"', page)))
    # "latest" repeats one of the others; cloud versions are not downloadable
    tags = [tag for tag in tags if "cloud" not in tag and (tag != "latest" or len(tags) == 1)]
    versions = {tag: layers for tag in tags if (layers := manifest(name, tag))}
    # The uses are those of the family: its small versions often read text only
    inputs = dict(re.findall(rf'href="/library/{re.escape(name)}:([^"]+)" class="sm:hidden.*?<p class="flex[^>]*>(.*?)</p>', page, re.S))
    sighted = {tag for tag, text in inputs.items() if "Image" in text}
    rows = []
    for tag in one_per_size(versions):
        size = sum(layer["size"] for layer in versions[tag]) / 1e9
        ram = next((tier for tier in TIERS if size * OVERHEAD + SYSTEM <= tier), None)
        if ram is None:
            print(f"  too big: {name}:{tag}, {size:.0f} GB", file=sys.stderr)
            continue
        rows.append({"name": name, "tag": tag, "size": round(size, 1 if size >= 1 else 2),
                     "ram": ram, "uses": [use for use in uses if use != "vision" or not sighted or tag in sighted], "licence": licence(name, versions[tag])})
    return rows


def main():
    names = list(dict.fromkeys(re.findall(r'href="/library/([^":/]+)"', get(SITE))))
    with ThreadPoolExecutor(16) as pool:
        rows = [row for rows in pool.map(model, names) for row in rows]
    if len(rows) < 100:
        sys.exit(f"Only {len(rows)} versions found: the pages of the library must have changed, nothing written")
    rows.sort(key=lambda row: (row["ram"], row["size"], row["name"]))
    lines = ",\n".join("    " + json.dumps(row, ensure_ascii=False) for row in rows)
    OUTPUT.write_text(f'{{\n  "updated": "{date.today()}",\n  "tiers": {TIERS},\n  "models": [\n{lines}\n  ]\n}}\n')
    print(f"{len(rows)} versions of {len({row['name'] for row in rows})} models, out of {len(names)} in the library")


if __name__ == "__main__":
    main()
