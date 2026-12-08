// The match itself: teams, the ball, possession, simple team AI and the
// referee's state machine (title -> kickoff -> play -> goal -> play -> over).
// Pure simulation with no DOM access, stepped by main.js with a fixed dt.

import { BALL, FORMATION, GOAL, MATCH, PITCH, PLAYER, TEAM } from './config.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function pitchX(fx) {
  return PITCH.x + fx * PITCH.width;
}
function pitchY(fy) {
  return PITCH.y + fy * PITCH.height;
}

function makePlayer(side, spot) {
  const mirror = side === 'away';
  const fx = mirror ? 1 - spot.fx : spot.fx;
  const fy = mirror ? 1 - spot.fy : spot.fy;
  return {
    side,
    role: spot.role,
    num: spot.num,
    x: pitchX(fx),
    y: pitchY(fy),
    homeX: pitchX(fx),
    homeY: pitchY(fy),
    vx: 0,
    vy: 0,
    faceX: TEAM[side].dir,
    faceY: 0,
  };
}

export function createMatch() {
  const world = {
    state: 'title', // title | kickoff | play | goal | over
    clock: 0,
    stateTime: 0,
    score: { home: 0, away: 0 },
    lastScorer: null,
    players: [],
    ball: null,
    controlled: null, // the home player the human steers
    stealTimer: 0,
    events: [], // 'kick' | 'goal' | 'whistle' | 'fulltime', drained by main.js
    autopilot: false, // demo mode: the home team is AI-driven too
  };
  for (const side of ['home', 'away']) {
    for (const spot of FORMATION) world.players.push(makePlayer(side, spot));
  }
  world.ball = { x: pitchX(0.5), y: pitchY(0.5), vx: 0, vy: 0, owner: null };
  resetPositions(world);
  return world;
}

export function resetPositions(world) {
  for (const p of world.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.faceX = TEAM[p.side].dir;
    p.faceY = 0;
  }
  world.ball.x = pitchX(0.5);
  world.ball.y = pitchY(0.5);
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.owner = null;
  world.stealTimer = 0;
  pickControlled(world);
}

export function startMatch(world) {
  world.score.home = 0;
  world.score.away = 0;
  world.clock = 0;
  world.lastScorer = null;
  resetPositions(world);
  world.state = 'kickoff';
  world.stateTime = MATCH.kickoffSeconds;
}

/** The home outfield player nearest the ball is the one the human steers. */
function pickControlled(world) {
  if (world.ball.owner && world.ball.owner.side === 'home') {
    world.controlled = world.ball.owner;
    return;
  }
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.side !== 'home' || p.role === 'GK') continue;
    const d = dist(p, world.ball);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  world.controlled = best;
}

function goalCentre(side) {
  // The goal that `side` attacks.
  const dir = TEAM[side].dir;
  return {
    x: dir > 0 ? PITCH.x + PITCH.width : PITCH.x,
    y: PITCH.y + PITCH.height / 2,
  };
}

function ownGoalCentre(side) {
  const dir = TEAM[side].dir;
  return {
    x: dir > 0 ? PITCH.x : PITCH.x + PITCH.width,
    y: PITCH.y + PITCH.height / 2,
  };
}

function movePlayer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const step = Math.min(d, speed * dt);
  p.vx = (dx / d) * (step / dt);
  p.vy = (dy / d) * (step / dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.faceX = dx / d;
  p.faceY = dy / d;
}

function clampToPitch(p) {
  p.x = clamp(p.x, PITCH.x + PLAYER.radius - 6, PITCH.x + PITCH.width - PLAYER.radius + 6);
  p.y = clamp(p.y, PITCH.y + PLAYER.radius, PITCH.y + PITCH.height - PLAYER.radius);
}

function kickBall(world, kicker, tx, ty, power) {
  const ball = world.ball;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.owner = null;
  world.stealTimer = MATCH.stealCooldownSeconds;
  world.events.push('kick');
  kicker.faceX = dx / d;
  kicker.faceY = dy / d;
}

