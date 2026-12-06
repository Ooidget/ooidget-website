# The themed controls (examples/themes): button, slider, text input, tabs, scrollbar, text area, tooltip, title bar and
# the message dialog that holds them - written out as component files. Each draws only from the token contract
# (examples/themes/CONTRACT.md): its colours, sizes and effects are token references, and what changes in structure from
# one platform to another (a tab's mark, a slider's thumb, the title bar's buttons, the button row) is an expression over
# env.tokens. Run from the website folder:  python tools/themes-controls.py
import json, os

OUT = os.path.join("examples", "themes")
T = lambda name: f'env.tokens["{name}"]'  # (a token's value, in an expression)
# (a control's hover and press, eased over the theme's own durations and curve: m.hov and m.prs, 0..1)
MOTIONS = {
    "hov": {"follow": "ui.hover && !ui.down ? 1 : 0", "duration": "{motion.hover}", "easing": "{motion.easing}"},
    "prs": {"follow": "ui.down ? 1 : 0", "duration": "{motion.press}", "easing": "{motion.easing}"},
}
# (three fills cross-faded by them - at rest, hovered, pressed - their weights adding to one)
W_REST, W_HOV, W_PRS = "(1 - (m.hov || 0)) * (1 - (m.prs || 0))", "(m.hov || 0) * (1 - (m.prs || 0))", "(m.prs || 0)"
R = lambda name: "{" + name + "}"  # (a token reference, as a value)


def rect(boxExpr, effects, **kw):
    l = {"shape": "rect", "boxExpr": boxExpr, "effects": effects}
    l.update(kw)
    return l


def fill(c):
    return {"type": "fill", "color": c}


def stroke(c, w):
    return {"type": "stroke", "width": w, "color": c, "position": "inside"}


def shadow(prefix):
    return {
        "type": "dropShadow",
        "blur": R(prefix + "ShadowBlur") if prefix.endswith(("thumb",)) else R(prefix + ".shadowBlur"),
        "y": R(prefix + ".shadowY"),
        "color": R(prefix + ".shadowColor"),
    }


def shadowOf(blur, y, color):
    return {"type": "dropShadow", "blur": R(blur), "y": R(y), "color": R(color)}


def save(name, about, widget):
    json.dump(
        {"spec": "0.1", "about": about, "widget": widget},
        open(os.path.join(OUT, name + ".json"), "w", encoding="utf-8"),
        indent=1,
        ensure_ascii=False,
    )


# ---- button: its fill over the page (as the platform paints it), its border a ring round it with a bottom edge of its
# own colour, its label - by state; the accent kind. The dialog's buttons: the same at the alert's height and radius
def button(name, about, hTok, rTok, wTok):
    bh = T(hTok)
    radius = R(rTok)
    box = f"[0, (ui.h - {bh}) / 2, ui.w, {bh}]"
    edge = f"(() => {{ const b = {T('button.borderWidth')}, r = {T(rTok)}; return [r, (ui.h + {bh}) / 2 - b, Math.max(0, ui.w - 2 * r), b] }})()"

    def kind(k, when):
        p = "button." + (k + "." if k else "")
        fx = lambda state: R(p + state)
        return [
            rect(box, [fill(fx("fill"))], radius=radius, opacityExpr=W_REST, when=when),
            rect(
                box,
                [fill(fx("fillHover"))],
                radius=radius,
                opacityExpr=W_HOV,
                when=f"({when}) && (m.hov || 0) * (1 - (m.prs || 0)) > 0.002",
            ),
            rect(
                box,
                [fill(fx("fillPressed"))],
                radius=radius,
                opacityExpr=W_PRS,
                when=f"({when}) && (m.prs || 0) > 0.002",
            ),
            rect(
                box,
                [stroke(fx("border"), R("button.borderWidth"))],
                radius=radius,
                when=f"({when}) && {T('button.borderWidth')} > 0",
            ),
            rect(edge, [fill(fx("borderBottom"))], when=f"({when}) && {T('button.borderWidth')} > 0"),
        ]

    layers = [
        rect(
            box,
            [shadowOf("button.shadowBlur", "button.shadowY", "button.shadowColor")],
            radius=radius,
            when=f"{T('button.shadowBlur')} > 0",
        )
    ]
    layers += kind("", "!s.accent") + kind("accent", "s.accent")
    layers += [
        {
            "text": "s.label",
            "boxExpr": box,
            "align": "center",
            "size": R("font.size"),
            "font": R("font.family"),
            "weight": R("button.fontWeight"),
            "color": R("button.text"),
            "when": "!s.accent && !ui.down",
        },
        {
            "text": "s.label",
            "boxExpr": box,
            "align": "center",
            "size": R("font.size"),
            "font": R("font.family"),
            "weight": R("button.fontWeight"),
            "color": R("button.textPressed"),
            "when": "!s.accent && ui.down",
        },
        {
            "text": "s.label",
            "boxExpr": box,
            "align": "center",
            "size": R("font.size"),
            "font": R("font.family"),
            "weight": R(wTok),
            "color": R("button.accent.text"),
            "when": "s.accent",
        },
        focusRing(box, radius),
    ]
    save(
        name,
        about,
        {
            "size": [96, 44],
            "role": "button",
            "label": "s.label",
            "focusable": True,
            "tooltip": "s.tip",
            "motions": MOTIONS,
            "state": {"label": "Button", "accent": False, "tip": ""},
            "interaction": "({ click(s) { return { $cmd: 'pressed', $args: { label: s.label } } }, key(s, k) { if (k.key === 'Enter' || k.key === ' ') return { $cmd: 'pressed', $args: { label: s.label } } } })",
            "layers": layers,
        },
    )


