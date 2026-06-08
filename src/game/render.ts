import { getCard, suitName, suitShortName } from "./cards";
import { getWavePreview } from "./enemies";
import {
  BOARD_COLS,
  BOARD_ROWS,
  BOARD_X,
  BOARD_Y,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  candidateRect,
  CELL_GAP,
  CELL_H,
  CELL_W,
  equipmentRect,
  handRect,
  HU_BUTTON,
  REFRESH_BUTTON,
  selectedCandidateActionRects,
  START_BUTTON,
  unitCenter
} from "./geometry";
import type { AttackEffect, CandidateBenefit, CardDef, ComboToast, Enemy, EquipmentDef, FloatingText, ScreenEffect, Unit } from "./types";
import type { Game } from "./Game";

const TOP_H = 84;
const MAIN_Y = 96;
const DRAFT_Y = 520;
const RIGHT_PANEL = { x: 626, y: 104, w: 440, h: 406 };
const HAND_PANEL = { x: 374, y: 552, w: 320, h: 136 };
const SUPPLY_PANEL = { x: 704, y: 522, w: 226, h: 166 };
const LANE_NAMES = ["旧院防线", "主街线", "低洼线"];

export function render(game: Game): void {
  const ctx = game.ctx;
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.save();
  if (game.screenShake > 0) {
    const power = game.screenShake * 10;
    ctx.translate((Math.random() - 0.5) * power, (Math.random() - 0.5) * power);
  }

  drawBackground(ctx);
  drawHud(ctx, game);
  drawBattlefield(ctx, game);
  drawAttackEffects(ctx, game.attackEffects);
  drawDraftArea(ctx, game);
  drawComboToasts(ctx, game.comboToasts);
  drawFloatingTexts(ctx, game.floatingTexts);
  drawScreenEffects(ctx, game.screenEffects);
  drawDemoBadge(ctx);

  if (game.hoveredEquipment) {
    drawEquipmentTooltip(ctx, game.hoveredEquipment.equipment, game.hoveredEquipment.x, game.hoveredEquipment.y);
  } else if (game.hovered) {
    drawTooltip(ctx, game.hovered.card, game.hovered.x, game.hovered.y, game.hovered.benefits);
  } else if (game.hoveredUnit) {
    drawUnitTooltip(ctx, game.hoveredUnit.unit, game.hoveredUnit.x, game.hoveredUnit.y);
  }

  if (game.phase === "victory" || game.phase === "defeat") {
    drawEndOverlay(ctx, game);
  }
  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D): void {
  const felt = ctx.createLinearGradient(0, TOP_H, 0, DRAFT_Y);
  felt.addColorStop(0, "#071c1d");
  felt.addColorStop(0.52, "#123b35");
  felt.addColorStop(1, "#071514");
  ctx.fillStyle = felt;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.fillStyle = "#2f2119";
  ctx.fillRect(0, 0, CANVAS_WIDTH, TOP_H);
  ctx.fillStyle = "#2a1a15";
  ctx.fillRect(0, DRAFT_Y, CANVAS_WIDTH, CANVAS_HEIGHT - DRAFT_Y);

  ctx.strokeStyle = "rgba(255, 231, 166, 0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, TOP_H);
  ctx.lineTo(CANVAS_WIDTH, TOP_H);
  ctx.moveTo(0, DRAFT_Y);
  ctx.lineTo(CANVAS_WIDTH, DRAFT_Y);
  ctx.stroke();

  ctx.fillStyle = "rgba(166, 221, 208, 0.07)";
  for (let x = 24; x < CANVAS_WIDTH; x += 72) {
    ctx.fillRect(x, MAIN_Y, 1, DRAFT_Y - MAIN_Y - 12);
  }
  ctx.fillStyle = "rgba(255, 230, 174, 0.06)";
  for (let x = 36; x < CANVAS_WIDTH; x += 80) {
    ctx.fillRect(x, 0, 2, TOP_H);
    ctx.fillRect(x + 24, DRAFT_Y, 2, CANVAS_HEIGHT - DRAFT_Y);
  }
}

function drawHud(ctx: CanvasRenderingContext2D, game: Game): void {
  drawText(ctx, "返潮夜班", 28, 31, 25, "#fff2cf", "bold");
  drawText(ctx, "坏天气值班表", 28, 58, 13, "#a9c7bd");

  drawPill(ctx, 186, 15, 112, 32, `第 ${game.wave}/10 班`, "#274138");
  drawPill(ctx, 310, 15, 92, 32, `防线 ${game.life}`, game.life <= 3 ? "#7d3035" : "#2f6b47");
  drawPill(ctx, 414, 15, 96, 32, `物资 ${game.gold}`, "#695126");
  drawPill(ctx, 522, 15, 148, 32, `总动员 ${game.huTriggerCount}/3`, game.canCastHuSkill() ? "#8a5b18" : "#3e4659");

  drawPanelBase(ctx, 690, 14, 382, 54, 7, "rgba(14, 19, 25, 0.34)", "rgba(255, 231, 166, 0.1)");
  drawText(ctx, game.message, 706, 37, 15, "#f2dfb8", "bold", "left", 346);
  const gapText = game.tingHints.length > 0 ? game.tingHints[0].detail : "值班表缺口：暂无，先凑同部门三人班或同名双岗。";
  drawText(ctx, gapText, 706, 60, 12, "#d9e1f2", "normal", "left", 346);
}

