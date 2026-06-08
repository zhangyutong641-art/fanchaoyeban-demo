import { CARDS, getCard, suitName } from "./cards";
import { DEPARTMENTS, threePersonEffect, threePersonTitle } from "./combos";
import type { Board, CandidateBenefit, CardDef, Suit, TingHint, Unit } from "./types";

export function analyzeTing(board: Board, hand: CardDef[]): TingHint[] {
  const hints = new Map<string, TingHint>();
  const copyCounts = countCopies(board, hand);
  const boardUnits = board.flat().filter((unit): unit is Unit => Boolean(unit));

  for (const suit of DEPARTMENTS) {
    const ranks = new Set<number>();
    for (const card of CARDS) {
      if (card.suit === suit && card.rank && (copyCounts.get(card.id) ?? 0) > 0) {
        ranks.add(card.rank);
      }
    }

    addSameShiftHint(hints, suit, ranks, [1, 2], 3);
    addSameShiftHint(hints, suit, ranks, [1, 3], 2);
    addSameShiftHint(hints, suit, ranks, [2, 3], 1);
  }

  for (const [cardId, count] of copyCounts) {
    if (count === 2) {
      const card = getCard(cardId);
      addHint(hints, {
        id: `triplet-${cardId}`,
        kind: "triplet",
        missingCardIds: [cardId],
        title: `还差「${card.name}」`,
        detail: `还差「${card.name}」即可升至 3 星`,
        priority: 90
      });
    }
  }

  for (const suit of DEPARTMENTS) {
    const boardCount = boardUnits.filter((unit) => unit.suit === suit).length;
    if (boardCount === 4) {
      const missingCardIds = CARDS.filter((card) => card.suit === suit).map((card) => card.id);
      addHint(hints, {
        id: `full-${suit}`,
        kind: "flush",
        missingCardIds,
        title: `再部署 1 名「${suitName(suit)}」`,
        detail: `再部署 1 名「${suitName(suit)}」值班人即可激活【部门满编】`,
        priority: 70
      });
    }
  }

  return [...hints.values()].sort((a, b) => b.priority - a.priority).slice(0, 3);
}

export function getCandidateBenefits(board: Board, hand: CardDef[], card: CardDef): CandidateBenefit[] {
  const currentHints = analyzeTing(board, hand);
  const benefits: CandidateBenefit[] = currentHints
    .filter((hint) => hint.missingCardIds.includes(card.id))
    .map((hint) => ({
      kind: hint.kind,
      tag: benefitTag(hint.kind),
      title: benefitTitle(card, hint),
      detail: benefitDetail(card, hint),
      priority: hint.priority
    }));

  const currentReady = hasNightShiftReady(board, hand);
  const nextReady = hasNightShiftReady(board, [...hand, card]);
  if (!currentReady && nextReady) {
    benefits.push({
      kind: "hu",
      tag: "关键",
      title: `选择「${card.name}」可解锁夜班总动员`,
      detail: `选择「${card.name}」可让值班表成型，值夜中可发动夜班总动员。`,
      priority: 100
    });
  }

  return benefits.sort((a, b) => b.priority - a.priority);
}

export function getAllCandidateBenefits(board: Board, hand: CardDef[], cards: CardDef[]): Record<string, CandidateBenefit[]> {
  return Object.fromEntries(cards.map((card) => [card.id, getCandidateBenefits(board, hand, card)]));
}

export function hasHuReady(board: Board, hand: CardDef[]): boolean {
  return hasNightShiftReady(board, hand);
}

function addSameShiftHint(
  hints: Map<string, TingHint>,
  suit: Suit,
  ranks: Set<number>,
  present: number[],
  missingRank: 1 | 2 | 3
): void {
  if (present.every((rank) => ranks.has(rank)) && !ranks.has(missingRank)) {
    const card = CARDS.find((item) => item.suit === suit && item.rank === missingRank);
    if (!card) {
      return;
    }
    addHint(hints, {
      id: `same-shift-${suit}-${missingRank}`,
      kind: "sequence",
      missingCardIds: [card.id],
      title: `还差「${card.name}」`,
      detail: `还差「${card.name}」即可激活【${threePersonTitle(suit)}】`,
      priority: 100
    });
  }
}

function addHint(hints: Map<string, TingHint>, hint: TingHint): void {
  if (!hints.has(hint.id)) {
    hints.set(hint.id, hint);
  }
}

function countCopies(board: Board, hand: CardDef[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const unit of board.flat()) {
    if (unit) {
      counts.set(unit.cardId, (counts.get(unit.cardId) ?? 0) + unit.star);
    }
  }
  for (const card of hand) {
    counts.set(card.id, (counts.get(card.id) ?? 0) + 1);
  }
  return counts;
}

function hasNightShiftReady(board: Board, hand: CardDef[]): boolean {
  const counts = countCopies(board, hand);
  const hasThreeStar = [...counts.values()].some((count) => count >= 3);
  const hasSameShift = DEPARTMENTS.some((suit) => {
    const ranks = new Set(
      CARDS.filter((card) => card.suit === suit && card.rank && (counts.get(card.id) ?? 0) > 0).map((card) => card.rank)
    );
    return ranks.has(1) && ranks.has(2) && ranks.has(3);
  });
  return hasSameShift && hasThreeStar;
}

function benefitTitle(card: CardDef, hint: TingHint): string {
  if (hint.kind === "sequence") {
    return `选择「${card.name}」可成班`;
  }
  if (hint.kind === "triplet") {
    return `选择「${card.name}」可升星`;
  }
  return `选择「${card.name}」可满编`;
}

function benefitDetail(card: CardDef, hint: TingHint): string {
  if (hint.kind === "sequence") {
    const title = /【(.+?)】/.exec(hint.detail)?.[1] ?? threePersonTitle(card.suit);
    return `选择「${card.name}」可激活【${title}】：${threePersonEffect(card.suit)}`;
  }
  if (hint.kind === "triplet") {
    return `选择「${card.name}」可升至 3 星，并推进夜班总动员条件。`;
  }
  return `选择「${card.name}」可推进【部门满编】：该部门攻击提升。`;
}

function benefitTag(kind: CandidateBenefit["kind"]): string {
  if (kind === "sequence") {
    return "可成班";
  }
  if (kind === "triplet") {
    return "可升星";
  }
  if (kind === "flush") {
    return "可满编";
  }
  return "关键";
}
