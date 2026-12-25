"""Fetch Voyager's own photos (images.txt) and write 1800px and 800px WebP copies to public/img."""
import io, json, pathlib, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps
root = pathlib.Path(__file__).resolve().parent.parent
out = root / "public/img"
def one(line):
    name, mid = line.split()
    if (out / f"{name}.webp").exists(): return
    url = f"https://static.wixstatic.com/media/{mid}/v1/fit/w_2400,h_2400,q_90/{mid.split('~')[0]}.{'png' if name == 'logo' else 'jpg'}"
    try:
        data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=40).read()
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(data)))
        im = im.convert("RGBA" if name == "logo" else "RGB")
        for w, tail, q in ((1800, "", 78), (800, "-s", 74)):
            c = im.copy(); c.thumbnail((w, w)); c.save(out / f"{name}{tail}.webp", quality=q)
    except Exception as e: return f"{name}: {e}"
lines = [l for l in (root / "tools/images.txt").read_text().splitlines() if l and l[0] != "#"]
with ThreadPoolExecutor(6) as ex: print([r for r in ex.map(one, lines) if r])
sizes = {p.stem: Image.open(p).size for p in sorted(out.glob("*.webp")) if not p.stem.endswith("-s")}
(root / "tools/sizes.json").write_text(json.dumps(sizes))
print(len(sizes), "photos")