focusRing = lambda boxE, radius: rect(
    f"(() => {{ const o = {T('focus.offset')} + {T('focus.width')}, b = {boxE}; return [b[0] - o, b[1] - o, b[2] + 2 * o, b[3] + 2 * o] }})()",
    [stroke(R("focus.color"), R("focus.width"))],
    radius=radius if radius.startswith("calc") else "calc(" + radius + " + {focus.offset} + {focus.width})",
    when="ui.focusVisible",
)
button(
    "ctl_button",
    "A push button: the default kind, or the accent kind (accent: true).",
    "button.height",
    "button.radius",
    "button.accent.fontWeight",
)
button(
    "ctl_dlgbutton",
    "A dialog's button: a push button at the alert's own height and radius.",
    "dialog.buttonHeight",
    "dialog.buttonRadius",
    "dialog.buttonWeight",
)

# ---- slider: a track, its filled part, a thumb (a circle with an optional inner dot, or Material's bar with gaps)
th, tw, gh = T("slider.thumbHeight"), T("slider.thumbWidth"), T("slider.trackHeight")
pad = f"Math.max({tw}, {th}) / 2"
span = f"(ui.w - 2 * ({pad}))"
cx = f"({pad} + {span} * s.value)"
cy = "(ui.h / 2)"
gap = T("slider.gap")
slider_layers = [
    rect(
        f"(() => {{ const x0 = {cx} + {tw} / 2 + {gap}; return [x0, {cy} - {gh} / 2, Math.max(0, ui.w - {pad} + {gh} / 2 - x0), {gh}] }})()",
        [fill(R("slider.track"))],
        radius=R("slider.trackRadius"),
    ),
    rect(
        f"(() => {{ const x1 = {cx} - {tw} / 2 - {gap}; return [{pad} - {gh} / 2, {cy} - {gh} / 2, Math.max(0, x1 - {pad} + {gh} / 2), {gh}] }})()",
        [fill(R("slider.fill"))],
        radius=R("slider.trackRadius"),
        opacityExpr="1 - (m.hov || 0)",
    ),
    rect(
        f"(() => {{ const x1 = {cx} - {tw} / 2 - {gap}; return [{pad} - {gh} / 2, {cy} - {gh} / 2, Math.max(0, x1 - {pad} + {gh} / 2), {gh}] }})()",
        [fill(R("slider.fillHover"))],
        radius=R("slider.trackRadius"),
        opacityExpr="m.hov || 0",
        when="(m.hov || 0) > 0.002",
    ),
    rect(
        f"[{cx} - {tw} / 2, {cy} - {th} / 2, {tw}, {th}]",
        [
            shadowOf("slider.thumbShadowBlur", "slider.thumbShadowY", "slider.thumbShadowColor"),
            fill(R("slider.thumbFill")),
            stroke(R("slider.thumbBorder"), R("slider.thumbBorderWidth")),
        ],
        radius="calc(min({slider.thumbWidth}, {slider.thumbHeight}) / 2)",
    ),
    rect(
        f"[{cx} - {tw} / 2, {cy} - {th} / 2, {tw}, {th}]",
        [
            shadowOf("slider.thumbShadowBlur", "slider.thumbShadowY", "slider.thumbShadowColor"),
            fill(R("slider.thumbFillHover")),
            stroke(R("slider.thumbBorder"), R("slider.thumbBorderWidth")),
        ],
        radius="calc(min({slider.thumbWidth}, {slider.thumbHeight}) / 2)",
        opacityExpr="m.hov || 0",
        when="(m.hov || 0) > 0.002",
    ),
    rect(
        f"(() => {{ const h = m.hov || 0, q = m.prs || 0, d = ({T('slider.dot')} + ({T('slider.dotHover')} - {T('slider.dot')}) * h) * (1 - q) + {T('slider.dotPressed')} * q; return [{cx} - d / 2, {cy} - d / 2, d, d] }})()",
        [fill(R("slider.dotColor"))],
        shape="circle",
        when=f"{T('slider.dot')} > 0",
    ),
    focusRing(
        f"[{cx} - {tw} / 2, {cy} - {th} / 2, {tw}, {th}]",
        "calc(min({slider.thumbWidth}, {slider.thumbHeight}) / 2 + {focus.offset} + {focus.width})",
    ),
    # (its tick marks: slider.ticks dots, evenly along the travel, slider.tickGap under the track)
    {
        "shape": "path",
        "pathExpr": f"(() => {{ const n = {T('slider.ticks')}, r = {T('slider.tickSize')} / 2, y = {cy} + {gh} / 2 + {T('slider.tickGap')} + r; let d = ''; for (let i = 0; i < n; ++i) {{ const x = {pad} + {span} * (n > 1 ? i / (n - 1) : 0); d += `M${{x - r}} ${{y}} L${{x}} ${{y - r}} L${{x + r}} ${{y}} L${{x}} ${{y + r}} Z ` }} return d }})()",
        "effects": [fill(R("slider.tickColor"))],
        "when": f"{T('slider.ticks')} > 0",
    },
]
move = f"Math.min(1, Math.max(0, (ui.x - {pad}) / {span}))"
save(
    "ctl_slider",
    "A horizontal slider: press or drag to set its value; arrow keys step it.",
    {
        "size": [200, 48],
        "role": "slider",
        "motions": {
            "hov": {"follow": "ui.hover || ui.down ? 1 : 0", "duration": "{motion.hover}", "easing": "{motion.easing}"},
            "prs": MOTIONS["prs"],
        },
        "label": "'Volume'",
        "focusable": True,
        "aria": {
            "valuenow": "Math.round(s.value * 100)",
            "valuemin": "0",
            "valuemax": "100",
            "valuetext": "Math.round(s.value * 100) + '%'",
            "orientation": "'horizontal'",
        },
        "tooltip": "'Volume ' + Math.round(s.value * 100) + '%'",
        "tooltipLive": True,
        "state": {"value": 0.4},
        "interaction": f"({{ press(s, ui) {{ return {{ value: {move.replace('ui.', 'ui.')} }} }}, drag(s0, dx, dy, ui) {{ return {{ value: {move} }} }}, key(s, k) {{ const v = {{ ArrowRight: s.value + 0.01, ArrowUp: s.value + 0.01, ArrowLeft: s.value - 0.01, ArrowDown: s.value - 0.01, PageUp: s.value + 0.1, PageDown: s.value - 0.1, Home: 0, End: 1 }}[k.key]; if (v != null) return {{ value: Math.round(Math.min(1, Math.max(0, v)) * 100) / 100 }} }} }})",
        "layers": slider_layers,
    },
)


