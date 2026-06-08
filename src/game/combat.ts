import { hasFlush, hasSequence } from "./combos";
import { createEnemy, ENEMY_GOAL_X } from "./enemies";
import { unitCenter } from "./geometry";
import type {
  AttackEffect,
  Board,
  ComboState,
  CombatResult,
  Enemy,
  FloatingText,
  ScreenEffect,
  SpawnItem,
  Unit
} from "./types";

interface CombatContext {
  board: Board;
  enemies: Enemy[];
  spawnQueue: SpawnItem[];
  wave: number;
  combo: ComboState;
  floatingTexts: FloatingText[];
  attackEffects: AttackEffect[];
}

const BASE_UNIT_DAMAGE_FLASH = "#ffe28a";
let effectSeq = 1;

export function updateCombat(ctx: CombatContext, dt: number): CombatResult {
  const result: CombatResult = {
    waveCleared: false,
    lifeLost: 0,
    goldGained: 0,
    kills: 0,
    huTriggered: false
  };

  updateSpawns(ctx, dt);
  updateUnits(ctx, dt);
  updateEnemies(ctx, dt, result);
  cleanupDeadEnemies(ctx, result);

  result.waveCleared = ctx.spawnQueue.length === 0 && ctx.enemies.length === 0;
  return result;
}

export function castHuSkill(
  enemies: Enemy[],
  wave: number,
  floatingTexts: FloatingText[],
  attackEffects: AttackEffect[],
  screenEffects: ScreenEffect[],
  skillName: string
): number {
  const damage = 220 + wave * 26;
  for (const enemy of enemies) {
    applyDamage(enemy, damage);
    enemy.frozenTimer = 2;
  }

  screenEffects.push({
    text: skillName,
    ttl: 1.2,
    duration: 1.2,
    color: "#ffef9b"
  });
  attackEffects.push({
    id: `effect-${effectSeq++}`,
    kind: "burst",
    fromX: 550,
    fromY: 290,
    toX: 550,
    toY: 290,
    ttl: 0.85,
    duration: 0.85,
    color: "#ffdf6f",
    radius: 560
  });
  floatingTexts.push({
    text: `夜班总动员 -${damage}，潮物停住`,
    x: 550,
    y: 160,
    ttl: 1.1,
    color: "#ffef9b"
  });

  return damage;
}

function updateSpawns(ctx: CombatContext, dt: number): void {
  if (ctx.spawnQueue.length === 0) {
    return;
  }

  ctx.spawnQueue[0].delay -= dt;
  while (ctx.spawnQueue.length > 0 && ctx.spawnQueue[0].delay <= 0) {
    const overdue = ctx.spawnQueue[0].delay;
    const item = ctx.spawnQueue.shift();
    if (!item) {
      return;
    }

    const row = Math.floor(Math.random() * 3);
    ctx.enemies.push(createEnemy(item.type, ctx.wave, row));
    if (ctx.spawnQueue[0]) {
      ctx.spawnQueue[0].delay += overdue;
    }
  }
}

function updateUnits(ctx: CombatContext, dt: number): void {
  for (const unit of getUnits(ctx.board)) {
    unit.cooldown -= dt;
    unit.openingBoostTimer = Math.max(0, unit.openingBoostTimer - dt);
    if (unit.hp <= 0 || unit.cooldown > 0) {
      continue;
    }

    const target = findTarget(unit, ctx.enemies);
    if (!target) {
      continue;
    }

    const attackSpeed = getAttackSpeed(unit, ctx.combo);
    unit.cooldown = 1 / attackSpeed;
    dealUnitDamage(unit, target, ctx);
  }
}

