/** fl_record's code: the functions fl_record.json refers to by name, and its behaviour. */

export const behaviour = {
  click(s) {
    return { armed: !s.armed };
  },
};