# ---- text input (and the text area): its field, border or underline, the text being edited
def field(name, about, size, multiline):
    hgt = T("textarea.height") if multiline else T("input.height")
    fb = f"[0, {'0' if multiline else f'(ui.h - {hgt}) / 2'}, ui.w, {hgt}]"
    under = lambda w: (
        f"(() => {{ const f = {fb}, u = {T(w)}, i = {T('input.underlineInset')}; return [f[0] + i, f[1] + f[3] - u, f[2] - 2 * i, u] }})()"
    )
    layers = [
        rect(fb, [fill(R("input.fill"))], radius=R("input.radius"), opacityExpr="1 - (m.hov || 0)", when="!ui.focused"),
        rect(
            fb,
            [fill(R("input.fillHover"))],
            radius=R("input.radius"),
            opacityExpr="m.hov || 0",
            when="!ui.focused && (m.hov || 0) > 0.002",
        ),
        rect(fb, [fill(R("input.fillFocus"))], radius=R("input.radius"), when="ui.focused"),
        rect(
            fb,
            [stroke(R("input.border"), R("input.borderWidth"))],
            radius=R("input.radius"),
            when=f"!ui.focused && {T('input.borderWidth')} > 0",
        ),
        rect(
            fb,
            [stroke(R("input.borderFocus"), R("input.borderWidth"))],
            radius=R("input.radius"),
            when=f"ui.focused && {T('input.borderWidth')} > 0",
        ),
        rect(
            under("input.underline"),
            [fill(R("input.underlineColor"))],
            when=f"!ui.focused && {T('input.underline')} > 0",
        ),
        rect(
            under("input.underlineFocus"),
            [fill(R("input.underlineColorFocus"))],
            when=f"ui.focused && {T('input.underlineFocus')} > 0",
        ),
        # (the text: the runtime's editor - caret, selection, keys, clipboard, undo, the text menu - one line in a field,
        # wrapped in a text area, scrolled by its "top" with its height written to "textH")
        {
            "boxExpr": f"(() => {{ const f = {fb}, p = {T('input.padX')}; return [f[0] + p, f[1] + {'p * 0.6' if multiline else '0'}, f[2] - 2 * p{' - ' + T('scrollbar.size') if multiline else ''}, {'f[3] - p * 1.2' if multiline else 'f[3]'}] }})()",
            "size": R("input.textSize"),
            "font": R("font.family"),
            "color": R("input.text"),
            "input": {
                "text": True,
                "value": "s.text",
                "commit": "({ text: v })",
                "caret": R("input.caret"),
                "selection": R("color.accent"),
            }
            | ({"multiline": True, "scroll": "top", "contentHeight": "textH"} if multiline else {}),
        },
        {
            "text": "s.placeholder",
            "boxExpr": f"(() => {{ const f = {fb}, p = {T('input.padX')}; return [f[0] + p, f[1] + {'p * 0.6' if multiline else '0'}, f[2] - 2 * p, {'20' if multiline else 'f[3]'}] }})()",
            "size": R("input.textSize"),
            "font": R("font.family"),
            "color": R("input.placeholder"),
            "when": "!s.text && !ui.focused",
        },
        focusRing(fb, R("input.radius")) | {"when": f"ui.focusVisible && {T('input.focusRing')} > 0"},
    ]
    extra = {}
    if multiline:
        pX = T("input.padX")
        vis = f"(ui.h - {pX} * 1.2)"  # (the text's visible height)
        # (its scrollbar: the thumb's length the share of the text shown, its place how far it is scrolled, its track
        # always clear of the arrows' room. Hovered, it grows across - about its own middle line, the expanded thumb's -
        # and the arrows fade in, both eased by m.hov: as Windows 11's)
        arr = f"({T('scrollbar.arrows')} > 0 ? 14 : 2)"
        thumb = (
            f"(() => {{ const vis = {vis}, all = Math.max(vis, s.textH || 0), room = Math.max(1, all - vis), a = {arr}, run = ui.h - 2 * a, len = Math.max(16, run * vis / all), "
            f"w = {T('scrollbar.thumb')} + ({T('scrollbar.thumbHover')} - {T('scrollbar.thumb')}) * (m.hov || 0), mid = ui.w - {T('scrollbar.inset')} - {T('scrollbar.thumbHover')} / 2; "
            f"return [mid - w / 2, a + (run - len) * Math.min(1, (s.top || 0) / room), w, len] }})()"
        )
        more = f"(s.textH || 0) > {vis} + 0.5"
        arrows = {
            "pathExpr": f"(() => {{ const c = ui.w - {T('scrollbar.inset')} - {T('scrollbar.thumbHover')} / 2; return `M${{c - 3}} 9 L${{c}} 5 L${{c + 3}} 9 Z M${{c - 3}} ${{ui.h - 9}} L${{c}} ${{ui.h - 5}} L${{c + 3}} ${{ui.h - 9}} Z` }})()",
            "effects": [fill(R("scrollbar.arrowColor"))],
            "opacityExpr": "m.hov || 0",
            "when": f"{T('scrollbar.arrows')} > 0 && {more} && (m.hov || 0) > 0.01",
        }
        layers.insert(
            -1,
            rect(
                thumb,
                [fill(R("scrollbar.thumbColor"))],
                radius="calc(min({scrollbar.radius}, {scrollbar.thumbHover} / 2))",
                when=more,
            ),
        )
        layers.insert(-1, arrows)
        # (the wheel scrolls it; a drag along the bar scrolls by the thumb's travel; the arrows step a line)
        room = f"Math.max(0, (s.textH || 0) - (ui.h - {pX} * 1.2))"
        beh = (
            "({ wheel(s, d, ui) { const room = "
            + room
            + "; const to = Math.min(room, Math.max(0, (s.top || 0) - d * 48)); if (to !== (s.top || 0)) return { top: to } }, "
            # (the thumb stays under the pointer: a pixel along its travel - the track less the thumb, as drawn - is
            # the room it scrolls over that travel)
            "drag(s0, dx, dy, ui) { if (ui.region !== 'bar') return; const vis = ui.h - "
            + pX
            + " * 1.2, all = Math.max(vis, s0.textH || 0), room = all - vis; "
            "const a = "
            + T("scrollbar.arrows")
            + " > 0 ? 14 : 2, run = ui.h - 2 * a, len = Math.max(16, run * vis / all), travel = Math.max(1, run - len); "
            "return { top: Math.min(room, Math.max(0, (s0.top || 0) + dy * room / travel)) } }, "
            "press(s, ui) { if (ui.region !== 'bar') return; const room = " + room + "; "
            "if (ui.y < 16) return { top: Math.max(0, (s.top || 0) - 20) }; if (ui.y > ui.h - 16) return { top: Math.min(room, (s.top || 0) + 20) } } })"
        )
        # (hov: the hover eased - Windows 11's scrollbar expanding over 167 ms on its decelerating curve)
        extra = {
            "regions": {"bar": {"r": 0, "t": 0, "b": 0, "w": 14}},
            "interaction": beh,
            "motions": {
                "hov": {"follow": "ui.hover ? 1 : 0", "duration": "{motion.expand}", "easing": "{motion.easing}"}
            },
        }
    sample = (
        "Release notes\nThe controls follow the platform's own measurements: heights, radii, colours and focus rings, in light and dark. "
        "Each platform style is a theme: a set of design tokens, one per appearance. The components draw only from those tokens, so switching "
        "the theme changes every control at once, without changing the components themselves.\n\nWhat is new: tabs drawn as each platform draws "
        "them, text fields with a caret, selection, undo and the clipboard, a slider whose value shows as you drag, and this text area, which "
        "scrolls with the wheel, its scrollbar or the caret.\n\nTry it: select a word with a double click, a paragraph with three, or right-click "
        "for Cut, Copy and Paste."
    )
    if not multiline:
        extra = {"motions": {"hov": MOTIONS["hov"]}}
    save(
        name,
        about,
        {
            "size": size,
            "role": "textbox",
            "label": "s.label || s.placeholder",
            "focusable": True,
            "aria": {"placeholder": "s.placeholder"} | ({"multiline": "true"} if multiline else {}),
            "state": {"text": "", "placeholder": "Name"}
            | ({"text": sample, "top": 0, "textH": 0, "label": "Release notes"} if multiline else {}),
            "layers": layers,
        }
        | extra,
    )


