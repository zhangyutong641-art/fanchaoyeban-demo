import {
  boardCellAt,
  candidateRect,
  equipmentRect,
  handRect,
  HU_BUTTON,
  isInsideRect,
  REFRESH_BUTTON,
  selectedCandidateActionRects,
  START_BUTTON
} from "./geometry";
import type { Game } from "./Game";

export function attachInput(game: Game): () => void {
  const onClick = (event: MouseEvent) => {
    const point = toCanvasPoint(game.canvas, event);

    if (game.phase === "victory" || game.phase === "defeat") {
      if (isInsideRect(point.x, point.y, START_BUTTON)) {
        game.restart();
      }
      return;
    }

    if (isInsideRect(point.x, point.y, HU_BUTTON)) {
      game.castHuSkill();
      return;
    }

    if (game.phase !== "draft") {
      return;
    }

    if (isInsideRect(point.x, point.y, REFRESH_BUTTON)) {
      game.refreshCandidates();
      return;
    }

    for (let index = 0; index < game.equipmentOffers.length; index += 1) {
      if (isInsideRect(point.x, point.y, equipmentRect(index))) {
        game.selectEquipment(index);
        return;
      }
    }

    if (game.selected?.source === "candidate") {
      const actions = selectedCandidateActionRects(game.selected.index);
      if (isInsideRect(point.x, point.y, actions.stash)) {
        game.moveSelectedCandidateToHand();
        return;
      }
      if (isInsideRect(point.x, point.y, actions.rest)) {
        game.discardSelectedCandidate();
        return;
      }
    }

    for (let index = 0; index < game.candidates.length; index += 1) {
      if (isInsideRect(point.x, point.y, candidateRect(index))) {
        game.selectCandidate(index);
        return;
      }
    }

    for (let index = 0; index < game.hand.length; index += 1) {
      if (isInsideRect(point.x, point.y, handRect(index))) {
        game.selectHand(index);
        return;
      }
    }

    if (isInsideRect(point.x, point.y, START_BUTTON)) {
      game.startBattle();
      return;
    }

    const cell = boardCellAt(point.x, point.y);
    if (cell) {
      game.placeSelected(cell.row, cell.col);
    }
  };

  const onMove = (event: MouseEvent) => {
    const point = toCanvasPoint(game.canvas, event);
    const cell = boardCellAt(point.x, point.y);
    game.setBoardHover(cell);
    if (cell && game.board[cell.row][cell.col]) {
      game.setUnitHover(game.board[cell.row][cell.col], point.x, point.y);
    } else {
      game.setUnitHover(null);
    }

    if (game.phase !== "draft") {
      game.setHover(null);
      game.setEquipmentHover(null);
      return;
    }

    for (let index = 0; index < game.equipmentOffers.length; index += 1) {
      if (isInsideRect(point.x, point.y, equipmentRect(index))) {
        game.setEquipmentHover(game.equipmentOffers[index], point.x, point.y);
        return;
      }
    }
    game.setEquipmentHover(null);

    for (let index = 0; index < game.candidates.length; index += 1) {
      if (isInsideRect(point.x, point.y, candidateRect(index))) {
        const card = game.candidates[index];
        game.setHover(card, point.x, point.y, game.getBenefitsForCard(card.id));
        return;
      }
    }

    for (let index = 0; index < game.hand.length; index += 1) {
      if (isInsideRect(point.x, point.y, handRect(index))) {
        game.setHover(game.hand[index], point.x, point.y);
        return;
      }
    }

    game.setHover(null);
  };

  const onLeave = () => {
    game.setHover(null);
    game.setEquipmentHover(null);
    game.setUnitHover(null);
    game.setBoardHover(null);
  };

  game.canvas.addEventListener("click", onClick);
  game.canvas.addEventListener("mousemove", onMove);
  game.canvas.addEventListener("mouseleave", onLeave);

  return () => {
    game.canvas.removeEventListener("click", onClick);
    game.canvas.removeEventListener("mousemove", onMove);
    game.canvas.removeEventListener("mouseleave", onLeave);
  };
}

function toCanvasPoint(canvas: HTMLCanvasElement, event: MouseEvent): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height
  };
}