/** Where a player wants to be this tick, before the human override. */
function aiTarget(world, p) {
  const ball = world.ball;
  const team = world.players.filter((q) => q.side === p.side);
  const foes = world.players.filter((q) => q.side !== p.side);

  if (p.role === 'GK') {
    const goal = ownGoalCentre(p.side);
    const y = clamp(ball.y, goal.y - GOAL.mouth / 2 - 14, goal.y + GOAL.mouth / 2 + 14);
    const out = Math.abs(ball.x - goal.x) < 150 ? 26 : 14;
    // Step a little off the line, into the pitch, toward the ball.
    return { x: goal.x + TEAM[p.side].dir * out, y };
  }

  if (ball.owner === p) {
    // Dribble at the goal being attacked.
    return goalCentre(p.side);
  }

  if (ball.owner && ball.owner.side === p.side) {
    // A team-mate has it: drift to a supporting spot ahead of our home base.
    return {
      x: p.homeX + TEAM[p.side].dir * 46,
      y: p.homeY + (ball.y - pitchY(0.5)) * 0.25,
    };
  }

  // Nearest outfielder of each side presses a free or enemy-held ball.
  const pressers = (list) =>
    list
      .filter((q) => q.role !== 'GK')
      .sort((a, b) => dist(a, ball) - dist(b, ball))[0];
  if (pressers(team) === p) return { x: ball.x, y: ball.y };
  if (!ball.owner && pressers(foes) === p) return { x: ball.x, y: ball.y };

  // Otherwise hold formation, leaning toward the ball's half.
  return {
    x: p.homeX + (ball.x - pitchX(0.5)) * 0.18,
    y: p.homeY + (ball.y - pitchY(0.5)) * 0.22,
  };
}

function aiSpeed(world, p) {
  if (p.role === 'GK') return PLAYER.keeperSpeed;
  if (world.ball.owner === p) return PLAYER.dribbleSpeed;
  return PLAYER.aiSpeed;
}

/** AI shooting and clearing decisions for a player who owns the ball. */
function aiDecideKick(world, p) {
  const ball = world.ball;
  const target = goalCentre(p.side);
  const dGoal = Math.hypot(target.x - ball.x, target.y - ball.y);
  if (p.role === 'GK') {
    kickBall(world, p, pitchX(0.5) + TEAM[p.side].dir * 160, ball.y < pitchY(0.5) ? pitchY(0.85) : pitchY(0.15), MATCH.clearPower);
    return;
  }
  if (dGoal < 265) {
    const aimY = target.y + (Math.random() - 0.5) * (GOAL.mouth - 30);
    kickBall(world, p, target.x, aimY, MATCH.shootPower);
  }
}

function updatePlayers(world, dt, human) {
  const ball = world.ball;
  for (const p of world.players) {
    const isHuman = !world.autopilot && p === world.controlled;
    if (isHuman) {
      const speed = ball.owner === p ? PLAYER.dribbleSpeed : PLAYER.speed;
      const len = Math.hypot(human.x, human.y);
      if (len > 0) {
        const nx = human.x / (len || 1);
        const ny = human.y / (len || 1);
        p.x += nx * speed * dt;
        p.y += ny * speed * dt;
        p.faceX = nx;
        p.faceY = ny;
      }
      if (human.shoot && ball.owner === p) {
        const target = goalCentre('home');
        const aimY = target.y + human.y * (GOAL.mouth / 2 - 12);
        kickBall(world, p, target.x, aimY, MATCH.shootPower);
      }
    } else {
      const t = aiTarget(world, p);
      const speed = aiSpeed(world, p);
      movePlayer(p, t.x, t.y, speed, dt);
      if (ball.owner === p) aiDecideKick(world, p);
    }
    clampToPitch(p);
  }
}

