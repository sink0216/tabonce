#!/usr/bin/env python3
"""Generate crisp, full-bleed minimalist twin-tab icons for TabOnce."""

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"
STORE_DIR = ROOT / "store-assets"
SIZE = 1024


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def render_vertical_gradient_rect(
    box: tuple[int, int, int, int],
    radius: int,
    top_rgba: tuple[int, int, int, int],
    bottom_rgba: tuple[int, int, int, int],
) -> Image.Image:
    layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    mask = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(mask).rounded_rectangle(box, radius=radius, fill=255)

    px = layer.load()
    mpx = mask.load()
    x0, y0, x1, y1 = box
    span = max(1, y1 - y0)

    for y in range(y0, y1 + 1):
        t = (y - y0) / span
        r = int(round(lerp(top_rgba[0], bottom_rgba[0], t)))
        g = int(round(lerp(top_rgba[1], bottom_rgba[1], t)))
        b = int(round(lerp(top_rgba[2], bottom_rgba[2], t)))
        a = int(round(lerp(top_rgba[3], bottom_rgba[3], t)))
        for x in range(x0, x1 + 1):
            m = mpx[x, y]
            if m > 0:
                px[x, y] = (r, g, b, int(a * m / 255))
    return layer


def render_master_icon() -> Image.Image:
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))

    # 1. Back receding tab (top-left, luminous sky-blue #5AB2FF -> #3A95FF)
    back_box = (64, 64, 680, 680)
    back_tab = render_vertical_gradient_rect(
        back_box,
        radius=156,
        top_rgba=(90, 178, 255, 255),
        bottom_rgba=(58, 149, 255, 255),
    )

    # Punch a crisp 64px transparent cutout gap around the front tab
    front_box = (344, 344, 960, 960)
    gap = 64
    cutout_mask = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(cutout_mask).rounded_rectangle(
        (
            front_box[0] - gap,
            front_box[1] - gap,
            front_box[2] + gap,
            front_box[3] + gap,
        ),
        radius=212,
        fill=255,
    )

    bpx = back_tab.load()
    cpx = cutout_mask.load()
    for y in range(back_box[1], back_box[3] + 1):
        for x in range(back_box[0], back_box[2] + 1):
            cut = cpx[x, y]
            if cut > 0:
                r, g, b, a = bpx[x, y]
                if a > 0:
                    bpx[x, y] = (r, g, b, int(round(a * (255 - cut) / 255)))

    canvas = Image.alpha_composite(canvas, back_tab)

    # 2. Front active tab (bottom-right, bold Apple blue #0A84FF -> #0052CC)
    front_tab = render_vertical_gradient_rect(
        front_box,
        radius=156,
        top_rgba=(10, 132, 255, 255),
        bottom_rgba=(0, 82, 204, 255),
    )

    # Subtle inner top specular sheen
    rim_front = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ImageDraw.Draw(rim_front).rounded_rectangle(
        (front_box[0] + 4, front_box[1] + 4, front_box[2] - 4, front_box[3] - 4),
        radius=152,
        outline=(255, 255, 255, 72),
        width=6,
    )
    front_tab = Image.alpha_composite(front_tab, rim_front)

    canvas = Image.alpha_composite(canvas, front_tab)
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

    # Edge Add-ons 商店推荐 300x300 Logo（与 Chrome 128x128 保持一致的 75% 主体比例）
    edge_canvas = Image.new("RGBA", (300, 300), (0, 0, 0, 0))
    edge_inner = master.resize((224, 224), Image.Resampling.LANCZOS)
    edge_canvas.paste(edge_inner, (38, 38), edge_inner)
    edge_out = STORE_DIR / "edge-store-icon-300x300.png"
    edge_canvas.save(edge_out, format="PNG")
    print(f"Generated {edge_out} (300x300)")


if __name__ == "__main__":
    main()
