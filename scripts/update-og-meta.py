#!/usr/bin/env python3
"""Met à jour og:image/twitter:image de chaque article vers son image dédiée.
Lit /tmp/blog_articles.json, modifie <slug>.html en place."""
import json, re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
articles = json.load(open("/tmp/blog_articles.json", encoding="utf-8"))

OG_RE = re.compile(r'<meta property="og:image" content="[^"]*">\n?')
TW_RE = re.compile(r'<meta name="twitter:image" content="[^"]*">\n?')
OGW_RE = re.compile(r'<meta property="og:image:width" content="[^"]*">\n?')
OGH_RE = re.compile(r'<meta property="og:image:height" content="[^"]*">\n?')

changed = []
for a in articles:
    slug = a["href"].replace(".html", "")
    path = os.path.join(ROOT, a["href"])
    if not os.path.exists(path):
        print("MISSING", path)
        continue
    html = open(path, encoding="utf-8").read()
    new_url = f"https://aircraft2sell.eu/og/og-{slug}.png"
    block = (
        f'<meta property="og:image" content="{new_url}">\n'
        f'<meta property="og:image:width" content="1200">\n'
        f'<meta property="og:image:height" content="630">\n'
        f'<meta name="twitter:image" content="{new_url}">\n'
    )
    # strip any pre-existing variants of these 4 tags, then insert block where og:image was
    if not OG_RE.search(html):
        print("NO og:image TAG", path)
        continue
    html2 = OGW_RE.sub("", html)
    html2 = OGH_RE.sub("", html2)
    html2 = TW_RE.sub("", html2)
    html2 = OG_RE.sub(block, html2, count=1)
    if html2 != html:
        open(path, "w", encoding="utf-8").write(html2)
        changed.append(a["href"])

print(f"Updated {len(changed)}/{len(articles)} files")
json.dump(changed, open("/tmp/og_updated_files.json", "w"))
