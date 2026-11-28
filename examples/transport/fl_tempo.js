/** fl_tempo's code: the functions fl_tempo.json refers to by name, and its behaviour. */

export const behaviour = {
  clamp(t) {
    return Math.min(522, Math.max(10, Math.round(t * 1000) / 1000));
  },
  click(s, ui) {
    if (ui.region == "up") return { tempo: this.clamp(s.tempo + 1) };
    if (ui.region == "down") return { tempo: this.clamp(s.tempo - 1) };
  },
  drag(s0, dx, dy) {
    return { tempo: this.clamp(Math.round(s0.tempo - dy / 2)) };
  },
  wheel(s, n) {
    return { tempo: this.clamp(s.tempo + n) };
  },
};