field("ctl_input", "A single-line text input: click it and type.", [200, 40], False)
field("ctl_textarea", "A multi-line text area with a scrollbar.", [260, 120], True)

# ---- scrollbar (vertical): the track, the thumb - narrow at rest, wider hovered - and the arrows where the platform has them
sz = T("scrollbar.size")
thumb = lambda bw: (
    f"(() => {{ const w = {T(bw)}, i = {T('scrollbar.inset')}, a = {T('scrollbar.arrows')} > 0 && ui.hover ? 14 : 0, len = (ui.h - 2 * a) * s.span; return [ui.w - i - w, a + (ui.h - 2 * a - len) * s.at, w, len] }})()"
)
save(
    "ctl_scrollbar",
    "A vertical scrollbar: its thumb, track and (where the platform has them) arrows.",
    {
        "size": [16, 100],
        "state": {"at": 0.0, "span": 0.45},
        "interaction": "({ drag(s0, dx, dy, ui) { return { at: Math.min(1, Math.max(0, s0.at + dy / (ui.h * (1 - s0.span)))) } } })",
        "layers": [
            rect(f"[ui.w - {sz}, 0, {sz}, ui.h]", [fill(R("scrollbar.track"))], when="!ui.hover"),
            rect(f"[ui.w - {sz}, 0, {sz}, ui.h]", [fill(R("scrollbar.trackHover"))], when="ui.hover"),
            rect(
                thumb("scrollbar.thumb"),
                [fill(R("scrollbar.thumbColor")), stroke(R("scrollbar.thumbBorder"), 1)],
                radius=R("scrollbar.radius"),
                when="!ui.hover",
            ),
            rect(
                thumb("scrollbar.thumbHover"),
                [fill(R("scrollbar.thumbColorHover")), stroke(R("scrollbar.thumbBorder"), 1)],
                radius=R("scrollbar.radius"),
                when="ui.hover",
            ),
            {
                "pathExpr": f"(() => {{ const c = ui.w - {sz} / 2; return `M${{c - 3}} 9 L${{c}} 5 L${{c + 3}} 9 Z M${{c - 3}} ${{ui.h - 9}} L${{c}} ${{ui.h - 5}} L${{c + 3}} ${{ui.h - 9}} Z` }})()",
                "effects": [fill(R("scrollbar.arrowColor"))],
                "when": f"{T('scrollbar.arrows')} > 0 && ui.hover",
            },
        ],
    },
)

