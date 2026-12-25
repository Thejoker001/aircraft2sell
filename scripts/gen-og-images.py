#!/usr/bin/env python3
"""Génère les images og:image personnalisées pour les articles de blog.
Usage: python3 scripts/gen-og-images.py article1.html article2.html ...
       python3 scripts/gen-og-images.py --all   (lit /tmp/blog_articles.json)
Sortie: og/og-<slug>.png (1200x630)
"""
import json, os, sys, re, textwrap
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_PATH = "/tmp/fonts/Manrope-ExtraBold.ttf"
PLANE_PNG = "/tmp/og_assets/plane.png"
OUT_DIR = os.path.join(ROOT, "og")
os.makedirs(OUT_DIR, exist_ok=True)

W, H = 1200, 630
NAVY = (11, 37, 69)       # --a2s-navy #0B2545
NAVY_DEEP = (7, 26, 51)   # --a2s-navy-deep #071A33
ACCENT = (234, 106, 22)   # --a2s-accent #EA6A16
WHITE = (255, 255, 255)
MUTED = (180, 196, 222)   # light muted text on navy

def font(weight, size):
    f = ImageFont.truetype(FONT_PATH, size)
    f.set_variation_by_axes([weight])
    return f

def wrap_title(draw, text, f, max_width, max_lines=3):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        test = (cur + " " + w).strip()
        if draw.textlength(test, font=f) <= max_width:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    if len(lines) > max_lines:
        # shrink: fallback handled by caller via smaller size, but cap here too
        lines = lines[:max_lines]
    return lines

def fit_title(draw, text, max_width, start_size=58, min_size=36, max_lines=3):
    size = start_size
    while size >= min_size:
        f = font(800, size)
        lines = wrap_title(draw, text, f, max_width, max_lines=99)
        if len(lines) <= max_lines:
            return f, lines, size
        size -= 2
    f = font(800, min_size)
    lines = wrap_title(draw, text, f, max_width, max_lines=max_lines)
    return f, lines, min_size

def vertical_gradient(w, h, top, bottom):
    base = Image.new("RGB", (1, h), 0)
    for y in range(h):
        t = y / max(1, h - 1)
        px = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        base.putpixel((0, y), px)
    return base.resize((w, h))

def horizontal_fade_mask(w, h, fade_start, fade_end):
    """Mask: 255 (opaque navy) before fade_start, fades to 0 by fade_end."""
    mask = Image.new("L", (w, h), 0)
    px = mask.load()
    for x in range(w):
        if x <= fade_start:
            v = 255
        elif x >= fade_end:
            v = 0
        else:
            v = int(255 * (1 - (x - fade_start) / (fade_end - fade_start)))
        for y in range(h):
            px[x, y] = v
    return mask

def load_logo():
    logo = Image.open(os.path.join(ROOT, "logo-white.webp")).convert("RGBA")
    target_h = 42
    r = target_h / logo.height
    logo = logo.resize((int(logo.width * r), target_h), Image.LANCZOS)
    return logo

def paste_logo(canvas):
    logo = load_logo()
    canvas.paste(logo, (64, 52), logo)

def draw_eyebrow(draw, text, x, y):
    f = font(800, 23)
    draw.text((x, y), text.upper(), font=f, fill=ACCENT)
    return f.getbbox(text.upper())[3]

def draw_footer(draw, canvas_w, canvas_h):
    f = font(700, 20)
    draw.text((64, canvas_h - 56), "aircraft2sell.eu", font=f, fill=MUTED)

CATEGORY_LABELS = {
    "Achat": "Guide d'achat",
    "Vente": "Vendre un avion",
    "Finance": "Financement & fiscalité",
    "Assurance": "Assurance aéronef",
    "Pilote": "Formation pilote",
    "Inspection": "Inspection & entretien",
    "Pays": "Acheter en Europe",
    "Aide": "Aide",
}

def render_model(slug, title, badge, model_img_path, out_path):
    canvas = Image.new("RGB", (W, H), NAVY)
    # photo on right 620..1200
    photo_x0 = 600
    photo = Image.open(model_img_path).convert("RGB")
    pw, ph = photo.size
    target_w, target_h = W - photo_x0, H
    target_ratio = target_w / target_h
    if pw / ph > target_ratio:
        nw = int(ph * target_ratio)
        x0 = (pw - nw) // 2
        photo = photo.crop((x0, 0, x0 + nw, ph))
    else:
        nh = int(pw / target_ratio)
        y0 = (ph - nh) // 3
        photo = photo.crop((0, y0, pw, y0 + nh))
    photo = photo.resize((target_w, target_h), Image.LANCZOS)
    # darken uniformly for brand tint + legibility
    dark = Image.new("RGB", photo.size, NAVY_DEEP)
    photo = Image.blend(photo, dark, 0.38)
    canvas.paste(photo, (photo_x0, 0))
    # fade navy over the left part of the photo into the solid navy background
    fade_layer = Image.new("RGB", (W, H), NAVY)
    mask = horizontal_fade_mask(W, H, photo_x0 - 40, photo_x0 + 260)
    canvas.paste(fade_layer, (0, 0), mask)

    draw = ImageDraw.Draw(canvas)
    paste_logo(canvas)
    label = CATEGORY_LABELS.get(badge, badge or "Guide")
    draw_eyebrow(draw, label, 64, 150)
    f, lines, size = fit_title(draw, title, max_width=500, start_size=56, min_size=34, max_lines=4)
    line_h = int(size * 1.18)
    total_h = line_h * len(lines)
    y = 196
    for ln in lines:
        draw.text((64, y), ln, font=f, fill=WHITE)
        y += line_h
    draw_footer(draw, W, H)
    canvas.save(out_path, "PNG")

def render_topic(slug, title, badge, out_path):
    canvas = vertical_gradient(W, H, NAVY, NAVY_DEEP)
    draw = ImageDraw.Draw(canvas)
    # subtle plane icon, large, bottom-right, very low opacity
    plane = Image.open(PLANE_PNG).convert("RGBA")
    plane = plane.resize((420, 420), Image.LANCZOS)
    alpha = plane.split()[3].point(lambda a: int(a * 0.07))
    plane.putalpha(alpha)
    canvas.paste(plane, (W - 460, H - 460), plane)

    paste_logo(canvas)
    label = CATEGORY_LABELS.get(badge, badge or "Guide")
    draw_eyebrow(draw, label, 64, 180)
    f, lines, size = fit_title(draw, title, max_width=920, start_size=58, min_size=38, max_lines=3)
    line_h = int(size * 1.2)
    y = 226
    for ln in lines:
        draw.text((64, y), ln, font=f, fill=WHITE)
        y += line_h
    draw_footer(draw, W, H)
    canvas.save(out_path, "PNG")

def process(article, images_dir):
    slug = article["href"].replace(".html", "")
    title = article["title"]
    badge = article.get("badge")
    img = article.get("img")
    out_path = os.path.join(OUT_DIR, f"og-{slug}.png")
    if img and img.startswith("model-"):
        model_path = os.path.join(images_dir, img + ".jpg")
        render_model(slug, title, badge, model_path, out_path)
    else:
        render_topic(slug, title, badge, out_path)
    return out_path

if __name__ == "__main__":
    articles = json.load(open("/tmp/blog_articles.json", encoding="utf-8"))
    images_dir = os.path.join(ROOT, "images")
    targets = sys.argv[1:]
    if targets and targets[0] != "--all":
        articles = [a for a in articles if a["href"] in targets]
    for a in articles:
        p = process(a, images_dir)
        print(p)
