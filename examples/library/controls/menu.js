/**
 * A context menu's picture, for any Ooidget: a behaviour returns { $menu: [items] } (from its context handler, say) and
 * the runtime shows this component at the pointer with { items, hover, row, separator, pad }; choosing an item calls the
 * opener's menu(s, id, ui). An item is { id, label, shortcut?, checked?, disabled? }, or { separator: true }.
 *
 * Its colours and font are its state's (the component gives them as design tokens, so a theme recolours it); each has
 * a plain default for a bundle without those tokens.
 */
export function menu(s, ui) {
  const bg = s.bg ?? "#1d1a26", ink = s.ink ?? "#ece6f2", muted = s.muted ?? "#9a93a8";
  const accent = s.accent ?? "#a78bfa", onAccent = s.onAccent ?? "#1c1233", edge = s.edge ?? "#ffffff1a";
  const font = `${s.font ?? "Inter"}, Inter, system-ui, sans-serif`;
  const { row, separator, pad } = s;
  const w = ui.w;
  let out = `<rect x="0.5" y="0.5" width="${w - 1}" height="${ui.h - 1}" rx="6" fill="${bg}" stroke="${edge}"/>`;
  let y = pad;
  (s.items ?? []).forEach((it, i) => {
    if (it.separator) {
      out += `<line x1="${pad + 4}" y1="${y + separator / 2}" x2="${w - pad - 4}" y2="${y + separator / 2}" stroke="${edge}"/>`;
      y += separator;
      return;
    }
    const on = i === s.hover && !it.disabled;
    if (on) out += `<rect x="${pad}" y="${y}" width="${w - 2 * pad}" height="${row}" rx="4" fill="${accent}"/>`;
    const fg = on ? onAccent : ink;
    const op = it.disabled ? 0.4 : 1;
    const base = y + row / 2 + 4.5;
    if (it.checked) out += `<path d="M${pad + 8},${y + row / 2}l3,3l6,-7" fill="none" stroke="${fg}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
    out += `<text x="${pad + 24}" y="${base}" font-family="${font}" font-size="13" font-weight="500" fill="${fg}" opacity="${op}">${esc(it.label ?? "")}</text>`;
    if (it.shortcut) out += `<text x="${w - pad - 10}" y="${base}" font-family="${font}" font-size="12" text-anchor="end" fill="${on ? onAccent : muted}" opacity="${op}">${esc(it.shortcut)}</text>`;
    y += row;
  });
  return out;
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