# ---- context menu (the runtime's text menu, and any behaviour's $menu): its surface, its rows - hovered, disabled, a
# shortcut at the right, separators - as the platform draws them
rows = (
    "(() => { const t = env.tokens, it = s.items || [], pad = s.pad, row = s.row, sep = s.separator, w = ui.w; let y = pad, o = ''; "
    "const ff = String(t['font.family']).replace(/\"/g, \"'\"); "
    'it.forEach((m, i) => { if (m.separator) { o += `<rect x="${t[\'menu.separatorInset\']}" y="${y + sep / 2 - 0.5}" width="${w - 2 * t[\'menu.separatorInset\']}" height="1" fill="${t[\'menu.separatorColor\']}"/>`; y += sep; return } '
    "const on = i === s.hover && !m.disabled; "
    "if (on) o += `<rect x=\"${t['menu.itemInset']}\" y=\"${y + t['menu.itemGap'] / 2}\" width=\"${w - 2 * t['menu.itemInset']}\" height=\"${row - t['menu.itemGap']}\" rx=\"${t['menu.itemRadius']}\" fill=\"${t['menu.hover']}\"/>`; "
    "const ink = m.disabled ? t['menu.textDisabled'] : on ? t['menu.textHover'] : t['menu.text'], base = y + row / 2 + t['menu.fontSize'] * 0.35; "
    'o += `<text x="${t[\'menu.padX\']}" y="${base}" font-family="${ff}" font-size="${t[\'menu.fontSize\']}" fill="${ink}">${m.label}</text>`; '
    'if (m.shortcut) o += `<text x="${w - t[\'menu.padX\']}" y="${base}" text-anchor="end" font-family="${ff}" font-size="${t[\'menu.fontSize\']}" fill="${m.disabled ? t[\'menu.textDisabled\'] : t[\'menu.shortcut\']}">${m.shortcut}</text>`; '
    "y += row }); return o })()"
)
save(
    "ctl_menu",
    "A context menu: the runtime's text menu (Cut, Copy, Paste), and any behaviour's.",
    {
        "size": [240, 200],
        "state": {"items": [], "hover": -1},
        "scales": False,
        "menu": {"row": "{menu.row}", "separator": "{menu.separatorHeight}", "pad": "{menu.pad}"},
        "layers": [
            rect(
                "[0, 0, ui.w, ui.h]",
                [
                    shadowOf("menu.shadowBlur", "menu.shadowY", "menu.shadowColor"),
                    fill(R("menu.fill")),
                    stroke(R("menu.border"), 1),
                ],
                radius=R("menu.radius"),
            ),
            {"svgExpr": rows},
        ],
    },
)

# ---- tooltip: its bubble and text
save(
    "ctl_tooltip",
    "A tooltip.",
    {
        "size": [190, 40],
        "state": {"text": "Saved as you type"},
        "layers": [
            rect(
                f"(() => {{ const h = {T('tooltip.fontSize')} * 1.35 + 2 * {T('tooltip.padY')}; return [0, (ui.h - h) / 2, ui.w, h] }})()",
                [
                    shadowOf("tooltip.shadowBlur", "tooltip.shadowY", "tooltip.shadowColor"),
                    fill(R("tooltip.fill")),
                    stroke(R("tooltip.border"), R("tooltip.borderWidth")),
                ],
                radius=R("tooltip.radius"),
            ),
            {
                "text": "s.text",
                "align": "center",
                "size": R("tooltip.fontSize"),
                "font": R("font.family"),
                "color": R("tooltip.text"),
            },
        ],
    },
)

# ---- tabs: three tabs, marked as the platform marks the selected one
tabs = ["General", "Display", "Sound"]
tw3 = "((ui.w - 2 * px - (n - 1) * gap) / n)"
pre = f"const n = {len(tabs)}, pad = {T('tabs.style')} === 'segmented' ? {T('tabs.trackPad')} : 0, px = {T('tabs.style')} === 'raised' ? {T('tabs.radius')} / 2 : pad, gap = {T('tabs.gap')}, h = {T('tabs.height')}, y0 = (ui.h - h) / 2"
tab_box = lambda i: f"(() => {{ {pre}; const w = {tw3}; return [px + {i} * (w + gap), y0 + pad, w, h - 2 * pad] }})()"


def raised(i, e, inset):
    return (
        f"(() => {{ const b = {tab_box(i)}, r = {T('tabs.radius')}, e = {e}, k = {inset}; const x = b[0] + k, y = b[1] + k, w = b[2] - 2 * k, h = b[3] - k, bot = y + h; "
        "return `M${x - e} ${bot} Q${x} ${bot} ${x} ${bot - e} L${x} ${y + r} Q${x} ${y} ${x + r} ${y} L${x + w - r} ${y} "
        "Q${x + w} ${y} ${x + w} ${y + r} L${x + w} ${bot - e} Q${x + w} ${bot} ${x + w + e} ${bot} Z` })()"
    )


