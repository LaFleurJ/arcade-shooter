// Level templates and door logic.
// Templates are ordered easy → hard; the game steps through them as levels increase.
// Door candidates define valid gap positions per wall; shifting picks from these.

export const TEMPLATES = [
  {
    // Level 1 — "Four Pillars": open center, four corner clusters
    difficulty: 'easy',
    obstacles: [
      { r: 3,  c: 4,  w: 3, h: 2 },
      { r: 3,  c: 13, w: 3, h: 2 },
      { r: 10, c: 4,  w: 3, h: 2 },
      { r: 10, c: 13, w: 3, h: 2 },
    ],
  },
  {
    // Level 2 — "Divider": tall center wall forces players to one side or the other
    difficulty: 'medium',
    obstacles: [
      { r: 3,  c: 9,  w: 2, h: 9 },  // center vertical divider
      { r: 3,  c: 4,  w: 2, h: 2 },  // top-left accent
      { r: 10, c: 4,  w: 2, h: 2 },  // bottom-left accent
      { r: 3,  c: 14, w: 2, h: 2 },  // top-right accent
      { r: 10, c: 14, w: 2, h: 2 },  // bottom-right accent
    ],
  },
  {
    // Level 3 — "Maze": asymmetric walls create multiple chokepoints
    difficulty: 'hard',
    obstacles: [
      { r: 2,  c: 3,  w: 5, h: 2 },  // top-left horizontal bar
      { r: 2,  c: 14, w: 2, h: 5 },  // top-right vertical bar
      { r: 11, c: 4,  w: 2, h: 3 },  // bottom-left vertical bar
      { r: 11, c: 11, w: 5, h: 2 },  // bottom-right horizontal bar
      { r: 6,  c: 7,  w: 6, h: 2 },  // center horizontal blocker
    ],
  },
  {
    // Level 4 — "Pillbox": scattered cover clusters reward positioning
    difficulty: 'medium-hard',
    obstacles: [
      { r: 3,  c: 3,  w: 2, h: 2 },  // top-left
      { r: 3,  c: 8,  w: 4, h: 2 },  // top-center
      { r: 3,  c: 15, w: 2, h: 2 },  // top-right
      { r: 7,  c: 5,  w: 2, h: 3 },  // mid-left
      { r: 7,  c: 13, w: 2, h: 3 },  // mid-right
      { r: 11, c: 3,  w: 2, h: 2 },  // bottom-left
      { r: 11, c: 8,  w: 4, h: 2 },  // bottom-center
      { r: 11, c: 15, w: 2, h: 2 },  // bottom-right
    ],
  },
  {
    // Level 5 — "Spiral": winding arms force players to move through chokepoints
    difficulty: 'hard',
    obstacles: [
      { r: 2,  c: 3,  w: 7, h: 2 },  // top-left arm (starts at c:3 to clear P1 spawn)
      { r: 2,  c: 14, w: 2, h: 6 },  // right descending arm
      { r: 6,  c: 6,  w: 8, h: 2 },  // mid horizontal arm
      { r: 6,  c: 4,  w: 2, h: 6 },  // left-center vertical arm
      { r: 10, c: 8,  w: 8, h: 2 },  // lower arm
    ],
  },
  {
    // Level 6 — "Scattered Posts": sparse single pillars, open but unpredictable cover
    difficulty: 'hard',
    obstacles: [
      { r: 2,  c: 6,  w: 1, h: 2 },
      { r: 2,  c: 12, w: 1, h: 2 },
      { r: 2,  c: 17, w: 1, h: 2 },
      { r: 5,  c: 3,  w: 1, h: 2 },
      { r: 5,  c: 9,  w: 1, h: 2 },
      { r: 5,  c: 15, w: 1, h: 2 },
      { r: 7,  c: 6,  w: 1, h: 1 },
      { r: 7,  c: 13, w: 1, h: 1 },
      { r: 9,  c: 3,  w: 1, h: 2 },
      { r: 9,  c: 9,  w: 1, h: 2 },
      { r: 9,  c: 15, w: 1, h: 2 },
      { r: 12, c: 4,  w: 1, h: 1 },
      { r: 12, c: 12, w: 1, h: 1 },
    ],
  },
  {
    // Level 7 — "Fort": central walled enclosure with corner clusters outside
    difficulty: 'very hard',
    obstacles: [
      { r: 4,  c: 8,  w: 4, h: 1 },  // fort top wall
      { r: 10, c: 8,  w: 4, h: 1 },  // fort bottom wall
      { r: 5,  c: 8,  w: 1, h: 5 },  // fort left wall
      { r: 5,  c: 11, w: 1, h: 5 },  // fort right wall
      { r: 2,  c: 4,  w: 2, h: 2 },  // top-left accent
      { r: 2,  c: 14, w: 2, h: 2 },  // top-right accent
      { r: 11, c: 4,  w: 2, h: 2 },  // bottom-left accent
      { r: 11, c: 14, w: 2, h: 2 },  // bottom-right accent
    ],
  },
  {
    // Level 8 — "Channels": parallel horizontal walls create tight corridors
    difficulty: 'very hard',
    obstacles: [
      { r: 3,  c: 3,  w: 6, h: 1 },  // top-left bar
      { r: 3,  c: 12, w: 5, h: 1 },  // top-right bar
      { r: 7,  c: 6,  w: 8, h: 1 },  // wide center bar
      { r: 11, c: 3,  w: 6, h: 1 },  // lower-left bar
      { r: 11, c: 12, w: 5, h: 1 },  // lower-right bar
      { r: 4,  c: 3,  w: 1, h: 3 },  // left side connector
      { r: 8,  c: 16, w: 1, h: 3 },  // right side connector
    ],
  },
];

// Valid starting-col (top/bottom) or starting-row (left/right) for door gaps.
// Each value is the first tile of the 2-tile gap. Must stay >= 1 and <= COLS/ROWS - 3.
export const DOOR_CANDIDATES = {
  top:    [3, 9, 15],
  bottom: [3, 9, 15],
  left:   [2, 6, 10],
  right:  [2, 6, 10],
};

export function initialDoors() {
  return [
    { wall: 'top',    index: 9 },
    { wall: 'bottom', index: 9 },
    { wall: 'left',   index: 6 },
    { wall: 'right',  index: 6 },
  ];
}

// Shift 1–2 randomly chosen doors to a different candidate position.
export function shiftDoors(currentDoors) {
  const result     = currentDoors.map(d => ({ ...d }));
  const shiftCount = 1 + Math.floor(Math.random() * 2);

  for (let i = 0; i < shiftCount; i++) {
    const idx  = Math.floor(Math.random() * result.length);
    const d    = result[idx];
    const pool = DOOR_CANDIDATES[d.wall].filter(c => c !== d.index);
    if (pool.length > 0) {
      result[idx] = { ...d, index: pool[Math.floor(Math.random() * pool.length)] };
    }
  }

  return result;
}