function drawBattlefield(ctx: CanvasRenderingContext2D, game: Game): void {
  drawText(ctx, "三条旧城市防线", BOARD_X, 124, 17, "#fff2cf", "bold");

  for (let row = 0; row < BOARD_ROWS; row += 1) {
    const y = unitCenter(row, 0).y;
    ctx.strokeStyle = row === 1 ? "rgba(255, 238, 181, 0.26)" : "rgba(255,255,255,0.13)";
    ctx.lineWidth = row === 1 ? 22 : 16;
    ctx.beginPath();
    ctx.moveTo(42, y);
    ctx.lineTo(RIGHT_PANEL.x - 32, y);
    ctx.stroke();
    drawText(ctx, LANE_NAMES[row], 28, y - 24, 14, "#f2dfb8", "bold");
    drawText(ctx, "防线门口", 38, y + 27, 12, "#a9c7bd");
    drawText(ctx, "潮物入口", RIGHT_PANEL.x - 92, y + 27, 12, "#f0b08a");
  }

  for (let row = 0; row < BOARD_ROWS; row += 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const hovered = game.hoverCell?.row === row && game.hoverCell.col === col;
      drawCell(ctx, row, col, game.board[row][col], hovered, Boolean(game.selected || game.selectedEquipmentIndex !== null), game.selectedEquipmentIndex !== null);
    }
  }

  for (const enemy of game.enemies) {
    drawEnemy(ctx, enemy);
  }

  drawInfoPanels(ctx, game);
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  row: number,
  col: number,
  unit: Unit | null,
  hovered: boolean,
  hasSelection: boolean,
  equipmentMode: boolean
): void {
  const x = BOARD_X + col * (CELL_W + CELL_GAP);
  const y = BOARD_Y + row * (CELL_H + CELL_GAP);
  const canEquip = equipmentMode && Boolean(unit && !unit.equipment);
  const active = hovered && hasSelection;

  ctx.save();
  if (active || canEquip) {
    ctx.shadowColor = "#ffe28a";
    ctx.shadowBlur = active ? 16 : 9;
  }
  ctx.fillStyle = active ? "rgba(75, 58, 24, 0.9)" : canEquip ? "rgba(48, 44, 18, 0.82)" : "rgba(4, 18, 16, 0.74)";
  ctx.strokeStyle = active ? "#ffe28a" : canEquip ? "rgba(255, 226, 138, 0.8)" : hasSelection && !unit ? "rgba(255, 226, 138, 0.34)" : "rgba(247, 240, 223, 0.28)";
  ctx.lineWidth = active || canEquip ? 3 : 2;
  roundedRect(ctx, x, y, CELL_W, CELL_H, 7, true, true);
  ctx.restore();

  if (!unit) {
    drawEmptyPost(ctx, x, y);
    return;
  }

  drawUnitCard(ctx, unit, x + 8, y + 6, CELL_W - 16, CELL_H - 12);
}

function drawEmptyPost(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.strokeStyle = "rgba(255,255,255,0.17)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 17);
  ctx.lineTo(x + CELL_W - 18, y + 17);
  ctx.moveTo(x + 18, y + CELL_H - 17);
  ctx.lineTo(x + CELL_W - 18, y + CELL_H - 17);
  ctx.stroke();
  drawText(ctx, "空岗", x + CELL_W / 2, y + CELL_H / 2 + 5, 15, "#89a69d", "bold", "center");
}