function updateEnemies(ctx: CombatContext, dt: number, result: CombatResult): void {
  for (const enemy of ctx.enemies) {
    if (enemy.hp <= 0) {
      continue;
    }

    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    enemy.frozenTimer = Math.max(0, enemy.frozenTimer - dt);
    enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
    if (enemy.slowTimer <= 0) {
      enemy.slowFactor = 1;
    }

    if (enemy.frozenTimer > 0) {
      continue;
    }

    const blocker = findBlocker(enemy, ctx.board);
    if (blocker) {
      enemy.attackCooldown -= dt;
      if (enemy.attackCooldown <= 0) {
        enemy.attackCooldown = enemy.boss ? 0.72 : 0.95;
        const sameShiftBoost = hasSequence(ctx.combo, blocker.suit) ? blocker.sameShiftBonus : 0;
        const defense = blocker.suit === "gate" && hasSequence(ctx.combo, "gate") ? Math.max(0.45, 0.62 - sameShiftBoost) : 1;
        const incoming = enemy.attack * defense * Math.max(0.2, 1 - blocker.damageReduction);
        const shieldAbsorb = Math.min(blocker.shield, incoming);
        blocker.shield -= shieldAbsorb;
        blocker.hp -= incoming - shieldAbsorb;
        ctx.floatingTexts.push({
          text: shieldAbsorb > 0 ? `护盾-${Math.round(shieldAbsorb)}` : `-${Math.round(incoming)}`,
          x: unitCenter(blocker.row, blocker.col).x,
          y: unitCenter(blocker.row, blocker.col).y - 35,
          ttl: 0.6,
          color: shieldAbsorb > 0 ? "#8fe5ff" : "#ff9a8f"
        });
      }
      continue;
    }

    enemy.x -= enemy.speed * enemy.slowFactor * dt;
    if (enemy.x <= ENEMY_GOAL_X) {
      enemy.hp = 0;
      result.lifeLost += enemy.boss ? 3 : 1;
    }
  }

  removeDeadUnits(ctx.board, ctx.floatingTexts);
}

function cleanupDeadEnemies(ctx: CombatContext, result: CombatResult): void {
  for (let index = ctx.enemies.length - 1; index >= 0; index -= 1) {
    const enemy = ctx.enemies[index];
    if (enemy.hp > 0) {
      continue;
    }

    if (enemy.x > ENEMY_GOAL_X) {
      result.goldGained += enemy.reward;
      result.kills += 1;
      ctx.floatingTexts.push({
        text: `+${enemy.reward}`,
        x: enemy.x,
        y: enemy.y - 30,
        ttl: 0.8,
        color: "#f8d66d"
      });
    }
    ctx.enemies.splice(index, 1);
  }
}

function dealUnitDamage(unit: Unit, target: Enemy, ctx: CombatContext): void {
  const damage = getDamage(unit, ctx.combo);
  const aoeRadius = getAoeRadius(unit, ctx.combo);
  const from = unitCenter(unit.row, unit.col);

  addAttackEffect(unit, target, aoeRadius, ctx.attackEffects);

  if (aoeRadius > 0) {
    for (const enemy of ctx.enemies) {
      const distance = Math.hypot(enemy.x - target.x, enemy.y - target.y);
      if (distance <= aoeRadius) {
        applyDamage(enemy, damage);
      }
    }
  } else {
    applyDamage(target, damage);
  }

  if (unit.slowPower > 0) {
    target.slowFactor = Math.min(target.slowFactor, 1 - unit.slowPower);
    target.slowTimer = 1.8;
  }

  ctx.floatingTexts.push({
    text: `-${Math.round(damage)}`,
    x: target.x,
    y: target.y - target.radius - 8,
    ttl: 0.45,
    color: BASE_UNIT_DAMAGE_FLASH
  });

  if (aoeRadius > 0) {
    ctx.attackEffects.push({
      id: `effect-${effectSeq++}`,
      kind: "burst",
      fromX: target.x,
      fromY: target.y,
      toX: target.x,
      toY: target.y,
      ttl: 0.22,
      duration: 0.22,
      color: unit.suit === "lost" ? "#f5d06d" : "#8ce68f",
      radius: Math.max(aoeRadius, 54)
    });
  }

  if (unit.suit === "gate") {
    ctx.attackEffects.push({
      id: `effect-${effectSeq++}`,
      kind: "line",
      fromX: from.x,
      fromY: from.y,
      toX: target.x,
      toY: target.y,
      ttl: 0.12,
      duration: 0.12,
      color: "#f1a06f",
      radius: 2
    });
  }
}

