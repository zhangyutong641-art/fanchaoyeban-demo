import type { CardDef, Suit } from "./types";

export const CARDS: CardDef[] = [
  {
    id: "gate-bolt",
    name: "门栓",
    suit: "gate",
    rank: 1,
    role: "重盾前排",
    skill: "关门",
    rarity: "common",
    color: "#c86a52",
    description: "门口值班组前排，血量高，能把潮物堵在防线右侧。",
    lore: "他曾经负责给商场卷帘门上最后一道锁。返潮之后，门缝里总有人敲错暗号，他就一直没有下班。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "gate-canopener",
    name: "罐头刀",
    suit: "gate",
    rank: 2,
    role: "近战快攻",
    skill: "开封",
    rarity: "common",
    color: "#c86a52",
    description: "门口值班组快攻值班人，攻击频率高，适合补前排输出。",
    lore: "她的工具箱里没有一把完整的刀，只有能撬开一切临时晚饭的罐头刀。她说坏天气里最怕饿着。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "gate-awning",
    name: "旧雨棚",
    suit: "gate",
    rank: 3,
    role: "防线展开",
    skill: "撑开",
    rarity: "common",
    color: "#c86a52",
    description: "门口值班组防线值班人，升星后能明显提高防线稳定性。",
    lore: "旧雨棚总是带着滴水声出现。它记得很多人等雨停时说过的话，也记得没人回来拿的伞。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "radio-badradio",
    name: "坏电台",
    suit: "radio",
    rank: 1,
    role: "标记射手",
    skill: "噪声定位",
    rarity: "common",
    color: "#5ea3e4",
    description: "天台短波社远程值班人，射程长，适合放在安全位置持续输出。",
    lore: "坏电台只接收下雨前的频道。她能从雪花噪声里听见潮物的脚步，也能听见很久以前的点歌节目。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "radio-reverselight",
    name: "倒车灯",
    suit: "radio",
    rank: 2,
    role: "爆破远程",
    skill: "倒车入库",
    rarity: "common",
    color: "#5ea3e4",
    description: "天台短波社爆破值班人，单体伤害高，适合处理厚血潮物。",
    lore: "他总把警示灯背在身后，倒着走路。没人知道他要退到哪里，只知道他退到位时会有一声巨响。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "radio-ticket3",
    name: "三号售票口",
    suit: "radio",
    rank: 3,
    role: "穿透狙击",
    skill: "检票",
    rarity: "uncommon",
    color: "#5ea3e4",
    description: "天台短波社穿透输出，后期对 Boss 型潮物很关键。",
    lore: "三号售票口早就停用了，但她仍然会问每个经过的人去哪里。答不上来，就会被她打上过期票。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "hydro-thermometer",
    name: "温度计",
    suit: "hydro",
    rank: 1,
    role: "减速法术",
    skill: "低烧",
    rarity: "common",
    color: "#70b96d",
    description: "地下水文室异常值班人，攻击会拖慢潮物移动。",
    lore: "温度计不测人，只测墙。墙体低烧时，城市会开始说梦话，地铁站台会长出潮斑。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "hydro-emptycup",
    name: "空水杯",
    suit: "hydro",
    rank: 2,
    role: "持续伤害",
    skill: "倒空",
    rarity: "common",
    color: "#70b96d",
    description: "地下水文室持续输出，擅长处理密集潮物。",
    lore: "他的杯子永远是空的，哪怕雨水从天花板漏下来。杯底偶尔会倒出一小段陌生人的叹气声。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "hydro-wallfish",
    name: "墙内鱼",
    suit: "hydro",
    rank: 3,
    role: "范围异常",
    skill: "穿墙洄游",
    rarity: "rare",
    color: "#70b96d",
    description: "地下水文室范围值班人，可在一条防线上制造异常伤害。",
    lore: "墙内鱼住在旧城市的裂缝里。它不需要水，只需要有人在深夜听见墙后传来扑通一声。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "lost-labeler",
    name: "标签机",
    suit: "lost",
    rank: 1,
    role: "护盾辅助",
    skill: "编号",
    rarity: "common",
    color: "#d8b45d",
    description: "失物招领处辅助值班人，能稳定提供控制与支援。",
    lore: "标签机给每件失物编号，也给每个活着回来的人编号。她说这样至少不会被城市忘掉。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "lost-sparekey",
    name: "备用钥匙",
    suit: "lost",
    rank: 2,
    role: "攻速辅助",
    skill: "临时通道",
    rarity: "uncommon",
    color: "#d8b45d",
    description: "失物招领处机动辅助，能让同班成员更快完成输出。",
    lore: "备用钥匙开不了正门，只能打开一些本不该存在的小门。门后有时是楼梯，有时是昨天。",
    avatarUrl: "",
    portraitUrl: ""
  },
  {
    id: "lost-napbell",
    name: "午睡铃",
    suit: "lost",
    rank: 3,
    role: "控制",
    skill: "下课",
    rarity: "rare",
    color: "#d8b45d",
    description: "失物招领处控制值班人，适合拖住高速潮物。",
    lore: "午睡铃一响，商场里的扶梯、广播和潮物都会短暂安静。她说这不是命令，只是休息时间到了。",
    avatarUrl: "",
    portraitUrl: ""
  }
];

const WEIGHTS: Record<string, number> = {
  "gate-bolt": 11,
  "gate-canopener": 11,
  "gate-awning": 11,
  "radio-badradio": 11,
  "radio-reverselight": 10,
  "radio-ticket3": 8,
  "hydro-thermometer": 11,
  "hydro-emptycup": 10,
  "hydro-wallfish": 7,
  "lost-labeler": 10,
  "lost-sparekey": 8,
  "lost-napbell": 6
};

export function getCard(cardId: string): CardDef {
  const card = CARDS.find((item) => item.id === cardId);
  if (!card) {
    throw new Error(`未知值班人：${cardId}`);
  }
  return card;
}

export function suitName(suit: Suit): string {
  switch (suit) {
    case "gate":
      return "门口值班组";
    case "radio":
      return "天台短波社";
    case "hydro":
      return "地下水文室";
    case "lost":
      return "失物招领处";
  }
}

export function suitShortName(suit: Suit): string {
  switch (suit) {
    case "gate":
      return "门口";
    case "radio":
      return "短波";
    case "hydro":
      return "水文";
    case "lost":
      return "失物";
  }
}

export function drawCandidates(count = 3): CardDef[] {
  return Array.from({ length: count }, () => drawOneCard());
}

function drawOneCard(): CardDef {
  const total = CARDS.reduce((sum, card) => sum + WEIGHTS[card.id], 0);
  let roll = Math.random() * total;

  for (const card of CARDS) {
    roll -= WEIGHTS[card.id];
    if (roll <= 0) {
      return card;
    }
  }

  return CARDS[CARDS.length - 1];
}