function drawUnitCard(ctx: CanvasRenderingContext2D, unit: Unit, x: number, y: number, w: number, h: number): void {
  const hpRatio = Math.max(0, unit.hp / unit.maxHp);
  ctx.shadowColor = "rgba(0,0,0,0.34)";
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = "#f6f0df";
  ctx.strokeStyle = unitColor(unit.suit);
  ctx.lineWidth = 4;
  roundedRect(ctx, x, y, w, h, 8, true, true);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  drawAvatarPlaceholder(ctx, x + 7, y + 8, 22, unitColor(unit.suit), unit.name.slice(0, 1));
  if (unit.equipment) {
    ctx.fillStyle = "#ffdf82";
    ctx.strokeStyle = "#5b3d12";
    ctx.lineWidth = 1.5;
    roundedRect(ctx, x + w - 25, y + 7, 18, 18, 5, true, true);
    drawText(ctx, "补", x + w - 16, y + 21, 11, "#2d3344", "bold", "center");
  }
  drawText(ctx, unit.name, x + w / 2 + 7, y + 25, 15, "#202431", "bold", "center", w - 40);
  drawText(ctx, `${"★".repeat(unit.star)}  ${unit.role}`, x + w / 2, y + 48, 11, "#5d6470", "bold", "center", w - 12);
  if (unit.shield > 0) {
    drawText(ctx, `盾 ${Math.round(unit.shield)}`, x + w / 2, y + 63, 10, "#4f8aa4", "bold", "center", w - 12);
  }
  ctx.fillStyle = "#2d3344";
  ctx.fillRect(x + 8, y + h - 10, w - 16, 6);
  ctx.fillStyle = hpRatio > 0.45 ? "#4fb767" : "#df6458";
  ctx.fillRect(x + 8, y + h - 10, (w - 16) * hpRatio, 6);
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy): void {
  const frozen = enemy.frozenTimer > 0;
  ctx.fillStyle = frozen ? "#78d8ff" : enemy.boss ? "#7d4bd1" : enemy.type === "fast" ? "#ec9e3c" : "#d95e58";
  ctx.beginPath();
  ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
  ctx.fill();

  if (enemy.hitFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, enemy.hitFlash * 4)})`;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius + 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (enemy.slowTimer > 0 || frozen) {
    ctx.strokeStyle = frozen ? "rgba(196, 239, 255, 0.95)" : "rgba(126, 204, 255, 0.78)";
    ctx.lineWidth = frozen ? 4 : 3;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
  ctx.stroke();
  drawText(ctx, enemy.boss ? "潮" : enemy.type === "fast" ? "快" : "物", enemy.x, enemy.y + 5, 15, "#fff7e8", "bold", "center");
  drawBar(ctx, enemy.x - 30, enemy.y - enemy.radius - 13, 60, 7, enemy.hp / enemy.maxHp, "#e95e5e");
}

function drawInfoPanels(ctx: CanvasRenderingContext2D, game: Game): void {
  drawPanelBase(ctx, RIGHT_PANEL.x, RIGHT_PANEL.y, RIGHT_PANEL.w, RIGHT_PANEL.h, 8, "rgba(10, 20, 18, 0.88)", "rgba(255, 231, 166, 0.28)");
  const x = RIGHT_PANEL.x + 20;
  const w = RIGHT_PANEL.w - 40;

  drawSectionTitle(ctx, "坏天气预告", x, 136);
  wrapText(ctx, getWavePreview(game.wave), x, 160, w, 18, 13, "#dce7dd", 2);

  drawDivider(ctx, x, 202, w);
  drawSectionTitle(ctx, "已成同班效应", x, 228);
  const combos = game.combo.labels.length > 0 ? game.combo.labels.slice(0, 4) : ["暂无，先凑同部门三人班。"];
  combos.forEach((label, index) => drawText(ctx, label, x, 252 + index * 18, 13, "#cfd8d0", "normal", "left", w));

  drawDivider(ctx, x, 318, w);
  drawSectionTitle(ctx, "值班表缺口", x, 344);
  const ting = game.tingHints.slice(0, 3);
  if (ting.length === 0) {
    drawText(ctx, "暂无明确缺口，继续呼叫值班人。", x, 368, 13, "#9fb0a7", "normal", "left", w);
  } else {
    ting.forEach((hint, index) => wrapText(ctx, hint.detail, x, 368 + index * 20, w, 16, 13, index === 0 ? "#ffdf86" : "#dce7dd", 1));
  }

  drawDivider(ctx, x, 432, w);
  drawSectionTitle(ctx, "试玩说明", x, 456);
  drawText(ctx, "1. 选择本轮值班人", x, 476, 12, "#cfd8d0", "normal", "left", w);
  drawText(ctx, "2. 部署到三条旧城市防线", x, 492, 12, "#cfd8d0", "normal", "left", w);
  drawText(ctx, "3. 凑齐同班效应并守住坏天气", x, 508, 12, "#ffdf86", "normal", "left", w);
}

function drawAttackEffects(ctx: CanvasRenderingContext2D, effects: AttackEffect[]): void {
  for (const effect of effects) {
    const progress = 1 - effect.ttl / effect.duration;
    const alpha = Math.max(0, Math.min(1, effect.ttl / effect.duration));
    ctx.save();
    ctx.globalAlpha = alpha;

    if (effect.kind === "bullet") {
      const x = lerp(effect.fromX, effect.toX, progress);
      const y = lerp(effect.fromY, effect.toY, progress);
      ctx.fillStyle = effect.color;
      ctx.shadowColor = effect.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(x, y, effect.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (effect.kind === "line") {
      ctx.strokeStyle = effect.color;
      ctx.lineWidth = effect.radius;
      ctx.shadowColor = effect.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(effect.fromX, effect.fromY);
      ctx.lineTo(effect.toX, effect.toY);
      ctx.stroke();
    } else {
      ctx.strokeStyle = effect.color;
      ctx.lineWidth = effect.radius > 300 ? 9 : 4;
      ctx.shadowColor = effect.color;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(effect.toX, effect.toY, Math.max(8, effect.radius * progress), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawDraftArea(ctx: CanvasRenderingContext2D, game: Game): void {
  drawText(ctx, "本轮值班人", 48, 546, 17, "#fff2cf", "bold");
  drawRefreshControl(ctx, game);

  for (let index = 0; index < game.candidates.length; index += 1) {
    const card = game.candidates[index];
    const benefits = game.getBenefitsForCard(card.id);
    drawCard(ctx, card, candidateRect(index), isSelected(game, "candidate", index), false, benefits);
  }

  drawPanelBase(ctx, HAND_PANEL.x, HAND_PANEL.y, HAND_PANEL.w, HAND_PANEL.h, 8, "rgba(55, 32, 20, 0.84)", "rgba(255, 231, 166, 0.2)");
  drawText(ctx, "待部署", HAND_PANEL.x + 14, HAND_PANEL.y + 23, 15, "#fff2cf", "bold");
  for (let index = 0; index < 5; index += 1) {
    const card = game.hand[index];
    const rect = handRect(index);
    if (card) {
      drawCard(ctx, card, rect, isSelected(game, "hand", index), true, []);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.055)";
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1.5;
      roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 6, true, true);
    }
  }

  drawSelectedActions(ctx, game);
  drawSupplyStation(ctx, game);
  drawActionButtons(ctx, game);
}

function drawRefreshControl(ctx: CanvasRenderingContext2D, game: Game): void {
  const cost = game.getRefreshCost();
  const enabled = game.canRefreshCandidates();
  const remaining = game.getRefreshRemaining();
  const label = remaining <= 0 ? "无呼叫" : `刷新 ${cost}物资`;
  ctx.save();
  ctx.globalAlpha = enabled ? 1 : 0.68;
  ctx.fillStyle = enabled ? "#d7a842" : "#4b5364";
  ctx.strokeStyle = enabled ? "#ffdf82" : "#687082";
  ctx.lineWidth = 2;
  roundedRect(ctx, REFRESH_BUTTON.x, REFRESH_BUTTON.y, REFRESH_BUTTON.w, REFRESH_BUTTON.h, 6, true, true);
  drawText(ctx, label, REFRESH_BUTTON.x + 10, REFRESH_BUTTON.y + 20, 12, enabled ? "#202431" : "#d7dce8", "bold", "left", REFRESH_BUTTON.w - 58);
  drawText(ctx, `${remaining}/3`, REFRESH_BUTTON.x + REFRESH_BUTTON.w - 10, REFRESH_BUTTON.y + 20, 12, enabled ? "#463311" : "#d7dce8", "normal", "right", 46);
  ctx.restore();
}

function drawSupplyStation(ctx: CanvasRenderingContext2D, game: Game): void {
  const disabled = game.phase !== "draft";
  drawPanelBase(ctx, SUPPLY_PANEL.x, SUPPLY_PANEL.y, SUPPLY_PANEL.w, SUPPLY_PANEL.h, 8, "rgba(30, 26, 20, 0.86)", "rgba(255, 231, 166, 0.22)");
  drawText(ctx, "夜班补给站", SUPPLY_PANEL.x + 12, SUPPLY_PANEL.y + 24, 15, "#fff2cf", "bold");
  drawText(ctx, disabled ? "值夜中暂停供应" : "点补给，再点场上值班人", SUPPLY_PANEL.x + 112, SUPPLY_PANEL.y + 24, 11, disabled ? "#8e98a7" : "#a9c7bd", "normal", "left", 100);

  for (let index = 0; index < 3; index += 1) {
    const equipment = game.equipmentOffers[index];
    const selected = game.selectedEquipmentIndex === index;
    const rect = equipmentRect(index);
    if (equipment) {
      drawEquipmentCard(ctx, equipment, rect, selected, disabled);
    } else {
      ctx.fillStyle = disabled ? "rgba(54, 58, 66, 0.52)" : "rgba(255,255,255,0.06)";
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1.5;
      roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 7, true, true);
      drawText(ctx, "售空", rect.x + rect.w / 2, rect.y + 46, 12, "#9fb0a7", "bold", "center");
    }
  }

  if (disabled) {
    ctx.fillStyle = "rgba(9, 13, 18, 0.5)";
    roundedRect(ctx, SUPPLY_PANEL.x + 8, SUPPLY_PANEL.y + 32, SUPPLY_PANEL.w - 16, SUPPLY_PANEL.h - 42, 8, true, false);
  }
}

function drawEquipmentCard(
  ctx: CanvasRenderingContext2D,
  equipment: EquipmentDef,
  rect: { x: number; y: number; w: number; h: number },
  selected: boolean,
  disabled: boolean
): void {
  ctx.save();
  ctx.globalAlpha = disabled ? 0.72 : 1;
  ctx.shadowColor = selected ? "#ffe28a" : "rgba(0,0,0,0.26)";
  ctx.shadowBlur = selected ? 13 : 6;
  ctx.fillStyle = selected ? "#fff3c4" : "#e8ddc2";
  ctx.strokeStyle = selected ? "#ffe28a" : "#9f8051";
  ctx.lineWidth = selected ? 3 : 2;
  roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 7, true, true);
  ctx.restore();

  drawText(ctx, equipment.name, rect.x + rect.w / 2, rect.y + 18, 12, disabled ? "#d7dce8" : "#202431", "bold", "center", rect.w - 8);
  drawText(ctx, `${equipment.cost}物资`, rect.x + rect.w / 2, rect.y + 36, 11, disabled ? "#c7cedb" : "#76521b", "bold", "center", rect.w - 8);
  wrapText(ctx, equipment.description, rect.x + 7, rect.y + 56, rect.w - 14, 13, 10, disabled ? "#c7cedb" : "#4e5662", 2);
}

function drawActionButtons(ctx: CanvasRenderingContext2D, game: Game): void {
  drawButton(ctx, HU_BUTTON, "夜班总动员", game.canCastHuSkill(), game.phase === "battle" ? game.getNightShiftSkillName() : "待命");
  drawButton(ctx, START_BUTTON, game.phase === "battle" ? "值夜中" : "开始值班", game.phase === "draft");
}

function drawSelectedActions(ctx: CanvasRenderingContext2D, game: Game): void {
  if (game.phase !== "draft" || game.selected?.source !== "candidate") {
    return;
  }
  const card = game.candidates[game.selected.index];
  if (!card) {
    return;
  }
  const actions = selectedCandidateActionRects(game.selected.index);
  drawText(ctx, "点空岗部署", actions.stash.x + actions.stash.w / 2, actions.stash.y - 6, 11, "#ffdf86", "bold", "center", actions.stash.w);
  drawMiniButton(ctx, actions.stash, "放入待部署");
  drawMiniButton(ctx, actions.rest, "休整换物资");
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  card: CardDef,
  rect: { x: number; y: number; w: number; h: number },
  selected: boolean,
  compact = false,
  benefits: CandidateBenefit[] = []
): void {
  const hot = benefits.length > 0;
  ctx.save();
  ctx.shadowColor = hot ? "rgba(255, 226, 138, 0.82)" : "rgba(0,0,0,0.32)";
  ctx.shadowBlur = hot ? 14 : 8;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = selected ? "#fff7d6" : "#f9f2df";
  ctx.strokeStyle = selected ? "#f4c84b" : hot ? "#ffe28a" : card.color;
  ctx.lineWidth = selected ? 4 : hot ? 3.5 : 3;
  roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 9, true, true);
  ctx.restore();

  drawAvatarPlaceholder(ctx, rect.x + rect.w / 2 - (compact ? 13 : 17), rect.y + 10, compact ? 26 : 34, card.color, card.name.slice(0, 1));
  drawText(ctx, card.name, rect.x + rect.w / 2, rect.y + (compact ? 48 : 62), compact ? 14 : 18, "#202431", "bold", "center", rect.w - 10);
  drawText(ctx, suitShortName(card.suit), rect.x + rect.w / 2, rect.y + (compact ? 64 : 82), compact ? 10 : 12, "#596173", "bold", "center", rect.w - 10);
  drawText(ctx, card.role, rect.x + rect.w / 2, rect.y + (compact ? 79 : 100), compact ? 9 : 11, "#596173", "normal", "center", rect.w - 10);
  drawText(ctx, "★", rect.x + rect.w / 2, rect.y + rect.h - 8, compact ? 10 : 12, card.color, "bold", "center");
  if (hot && !compact) {
    drawTag(ctx, rect.x + rect.w - 47, rect.y + 8, benefits[0].tag);
  }
}

function drawComboToasts(ctx: CanvasRenderingContext2D, toasts: ComboToast[]): void {
  for (let index = 0; index < toasts.length; index += 1) {
    const toast = toasts[index];
    const alpha = Math.min(1, toast.ttl / 0.35, (toast.duration - toast.ttl) / 0.25);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = "#f7f0df";
    ctx.strokeStyle = "#f0c75e";
    ctx.lineWidth = 2;
    roundedRect(ctx, 300, TOP_H + 12 + index * 42, 500, 34, 7, true, true);
    drawText(ctx, toast.text, 550, TOP_H + 35 + index * 42, 15, "#2d3344", "bold", "center", 468);
    ctx.restore();
  }
}

function drawScreenEffects(ctx: CanvasRenderingContext2D, effects: ScreenEffect[]): void {
  for (const effect of effects) {
    const progress = 1 - effect.ttl / effect.duration;
    const alpha = Math.max(0, Math.min(1, effect.ttl / effect.duration));
    ctx.save();
    ctx.globalAlpha = Math.min(0.46, alpha * 0.46);
    ctx.fillStyle = effect.color;
    ctx.fillRect(0, TOP_H, CANVAS_WIDTH, DRAFT_Y - TOP_H);
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.shadowColor = effect.color;
    ctx.shadowBlur = 36;
    drawText(ctx, `${effect.text}！`, CANVAS_WIDTH / 2, 320 - progress * 20, 78, effect.color, "bold", "center");
    drawText(ctx, "夜班总动员", CANVAS_WIDTH / 2, 368 - progress * 16, 22, "#fff7d1", "bold", "center");
    ctx.restore();
  }
}

function drawDemoBadge(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = "rgba(8, 12, 16, 0.42)";
  ctx.strokeStyle = "rgba(255, 231, 166, 0.18)";
  ctx.lineWidth = 1;
  roundedRect(ctx, CANVAS_WIDTH - 226, CANVAS_HEIGHT - 27, 210, 18, 9, true, true);
  drawText(ctx, "Demo v0.5 试玩版 / 建议横屏体验", CANVAS_WIDTH - 121, CANVAS_HEIGHT - 14, 10, "#d9cfae", "normal", "center", 198);
  ctx.restore();
}

function drawTooltip(
  ctx: CanvasRenderingContext2D,
  card: CardDef,
  mouseX: number,
  mouseY: number,
  benefits: CandidateBenefit[]
): void {
  const w = 310;
  const h = benefits.length > 0 ? 252 : 224;
  const { x, y } = tooltipPosition(mouseX, mouseY, w, h);

  drawPanelBase(ctx, x, y, w, h, 7, "rgba(13, 17, 26, 0.97)", benefits.length > 0 ? "#ffe28a" : card.color);
  drawText(ctx, card.name, x + 16, y + 30, 19, "#fff2cf", "bold", "left", w - 32);
  drawText(ctx, `${suitName(card.suit)} / ${card.role}`, x + 16, y + 55, 13, "#aeb7ca", "normal", "left", w - 32);
  drawText(ctx, `技能：${card.skill}`, x + 16, y + 84, 14, "#ffdf86", "bold", "left", w - 32);
  wrapText(ctx, card.skillDescription ?? card.description, x + 16, y + 106, w - 32, 17, 13, "#e4e9f4", 2);
  drawText(ctx, "背景：", x + 16, y + 154, 13, "#ffdf86", "bold");
  wrapText(ctx, card.lore, x + 16, y + 176, w - 32, 17, 13, "#cfd8d0", 3);

  if (benefits.length > 0) {
    drawDivider(ctx, x + 16, y + h - 52, w - 32);
    drawText(ctx, benefits[0].title, x + 16, y + h - 30, 14, "#ffdf86", "bold", "left", w - 32);
    wrapText(ctx, benefits[0].detail, x + 16, y + h - 10, w - 32, 16, 12, "#f7e8bc", 1);
  }
}

function drawEquipmentTooltip(ctx: CanvasRenderingContext2D, equipment: EquipmentDef, mouseX: number, mouseY: number): void {
  const w = 300;
  const h = 188;
  const { x, y } = tooltipPosition(mouseX, mouseY, w, h);

  drawPanelBase(ctx, x, y, w, h, 7, "rgba(13, 17, 26, 0.97)", "#ffdf82");
  drawText(ctx, equipment.name, x + 16, y + 30, 18, "#fff2cf", "bold", "left", w - 32);
  drawText(ctx, `${equipment.cost} 物资 / 推荐：${equipmentTargetLabel(equipment)}`, x + 16, y + 55, 13, "#aeb7ca", "normal", "left", w - 32);
  drawText(ctx, equipment.description, x + 16, y + 84, 14, "#ffdf86", "bold", "left", w - 32);
  drawText(ctx, "说明：", x + 16, y + 114, 13, "#ffdf86", "bold");
  wrapText(ctx, equipment.flavorText, x + 16, y + 136, w - 32, 17, 13, "#cfd8d0", 3);
}

function drawUnitTooltip(ctx: CanvasRenderingContext2D, unit: Unit, mouseX: number, mouseY: number): void {
  const card = getCard(unit.cardId);
  const hasEquipment = Boolean(unit.equipment);
  const w = 310;
  const h = hasEquipment ? 246 : 214;
  const { x, y } = tooltipPosition(mouseX, mouseY, w, h);

  drawPanelBase(ctx, x, y, w, h, 7, "rgba(13, 17, 26, 0.97)", unitColor(unit.suit));
  drawText(ctx, `${unit.name} ${"★".repeat(unit.star)}`, x + 16, y + 30, 19, "#fff2cf", "bold", "left", w - 32);
  drawText(ctx, `${suitName(unit.suit)} / ${unit.role}`, x + 16, y + 55, 13, "#aeb7ca", "normal", "left", w - 32);
  drawText(ctx, `技能：${card.skill}`, x + 16, y + 84, 14, "#ffdf86", "bold", "left", w - 32);
  wrapText(ctx, card.skillDescription ?? card.description, x + 16, y + 106, w - 32, 17, 13, "#e4e9f4", 2);
  drawText(ctx, `生命 ${Math.round(unit.hp)}/${unit.maxHp}  攻击 ${Math.round(unit.attack)}  射程 ${Math.round(unit.range / 60)}`, x + 16, y + 154, 13, "#cfd8d0", "normal", "left", w - 32);
  drawText(ctx, hasEquipment ? `补给：${unit.equipment?.name}` : "补给：未装备", x + 16, y + 184, 14, hasEquipment ? "#ffdf86" : "#8e98a7", "bold", "left", w - 32);
  if (unit.equipment) {
    wrapText(ctx, unit.equipment.description, x + 16, y + 206, w - 32, 17, 13, "#f7e8bc", 2);
  }
}

function drawEndOverlay(ctx: CanvasRenderingContext2D, game: Game): void {
  ctx.fillStyle = "rgba(10, 13, 20, 0.82)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const won = game.phase === "victory";
  ctx.fillStyle = "#f7f0df";
  roundedRect(ctx, 282, 142, 536, 420, 8, true, false);
  drawText(ctx, won ? "值班完成" : "排班失守", 550, 206, 40, won ? "#2e8b58" : "#b94646", "bold", "center");
  drawText(ctx, `到达班次：${game.wave}/10`, 342, 260, 18, "#303544");
  drawText(ctx, `剩余防线：${game.life}`, 342, 294, 18, "#303544");
  drawText(ctx, `驱散潮物：${game.kills}`, 342, 328, 18, "#303544");
  drawText(ctx, `最高星级：${game.getHighestStarSummary()}`, 342, 362, 18, "#303544", "normal", "left", 210);
  drawText(ctx, `夜班总动员：${game.huTriggerCount}/3`, 342, 396, 18, "#303544");
  wrapText(ctx, "试玩后请反馈：你是否看懂规则？哪一步最困惑？是否想再玩一局？", 342, 512, 448, 21, 15, "#7a4e1e", 2);

  drawText(ctx, "本局部门联动", 590, 260, 18, "#303544", "bold");
  const comboList = game.triggeredComboLabels.length > 0 ? game.triggeredComboLabels.slice(0, 7) : ["未触发部门联动"];
  comboList.forEach((label, index) => {
    const suffix = index === 6 && game.triggeredComboLabels.length > 7 ? `等 ${game.triggeredComboLabels.length} 个` : label;
    drawText(ctx, suffix, 590, 292 + index * 24, 14, "#596173", "normal", "left", 190);
  });

  drawButton(ctx, START_BUTTON, "重新排班", true);
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, items: FloatingText[]): void {
  for (const item of items) {
    ctx.globalAlpha = Math.max(0, Math.min(1, item.ttl * 1.4));
    drawText(ctx, item.text, item.x, item.y, 18, item.color, "bold", "center");
    ctx.globalAlpha = 1;
  }
}

function drawButton(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  label: string,
  enabled: boolean,
  subLabel = ""
): void {
  ctx.save();
  ctx.globalAlpha = enabled ? 1 : 0.72;
  ctx.fillStyle = enabled ? "#d7a842" : "#4b5364";
  ctx.strokeStyle = enabled ? "#ffdf82" : "#687082";
  ctx.lineWidth = 2;
  roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 6, true, true);
  drawText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + (subLabel ? 0 : 6), 15, enabled ? "#202431" : "#d7dce8", "bold", "center", rect.w - 14);
  if (subLabel) {
    drawText(ctx, subLabel, rect.x + rect.w / 2, rect.y + rect.h / 2 + 18, 10, enabled ? "#463311" : "#d7dce8", "normal", "center", rect.w - 14);
  }
  ctx.restore();
}

function drawMiniButton(ctx: CanvasRenderingContext2D, rect: { x: number; y: number; w: number; h: number }, label: string): void {
  ctx.fillStyle = "#f6f0df";
  ctx.strokeStyle = "#ffdf82";
  ctx.lineWidth = 1.5;
  roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 5, true, true);
  drawText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 5, 11, "#2d3344", "bold", "center", rect.w - 8);
}

function drawTag(ctx: CanvasRenderingContext2D, x: number, y: number, label: string): void {
  ctx.fillStyle = "#ffdf82";
  roundedRect(ctx, x, y, 40, 19, 9, true, false);
  drawText(ctx, label, x + 20, y + 13, 10, "#2d3344", "bold", "center", 36);
}

function drawAvatarPlaceholder(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, label: string): void {
  ctx.fillStyle = color;
  roundedRect(ctx, x, y, size, size, 6, true, false);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(x + 4, y + 4, size - 8, 2);
  drawText(ctx, label, x + size / 2, y + size / 2 + 5, Math.max(13, size * 0.45), "#fff7e8", "bold", "center");
}

function drawPill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, text: string, color: string): void {
  ctx.fillStyle = color;
  roundedRect(ctx, x, y, w, h, 16, true, false);
  drawText(ctx, text, x + w / 2, y + 21, 14, "#fff7e8", "bold", "center", w - 12);
}

function drawPanelBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fill: string,
  stroke: string
): void {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.26)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  roundedRect(ctx, x, y, w, h, radius, true, true);
  ctx.restore();
}

function drawSectionTitle(ctx: CanvasRenderingContext2D, label: string, x: number, y: number): void {
  drawText(ctx, label, x, y, 18, "#fff2cf", "bold");
}

function drawDivider(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  ctx.strokeStyle = "rgba(255, 231, 166, 0.13)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
}

function drawBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ratio: number, color: string): void {
  ctx.fillStyle = "#252a38";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight: "normal" | "bold" = "normal",
  align: CanvasTextAlign = "left",
  maxWidth?: number
): void {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(maxWidth ? ellipsize(ctx, text, maxWidth) : text, x, y);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  size: number,
  color: string,
  maxLines = Number.POSITIVE_INFINITY
): number {
  ctx.fillStyle = color;
  ctx.font = `normal ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const lines: string[] = [];
  let line = "";
  for (const char of text) {
    const nextLine = line + char;
    if (ctx.measureText(nextLine).width > maxWidth && line) {
      lines.push(line);
      line = char;
      if (lines.length >= maxLines) {
        break;
      }
    } else {
      line = nextLine;
    }
  }
  if (line && lines.length < maxLines) {
    lines.push(line);
  }

  const sourceOverflow = lines.join("").length < text.length;
  const displayLines = lines.slice(0, maxLines);
  if (sourceOverflow && displayLines.length > 0) {
    displayLines[displayLines.length - 1] = ellipsize(ctx, `${displayLines[displayLines.length - 1]}...`, maxWidth);
  }

  displayLines.forEach((item, index) => {
    ctx.fillText(item, x, y + index * lineHeight);
  });
  return displayLines.length;
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) {
    return text;
  }
  let output = text;
  while (output.length > 0 && ctx.measureText(`${output}...`).width > maxWidth) {
    output = output.slice(0, -1);
  }
  return `${output}...`;
}