function applyDamage(enemy: Enemy, damage: number): void {
  enemy.hp -= damage;
  enemy.hitFlash = 0.16;
}

function addAttackEffect(unit: Unit, target: Enemy, aoeRadius: number, effects: AttackEffect[]): void {
  const from = unitCenter(unit.row, unit.col);
  const isBeam = unit.suit === "hydro" || unit.suit === "lost" || aoeRadius > 0;
  effects.push({
    id: `effect-${effectSeq++}`,
    kind: isBeam ? "line" : "bullet",
    fromX: from.x,
    fromY: from.y,
    toX: target.x,
    toY: target.y,
    ttl: isBeam ? 0.16 : 0.24,
    duration: isBeam ? 0.16 : 0.24,
    color: effectColor(unit.suit),
    radius: unit.suit === "lost" ? 5 : 4
  });
}

function findTarget(unit: Unit, enemies: Enemy[]): Enemy | null {
  const center = unitCenter(unit.row, unit.col);
  let best: Enemy | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const enemy of enemies) {
    if (enemy.hp <= 0 || enemy.row !== unit.row) {
      continue;
    }

    const distance = Math.abs(enemy.x - center.x);
    if (distance <= unit.range && enemy.x >= center.x - 42 && distance < bestDistance) {
      best = enemy;
      bestDistance = distance;
    }
  }

  return best;
}

function findBlocker(enemy: Enemy, board: Board): Unit | null {
  const units = getUnits(board)
    .filter((unit) => unit.row === enemy.row && unit.hp > 0)
    .sort((a, b) => unitCenter(b.row, b.col).x - unitCenter(a.row, a.col).x);

  for (const unit of units) {
    const center = unitCenter(unit.row, unit.col);
    const blockingDistance = unit.suit === "gate" ? 44 : 30;
    if (enemy.x <= center.x + blockingDistance && enemy.x >= center.x - blockingDistance) {
      return unit;
    }
  }

  return null;
}

function removeDeadUnits(board: Board, floatingTexts: FloatingText[]): void {
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const unit = board[row][col];
      if (unit && unit.hp <= 0) {
        floatingTexts.push({
          text: `${unit.name}下班`,
          x: unitCenter(row, col).x,
          y: unitCenter(row, col).y,
          ttl: 0.9,
          color: "#f2b2a5"
        });
        board[row][col] = null;
      }
    }
  }
}

function getUnits(board: Board): Unit[] {
  return board.flat().filter((unit): unit is Unit => Boolean(unit));
}

function getDamage(unit: Unit, combo: ComboState): number {
  let damage = unit.attack;
  if (unit.suit === "radio" && hasSequence(combo, "radio")) {
    damage *= 1.28;
  }
  if (unit.aoeRadius > 0 || unit.suit === "hydro") {
    damage *= unit.skillDamageMultiplier;
  }
  if (hasSequence(combo, unit.suit)) {
    damage *= 1 + unit.sameShiftBonus;
  }
  if (hasFlush(combo, unit.suit)) {
    damage *= 1.22;
  }
  return damage;
}

function getAoeRadius(unit: Unit, combo: ComboState): number {
  if (unit.suit === "hydro" && hasSequence(combo, "hydro")) {
    return Math.max(unit.aoeRadius, 78);
  }
  if (unit.suit === "lost" && hasSequence(combo, "lost")) {
    return Math.max(unit.aoeRadius, 60);
  }
  return unit.aoeRadius;
}

function getAttackSpeed(unit: Unit, combo: ComboState): number {
  const lostShift = hasSequence(combo, "lost");
  const openingBoost = unit.openingBoostTimer > 0 ? unit.openingAttackSpeedMultiplier : 1;
  return unit.attackSpeed * (lostShift ? 1.12 : 1) * openingBoost;
}

function effectColor(suit: Unit["suit"]): string {
  switch (suit) {
    case "gate":
      return "#f1a06f";
    case "radio":
      return "#8bc6ff";
    case "hydro":
      return "#8ce68f";
    case "lost":
      return "#f5d06d";
  }
}
