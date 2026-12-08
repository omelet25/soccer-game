// Canvas rendering: the striped pitch with its markings and goals, the two
// teams as numbered discs, the ball, and the full-screen states (title,
// goal banner, full time). The scoreboard itself is DOM, styled in index.html.

import { BALL, GOAL, PITCH, PLAYER, TEAM, VIEW } from './config.js';

const LINE = 'rgba(255,255,255,0.92)';

function drawPitch(ctx) {
  // Apron around the pitch.
  ctx.fillStyle = '#1d7a3a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Mowing stripes inside the lines.
  const stripes = 12;
  const sw = PITCH.width / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2e9e4f' : '#279a49';
    ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 1, PITCH.height);
  }
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Halfway line and centre circle.
  const cx = PITCH.x + PITCH.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  ctx.beginPath();
  ctx.moveTo(cx, PITCH.y);
  ctx.lineTo(cx, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and spots, both ends.
  for (const dir of [1, -1]) {
    const gx = dir > 0 ? PITCH.x : PITCH.x + PITCH.width;
    ctx.strokeRect(
      dir > 0 ? gx : gx - 120,
      cy - 118,
      120,
      236,
    );
    ctx.strokeRect(
      dir > 0 ? gx : gx - 48,
      cy - 56,
      48,
      112,
    );
    ctx.beginPath();
    ctx.arc(gx + dir * 84, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawGoal(ctx, PITCH.x, cy, -1);
  drawGoal(ctx, PITCH.x + PITCH.width, cy, 1);
}

function drawGoal(ctx, lineX, cy, outward) {
  const x0 = outward < 0 ? lineX - GOAL.depth : lineX;
  // Net box.
  ctx.fillStyle = 'rgba(240,248,255,0.85)';
  ctx.fillRect(x0, cy - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(120,140,160,0.8)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    const gx = x0 + (GOAL.depth / 4) * i;
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.mouth / 2);
    ctx.lineTo(gx, cy + GOAL.mouth / 2);
    ctx.stroke();
  }
  for (let i = 1; i < 6; i += 1) {
    const gy = cy - GOAL.mouth / 2 + (GOAL.mouth / 6) * i;
    ctx.beginPath();
    ctx.moveTo(x0, gy);
    ctx.lineTo(x0 + GOAL.depth, gy);
    ctx.stroke();
  }
  // Posts.
  ctx.fillStyle = '#ffffff';
  for (const py of [cy - GOAL.mouth / 2, cy + GOAL.mouth / 2]) {
    ctx.beginPath();
    ctx.arc(lineX, py, GOAL.postRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9aa5b1';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 5, BALL.radius, BALL.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22252a';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#22252a';
  for (const [dx, dy] of [[0, 0], [-4, -3], [4, -3], [-3, 4], [3, 4]]) {
    ctx.beginPath();
    ctx.arc(ball.x + dx, ball.y + dy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, p, isControlled) {
  const kit = TEAM[p.side];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 6, PLAYER.radius, PLAYER.radius * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled marker: a bobbing triangle and ring.
  if (isControlled) {
    ctx.fillStyle = '#ffd83d';
    const bob = Math.sin(performance.now() / 180) * 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x - 8, p.y - PLAYER.radius - 14 + bob);
    ctx.lineTo(p.x + 8, p.y - PLAYER.radius - 14 + bob);
    ctx.lineTo(p.x, p.y - PLAYER.radius - 5 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffd83d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body.
  ctx.fillStyle = p.role === 'GK' ? '#f5b301' : kit.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = kit.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.faceX * (PLAYER.radius - 2), p.y + p.faceY * (PLAYER.radius - 2));
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(6, 24, 14, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function centredText(ctx, text, y, font, colour) {
  ctx.fillStyle = colour;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, y);
}

function drawTitle(ctx, world) {
  overlay(ctx, 0.55);
  centredText(ctx, 'TURBO TURF SOCCER', 168, '900 64px system-ui, sans-serif', '#ffd83d');
  centredText(ctx, 'A five-a-side dash for glory', 224, '600 24px system-ui, sans-serif', '#ffffff');
  centredText(ctx, 'Move: Arrow keys or WASD  ·  Shoot: Space', 300, '500 21px system-ui, sans-serif', '#d7f0dd');
  centredText(ctx, 'You steer the Azure player nearest the ball. First to the final whistle wins.', 336, '500 19px system-ui, sans-serif', '#d7f0dd');
  centredText(ctx, 'CLICK OR PRESS ENTER TO KICK OFF', 420, '800 27px system-ui, sans-serif', '#7be495');
  void world;
}

function drawGoalBanner(ctx, world) {
  overlay(ctx, 0.35);
  const scorer = world.lastScorer === 'home' ? TEAM.home : TEAM.away;
  centredText(ctx, 'GOAL!', 218, '900 92px system-ui, sans-serif', '#ffd83d');
  centredText(
    ctx,
    `${scorer.name} SCORE  ·  ${world.score.home} - ${world.score.away}`,
    300,
    '700 30px system-ui, sans-serif',
    '#ffffff',
  );
}

function drawOver(ctx, world) {
  overlay(ctx, 0.62);
  centredText(ctx, 'FULL TIME', 168, '900 58px system-ui, sans-serif', '#ffd83d');
  const { home, away } = world.score;
  centredText(ctx, `AZURE ${home}  -  ${away} CRIMSON`, 248, '800 44px system-ui, sans-serif', '#ffffff');
  const verdict = home > away ? 'AZURE WIN!' : away > home ? 'CRIMSON WIN!' : "IT'S A DRAW!";
  centredText(ctx, verdict, 316, '800 34px system-ui, sans-serif', '#7be495');
  centredText(ctx, 'Press R or click to play again', 400, '600 22px system-ui, sans-serif', '#d7f0dd');
}

function drawKickoffHint(ctx) {
  centredText(ctx, 'KICK OFF!', 120, '900 40px system-ui, sans-serif', 'rgba(255,255,255,0.95)');
}

/** Draw the whole scene for the world's current state. */
export function draw(ctx, world) {
  drawPitch(ctx);
  // Away team first so the home side draws on top at overlaps.
  for (const p of world.players) if (p.side === 'away') drawPlayer(ctx, p, false);
  for (const p of world.players) if (p.side === 'home') drawPlayer(ctx, p, p === world.controlled && world.state === 'play');
  drawBall(ctx, world.ball);
  if (world.state === 'title') drawTitle(ctx, world);
  else if (world.state === 'goal') drawGoalBanner(ctx, world);
  else if (world.state === 'over') drawOver(ctx, world);
  else if (world.state === 'kickoff') drawKickoffHint(ctx);
}