RAISED = f"{T('tabs.style')} === 'raised'"
tab_layers = [
    rect(f"(() => {{ {pre}; return [0, y0, ui.w, h] }})()", [fill(R("tabs.trackFill"))], radius=R("tabs.trackRadius")),
    rect(
        f"(() => {{ {pre}; return [0, y0 + h - 1, ui.w, 1] }})()",
        [fill(R("tabs.border"))],
        when=f"{T('tabs.style')} === 'underline' || {T('tabs.style')} === 'raised'",
    ),
]
for i, name in enumerate(tabs):
    sel, on = f"s.selected === {i}", f"s.selected !== {i}"
    tab_layers += [
        {
            "pathExpr": raised(i, 0, 2),
            "effects": [fill(R("tabs.fillHover"))],
            "when": f"{RAISED} && {on} && ui.hover && ui.x > {tab_box(i)}[0] && ui.x < {tab_box(i)}[0] + {tab_box(i)}[2]",
        },
        {
            "pathExpr": raised(i, f"{T('tabs.radius')} / 2", 0),
            "effects": [fill(R("tabs.border"))],
            "when": f"{RAISED} && {sel}",
        },
        {
            "pathExpr": raised(i, f"{T('tabs.radius')} / 2 - 1", 1),
            "effects": [fill(R("tabs.fillSelected"))],
            "when": f"{RAISED} && {sel}",
        },
        rect(
            tab_box(i),
            [fill(R("tabs.fillHover"))],
            radius=R("tabs.radius"),
            when=f"!({RAISED}) && {on} && ui.hover && ui.x > {tab_box(i)}[0] && ui.x < {tab_box(i)}[0] + {tab_box(i)}[2]",
        ),
        rect(
            tab_box(i),
            [shadowOf("tabs.shadowBlur", "tabs.shadowY", "tabs.shadowColor"), fill(R("tabs.fillSelected"))],
            radius=R("tabs.radius"),
            when=f"{sel} && ({T('tabs.style')} === 'pill' || {T('tabs.style')} === 'segmented')",
        ),
        rect(
            f"(() => {{ const b = {tab_box(i)}, w = {T('tabs.indicatorWidth')} || b[2] - 2 * {T('tabs.padX')}; return [b[0] + (b[2] - w) / 2, b[1] + b[3] - {T('tabs.indicatorHeight')}, w, {T('tabs.indicatorHeight')}] }})()",
            [fill(R("tabs.indicator"))],
            radius="calc({tabs.indicatorHeight} / 2)",
            when=f"{sel} && {T('tabs.style')} === 'underline'",
        ),
        {
            "text": f"(s.labels || [])[{i}] || ''",
            "boxExpr": tab_box(i),
            "align": "center",
            "size": R("tabs.fontSize"),
            "font": R("font.family"),
            "weight": R("tabs.fontWeight"),
            "color": R("tabs.text"),
            "when": on,
        },
        {
            "text": f"(s.labels || [])[{i}] || ''",
            "boxExpr": tab_box(i),
            "align": "center",
            "size": R("tabs.fontSize"),
            "font": R("font.family"),
            "weight": R("tabs.fontWeightSelected"),
            "color": R("tabs.textSelected"),
            "when": sel,
        },
    ]
for i in range(len(tabs) - 1):  # (a line between two tabs, neither of them the selected one)
    tab_layers.append(
        rect(
            f"(() => {{ const b = {tab_box(i)}, g = {T('tabs.gap')}, s = {T('tabs.separatorInset')}; return [b[0] + b[2] + g / 2 - 0.5, b[1] + s, 1, b[3] - 2 * s] }})()",
            [fill(R("tabs.separator"))],
            when=f"s.selected !== {i} && s.selected !== {i + 1}",
        )
    )
# (focused by the keyboard: the ring round the selected tab, as the platform shows it)
tab_layers.append(
    focusRing(
        "(() => { const i = s.selected; return "
        + tab_box(0).replace("{0} *", "i *").replace(" 0 * ", " i * ")
        + " })()",
        R("tabs.radius"),
    )
)
save(
    "ctl_tabs",
    "Tabs: three, the selected one marked as the platform marks it.",
    {
        "size": [300, 44],
        "role": "tablist",
        "label": "'Settings'",
        "focusable": True,
        "state": {"selected": 0, "labels": tabs},
        "ariaItems": "(s.labels || []).map((l, i) => ({ role: 'tab', label: l, selected: i === s.selected }))",
        "ariaActive": "s.selected",
        "interaction": f"({{ press(s, ui) {{ return {{ selected: Math.min({len(tabs) - 1}, Math.max(0, Math.floor(ui.x / ui.w * {len(tabs)}))) }} }}, key(s, k) {{ if (k.key === 'ArrowRight') return {{ selected: (s.selected + 1) % {len(tabs)} }}; if (k.key === 'ArrowLeft') return {{ selected: (s.selected + {len(tabs) - 1}) % {len(tabs)} }}; if (k.key === 'Home') return {{ selected: 0 }}; if (k.key === 'End') return {{ selected: {len(tabs) - 1} }} }} }})",
        "layers": tab_layers,
    },
)

# ---- title bar: its fill, title, and the platform's window buttons
c = T("titlebar.controls")
cs, cg = T("titlebar.controlSize"), T("titlebar.controlGap")
cap = lambda i: f"[ui.w - (3 - {i}) * {cs}, 0, {cs}, ui.h]"  # (caption buttons: min, max, close at the right)
dot = lambda i: (
    f"[{T('titlebar.controlsInset')} + {i} * ({cs} + {cg}), (ui.h - {cs}) / 2, {cs}, {cs}]"
)  # (traffic lights at the left)
rnd = lambda i: (
    f"[ui.w - 10 - (3 - {i}) * {cs} - (2 - {i}) * {cg}, (ui.h - {cs}) / 2, {cs}, {cs}]"
)  # (round buttons at the right)
hov = lambda b: f"ui.hover && ui.x >= {b}[0] && ui.x < {b}[0] + {b}[2] && ui.y >= {b}[1] && ui.y < {b}[1] + {b}[3]"


