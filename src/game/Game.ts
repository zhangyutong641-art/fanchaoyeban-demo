import { drawCandidates } from "./cards";
import { detectCombos, nightShiftName } from "./combos";
import { castHuSkill, updateCombat } from "./combat";
import { buildWavePlan } from "./enemies";
import { applyEquipmentToUnit, drawEquipmentOffers, getEquipmentFitMultiplier, prepareEquipmentForWave } from "./equipment";
import { BOARD_COLS, BOARD_ROWS } from "./geometry";
import { attachInput } from "./input";
import { render } from "./render";
import { analyzeTing, getAllCandidateBenefits, hasHuReady } from "./tingpai";
import type {
  AttackEffect,
  Board,
  BoardHover,
  CandidateBenefit,
  CardDef,
  ComboState,
  ComboToast,
  Enemy,
  EquipmentDef,
  EquipmentHoverInfo,
  FloatingText,
  GamePhase,
  HoverInfo,
  ScreenEffect,
  Selection,
  SpawnItem,
  TingHint,
  Unit,
  UnitHoverInfo
} from "./types";
import { createUnit, restoreUnit, upgradeUnit } from "./units";

export class Game {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  phase: GamePhase = "draft";
  wave = 1;
  life = 10;
  gold = 6;
  candidates: CardDef[] = [];
  equipmentOffers: EquipmentDef[] = [];
  hand: CardDef[] = [];
  board: Board = Array.from({ length: BOARD_ROWS }, () => Array.from({ length: BOARD_COLS }, () => null));
  combo: ComboState = detectCombos(this.board);
  tingHints: TingHint[] = [];
  candidateBenefits: Record<string, CandidateBenefit[]> = {};
  enemies: Enemy[] = [];
  spawnQueue: SpawnItem[] = [];
  selected: Selection | null = null;
  selectedEquipmentIndex: number | null = null;
  hovered: HoverInfo | null = null;
  hoveredEquipment: EquipmentHoverInfo | null = null;
  hoveredUnit: UnitHoverInfo | null = null;
  hoverCell: BoardHover | null = null;
  message = "坏天气开始报到。呼叫本轮值班人，安排上防线。";
  huTriggerCount = 0;
  triggeredComboLabels: string[] = [];
  kills = 0;
  floatingTexts: FloatingText[] = [];
  attackEffects: AttackEffect[] = [];
  screenEffects: ScreenEffect[] = [];
  comboToasts: ComboToast[] = [];
  screenShake = 0;
  refreshCount = 0;
  waveLifeLost = 0;

