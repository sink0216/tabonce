#!/usr/bin/env python3
"""Generate crisp macOS 26 Liquid Glass 'Stacked Tabs Converging Into One' icons for TabOnce."""

import math
from pathlib import Path
import shutil
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"
STORE_DIR = ROOT / "store-assets"
SIZE = 1024
SCALE = SIZE / 128.0


def s(v: float) -> int:
    return int(round(v * SCALE))


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def clamp01(t: float) -> float:
    return 0.0 if t < 0.0 else (1.0 if t > 1.0 else t)


def render_squircle_base() -> Image.Image:
    """Diagonal sapphire gradient squircle with soft top-left radial glass sheen."""
    box = (s(6), s(6), s(122), s(122))
    radius = s(28)

    mask = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(mask).rounded_rectangle(box, radius=radius, fill=255)

    layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    px = layer.load()
    mpx = mask.load()

    # Gradient vector (20, 6) -> (108, 122) in 128-space
    gx0, gy0 = 20.0 * SCALE, 6.0 * SCALE
    gdx, gdy = (108.0 - 20.0) * SCALE, (122.0 - 6.0) * SCALE
    g_len2 = gdx * gdx + gdy * gdy

    # Radial top-left highlight centered at (42, 22), radius 96 in 128-space
    rcx, rcy = 42.0 * SCALE, 22.0 * SCALE
    r_rad = 96.0 * SCALE

    c0 = (51, 155, 255)   # #339BFF
    c1 = (10, 123, 255)   # #0A7BFF
    c2 = (0, 82, 212)     # #0052D4
    glow_rgb = (143, 209, 255)  # #8FD1FF

    x0, y0, x1, y1 = box
    for y in range(y0, y1 + 1):
        dy = y - gy0
        rdy = y - rcy
        for x in range(x0, x1 + 1):
            m = mpx[x, y]
            if m == 0:
                continue
            t = clamp01(((x - gx0) * gdx + dy * gdy) / g_len2)
            if t <= 0.52:
                u = t / 0.52
                r = lerp(c0[0], c1[0], u)
                g = lerp(c0[1], c1[1], u)
                b = lerp(c0[2], c1[2], u)
            else:
                u = (t - 0.52) / 0.48
                r = lerp(c1[0], c2[0], u)
                g = lerp(c1[1], c2[1], u)
                b = lerp(c1[2], c2[2], u)

            dist = math.hypot(x - rcx, rdy)
            if dist < r_rad:
                ga = 0.58 * (1.0 - dist / r_rad)
                r = r * (1.0 - ga) + glow_rgb[0] * ga
                g = g * (1.0 - ga) + glow_rgb[1] * ga
                b = b * (1.0 - ga) + glow_rgb[2] * ga

            px[x, y] = (int(round(r)), int(round(g)), int(round(b)), m)

    # Crisp specular inner rim
    rim = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ImageDraw.Draw(rim).rounded_rectangle(
        (s(6.75), s(6.75), s(121.25), s(121.25)),
        radius=s(27.25),
        outline=(255, 255, 255, 72),
        width=max(2, s(1.5)),
    )
    return Image.alpha_composite(layer, rim)


def render_vertical_gradient_rounded(
    box: tuple[int, int, int, int],
    radius: int,
    top_rgb: tuple[int, int, int],
    bottom_rgb: tuple[int, int, int],
) -> Image.Image:
    mask = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(mask).rounded_rectangle(box, radius=radius, fill=255)
    layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    px = layer.load()
    mpx = mask.load()
    x0, y0, x1, y1 = box
    span = max(1, y1 - y0)
    for y in range(y0, y1 + 1):
        t = (y - y0) / span
        r = int(round(lerp(top_rgb[0], bottom_rgb[0], t)))
        g = int(round(lerp(top_rgb[1], bottom_rgb[1], t)))
        b = int(round(lerp(top_rgb[2], bottom_rgb[2], t)))
        for x in range(x0, x1 + 1):
            m = mpx[x, y]
            if m > 0:
                px[x, y] = (r, g, b, m)
    return layer


