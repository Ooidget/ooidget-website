/** fl_play's code: the functions fl_play.json refers to by name, and its behaviour. */

export const behaviour = {
  click(s) {
    return { playing: !s.playing };
  },
};
