import { suitName } from "./cards";
import type { Board, ComboState, Suit, Unit } from "./types";

export const DEPARTMENTS: Suit[] = ["gate", "radio", "hydro", "lost"];

export function detectCombos(board: Board): ComboState {
  const units = board.flat().filter((unit): unit is Unit => Boolean(unit));
  const labels: string[] = [];
  const sequenceSuits: Suit[] = [];
  const tripletCardIds: string[] = [];
  const flushSuits: Suit[] = [];

  for (const suit of DEPARTMENTS) {
    const ranks = new Set(units.filter((unit) => unit.suit === suit).map((unit) => unit.rank));
    if (ranks.has(1) && ranks.has(2) && ranks.has(3)) {
      sequenceSuits.push(suit);
      labels.push(`【${threePersonTitle(suit)}】已激活！${threePersonEffect(suit)}`);
    }
  }

  for (const unit of units) {
    if (unit.star >= 2) {
      labels.push(`${unit.name} ${unit.star}星值班人`);
    }
    if (unit.star >= 3) {
      tripletCardIds.push(unit.cardId);
      labels.push(`${unit.name} 3星：满足夜班总动员条件`);
    }
  }

  for (const suit of DEPARTMENTS) {
    const count = units.filter((unit) => unit.suit === suit).length;
    if (count >= 5) {
      flushSuits.push(suit);
      labels.push(`【部门满编】已激活！${suitName(suit)}攻击提升`);
    }
  }

  const hasHuCondition = sequenceSuits.length > 0 && tripletCardIds.length > 0;
  const huSignature = hasHuCondition
    ? `${sequenceSuits.slice().sort().join("+")}|${tripletCardIds.slice().sort().join("+")}`
    : "";

  return {
    labels,
    sequenceSuits,
    tripletCardIds,
    flushSuits,
    hasHuCondition,
    huSignature
  };
}

export function hasSequence(combo: ComboState, suit: Suit): boolean {
  return combo.sequenceSuits.includes(suit);
}

export function hasFlush(combo: ComboState, suit: Suit): boolean {
  return combo.flushSuits.includes(suit);
}

export function threePersonLabel(suit: Suit): string {
  return `${threePersonTitle(suit)}：${threePersonEffect(suit)}`;
}

export function threePersonTitle(suit: Suit): string {
  switch (suit) {
    case "gate":
      return "把门留住";
    case "radio":
      return "最后一班车";
    case "hydro":
      return "水位超过脚踝";
    case "lost":
      return "请明天再来";
  }
}

export function threePersonEffect(suit: Suit): string {
  switch (suit) {
    case "gate":
      return "门口值班组阻挡数 +1";
    case "radio":
      return "天台短波社远程攻击提升";
    case "hydro":
      return "地下水文室范围异常增强";
    case "lost":
      return "失物招领处控制与支援增强";
  }
}

export function nightShiftName(suit: Suit): string {
  switch (suit) {
    case "gate":
      return "闭店";
    case "radio":
      return "全城寻呼";
    case "hydro":
      return "返潮预警";
    case "lost":
      return "统一签收";
  }
}
