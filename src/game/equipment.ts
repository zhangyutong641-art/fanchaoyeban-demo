import type { EquipmentDef, EquipmentTargetType, Unit } from "./types";

export const EQUIPMENT: EquipmentDef[] = [
  {
    id: "guard-gloves",
    name: "门卫手套",
    cost: 3,
    description: "生命 +20%",
    targetType: "frontline",
    statModifiers: { hpMultiplier: 1.2 },
    flavorText: "旧商场保安室里翻出来的厚手套，里面还有没干的雨水。"
  },
  {
    id: "old-raincoat",
    name: "旧雨衣",
    cost: 3,
    description: "受到伤害 -10%",
    targetType: ["frontline", "any"],
    statModifiers: { damageReduction: 0.1 },
    flavorText: "穿上它以后，至少不像是一个人在淋雨。"
  },
  {
    id: "long-antenna",
    name: "加长天线",
    cost: 4,
    description: "射程 +1",
    targetType: "ranged",
    statModifiers: { rangeBonus: 60 },
    flavorText: "能收到更远的声音，也能打到更远的潮物。"
  },
  {
    id: "spare-battery",
    name: "备用电池",
    cost: 4,
    description: "攻速 +15%",
    targetType: ["ranged", "support", "any"],
    statModifiers: { attackSpeedMultiplier: 1.15 },
    flavorText: "标签上写着“禁止用于夜班”，但没人听。"
  },
  {
    id: "mildew-tablet",
    name: "霉斑药片",
    cost: 4,
    description: "技能伤害 +20%",
    targetType: "abnormal",
    statModifiers: { skillDamageMultiplier: 1.2 },
    flavorText: "药片表面长出了细小的黑点，说明它还活着。"
  },
  {
    id: "waterproof-tape",
    name: "防水胶带",
    cost: 3,
    description: "每班开始获得护盾",
    targetType: "any",
    statModifiers: { shieldBonus: 35 },
    flavorText: "坏天气里最可靠的东西之一。"
  },
  {
    id: "lost-label",
    name: "失物标签",
    cost: 5,
    description: "同班效应小幅增强",
    targetType: ["support", "any"],
    statModifiers: { sameShiftBonus: 0.08 },
    flavorText: "贴上名字，就不会被城市忘掉。"
  },
  {
    id: "night-coffee",
    name: "夜班咖啡",
    cost: 5,
    description: "开班 5 秒攻速 +40%",
    targetType: "any",
    statModifiers: { openingAttackSpeedMultiplier: 1.4, openingDuration: 5 },
    flavorText: "喝完以后，能听见墙里的钟表声。"
  }
];

export function drawEquipmentOffers(count = 3): EquipmentDef[] {
  const pool = [...EQUIPMENT];
  const offers: EquipmentDef[] = [];
  while (offers.length < count && pool.length > 0) {
    const index = Math.floor(Math.random() * pool.length);
    offers.push(pool.splice(index, 1)[0]);
  }
  return offers;
}

export function getUnitTargetType(unit: Unit): EquipmentTargetType {
  switch (unit.suit) {
    case "gate":
      return "frontline";
    case "radio":
      return "ranged";
    case "hydro":
      return "abnormal";
    case "lost":
      return "support";
  }
}

export function getEquipmentFitMultiplier(equipment: EquipmentDef, unit: Unit): number {
  const targets = Array.isArray(equipment.targetType) ? equipment.targetType : [equipment.targetType];
  return targets.includes("any") || targets.includes(getUnitTargetType(unit)) ? 1 : 0.5;
}

export function applyEquipmentToUnit(unit: Unit, equipment: EquipmentDef, fitMultiplier: number): void {
  const modifiers = equipment.statModifiers;
  if (modifiers.hpMultiplier) {
    const multiplier = scaleMultiplier(modifiers.hpMultiplier, fitMultiplier);
    const previousMaxHp = unit.maxHp;
    unit.maxHp = Math.round(unit.maxHp * multiplier);
    unit.hp = Math.min(unit.maxHp, Math.round(unit.hp * multiplier + unit.maxHp - previousMaxHp));
  }
  if (modifiers.attackMultiplier) {
    unit.attack = Math.round(unit.attack * scaleMultiplier(modifiers.attackMultiplier, fitMultiplier));
  }
  if (modifiers.attackSpeedMultiplier) {
    unit.attackSpeed *= scaleMultiplier(modifiers.attackSpeedMultiplier, fitMultiplier);
  }
  if (modifiers.rangeBonus) {
    unit.range += Math.round(modifiers.rangeBonus * fitMultiplier);
  }
  if (modifiers.damageReduction) {
    unit.damageReduction += modifiers.damageReduction * fitMultiplier;
  }
  if (modifiers.skillDamageMultiplier) {
    unit.skillDamageMultiplier *= scaleMultiplier(modifiers.skillDamageMultiplier, fitMultiplier);
  }
  if (modifiers.sameShiftBonus) {
    unit.sameShiftBonus += modifiers.sameShiftBonus * fitMultiplier;
  }
  if (modifiers.shieldBonus) {
    unit.shield += Math.round(modifiers.shieldBonus * fitMultiplier);
  }
  if (modifiers.openingAttackSpeedMultiplier) {
    unit.openingAttackSpeedMultiplier = scaleMultiplier(modifiers.openingAttackSpeedMultiplier, fitMultiplier);
    unit.openingBoostTimer = modifiers.openingDuration ?? 5;
  }
  unit.equipment = {
    id: equipment.id,
    name: equipment.name,
    description: equipment.description,
    fitMultiplier
  };
}

export function prepareEquipmentForWave(unit: Unit): void {
  const equipment = EQUIPMENT.find((item) => item.id === unit.equipment?.id);
  if (!equipment) {
    unit.openingBoostTimer = 0;
    return;
  }

  const fitMultiplier = unit.equipment?.fitMultiplier ?? 1;
  if (equipment.statModifiers.shieldBonus) {
    unit.shield = Math.max(unit.shield, Math.round(equipment.statModifiers.shieldBonus * fitMultiplier));
  }
  if (equipment.statModifiers.openingAttackSpeedMultiplier) {
    unit.openingAttackSpeedMultiplier = scaleMultiplier(equipment.statModifiers.openingAttackSpeedMultiplier, fitMultiplier);
    unit.openingBoostTimer = equipment.statModifiers.openingDuration ?? 5;
  } else {
    unit.openingBoostTimer = 0;
  }
}

function scaleMultiplier(multiplier: number, fitMultiplier: number): number {
  return 1 + (multiplier - 1) * fitMultiplier;
}