# (the window buttons' glyphs as closed shapes, each a filled outline - a bar, a square ring, a cross - s their half size)
def glyph(b, kind, s=5, w=1):
    pre = f"(() => {{ const r = {b}, x = r[0] + r[2] / 2, y = r[1] + r[3] / 2, s = {s}, w = {w} / 2; "
    if kind == "min":
        return pre + "return `M${x - s} ${y - w} L${x + s} ${y - w} L${x + s} ${y + w} L${x - s} ${y + w} Z` })()"
    if kind == "max":
        return (
            pre
            + "const o = s, i = s - 2 * w; return `M${x - o} ${y - o} L${x + o} ${y - o} L${x + o} ${y + o} L${x - o} ${y + o} Z M${x - i} ${y - i} L${x - i} ${y + i} L${x + i} ${y + i} L${x + i} ${y - i} Z` })()"
        )
    return (
        pre
        + "const d = w * Math.SQRT2; return `M${x - s} ${y - s + d} L${x - s + d} ${y - s} L${x + s} ${y + s - d} L${x + s - d} ${y + s} Z M${x + s} ${y - s + d} L${x + s - d} ${y - s} L${x - s} ${y + s - d} L${x - s + d} ${y + s} Z` })()"
    )


tb = [
    rect("[0, 0, ui.w, ui.h]", [fill(R("titlebar.fill"))]),
    rect("[0, ui.h - 1, ui.w, 1]", [fill(R("titlebar.border"))]),
    {
        "text": "s.title",
        "box": [0, 0, 520, 32],
        "frame": {"l": 0, "t": 0, "r": 0, "b": 0},
        "align": "center",
        "size": R("titlebar.titleSize"),
        "font": R("font.family"),
        "weight": R("titlebar.titleWeight"),
        "color": R("titlebar.text"),
        "when": f"{T('titlebar.titleAlign')} === 'center'",
    },
    {
        "text": "s.title",
        "frame": {"l": 14, "t": 0, "r": 160, "b": 0},
        "align": "left",
        "size": R("titlebar.titleSize"),
        "font": R("font.family"),
        "weight": R("titlebar.titleWeight"),
        "color": R("titlebar.text"),
        "when": f"{T('titlebar.titleAlign')} !== 'center'",
    },
]
for i, k in enumerate(["min", "max", "close"]):
    hv = R("titlebar.closeHover") if k == "close" else R("titlebar.controlFillHover")
    tb += [
        rect(cap(i), [fill(hv)], when=f"{c} === 'caption' && {hov(cap(i))}"),
        # (its glyph: the close one in its hover colour while hovered)
        {
            "pathExpr": glyph(cap(i), k),
            "effects": [fill(R("titlebar.controlGlyph"))],
            "fillRule": "evenodd",
            "when": f"{c} === 'caption'" + (f" && !({hov(cap(i))})" if k == "close" else ""),
        },
        *(
            [
                {
                    "pathExpr": glyph(cap(i), k),
                    "effects": [fill(R("titlebar.closeHoverGlyph"))],
                    "fillRule": "evenodd",
                    "when": f"{c} === 'caption' && {hov(cap(i))}",
                }
            ]
            if k == "close"
            else []
        ),
        rect(
            dot(i),
            [fill(R(f"titlebar.traffic{i + 1}")), stroke("#00000026", 0.5)],
            shape="circle",
            when=f"{c} === 'traffic'",
        ),
        rect(rnd(i), [fill(R("titlebar.controlFill"))], shape="circle", when=f"{c} === 'round' && !({hov(rnd(i))})"),
        rect(
            rnd(i),
            [fill(R("titlebar.closeHover") if k == "close" else R("titlebar.controlFillHover"))],
            shape="circle",
            when=f"{c} === 'round' && {hov(rnd(i))}",
        ),
        {
            "pathExpr": glyph(rnd(i), k, 3.5, 1.2),
            "effects": [fill(R("titlebar.controlGlyph"))],
            "fillRule": "evenodd",
            "when": f"{c} === 'round' && !({hov(rnd(i))})",
        },
        {
            "pathExpr": glyph(rnd(i), k, 3.5, 1.2),
            "effects": [fill(R("titlebar.controlGlyphHover"))],
            "fillRule": "evenodd",
            "when": f"{c} === 'round' && {hov(rnd(i))}",
        },
    ]
save(
    "ctl_titlebar",
    "A window's title bar: its title and the platform's window buttons.",
    {"size": [520, 32], "state": {"title": "Settings"}, "layers": tb},
)

