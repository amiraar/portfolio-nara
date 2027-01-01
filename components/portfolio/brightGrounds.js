const BRIGHT = ["tomato", "green", "yellow", "pink"];

/** The ground of the nth panel, tile, or folder: the four bright colours in turn. */
export const brightGround = (index) => BRIGHT[index % BRIGHT.length];