def render_master_icon() -> Image.Image:
    canvas = render_squircle_base()

    # 1. Top receding duplicate tab ghost
    ghost_top = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ImageDraw.Draw(ghost_top).rounded_rectangle(
        (s(33), s(27), s(95), s(45)),
        radius=s(9),
        fill=(255, 255, 255, int(round(255 * 0.34))),
    )
    canvas = Image.alpha_composite(canvas, ghost_top)

    # 2. Middle converging tab layer
    ghost_mid = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ImageDraw.Draw(ghost_mid).rounded_rectangle(
        (s(27), s(38), s(101), s(62)),
        radius=s(11),
        fill=(255, 255, 255, int(round(255 * 0.56))),
    )
    canvas = Image.alpha_composite(canvas, ghost_mid)

    # 3. Soft drop shadow beneath the foreground One active tab
    shadow_layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ImageDraw.Draw(shadow_layer).rounded_rectangle(
        (s(22), s(55), s(106), s(109)),
        radius=s(15),
        fill=(0, 42, 122, int(round(255 * 0.34))),
    )
    shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(radius=s(6)))
    canvas = Image.alpha_composite(canvas, shadow_layer)

    # 4. Foreground ONE pure white active tab (#FFFFFF -> #E7F2FF)
    front_card = render_vertical_gradient_rounded(
        (s(22), s(49), s(106), s(103)),
        radius=s(15),
        top_rgb=(255, 255, 255),
        bottom_rgb=(231, 242, 255),
    )
    canvas = Image.alpha_composite(canvas, front_card)

    # 5. Minimal blue indicator bars inside the foreground tab
    bars = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bars)
    bd.rounded_rectangle(
        (s(36), s(63), s(59), s(69.5)),
        radius=s(3.25),
        fill=(0, 113, 227, int(round(255 * 0.9))),
    )
    bd.rounded_rectangle(
        (s(36), s(75), s(80), s(80)),
        radius=s(2.5),
        fill=(0, 113, 227, int(round(255 * 0.24))),
    )
    bd.rounded_rectangle(
        (s(36), s(85), s(66), s(90)),
        radius=s(2.5),
        fill=(0, 113, 227, int(round(255 * 0.18))),
    )
    canvas = Image.alpha_composite(canvas, bars)

    return canvas


def main() -> None:
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    STORE_DIR.mkdir(parents=True, exist_ok=True)
    master = render_master_icon()

    for target_size in (16, 32, 48, 128):
        resized = master.resize((target_size, target_size), Image.Resampling.LANCZOS)
        out_path = ASSETS_DIR / f"icon{target_size}.png"
        resized.save(out_path, format="PNG")
        print(f"Generated {out_path} ({target_size}x{target_size})")

    # Chrome Web Store 128x128 icon (96x96 icon + 16px transparent margin)
    cws_canvas = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    cws_inner = master.resize((96, 96), Image.Resampling.LANCZOS)
    cws_canvas.paste(cws_inner, (16, 16), cws_inner)
    cws_out = STORE_DIR / "store-icon-128x128.png"
    cws_canvas.save(cws_out, format="PNG")
    print(f"Generated {cws_out} (128x128)")

    # Edge Add-ons 300x300 icon
    edge_canvas = Image.new("RGBA", (300, 300), (0, 0, 0, 0))
    edge_inner = master.resize((224, 224), Image.Resampling.LANCZOS)
    edge_canvas.paste(edge_inner, (38, 38), edge_inner)
    edge_out = STORE_DIR / "edge-store-icon-300x300.png"
    edge_canvas.save(edge_out, format="PNG")
    print(f"Generated {edge_out} (300x300)")

    # Sync docs & marketing icon copies
    for src_name, dst_rel in [
        ("icon32.png", "docs/assets/icon32.png"),
        ("icon128.png", "docs/assets/icon128.png"),
        ("icon48.png", "marketing/public/icon48.png"),
        ("icon128.png", "marketing/public/icon128.png"),
    ]:
        dst = ROOT / dst_rel
        if dst.parent.exists():
            shutil.copy2(ASSETS_DIR / src_name, dst)
            print(f"Synced {dst_rel}")


if __name__ == "__main__":
    main()
