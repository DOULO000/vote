// config.js — Element colors, tier definitions, constants
// Theme: 洛克王国世界 official colors

const ELEMENT_COLORS = {
  "普通":"#6a7c90","草":"#3b893d","火":"#bd6013","水":"#216bf3",
  "光":"#57cff7","地":"#8d6e63","冰":"#3691b3","龙":"#e55a5a",
  "电":"#e0cc55","毒":"#c02bdb","虫":"#a1da61","武":"#ff9100",
  "翼":"#4ae2d3","萌":"#f48aad","幽":"#6e46b2","恶":"#aa2158",
  "机械":"#217970","幻":"#a8adf6"
};

const USER_ELEMENTS = [
  "全部","普通","草","火","水","电","冰","武","毒","土",
  "翼","萌","幽灵","虫","机械","恶魔","龙","光","幻"
];

const ELEMENT_MAP = { "土":"地","幽灵":"幽","恶魔":"恶" };
const ELEMENT_REV = { "地":"土","幽":"幽灵","恶":"恶魔" };

function getElColor(key) { return ELEMENT_COLORS[key] || '#888'; }
function getElDisplay(key) { return ELEMENT_REV[key] || key; }
function getDataKey(display) {
  if (display === "全部") return null;
  const m = ELEMENT_MAP[display];
  if (m) return [m];
  return [display];
}

// Tier definitions
const TIERS = [
  { id: 't0', name: '神', color: '#E53E3E', icon: '👑', slots: 3, desc: '' },
  { id: 't1', name: '顶级', color: '#FF6D00', icon: '🔥', slots: 4, desc: '' },
  { id: 't2', name: '实力', color: '#42A5F5', icon: '⭐', slots: 4, desc: '' },
  { id: 'candidate', name: '备选', color: '#FFD600', icon: '📋', slots: 0, desc: '' },
  { id: 'others', name: '其他精灵', color: '#9E9E9E', icon: '📦', slots: 0, desc: '' },
];

const BRAND = {
  deepBlue: '#1565C0',
  skyBlue: '#42A5F5',
  grassGreen: '#66BB6A',
  warmGold: '#FFD600',
  bgStart: '#F0F8FF',
  bgEnd: '#E3F2FD',
};

const LS_KEYS = {
  VOTES: 'vote_votes',
  HISTORY: 'vote_history',
  THEME: 'vote_theme',
  DAILY: 'vote_daily',
};