# ---- the message dialog: the window (title bar, message, the controls), its buttons as the platform arranges them.
# alert: true - the alert alone (title, message, buttons) at the theme's dialog width and its own height
W, H = 560, 470
P = T("dialog.pad")
TB = f"(s.alert ? 0 : {T('titlebar.height')})"
TI = T("dialog.textInset")
BH = T("dialog.buttonHeight")
GAP = T("dialog.buttonGap")
PT = T("dialog.padTop")
MG = T("dialog.messageGap")
STACK = f"{T('dialog.buttons')} === 'stack'"
DW = f"(s.alert ? {T('dialog.width')} : {W})"
BLOCK = f"({STACK} ? 2 * {BH} + {GAP} : {BH})"  # (the button rows' height)
MSG = f"(s.alert ? {T('font.size')} * 1.35 * 2 : 22)"  # (the message's room: two lines in an alert)
DH = f"(s.alert ? {TB} + {PT} + {P} + {T('dialog.titleSize')} * 1.4 + 6 + {MSG} + {MG} + {BLOCK} : {H})"
body = lambda y: f"{TB} + {PT} + {y}"
# (minSize its own size: in a narrower area - a phone - the dialog is shown smaller as a whole, not laid out narrower than its rows fit)
dlg = {
    "menu": "ctl_menu",
    "role": "dialog",
    "label": "s.title",
    "size": [W + 80, H + 80],
    "minSize": [W + 80, H + 80],
    "state": {
        "title": "Save changes to this document?",
        "message": "Your changes will be lost if you close it without saving.",
        "alert": False,
        "cancel": "Don't Save",
        "ok": "Save",
    },
    "layers": [
        rect(
            f"[40, 40, {DW}, {DH}]",
            [
                shadowOf("dialog.shadowBlur", "dialog.shadowY", "dialog.shadowColor"),
                fill(R("dialog.fill")),
                stroke(R("dialog.border"), R("dialog.borderWidth")),
            ],
            radius=R("dialog.radius"),
        ),
        rect(
            f"[40, 40 + {DH} - 2 * {P} - {BLOCK}, {DW}, 2 * {P} + {BLOCK}]",
            [fill(R("dialog.footerFill"))],
            radius=R("dialog.radius"),
            when=f"{T('dialog.footerFill')} !== '#00000000'",
        ),
        rect(
            f"[40, 40 + {DH} - 2 * {P} - {BLOCK}, {DW}, 1]",
            [fill(R("dialog.footerBorder"))],
            when=f"{T('dialog.footerBorder')} !== '#00000000'",
        ),
        *[
            {
                "text": "s.title",
                "boxExpr": f"[40 + {TI}, 40 + {body(0)}, {DW} - 2 * {TI}, {T('dialog.titleSize')} * 1.4]",
                "align": a,
                "size": R("dialog.titleSize"),
                "weight": R("dialog.titleWeight"),
                "font": R("font.family"),
                "color": R("color.text"),
                "wrap": False,
                "when": f"({T('dialog.titleAlign')} === 'center') === {str(a == 'center').lower()}",
            }
            for a in ("left", "center")
        ],
        *[
            {
                "text": "s.message",
                "boxExpr": f"[40 + {TI}, 40 + {body(T('dialog.titleSize') + ' * 1.4 + 6')}, {DW} - 2 * {TI}, {MSG}]",
                "align": a,
                "wrap": True,
                "size": R("font.size"),
                "font": R("font.family"),
                "color": R("dialog.messageColor"),
                "when": f"({T('dialog.titleAlign')} === 'center') === {str(a == 'center').lower()}",
            }
            for a in ("left", "center")
        ],
    ],
    "children": [],
}
row = f"40 + {body(T('dialog.titleSize') + ' * 1.4 + 44')}"
ch = dlg["children"]
ch.append(
    {
        "use": "ctl_titlebar",
        "props": {"title": "Document"},
        "frame": {"l": 40, "t": 40, "w": DW, "h": TB},
        "when": f"!s.alert && {T('titlebar.height')} > 0",
    }
)
form = "!s.alert"  # (the controls: in the window, not in an alert)
ch.append({"use": "ctl_tabs", "frame": {"l": f"40 + {P}", "t": row, "w": f"{W} - 2 * {P}", "h": 44}, "when": form})
ch.append(
    {
        "use": "ctl_input",
        "props": {"placeholder": "File name"},
        "frame": {"l": f"40 + {P}", "t": f"{row} + 56", "w": 220, "h": 40},
        "when": form,
    }
)
ch.append(
    {
        "use": "ctl_slider",
        "frame": {"l": f"40 + {P} + 240", "t": f"{row} + 52", "w": f"{W} - 2 * {P} - 240", "h": 48},
        "when": form,
    }
)
ch.append(
    {
        "use": "ctl_textarea",
        "frame": {"l": f"40 + {P}", "t": f"{row} + 112", "w": 300, "h": T("textarea.height")},
        "when": form,
    }
)
ch.append(
    {
        "use": "ctl_button",
        "props": {"label": "Help", "tip": "Show help for saving documents"},
        "frame": {"l": f"40 + {P} + 330", "t": f"{row} + 112", "w": 96, "h": 44},
        "when": form,
    }
)
# (the button row: right-aligned at their own width, equal widths across the row, or stacked full width - the default
# on top; side by side, the default last or first)
bw = f"({STACK} ? {DW} - 2 * {P} : {T('dialog.buttons')} === 'equal' ? ({DW} - 2 * {P} - {GAP}) / 2 : 96)"
yb = f"(40 + {DH} - {P} - {BLOCK})"  # (the top of the button block)


def btn(slot):  # slot 0: the left of the two, 1: the right
    return f"(40 + {DW} - {P} - (2 - {slot}) * {bw} - (1 - {slot}) * {GAP})"


x_of = lambda is_default: (
    f"({STACK} ? 40 + {P} : {T('dialog.defaultLast')} > 0 ? {btn(1 if is_default else 0)} : {btn(0 if is_default else 1)})"
)
y_of = lambda is_default: (
    f"({STACK} ? {yb} + {'0' if is_default else f'{BH} + {GAP}'} - (44 - {BH}) / 2 : {yb} - (44 - {BH}) / 2)"
)
ch.append(
    {
        "use": "ctl_dlgbutton",
        "props": {"accent": False},
        "bind": {"label": "cancel"},
        "frame": {"l": x_of(False), "t": y_of(False), "w": bw, "h": 44},
    }
)
ch.append(
    {
        "use": "ctl_dlgbutton",
        "props": {"accent": True},
        "bind": {"label": "ok"},
        "frame": {"l": x_of(True), "t": y_of(True), "w": bw, "h": 44},
    }
)
save(
    "ctl_dialog",
    "A message dialog holding the controls, drawn as the active theme's platform draws them; alert: true for the alert alone.",
    dlg,
)
print("written:", sorted(f for f in os.listdir(OUT) if f.startswith("ctl_")))