  private triggeredComboSet = new Set<string>();
  private nightShiftReadyAnnounced = false;
  private lastTime = 0;
  private detachInput: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("无法初始化 Canvas");
    }
    this.ctx = ctx;
    this.candidates = drawCandidates();
    this.equipmentOffers = drawEquipmentOffers();
    this.refreshTing();
    this.detachInput = attachInput(this);
  }

  start(): void {
    requestAnimationFrame(this.tick);
  }

  dispose(): void {
    this.detachInput();
  }

  selectCandidate(index: number): void {
    if (this.phase !== "draft" || !this.candidates[index]) {
      return;
    }
    const card = this.candidates[index];
    const benefits = this.getBenefitsForCard(card.id);
    this.selected = { source: "candidate", index };
    this.selectedEquipmentIndex = null;
    this.message =
      benefits.length > 0
        ? `${card.name}正好补缺：${benefits[0].title}。可放入待部署，也可直接安排上防线。`
        : `已选中 ${card.name}，可放入待部署或直接安排上防线。`;
  }

  selectHand(index: number): void {
    if (this.phase !== "draft" || !this.hand[index]) {
      return;
    }
    this.selected = { source: "hand", index };
    this.selectedEquipmentIndex = null;
    this.message = `已选中待部署的 ${this.hand[index].name}，点击防线格安排上岗或升星。`;
  }

  setHover(card: CardDef | null, x = 0, y = 0, benefits: CandidateBenefit[] = []): void {
    this.hovered = card ? { card, x, y, benefits } : null;
    if (card) {
      this.hoveredEquipment = null;
      this.hoveredUnit = null;
    }
  }

  setEquipmentHover(equipment: EquipmentDef | null, x = 0, y = 0): void {
    this.hoveredEquipment = equipment ? { equipment, x, y } : null;
    if (equipment) {
      this.hovered = null;
      this.hoveredUnit = null;
    }
  }

  setUnitHover(unit: Unit | null, x = 0, y = 0): void {
    this.hoveredUnit = unit ? { unit, x, y } : null;
    if (unit) {
      this.hovered = null;
      this.hoveredEquipment = null;
    }
  }

  setBoardHover(cell: BoardHover | null): void {
    this.hoverCell = cell;
  }

  moveSelectedCandidateToHand(): void {
    if (this.phase !== "draft" || !this.selected || this.selected.source !== "candidate") {
      return;
    }
    if (this.hand.length >= 5) {
      this.message = "待部署席位已满，最多保留 5 名值班人。";
      return;
    }

    const card = this.candidates[this.selected.index];
    if (!card) {
      return;
    }

    this.hand.push(card);
    this.candidates.splice(this.selected.index, 1);
    this.selected = null;
    this.selectedEquipmentIndex = null;
    this.message = `${card.name} 已加入待部署。`;
    this.refreshTing();
  }

  discardSelectedCandidate(): void {
    if (this.phase !== "draft" || !this.selected || this.selected.source !== "candidate") {
      return;
    }

    const card = this.candidates[this.selected.index];
    if (!card) {
      return;
    }

    this.candidates.splice(this.selected.index, 1);
    this.gold += 1;
    this.selected = null;
    this.selectedEquipmentIndex = null;
    this.message = `${card.name} 本班休息，回收 1 点备勤值。`;
    this.refreshTing();
  }

  placeSelected(row: number, col: number): void {
    if (this.phase !== "draft") {
      return;
    }

    if (this.selectedEquipmentIndex !== null) {
      this.equipSelectedToUnit(row, col);
      return;
    }

    if (!this.selected) {
      return;
    }

    const card = this.getSelectedCard();
    if (!card) {
      this.selected = null;
      return;
    }

    const current = this.board[row][col];
    if (!current) {
      this.board[row][col] = createUnit(card, row, col);
      this.consumeSelection();
      this.message = `${card.name} 已排到防线值夜班。`;
      this.refreshCombos();
      this.refreshTing();
      return;
    }

    if (current.cardId === card.id) {
      if (upgradeUnit(current)) {
        this.consumeSelection();
        this.message = `${current.name}升至 ${current.star} 星！`;
        this.comboToasts.push({
          text: `${current.name}升至 ${current.star} 星！`,
          ttl: 1.8,
          duration: 1.8
        });
        this.refreshCombos();
        this.refreshTing();
      } else {
        this.message = `${current.name} 已经是 3 星。`;
      }
      return;
    }

    this.message = "这个岗位已有其他值班人。";
  }

  startBattle(): void {
    if (this.phase !== "draft") {
      return;
    }
    if (this.board.flat().every((unit) => !unit)) {
      this.message = "至少先安排一名值班人。";
      return;
    }

    this.phase = "battle";
    this.selected = null;
    this.selectedEquipmentIndex = null;
    this.hovered = null;
    this.hoveredEquipment = null;
    this.hoveredUnit = null;
    this.hoverCell = null;
    this.enemies = [];
    this.spawnQueue = buildWavePlan(this.wave);
    this.waveLifeLost = 0;
    for (const unit of this.board.flat()) {
      if (unit) {
        prepareEquipmentForWave(unit);
      }
    }
    this.message = `第 ${this.wave} 班开始，潮物从旧城市右侧靠近。`;
  }

  castHuSkill(): void {
    if (!this.canCastHuSkill()) {
      this.message = this.huTriggerCount >= 3 ? "本局夜班总动员次数已用尽。" : "还缺三人同班效应或 3 星值班人。";
      return;
    }
    if (this.phase !== "battle") {
      this.message = "夜班总动员已就绪，进入值夜后可主动发动。";
      return;
    }
    if (this.enemies.length === 0) {
      this.message = "等潮物进入防线后再发动夜班总动员。";
      return;
    }

    const skillName = this.getNightShiftSkillName();
    castHuSkill(this.enemies, this.wave, this.floatingTexts, this.attackEffects, this.screenEffects, skillName);
    this.huTriggerCount += 1;
    this.screenShake = 0.45;
    this.recordCombo(`夜班总动员发动：${skillName}`);
    this.message = `${skillName} 发动！本局剩余 ${3 - this.huTriggerCount} 次。`;
  }

  canCastHuSkill(): boolean {
    return this.huTriggerCount < 3 && hasHuReady(this.board, this.hand);
  }

  getNightShiftSkillName(): string {
    const counts = new Map<string, number>();
    for (const unit of this.board.flat()) {
      if (unit) {
        counts.set(unit.suit, (counts.get(unit.suit) ?? 0) + 1);
      }
    }

    let bestSuit = this.combo.sequenceSuits[0] ?? "gate";
    let bestCount = -1;
    for (const suit of this.combo.sequenceSuits.length > 0 ? this.combo.sequenceSuits : ["gate", "radio", "hydro", "lost"] as const) {
      const count = counts.get(suit) ?? 0;
      if (count > bestCount) {
        bestSuit = suit;
        bestCount = count;
      }
    }
    return nightShiftName(bestSuit);
  }

  getBenefitsForCard(cardId: string): CandidateBenefit[] {
    return this.candidateBenefits[cardId] ?? [];
  }

  getRefreshCost(): number {
    return [2, 3, 4][this.refreshCount] ?? 0;
  }

  getRefreshRemaining(): number {
    return Math.max(0, 3 - this.refreshCount);
  }

  canRefreshCandidates(): boolean {
    const cost = this.getRefreshCost();
    return this.phase === "draft" && this.refreshCount < 3 && this.gold >= cost;
  }

  refreshCandidates(): void {
    if (this.phase !== "draft") {
      return;
    }
    if (this.refreshCount >= 3) {
      this.message = "本班刷新次数已用完。";
      this.showToast("本班刷新次数已用完");
      return;
    }

    const cost = this.getRefreshCost();
    if (this.gold < cost) {
      this.message = "物资不足。";
      this.showToast("物资不足");
      return;
    }

    this.gold -= cost;
    this.refreshCount += 1;
    this.candidates = drawCandidates();
    this.selected = null;
    this.selectedEquipmentIndex = null;
    this.message = `刷新值班人：消耗 ${cost} 物资。`;
    this.showToast(`刷新值班人：消耗 ${cost} 物资`);
    this.refreshTing();
  }

  selectEquipment(index: number): void {
    if (this.phase !== "draft") {
      return;
    }
    const equipment = this.equipmentOffers[index];
    if (!equipment) {
      return;
    }

    this.selected = null;
    this.selectedEquipmentIndex = index;
    this.message = `已选中补给「${equipment.name}」，点击场上值班人即可装备。`;
  }

  restart(): void {
    this.phase = "draft";
    this.wave = 1;
    this.life = 10;
    this.gold = 6;
    this.candidates = drawCandidates();
    this.equipmentOffers = drawEquipmentOffers();
    this.hand = [];
    this.board = Array.from({ length: BOARD_ROWS }, () => Array.from({ length: BOARD_COLS }, () => null));
    this.combo = detectCombos(this.board);
    this.tingHints = [];
    this.candidateBenefits = {};
    this.enemies = [];
    this.spawnQueue = [];
    this.selected = null;
    this.selectedEquipmentIndex = null;
    this.hovered = null;
    this.hoveredEquipment = null;
    this.hoveredUnit = null;
    this.hoverCell = null;
    this.message = "新值班表开始，先呼叫本轮值班人。";
    this.huTriggerCount = 0;
    this.triggeredComboLabels = [];
    this.triggeredComboSet.clear();
    this.kills = 0;
    this.floatingTexts = [];
    this.attackEffects = [];
    this.screenEffects = [];
    this.comboToasts = [];
    this.screenShake = 0;
    this.refreshCount = 0;
    this.waveLifeLost = 0;
    this.nightShiftReadyAnnounced = false;
    this.refreshTing();
  }

  getHighestStarSummary(): string {
    const units = this.board.flat().filter((unit): unit is Unit => Boolean(unit));
    if (units.length === 0) {
      return "无";
    }

    const best = units.reduce((top, unit) => (unit.star > top.star ? unit : top), units[0]);
    return `${best.name} ${best.star}星`;
  }

  private tick = (time: number): void => {
    const dt = Math.min(0.05, (time - this.lastTime) / 1000 || 0);
    this.lastTime = time;
    this.update(dt);
    render(this);
    requestAnimationFrame(this.tick);
  };

  private update(dt: number): void {
    this.updateVisualTimers(dt);
    if (this.phase !== "battle") {
      return;
    }

    const result = updateCombat(
      {
        board: this.board,
        enemies: this.enemies,
        spawnQueue: this.spawnQueue,
        wave: this.wave,
        combo: this.combo,
        floatingTexts: this.floatingTexts,
        attackEffects: this.attackEffects
      },
      dt
    );

    this.life -= result.lifeLost;
    this.waveLifeLost += result.lifeLost;
    this.gold += result.goldGained;
    this.kills += result.kills;

    if (this.life <= 0) {
      this.life = 0;
      this.phase = "defeat";
      this.message = "值班表被返潮冲散。";
      return;
    }

    if (result.waveCleared) {
      this.finishWave();
    }
  }

  private finishWave(): void {
    for (const unit of this.board.flat()) {
      if (unit) {
        restoreUnit(unit);
      }
    }

    const completedWave = this.wave;
    let reward = 5;
    this.showToast(`第 ${completedWave} 班结束：获得 5 物资`);
    if (this.waveLifeLost === 0) {
      reward += 2;
      this.showToast("本班无人员伤亡，额外获得 2 物资");
    }

    if (this.wave >= 10) {
      this.gold += reward;
      this.phase = "victory";
      this.message = "你守完了第 10 班。";
      return;
    }

    const nextWave = completedWave + 1;
    if (nextWave === 5 || nextWave === 10) {
      reward += 3;
      this.showToast(`第 ${nextWave} 班前补给：额外获得 3 物资`);
    }

    this.gold += reward;
    this.wave = nextWave;
    this.phase = "draft";
    this.candidates = drawCandidates();
    this.equipmentOffers = drawEquipmentOffers();
    this.selected = null;
    this.selectedEquipmentIndex = null;
    this.refreshCount = 0;
    this.waveLifeLost = 0;
    this.message = `第 ${this.wave - 1} 班结束，重新呼叫值班人并调整防线。`;
    this.refreshCombos();
    this.refreshTing();
  }

  private equipSelectedToUnit(row: number, col: number): void {
    if (this.selectedEquipmentIndex === null) {
      return;
    }

    const equipment = this.equipmentOffers[this.selectedEquipmentIndex];
    if (!equipment) {
      this.selectedEquipmentIndex = null;
      return;
    }

    const unit = this.board[row][col];
    if (!unit) {
      this.message = "请选择场上的值班人装备补给。";
      return;
    }
    if (unit.equipment) {
      this.message = "该值班人已有装备。";
      this.showToast("该值班人已有装备");
      return;
    }
    if (this.gold < equipment.cost) {
      this.message = "物资不足。";
      this.showToast("物资不足");
      return;
    }

    const fitMultiplier = getEquipmentFitMultiplier(equipment, unit);
    this.gold -= equipment.cost;
    applyEquipmentToUnit(unit, equipment, fitMultiplier);
    this.equipmentOffers.splice(this.selectedEquipmentIndex, 1);
    this.selectedEquipmentIndex = null;
    this.message = `${unit.name}装备了${equipment.name}。`;
    if (fitMultiplier < 1) {
      this.showToast(`${equipment.name}不太适合该值班人，但仍可装备`);
    }
    this.showToast(`${unit.name}装备了${equipment.name}`);
  }

  private getSelectedCard(): CardDef | null {
    if (!this.selected) {
      return null;
    }
    return this.selected.source === "candidate"
      ? this.candidates[this.selected.index] ?? null
      : this.hand[this.selected.index] ?? null;
  }

  private consumeSelection(): void {
    if (!this.selected) {
      return;
    }

    if (this.selected.source === "candidate") {
      this.candidates.splice(this.selected.index, 1);
    } else {
      this.hand.splice(this.selected.index, 1);
    }
    this.selected = null;
    this.selectedEquipmentIndex = null;
  }

  private refreshCombos(): void {
    this.combo = detectCombos(this.board);
    for (const label of this.combo.labels) {
      this.recordCombo(label);
    }
  }

  private refreshTing(): void {
    this.tingHints = analyzeTing(this.board, this.hand);
    this.candidateBenefits = getAllCandidateBenefits(this.board, this.hand, this.candidates);
    const ready = this.canCastHuSkill();
    if (ready && !this.nightShiftReadyAnnounced) {
      this.nightShiftReadyAnnounced = true;
      this.comboToasts.push({
        text: "夜班总动员已就绪",
        ttl: 2.2,
        duration: 2.2
      });
    }
  }

  private recordCombo(label: string): void {
    if (this.triggeredComboSet.has(label)) {
      return;
    }

    this.triggeredComboSet.add(label);
    this.triggeredComboLabels.push(label);
    this.showToast(label);
  }

  private showToast(text: string, duration = 2.2): void {
    this.comboToasts.push({
      text,
      ttl: duration,
      duration
    });
  }

  private updateVisualTimers(dt: number): void {
    for (const item of this.floatingTexts) {
      item.ttl -= dt;
      item.y -= 24 * dt;
    }
    this.floatingTexts = this.floatingTexts.filter((item) => item.ttl > 0);

    for (const effect of this.attackEffects) {
      effect.ttl -= dt;
    }
    this.attackEffects = this.attackEffects.filter((effect) => effect.ttl > 0);

    for (const effect of this.screenEffects) {
      effect.ttl -= dt;
    }
    this.screenEffects = this.screenEffects.filter((effect) => effect.ttl > 0);

    for (const toast of this.comboToasts) {
      toast.ttl -= dt;
    }
    this.comboToasts = this.comboToasts.filter((toast) => toast.ttl > 0);
    this.screenShake = Math.max(0, this.screenShake - dt);
  }
}
