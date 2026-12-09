"""Build web/index.html (desktop website version of Sway) from web/template.html.
Fills in the same tools/strings_*.py dictionaries the app uses (all keys, all 6 languages) and the
Telebirr number / Telegram support handle from PaymentConfig in app/.../data/Models.kt.
Run:  python tools/gen_web.py   (from the project root)"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
ns = {}
for f in ["strings_en", "strings_am", "strings_ti", "strings_ar", "strings_om", "strings_so"]:
    exec(open(os.path.join(HERE, f + ".py"), encoding="utf-8").read(), ns)
data = {"en": ns["EN"], "am": ns["AM"], "ti": ns["TI"], "ar": ns["AR"], "om": ns["OM"], "so": ns["SO"]}

# The payment details live in the Android app repo (tebesa-last-app). Point MODELS_KT at its Models.kt, e.g.
#   MODELS_KT=../tebesa-last-app/app/src/main/java/app/sway/data/Models.kt python tools/gen_web.py
MODELS_KT = os.environ.get("MODELS_KT") or os.path.join(ROOT, "app", "src", "main", "java", "app", "sway", "data", "Models.kt")
if not os.path.exists(MODELS_KT):
    raise SystemExit("Models.kt not found. Set MODELS_KT to the path of tebesa-last-app/app/src/main/java/app/sway/data/Models.kt")
models = open(MODELS_KT, encoding="utf-8").read()
telebirr = re.search(r'TELEBIRR_NUMBER\s*=\s*"([^"]+)"', models).group(1)
telegram = re.search(r'TELEGRAM_SUPPORT\s*=\s*"([^"]+)"', models).group(1)

strings_js = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
tpl = open(os.path.join(ROOT, "web", "template.html"), encoding="utf-8").read()
out = (tpl.replace("/*__STRINGS__*/", strings_js)
          .replace("__TELEBIRR__", telebirr)
          .replace("__TELEGRAM__", telegram))
open(os.path.join(ROOT, "web", "index.html"), "w", encoding="utf-8", newline="\n").write(out)
print("wrote web/index.html:", len(data["en"]), "English strings,", ", ".join(f"{k}={len(v)}" for k, v in data.items()))
