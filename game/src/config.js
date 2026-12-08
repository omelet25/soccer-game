// Turbo Turf Soccer: shared constants for the pitch, the players and the match.
// Everything is in CSS pixels on a 960x560 canvas; the pitch rectangle sits
// inside it with a small apron so the goals can stick out past the lines.

export const VIEW = { width: 960, height: 560 };

export const PITCH = {
  x: 48,
  y: 30,
  width: 864,
  height: 500,
};

export const GOAL = {
  mouth: 132, // the opening in the goal line, centred on the pitch
  depth: 26, // how far the net box reaches behind the line
  postRadius: 5,
};

export const BALL = {
  radius: 7,
  friction: 0.55, // velocity kept per second while rolling free
  maxSpeed: 900,
  restSpeed: 14, // below this a free ball is treated as stopped
};

export const PLAYER = {
  radius: 13,
  speed: 178,
  dribbleSpeed: 152,
  aiSpeed: 162,
  keeperSpeed: 205,
  reach: 19, // distance at which a player can take the ball
};

export const MATCH = {
  lengthSeconds: 90,
  goalBannerSeconds: 1.7,
  kickoffSeconds: 0.9,
  stealCooldownSeconds: 0.9,
  shootPower: 640,
  clearPower: 560,
  passPower: 380,
};

export const TEAM = {
  home: {
    name: 'AZURE',
    short: 'AZU',
    shirt: '#1565d8',
    trim: '#ffffff',
    shorts: '#0d3f8c',
    dir: 1, // attacks the right-hand goal
  },
  away: {
    name: 'CRIMSON',
    short: 'CRI',
    shirt: '#e23232',
    trim: '#ffffff',
    shorts: '#7c1414',
    dir: -1, // attacks the left-hand goal
  },
};

// Formation spots as fractions of the pitch, listed for the home team
// (goalkeeper first). The away team is mirrored through the centre.
export const FORMATION = [
  { role: 'GK', num: 1, fx: 0.035, fy: 0.50 },
  { role: 'DF', num: 4, fx: 0.22, fy: 0.28 },
  { role: 'DF', num: 5, fx: 0.22, fy: 0.72 },
  { role: 'MF', num: 8, fx: 0.44, fy: 0.50 },
  { role: 'FW', num: 9, fx: 0.66, fy: 0.44 },
];
