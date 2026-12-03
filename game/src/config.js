// Golden Mile Tycoon — tuning tables: buildings, events, goals, staff roles.

export const BUILDINGS = [
  { id: 'stall',  name: 'Market Stall', icon: '🧺', cost: 400,   upkeep: 20,  price: 6,  capacity: 3,  staffNeed: 1, appeal: 1.0, color: '#e07b39', roof: '#b85a24', h: 26 },
  { id: 'shop',   name: 'Gift Shop',    icon: '🛍', cost: 1200,  upkeep: 60,  price: 14, capacity: 5,  staffNeed: 1, appeal: 1.4, color: '#4f83b8', roof: '#33597e', h: 40 },
  { id: 'cafe',   name: 'Sunny Café',   icon: '☕', cost: 2500,  upkeep: 120, price: 18, capacity: 6,  staffNeed: 2, appeal: 1.8, color: '#7fb069', roof: '#557a45', h: 48 },
  { id: 'arcade', name: 'Neon Arcade',  icon: '🕹', cost: 5000,  upkeep: 220, price: 22, capacity: 8,  staffNeed: 2, appeal: 2.4, color: '#9b5de5', roof: '#6c3fb5', h: 58 },
  { id: 'hotel',  name: 'Grand Hotel',  icon: '🏨', cost: 12000, upkeep: 500, price: 60, capacity: 10, staffNeed: 4, appeal: 3.2, color: '#e0b341', roof: '#a87f22', h: 86 },
];

export const UPGRADE = [
  null,
  { costMul: 1.2, capMul: 1.5, spendMul: 1.3, label: 'Lv2 · Roomier' },
  { costMul: 2.0, capMul: 2.0, spendMul: 1.6, label: 'Lv3 · Landmark' },
];

export const STAFF_ROLES = [
  { id: 'cashier', name: 'Cashier', wage: 40, blurb: 'Faster service at tills' },
  { id: 'cleaner', name: 'Cleaner', wage: 30, blurb: 'Happier customers' },
  { id: 'manager', name: 'Manager', wage: 90, blurb: 'All-round boost' },
];

export const EVENTS = [
  { id: 'rush',    name: 'Rush Hour',    icon: '🏃', foot: 1.8, hours: 3,  blurb: 'Lunch crowds flood the mile!' },
  { id: 'rain',    name: 'Rain Slump',   icon: '🌧', foot: 0.5, hours: 12, blurb: 'Rain keeps shoppers home.' },
  { id: 'viral',   name: 'Viral Day',    icon: '📱', foot: 2.4, hours: 12, blurb: 'A post about your plaza went viral!' },
  { id: 'inspect', name: 'Inspector',    icon: '🔍', foot: 1.0, hours: 12, blurb: 'The city inspector is visiting today.' },
  { id: 'quiet',   name: 'Quiet Day',    icon: '🍃', foot: 0.8, hours: 12, blurb: 'A slow, calm day on the mile.' },
  { id: 'normal',  name: 'Normal Day',   icon: '☀️', foot: 1.0, hours: 12, blurb: 'Business as usual.' },
];

export const GOALS = [
  { worth: 10000, title: 'Local Favorite' },
  { worth: 25000, title: 'City Landmark' },
  { worth: 50000, title: 'Golden Mile Mogul' },
];

export const START_MONEY = 3000;
export const LOAN_SIZE = 5000;
export const LOAN_RATE = 0.02;       // interest per day
export const MARKETING_COST = 300;
export const MARKETING_DAYS = 3;
export const MARKETING_BOOST = 1.5;
export const DAY_START_HOUR = 8;
export const DAY_HOURS = 12;         // 08:00–20:00
export const HOUR_SECONDS = 2.5;     // real seconds per game hour at 1x
export const SLOTS_X = 4, SLOTS_Y = 3;
