# The themes example's bundle: the controls (examples/themes/ctl_*.json) and every theme's token sets
# (examples/themes/tokens/<theme>.json: <theme>-light, <theme>-dark), with $themes selecting them - "Style/<theme>" and
# "Mode/light" / "Mode/dark" - into demo/themes.json, for demo/themes.html. Run from the website folder:
#   python tools/themes-controls.py && python tools/themes-page.py
import json, os

SRC = os.path.join("examples", "themes")
STYLES = [
    ("fluent", "Windows 11"),
    ("aqua", "macOS"),
    ("breeze", "KDE Plasma"),
    ("adwaita", "GNOME"),
    ("cupertino", "iOS"),
    ("material", "Android"),
]
components = {
    f[:-5]: json.load(open(os.path.join(SRC, f), encoding="utf-8"))
    for f in sorted(os.listdir(SRC))
    if f.startswith("ctl_") and f.endswith(".json")
}
tokens, order, themes = {}, [], []
for key, label in STYLES:
    sets = json.load(open(os.path.join(SRC, "tokens", key + ".json"), encoding="utf-8"))
    for mode in ("light", "dark"):
        name = f"{key}-{mode}"
        tokens[name] = sets[name]
        order.append(name)
# (a theme a style and an appearance: "Style/fluent" with "Mode/dark" picks fluent-dark)
for key, label in STYLES:
    themes.append({"name": key, "group": "Style", "label": label, "selectedTokenSets": {}})
for mode in ("light", "dark"):
    themes.append({"name": mode, "group": "Mode", "selectedTokenSets": {}})
# (each pair's set: enabled by the style theme only together with its mode - so one set per style and mode, enabled by
# a theme of its own; the page activates "Style/<key>-<mode>")
themes = [
    {
        "name": f"{key}-{mode}",
        "group": "Style",
        "label": f"{label}, {mode}",
        "selectedTokenSets": {f"{key}-{mode}": "enabled"},
    }
    for key, label in STYLES
    for mode in ("light", "dark")
]
tokens["$themes"] = themes
tokens["$metadata"] = {"tokenSetOrder": order, "activeThemes": ["Style/fluent-light"]}
json.dump(
    {"spec": "0.1", "components": components, "tokens": tokens, "styles": [{"key": k, "label": l} for k, l in STYLES]},
    open(os.path.join("demo", "themes.json"), "w", encoding="utf-8"),
)
print(len(components), "components,", len(order), "token sets")
