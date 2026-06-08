export type Suit = "gate" | "radio" | "hydro" | "lost";

export type GamePhase = "draft" | "battle" | "victory" | "defeat";

export type EnemyType = "normal" | "fast" | "boss";

export type EquipmentTargetType = "frontline" | "ranged" | "abnormal" | "support" | "any";

export interface EquipmentModifiers {
  hpMultiplier?: number;
  attackMultiplier?: number;
  attackSpeedMultiplier?: number;
  rangeBonus?: number;
  shieldBonus?: number;
  damageReduction?: number;
  skillDamageMultiplier?: number;
  sameShiftBonus?: number;
  openingAttackSpeedMultiplier?: number;
  openingDuration?: number;
}

export interface EquipmentDef {
  id: string;
  name: string;
  cost: number;
  description: string;
  targetType: EquipmentTargetType | EquipmentTargetType[];
  statModifiers: EquipmentModifiers;
  flavorText: string;
}

export interface EquippedItem {
  id: string;
  name: string;
  description: string;
  fitMultiplier: number;
}

export interface CardDef {
  id: string;
  name: string;
  suit: Suit;
  rank?: 1 | 2 | 3;
  role: string;
  skill: string;
  skillDescription?: string;
  rarity: "common" | "uncommon" | "rare";
  color: string;
  description: string;
  lore: string;
  avatarUrl?: string;
  artUrl?: string;
  portraitUrl?: string;
}

export interface Unit {
  id: string;
  cardId: string;
  name: string;
  suit: Suit;
  rank?: 1 | 2 | 3;
  role: string;
  skill: string;
  equipment?: EquippedItem;
  shield: number;
  damageReduction: number;
  skillDamageMultiplier: number;
  sameShiftBonus: number;
  openingAttackSpeedMultiplier: number;
  openingBoostTimer: number;
  row: number;
  col: number;
  star: 1 | 2 | 3;
  hp: number;
  maxHp: number;
  attack: number;
  range: number;
  attackSpeed: number;
  cooldown: number;
  aoeRadius: number;
  slowPower: number;
}

export interface Enemy {
  id: string;
  type: EnemyType;
  name: string;
  row: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  attack: number;
  attackCooldown: number;
  radius: number;
  reward: number;
  slowTimer: number;
  slowFactor: number;
  frozenTimer: number;
  hitFlash: number;
  boss: boolean;
}

export interface SpawnItem {
  type: EnemyType;
  delay: number;
}

export interface ComboState {
  labels: string[];
  sequenceSuits: Suit[];
  tripletCardIds: string[];
  flushSuits: Suit[];
  hasHuCondition: boolean;
  huSignature: string;
}

export interface FloatingText {
  text: string;
  x: number;
  y: number;
  ttl: number;
  color: string;
}

export interface AttackEffect {
  id: string;
  kind: "line" | "bullet" | "burst";
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  ttl: number;
  duration: number;
  color: string;
  radius: number;
}

export interface ScreenEffect {
  text: string;
  ttl: number;
  duration: number;
  color: string;
}

export interface ComboToast {
  text: string;
  ttl: number;
  duration: number;
}

export type TingKind = "sequence" | "triplet" | "flush" | "hu";

export interface TingHint {
  id: string;
  kind: TingKind;
  missingCardIds: string[];
  title: string;
  detail: string;
  priority: number;
}

export interface CandidateBenefit {
  kind: TingKind;
  tag: string;
  title: string;
  detail: string;
  priority: number;
}

export interface HoverInfo {
  card: CardDef;
  x: number;
  y: number;
  benefits: CandidateBenefit[];
}

export interface EquipmentHoverInfo {
  equipment: EquipmentDef;
  x: number;
  y: number;
}

export interface UnitHoverInfo {
  unit: Unit;
  x: number;
  y: number;
}

export interface BoardHover {
  row: number;
  col: number;
}

export interface Selection {
  source: "candidate" | "hand";
  index: number;
}

export type Board = Array<Array<Unit | null>>;

export interface CombatResult {
  waveCleared: boolean;
  lifeLost: number;
  goldGained: number;
  kills: number;
  huTriggered: boolean;
}