function tooltipPosition(mouseX: number, mouseY: number, w: number, h: number): { x: number; y: number } {
  let x = mouseX + w + 22 > CANVAS_WIDTH ? mouseX - w - 18 : mouseX + 18;
  let y = mouseY + h + 22 > CANVAS_HEIGHT ? mouseY - h - 18 : mouseY + 18;

  x = Math.max(14, Math.min(CANVAS_WIDTH - w - 14, x));
  y = Math.max(TOP_H + 8, Math.min(CANVAS_HEIGHT - h - 12, y));
  return { x, y };
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fill: boolean,
  stroke: boolean
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  if (fill) {
    ctx.fill();
  }
  if (stroke) {
    ctx.stroke();
  }
}

function isSelected(game: Game, source: "candidate" | "hand", index: number): boolean {
  return game.selected?.source === source && game.selected.index === index;
}

function unitColor(suit: string): string {
  switch (suit) {
    case "gate":
      return "#c86a52";
    case "radio":
      return "#5ea3e4";
    case "hydro":
      return "#70b96d";
    case "lost":
      return "#d8b45d";
    default:
      return "#d8b45d";
  }
}

function equipmentTargetLabel(equipment: EquipmentDef): string {
  const targets = Array.isArray(equipment.targetType) ? equipment.targetType : [equipment.targetType];
  return targets
    .map((target) => {
      switch (target) {
        case "frontline":
          return "前排";
        case "ranged":
          return "远程";
        case "abnormal":
          return "异常";
        case "support":
          return "辅助";
        case "any":
          return "通用";
      }
    })
    .join(" / ");
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * Math.max(0, Math.min(1, progress));
}
