"""
Extract all sprite atlases from their source sheets.

Each source sheet must be a clean 4×4 grid (no label row/column):
  Rows (top→bottom): UP(BACK), DOWN(FRONT), LEFT, RIGHT
  Cols (left→right): IDLE1, IDLE2, WALK1, WALK2

Output atlas layout (8 rows × 4 cols, 48×48 each = 192×384):
  Row 0=DOWN  1=DOWN-RIGHT  2=RIGHT  3=UP-RIGHT
  Row 4=UP    5=UP-LEFT     6=LEFT   7=DOWN-LEFT
"""

import sys
from PIL import Image

FRAME = 48

JOBS = [
    ('assets/main-char-jaylin.png',  'assets/sprite_player1.png'),
    ('assets/main-char-michael.png', 'assets/sprite_player2.png'),
    ('assets/slime_runner.png',      'assets/sprite_runner.png'),
    ('assets/goblin_shooter.png',    'assets/sprite_shooter.png'),
    ('assets/ogre_tank.png',         'assets/sprite_tank.png'),
    ('assets/bat_charger.png',       'assets/sprite_charger.png'),
]

def extract_atlas(src_path, dest_path):
    img = Image.open(src_path).convert('RGBA')
    W, H = img.size
    cw, ch = W // 4, H // 4  # cell width/height from uniform 4×4 grid

    def cell(ri, ci):
        crop = img.crop((ci * cw, ri * ch, (ci + 1) * cw, (ri + 1) * ch))
        bbox = crop.getbbox()
        if bbox:
            pad = 4
            b = (max(0, bbox[0]-pad), max(0, bbox[1]-pad),
                 min(crop.width, bbox[2]+pad), min(crop.height, bbox[3]+pad))
            crop = crop.crop(b)
        return crop.resize((FRAME, FRAME), Image.LANCZOS)

    # Source rows: 0=UP(BACK), 1=DOWN(FRONT), 2=LEFT, 3=RIGHT
    up    = [cell(0, c) for c in range(4)]
    down  = [cell(1, c) for c in range(4)]
    left  = [cell(2, c) for c in range(4)]
    right = [cell(3, c) for c in range(4)]

    atlas_rows = [
        down,   # 0 DOWN
        right,  # 1 DOWN-RIGHT
        right,  # 2 RIGHT
        right,  # 3 UP-RIGHT
        up,     # 4 UP
        left,   # 5 UP-LEFT
        left,   # 6 LEFT
        left,   # 7 DOWN-LEFT
    ]

    atlas = Image.new('RGBA', (FRAME * 4, FRAME * 8), (0, 0, 0, 0))
    for row_idx, frames in enumerate(atlas_rows):
        for col_idx, frame in enumerate(frames):
            atlas.paste(frame, (col_idx * FRAME, row_idx * FRAME))

    atlas.save(dest_path)
    print(f"  {src_path} -> {dest_path}", file=sys.stderr)

for src, dest in JOBS:
    extract_atlas(src, dest)

print("Done.", file=sys.stderr)
