import type { Enemy, EnemyType, SpawnItem } from "./types";

let enemySeq = 1;

export const LANE_Y = [196, 292, 388];
export const ENEMY_START_X = 1040;
export const ENEMY_GOAL_X = 48;

export function createEnemy(type: EnemyType, wave: number, row: number): Enemy {
  const profile = getEnemyProfile(type, wave);
  return {
    id: `enemy-${enemySeq++}`,
    type,
    name: profile.name,
    row,
    x: ENEMY_START_X,
    y: LANE_Y[row],
    hp: profile.hp,
    maxHp: profile.hp,
    speed: profile.speed,
    attack: profile.attack,
    attackCooldown: 0,
    radius: profile.radius,
    reward: profile.reward,
    slowTimer: 0,
    slowFactor: 1,
    frozenTimer: 0,
    hitFlash: 0,
    boss: type === "boss"
  };
}

export function buildWavePlan(wave: number): SpawnItem[] {
  if (wave === 10) {
    return [
      ...repeatSpawn("normal", 5, 0.65),
      ...repeatSpawn("fast", 4, 0.75),
      { type: "boss", delay: 1.2 }
    ];
  }

  const normalCount = 4 + wave;
  const fastCount = wave >= 4 ? Math.floor(wave / 2) : wave >= 2 ? 1 : 0;
  const plan = [
    ...repeatSpawn("normal", normalCount, Math.max(0.45, 0.82 - wave * 0.035)),
    ...repeatSpawn("fast", fastCount, Math.max(0.55, 0.92 - wave * 0.04))
  ];

  return shuffle(plan);
}

export function getWavePreview(wave: number): string {
  if (wave === 10) {
    return "第10班：整层商场潮物靠近。建议留一次夜班总动员。";
  }
  if (wave >= 8) {
    return `第${wave}班：湿纸箱和旧站牌变厚了，建议安排天台短波社做远程清理。`;
  }
  if (wave >= 6) {
    return `第${wave}班：滑行伞潮物变多，建议用地下水文室减速，或让午睡铃控场。`;
  }
  if (wave >= 4) {
    return `第${wave}班：返潮加重，潮物数量增加，门口值班组要补前排。`;
  }
  return `第${wave}班：坏天气刚开始，先搭一组同部门三人班。`;
}

function repeatSpawn(type: EnemyType, count: number, delay: number): SpawnItem[] {
  return Array.from({ length: count }, () => ({ type, delay }));
}

function getEnemyProfile(type: EnemyType, wave: number) {
  const pressure = 1 + wave * 0.13;
  switch (type) {
    case "normal":
      return {
        name: "湿纸箱潮物",
        hp: Math.round(56 * pressure + wave * 8),
        speed: 44 + wave * 1.8,
        attack: 12 + wave * 1.2,
        radius: 18,
        reward: 1
      };
    case "fast":
      return {
        name: "滑行伞潮物",
        hp: Math.round(43 * pressure + wave * 6),
        speed: 78 + wave * 2.4,
        attack: 9 + wave,
        radius: 16,
        reward: 1
      };
    case "boss":
      return {
        name: "整层商场潮物",
        hp: 860 + wave * 95,
        speed: 28,
        attack: 32,
        radius: 34,
        reward: 8
      };
  }
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}
