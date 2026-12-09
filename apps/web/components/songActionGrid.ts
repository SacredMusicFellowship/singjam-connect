// The row of song actions (Role, My key, Add to set, chart) on phones. Role is as wide
// as its longest label (its labels are stacked); My key, Add to set and the chart share
// the rest equally (My key keeps its full width on the narrowest phones; labels never
// wrap). The columns line up from song to song whatever the labels say, and a missing
// button leaves its column empty instead of shifting the rest.
// Each control places itself with max-sm:col-start-N; from sm up the row is a flex row.
export const SONG_ACTION_GRID =
  "max-sm:grid max-sm:grid-cols-[auto_repeat(3,1fr)] max-sm:gap-1.5 max-sm:whitespace-nowrap";

// My Repertoire on phones: Role sits beside the title, so its column is empty and My key,
// Add to set and the chart share the row equally, with their full labels. Labels never
// wrap, and the buttons' side padding is trimmed so all three fit a 360pt phone.
export const REPERTOIRE_ACTION_GRID =
  "max-sm:grid max-sm:grid-cols-[auto_repeat(3,1fr)] max-sm:gap-1.5 max-sm:whitespace-nowrap max-sm:[&>*]:px-1.5";

// The empty Role column is zero wide plus one gap; this lines the buttons up with the
// title, past the checkbox (w-4 + gap-3 = 1.75rem, less the 0.375rem gap).
export const REPERTOIRE_ACTION_INDENT = "max-sm:pl-[1.375rem]";

// The role beside the title, as wide as one of the three buttons below it, so it lines up
// with the chart button. Those three share the card's width less the indent and three
// gaps (1.375rem + 3 × 0.375rem = 2.5rem), or less the -0.375rem pull and three gaps when
// there's no checkbox (0.75rem).
export const REPERTOIRE_ROLE_WIDTH = "max-sm:w-[calc((100%-2.5rem)/3)] max-sm:min-w-fit";
export const REPERTOIRE_ROLE_WIDTH_UNINDENTED = "max-sm:w-[calc((100%-0.75rem)/3)] max-sm:min-w-fit";
