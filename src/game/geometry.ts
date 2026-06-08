export const CANVAS_WIDTH = 1100;
export const CANVAS_HEIGHT = 720;

export const BOARD_ROWS = 3;
export const BOARD_COLS = 4;
export const BOARD_X = 64;
export const BOARD_Y = 150;
export const CELL_W = 94;
export const CELL_H = 78;
export const CELL_GAP = 12;

export const CANDIDATE_Y = 560;
export const CARD_W = 96;
export const CARD_H = 112;
export const HAND_Y = 588;
export const HAND_W = 58;
export const HAND_H = 76;

export const START_BUTTON = { x: 946, y: 626, w: 126, h: 52 };
export const HAND_BUTTON = { x: 910, y: 534, w: 152, h: 42 };
export const DISCARD_BUTTON = { x: 910, y: 482, w: 152, h: 42 };
export const HU_BUTTON = { x: 946, y: 566, w: 126, h: 46 };
export const REFRESH_BUTTON = { x: 218, y: 524, w: 154, h: 30 };

export function selectedCandidateActionRects(index: number): {
  stash: { x: number; y: number; w: number; h: number };
  rest: { x: number; y: number; w: number; h: number };
} {
  const rect = candidateRect(index);
  return {
    stash: { x: rect.x, y: rect.y + rect.h + 4, w: rect.w, h: 20 },
    rest: { x: rect.x, y: rect.y + rect.h + 26, w: rect.w, h: 18 }
  };
}

export function candidateRect(index: number): { x: number; y: number; w: number; h: number } {
  return {
    x: 48 + index * (CARD_W + 12),
    y: CANDIDATE_Y,
    w: CARD_W,
    h: CARD_H
  };
}

export function handRect(index: number): { x: number; y: number; w: number; h: number } {
  return {
    x: 386 + index * (HAND_W + 8),
    y: HAND_Y,
    w: HAND_W,
    h: HAND_H
  };
}

export function equipmentRect(index: number): { x: number; y: number; w: number; h: number } {
  return {
    x: 716 + index * 70,
    y: 558,
    w: 62,
    h: 82
  };
}

export function unitCenter(row: number, col: number): { x: number; y: number } {
  return {
    x: BOARD_X + col * (CELL_W + CELL_GAP) + CELL_W / 2,
    y: BOARD_Y + row * (CELL_H + CELL_GAP) + CELL_H / 2
  };
}

export function boardCellAt(x: number, y: number): { row: number; col: number } | null {
  for (let row = 0; row < BOARD_ROWS; row += 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const cellX = BOARD_X + col * (CELL_W + CELL_GAP);
      const cellY = BOARD_Y + row * (CELL_H + CELL_GAP);
      if (x >= cellX && x <= cellX + CELL_W && y >= cellY && y <= cellY + CELL_H) {
        return { row, col };
      }
    }
  }

  return null;
}

export function isInsideRect(x: number, y: number, rect: { x: number; y: number; w: number; h: number }): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
