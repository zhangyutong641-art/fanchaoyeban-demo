import { getCard } from "./cards";
import { applyEquipmentToUnit, EQUIPMENT } from "./equipment";
import type { CardDef, Unit } from "./types";

let unitSeq = 1;

interface UnitStats {
  maxHp: number;
  attack: number;
  range: number;
  attackSpeed: number;
  aoeRadius: number;
  slowPower: number;
}

export function createUnit(card: CardDef, row: number, col: number): Unit {
  const stats = getBaseStats(card);
  return {
    id: `unit-${unitSeq++}`,
    cardId: card.id,
    name: card.name,
    suit: card.suit,
    rank: card.rank,
    role: card.role,
    skill: card.skill,
    shield: 0,
    damageReduction: 0,
    skillDamageMultiplier: 1,
    sameShiftBonus: 0,
    openingAttackSpeedMultiplier: 1,
    openingBoostTimer: 0,
    row,
    col,
    star: 1,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    attack: stats.attack,
    range: stats.range,
    attackSpeed: stats.attackSpeed,
    cooldown: 0.25,
    aoeRadius: stats.aoeRadius,
    slowPower: stats.slowPower
  };
}

export function upgradeUnit(unit: Unit): boolean {
  if (unit.star >= 3) {
    return false;
  }

  const equipped = unit.equipment;
  const nextStar = (unit.star + 1) as 2 | 3;
  const previousMaxHp = unit.maxHp;
  const stats = scaleStats(getBaseStats(getCard(unit.cardId)), nextStar);
  unit.star = nextStar;
  unit.maxHp = stats.maxHp;
  unit.hp = Math.min(stats.maxHp, unit.hp + stats.maxHp - previousMaxHp + 35);
  unit.attack = stats.attack;
  unit.range = stats.range;
  unit.attackSpeed = stats.attackSpeed;
  unit.aoeRadius = stats.aoeRadius;
  unit.slowPower = stats.slowPower;
  unit.equipment = undefined;
  unit.shield = 0;
  unit.damageReduction = 0;
  unit.skillDamageMultiplier = 1;
  unit.sameShiftBonus = 0;
  unit.openingAttackSpeedMultiplier = 1;
  unit.openingBoostTimer = 0;

  if (equipped) {
    const equipmentDef = EQUIPMENT.find((item) => item.id === equipped.id);
    if (equipmentDef) {
      applyEquipmentToUnit(unit, equipmentDef, equipped.fitMultiplier);
    } else {
      unit.equipment = equipped;
    }
  }
  return true;
}

export function restoreUnit(unit: Unit): void {
  unit.hp = unit.maxHp;
  unit.cooldown = Math.min(unit.cooldown, 0.5);
}

function getBaseStats(card: CardDef): UnitStats {
  switch (card.suit) {
    case "gate":
      return {
        maxHp: 188 + (card.rank ?? 1) * 22,
        attack: card.id === "gate-canopener" ? 28 : 18 + (card.rank ?? 1) * 2,
        range: 132,
        attackSpeed: card.id === "gate-canopener" ? 1.22 : 0.82,
        aoeRadius: 0,
        slowPower: 0
      };
    case "radio":
      return {
        maxHp: 88,
        attack: 34 + (card.rank ?? 1) * 5,
        range: card.id === "radio-ticket3" ? 390 : 320,
        attackSpeed: 0.95 + (card.rank ?? 1) * 0.04,
        aoeRadius: card.id === "radio-reverselight" ? 42 : 0,
        slowPower: 0
      };
    case "hydro":
      return {
        maxHp: 82,
        attack: 22 + (card.rank ?? 1) * 4,
        range: 270,
        attackSpeed: 0.78,
        aoeRadius: card.id === "hydro-wallfish" ? 72 : 52,
        slowPower: card.id === "hydro-thermometer" ? 0.38 : 0.1
      };
    case "lost":
      return {
        maxHp: 106,
        attack: 16 + (card.rank ?? 1) * 3,
        range: 292,
        attackSpeed: card.id === "lost-sparekey" ? 1.22 : 0.9,
        aoeRadius: card.id === "lost-napbell" ? 58 : 0,
        slowPower: card.id === "lost-napbell" ? 0.48 : 0.22
      };
  }
}

function scaleStats(base: UnitStats, star: 1 | 2 | 3): UnitStats {
  const multiplier = star === 1 ? 1 : star === 2 ? 1.65 : 2.45;
  return {
    maxHp: Math.round(base.maxHp * multiplier),
    attack: Math.round(base.attack * multiplier),
    range: base.range + (star - 1) * 24,
    attackSpeed: base.attackSpeed + (star - 1) * 0.12,
    aoeRadius: base.aoeRadius + (star - 1) * 12,
    slowPower: base.slowPower
  };
}
