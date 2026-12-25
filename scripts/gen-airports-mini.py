#!/usr/bin/env python3
"""Regenere airports-data-mini.js depuis airports-data.js, limite aux codes
aeroport reellement presents dans listings.airport (Supabase). Evite de
charger le dataset complet (19786 entrees, ~336 Ko gzip) sur les pages qui ne
font qu'un lookup ponctuel par annonce (listing-page.html, estimation.html...).

Usage: python3 scripts/gen-airports-mini.py
Necessite SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY dans l'environnement ou le
.env du profil Hermes (~/.hermes/profiles/aircraft2sell/.env).
"""
import json
import os
import re
import subprocess
import urllib.request

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV_PATH = os.path.expanduser("~/.hermes/profiles/aircraft2sell/.env")


def load_env():
    env = dict(os.environ)
    if os.path.exists(ENV_PATH):
        for line in open(ENV_PATH):
            line = line.rstrip("\n")
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env.setdefault(k, v)
    return env


def fetch_used_codes(env):
    url = env["SUPABASE_URL"]
    key = env["SUPABASE_SERVICE_ROLE_KEY"]
    req = urllib.request.Request(
        url + "/rest/v1/listings?select=airport&airport=not.is.null&limit=5000",
        headers={"apikey": key, "Authorization": "Bearer " + key},
    )
    data = json.loads(urllib.request.urlopen(req).read())
    return sorted({d["airport"].strip().upper() for d in data if d.get("airport")})


def load_full_dataset():
    js_path = os.path.join(REPO_ROOT, "airports-data.js")
    src = open(js_path, encoding="utf-8").read()
    m = re.search(r"A2S_AIRPORTS\s*=\s*(\{.*\})\s*;?\s*$", src, re.S)
    if not m:
        raise RuntimeError("Format inattendu dans airports-data.js")
    # Le fichier source est du JS (clés non quotées) ; on passe par node pour
    # l'évaluer fidèlement plutôt que de réinventer un parseur JS maison.
    # (argv trop long pour -e avec un fichier de ~1 Mo : passer par un fichier tmp.)
    import tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as tmp:
        tmp.write(src + "\nconsole.log(JSON.stringify(A2S_AIRPORTS));\n")
        tmp_path = tmp.name
    try:
        out = subprocess.run(["node", tmp_path], capture_output=True, text=True, cwd=REPO_ROOT, check=True)
    finally:
        os.unlink(tmp_path)
    return json.loads(out.stdout)


def main():
    env = load_env()
    used = fetch_used_codes(env)
    full = load_full_dataset()
    mini = {c: full[c] for c in used if c in full}
    missing = [c for c in used if c not in full]
    header = (
        "/* ==========================================================================\n"
        "   Aircraft2Sell -- Aerodromes utilises par les annonces en cours (sous-ensemble)\n"
        "   --------------------------------------------------------------------------\n"
        "   Genere par scripts/gen-airports-mini.py depuis airports-data.js, limite aux\n"
        "   codes reellement presents dans listings.airport (evite de charger les ~20000\n"
        "   aerodromes mondiaux sur une page qui ne fait qu'un lookup ponctuel par annonce,\n"
        "   ex. listing-page.html / estimation.html). Un code absent ici retombe simplement\n"
        "   sur l'affichage du code brut (airportLabel) -- jamais une erreur.\n"
        "   ========================================================================== */\n"
        "var A2S_AIRPORTS_MINI="
    )
    out_path = os.path.join(REPO_ROOT, "airports-data-mini.js")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(header + json.dumps(mini, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"{len(mini)} aerodromes ecrits dans airports-data-mini.js "
          f"({os.path.getsize(out_path)} octets, vs {os.path.getsize(os.path.join(REPO_ROOT,'airports-data.js'))} pour le fichier complet)")
    if missing:
        print(f"Codes listings sans correspondance dans airports-data.js (deja non resolus avant ce changement) : {missing}")


if __name__ == "__main__":
    main()