function updateBall(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.faceX * (PLAYER.radius + BALL.radius + 2);
    ball.y = o.y + o.faceY * (PLAYER.radius + BALL.radius + 2);
    ball.vx = 0;
    ball.vy = 0;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const keep = Math.pow(BALL.friction, dt);
  ball.vx *= keep;
  ball.vy *= keep;
  if (Math.hypot(ball.vx, ball.vy) < BALL.restSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }

  const midY = PITCH.y + PITCH.height / 2;
  const inMouth = Math.abs(ball.y - midY) < GOAL.mouth / 2;

  // Top and bottom walls always bounce.
  if (ball.y < PITCH.y + BALL.radius) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy);
  }
  if (ball.y > PITCH.y + PITCH.height - BALL.radius) {
    ball.y = PITCH.y + PITCH.height - BALL.radius;
    ball.vy = -Math.abs(ball.vy);
  }
  // Goal lines: a goal inside the mouth, a bounce outside it.
  if (ball.x < PITCH.x + BALL.radius) {
    if (inMouth && ball.x < PITCH.x - GOAL.depth + BALL.radius) return onGoal(world, 'away');
    if (!inMouth) {
      ball.x = PITCH.x + BALL.radius;
      ball.vx = Math.abs(ball.vx);
    }
  }
  if (ball.x > PITCH.x + PITCH.width - BALL.radius) {
    if (inMouth && ball.x > PITCH.x + PITCH.width + GOAL.depth - BALL.radius) return onGoal(world, 'home');
    if (!inMouth) {
      ball.x = PITCH.x + PITCH.width - BALL.radius;
      ball.vx = -Math.abs(ball.vx);
    }
  }
  // Keep a ball inside the net box from escaping sideways.
  if (ball.x < PITCH.x || ball.x > PITCH.x + PITCH.width) {
    ball.y = clamp(ball.y, midY - GOAL.mouth / 2 + BALL.radius, midY + GOAL.mouth / 2 - BALL.radius);
  }
}

function onGoal(world, scorer) {
  world.score[scorer] += 1;
  world.lastScorer = scorer;
  world.state = 'goal';
  world.stateTime = MATCH.goalBannerSeconds;
  world.ball.owner = null;
  world.events.push('goal');
}

function updatePossession(world) {
  const ball = world.ball;
  if (world.stealTimer > 0) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  for (const p of world.players) {
    if (dist(p, ball) > PLAYER.reach) continue;
    if (!ball.owner) {
      if (speed < 300 || p.role === 'GK') {
        ball.owner = p;
        ball.vx = 0;
        ball.vy = 0;
        world.stealTimer = 0.35;
        pickControlled(world);
      }
    } else if (ball.owner !== p && ball.owner.side !== p.side) {
      ball.owner = p; // a tackle: close enough, clean take
      world.stealTimer = MATCH.stealCooldownSeconds;
      pickControlled(world);
    }
    return;
  }
}

/**
 * Step the match. `human` is { x, y, shoot } for the controlled player, or
 * null in autopilot (demo) mode where both teams are AI-driven.
 */
export function updateMatch(world, dt, human) {
  world.stateTime -= dt;
  if (world.stealTimer > 0) world.stealTimer -= dt;

  switch (world.state) {
    case 'title':
    case 'over':
      return;
    case 'kickoff': {
      // Players jog back to their spots, then play begins.
      for (const p of world.players) movePlayer(p, p.homeX, p.homeY, PLAYER.aiSpeed, dt);
      if (world.stateTime <= 0) world.state = 'play';
      return;
    }
    case 'goal': {
      for (const p of world.players) movePlayer(p, p.homeX, p.homeY, PLAYER.aiSpeed * 0.8, dt);
      if (world.stateTime <= 0) {
        resetPositions(world);
        if (world.clock >= MATCH.lengthSeconds) {
          world.state = 'over';
          world.events.push('fulltime');
        } else {
          world.state = 'kickoff';
          world.stateTime = MATCH.kickoffSeconds;
        }
      }
      return;
    }
    case 'play': {
      world.clock += dt;
      updatePlayers(world, dt, human ?? { x: 0, y: 0, shoot: false });
      updateBall(world, dt);
      if (world.state === 'play') updatePossession(world);
      pickControlled(world);
      if (world.clock >= MATCH.lengthSeconds && world.state === 'play') {
        world.clock = MATCH.lengthSeconds;
        world.state = 'over';
        world.ball.owner = null;
        world.events.push('fulltime');
      }
      return;
    }
    default:
      return;
  }
}

/** Seconds left on the match clock, for the scoreboard. */
export function timeLeft(world) {
  return Math.max(0, MATCH.lengthSeconds - world.clock);
}
