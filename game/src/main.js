// Boot and game loop: wires the keyboard, the simulation and the canvas
// together, keeps the DOM scoreboard in sync, and plays the sound effects
// the simulation calls for. Demo hooks (?demo=play / ?demo=end) jump
// straight to a scene so screenshots can be taken of the real game.
// The loop clamps dt so a backgrounded tab cannot teleport the ball.

import { MATCH } from './config.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { draw } from './render.js';
import { createMatch, startMatch, timeLeft, updateMatch } from './world.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const el = {
  home: document.getElementById('score-home'),
  away: document.getElementById('score-away'),
  clock: document.getElementById('clock'),
  state: document.getElementById('state-line'),
};

const world = createMatch();
const input = createInput(window);
const sound = createSound();

const params = new URLSearchParams(location.search);
const demo = params.get('demo');
if (demo === 'play') {
  world.autopilot = true;
  startMatch(world);
  world.state = 'play';
  world.clock = 31;
  world.score.home = 1;
} else if (demo === 'end') {
  world.autopilot = true;
  startMatch(world);
  world.score.home = 2;
  world.score.away = 1;
  world.clock = MATCH.lengthSeconds;
  world.state = 'over';
}

function fmtClock(world) {
  const left = Math.ceil(timeLeft(world));
  const m = Math.floor(left / 60);
  const s = String(left % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function syncHud() {
  el.home.textContent = String(world.score.home);
  el.away.textContent = String(world.score.away);
  el.clock.textContent = fmtClock(world);
  el.state.textContent =
    world.state === 'title'
      ? 'READY'
      : world.state === 'over'
        ? 'FULL TIME'
        : world.state === 'goal'
          ? 'GOAL!'
          : 'LIVE';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;

  if ((world.state === 'title' || world.state === 'over') && input.takeStart()) {
    sound.unlock();
    startMatch(world);
    sound.whistle(1);
  }

  let human = null;
  if (world.state === 'play' && !world.autopilot) {
    const axis = input.axis();
    human = { x: axis.x, y: axis.y, shoot: input.takeShoot() };
  }
  updateMatch(world, dt, human);

  for (const event of world.events.splice(0)) {
    if (event === 'kick') sound.kick();
    else if (event === 'goal') sound.goal();
    else if (event === 'fulltime') sound.whistle(2);
  }

  draw(ctx, world);
  syncHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
