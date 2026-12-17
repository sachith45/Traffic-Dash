const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const ROAD = {
  x: 40,
  width: 400,
  lanes: 4,
  shoulderWidth: 8,
  dashLength: 24,
  dashGap: 20,
};

const GAME_STATE = {
  START: 'start',
  PLAYING: 'playing',
  WIN: 'win',
  LOSE: 'lose',
};

const STORAGE_KEY = 'trafficDashProgress';

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Number(parsed.unlockedLevel) || 1),
        highScores: parsed.highScores && typeof parsed.highScores === 'object' ? parsed.highScores : {},
      };
    }
  } catch (_) {
    // Ignore storage errors
  }
  return { unlockedLevel: 1, highScores: {} };
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (_) {
    // Ignore storage errors
  }
}

let progress = loadProgress();
let totalScore = 0;
let collisionCount = 0;
let lastWinStars = 0;
let introBannerTimer = 0;

let lastTime = 0;
let roadOffset = 0;
let currentLevelIndex = 0;
let levelConfig = LEVELS[currentLevelIndex];
let level = levelConfig.id;
let roadSpeed = levelConfig.roadSpeed;
let gameState = GAME_STATE.START;
let score = 0;
let timeRemaining = levelConfig.timeLimit;
let distance = 0;
let levelDistance = levelConfig.levelDistance;
const finishLineHeight = 28;
let finishLineY = null;
let shakeTimer = 0;
let flashAlpha = 0;
let boostTimer = 0;

let audioCtx = null;

function ensureAudio() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playTone(freq, duration, type = 'sine', volume = 0.12) {
  if (!audioCtx) {
    return;
  }
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playPickupSound() {
  playTone(880, 0.12, 'sine', 0.1);
}

function playCrashSound() {
  playTone(110, 0.3, 'sawtooth', 0.16);
}

function playWinSound() {
  playTone(523.25, 0.15, 'triangle', 0.12);
  setTimeout(() => playTone(659.25, 0.2, 'triangle', 0.12), 110);
}

const player = new Player(canvas.width, canvas.height, ROAD);
player.setSlippery(Boolean(levelConfig.slipperySteering));
const traffic = new TrafficManager(ROAD, canvas.height, levelConfig);
const obstacles = new ObstacleManager(ROAD, canvas.height, roadSpeed, levelConfig);
const pickups = new PickupManager(ROAD, canvas.height, roadSpeed, levelConfig);
const ui = new UI(canvas.width);

const raindrops = Array.from({ length: 75 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * canvas.height,
  len: 10 + Math.random() * 12,
  speed: 520 + Math.random() * 240,
}));

const input = {
  left: false,
  right: false,
  up: false,
  down: false,
};

function setKeyState(code, isPressed) {
  switch (code) {
    case 'ArrowLeft':
    case 'KeyA':
      input.left = isPressed;
      return true;
    case 'ArrowRight':
    case 'KeyD':
      input.right = isPressed;
      return true;
    case 'ArrowUp':
    case 'KeyW':
      input.up = isPressed;
      return true;
    case 'ArrowDown':
    case 'KeyS':
      input.down = isPressed;
      return true;
    default:
      return false;
  }
}

function handleOverlayAction() {
  ensureAudio();
  if (gameState === GAME_STATE.WIN) {
    if (currentLevelIndex + 1 < LEVELS.length) {
      currentLevelIndex += 1;
    } else {
      currentLevelIndex = 0;
      totalScore = 0;
    }
  }
  levelConfig = LEVELS[currentLevelIndex];
  level = levelConfig.id;
  startOrRestartGame();
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR') {
    e.preventDefault();
    startOrRestartGame();
    return;
  }
  if (
    (e.code === 'Space' || e.code === 'Enter') &&
    gameState !== GAME_STATE.PLAYING
  ) {
    e.preventDefault();
    handleOverlayAction();
    return;
  }
  if (setKeyState(e.code, true) && e.code.startsWith('Arrow')) {
    e.preventDefault();
  }
});

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((e.clientY - rect.top) / rect.height) * canvas.height;

  if (gameState !== GAME_STATE.PLAYING) {
    if (gameState === GAME_STATE.START) {
      const clickedLevel = ui.getClickedLevel(x, y);
      if (clickedLevel !== null) {
        ensureAudio();
        currentLevelIndex = LEVELS.findIndex((cfg) => cfg.id === clickedLevel);
        if (currentLevelIndex < 0) currentLevelIndex = 0;
        totalScore = 0;
        startOrRestartGame();
        return;
      }
    }
    if (ui.isButtonClicked(x, y)) {
      handleOverlayAction();
    }
  } else if (ui.isRestartClicked(x, y)) {
    startOrRestartGame();
  }
});

function updateTouchSteer(clientX) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * canvas.width;
  const playerCenter = player.x + player.width / 2;
  input.left = x < playerCenter - 16;
  input.right = x > playerCenter + 16;
}

canvas.addEventListener(
  'touchstart',
  (e) => {
    ensureAudio();
    if (gameState === GAME_STATE.PLAYING && e.touches.length > 0) {
      updateTouchSteer(e.touches[0].clientX);
    }
  },
  { passive: true }
);

canvas.addEventListener(
  'touchmove',
  (e) => {
    if (gameState === GAME_STATE.PLAYING && e.touches.length > 0) {
      updateTouchSteer(e.touches[0].clientX);
    }
  },
  { passive: true }
);

canvas.addEventListener('touchend', () => {
  input.left = false;
  input.right = false;
});

function applyRoadConfig(config) {
  ROAD.x = config.road?.x ?? 40;
  ROAD.width = config.road?.width ?? 400;
  ROAD.lanes = config.road?.lanes ?? 4;
  if (config.theme?.sky) {
    document.body.style.backgroundColor = config.theme.sky;
  }
}

function startOrRestartGame() {
  levelConfig = LEVELS[currentLevelIndex];
  level = levelConfig.id;
  applyRoadConfig(levelConfig);
  roadSpeed = levelConfig.roadSpeed;
  levelDistance = levelConfig.levelDistance;

  score = 0;
  timeRemaining = levelConfig.timeLimit;
  distance = 0;
  finishLineY = null;
  roadOffset = 0;
  boostTimer = 0;
  collisionCount = 0;
  lastWinStars = 0;
  introBannerTimer = 2.0;

  input.left = false;
  input.right = false;
  input.up = false;
  input.down = false;

  player.x = ROAD.x + ROAD.width / 2 - player.width / 2;
  player.y = canvas.height - player.height - 30;
  player.vx = 0;
  player.vy = 0;
  player.controlLostTimer = 0;
  player.setSlippery(Boolean(levelConfig.slipperySteering));

  traffic.cars = [];
  traffic.spawnTimer = 0.6;
  traffic.applyConfig(levelConfig);

  obstacles.obstacles = [];
  obstacles.spawnTimer = 1.8;
  obstacles.roadSpeed = roadSpeed;
  obstacles.applyConfig(levelConfig);

  pickups.pickups = [];
  pickups.spawnTimer = 1.5;
  pickups.roadSpeed = roadSpeed;
  pickups.applyConfig(levelConfig);

  gameState = GAME_STATE.PLAYING;
}

window.addEventListener('keyup', (e) => {
  setKeyState(e.code, false);
});

window.addEventListener('blur', () => {
  input.left = false;
  input.right = false;
  input.up = false;
  input.down = false;
});

function drawRoad() {
  // Grass / off-road shoulders
  ctx.fillStyle = levelConfig.theme.grass;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Asphalt road surface
  ctx.fillStyle = levelConfig.theme.road;
  ctx.fillRect(ROAD.x, 0, ROAD.width, canvas.height);

  // Road edges (solid lines)
  ctx.fillStyle = '#e5e9f0';
  ctx.fillRect(ROAD.x, 0, ROAD.shoulderWidth, canvas.height);
  ctx.fillRect(ROAD.x + ROAD.width - ROAD.shoulderWidth, 0, ROAD.shoulderWidth, canvas.height);

  // Dashed lane dividers
  const laneWidth = ROAD.width / ROAD.lanes;
  ctx.strokeStyle = '#d8dee9';
  ctx.lineWidth = 3;
  ctx.setLineDash([ROAD.dashLength, ROAD.dashGap]);
  ctx.lineDashOffset = -roadOffset;

  for (let i = 1; i < ROAD.lanes; i++) {
    const laneX = ROAD.x + i * laneWidth;
    ctx.beginPath();
    ctx.moveTo(laneX, 0);
    ctx.lineTo(laneX, canvas.height);
    ctx.stroke();
  }

  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

function checkAABB(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function triggerCrash() {
  gameState = GAME_STATE.LOSE;
  shakeTimer = 0.35;
  flashAlpha = 0.55;
  playCrashSound();
}

function checkCollisions() {
  for (const car of traffic.cars) {
    if (checkAABB(player, car)) {
      triggerCrash();
      return;
    }
  }
  for (const obstacle of obstacles.obstacles) {
    if (checkAABB(player, obstacle)) {
      const result = obstacle.onCollide(player, canvas.height);
      if (!result.crash) {
        collisionCount += 1;
      } else {
        triggerCrash();
        return;
      }
    }
  }
}

function update(dt) {
  if (gameState !== GAME_STATE.PLAYING) {
    return;
  }

  if (introBannerTimer > 0) {
    introBannerTimer = Math.max(0, introBannerTimer - dt);
  }
  if (boostTimer > 0) {
    boostTimer = Math.max(0, boostTimer - dt);
  }
  const activeSpeed = boostTimer > 0 ? roadSpeed * 1.35 : roadSpeed;
  const scoreMultiplier = boostTimer > 0 ? 2 : 1;

  const dashPattern = ROAD.dashLength + ROAD.dashGap;
  roadOffset = (roadOffset + activeSpeed * dt) % dashPattern;
  const stepDistance = activeSpeed * dt;
  timeRemaining = Math.max(0, timeRemaining - dt);
  if (timeRemaining <= 0) {
    gameState = GAME_STATE.LOSE;
    return;
  }
  distance += stepDistance;
  score += stepDistance * 0.1 * scoreMultiplier;

  if (finishLineY === null && distance >= levelDistance) {
    finishLineY = -finishLineHeight;
  }

  if (finishLineY !== null) {
    finishLineY += stepDistance;
  }

  player.update(dt, input);
  traffic.update(dt);
  obstacles.update(dt);
  pickups.update(dt);

  if (levelConfig.rain) {
    for (const drop of raindrops) {
      drop.y += drop.speed * dt;
      drop.x -= 40 * dt;
      if (drop.y > canvas.height) {
        drop.y = -drop.len;
        drop.x = Math.random() * (canvas.width + 40);
      }
    }
  }

  const { earned, boostDuration } = pickups.collectCollisions(player, checkAABB);
  if (earned > 0) {
    score += earned * scoreMultiplier;
    playPickupSound();
  }
  if (boostDuration > 0) {
    boostTimer = boostDuration;
  }
  checkCollisions();

  if (
    gameState === GAME_STATE.PLAYING &&
    finishLineY !== null &&
    checkAABB(player, {
      x: ROAD.x,
      y: finishLineY,
      width: ROAD.width,
      height: finishLineHeight,
    })
  ) {
    gameState = GAME_STATE.WIN;
    lastWinStars = 1 +
      (timeRemaining >= levelConfig.timeLimit * 0.25 ? 1 : 0) +
      (collisionCount === 0 ? 1 : 0);
    const roundedScore = Math.floor(score);
    totalScore += roundedScore;
    progress.highScores[level] = Math.max(
      progress.highScores[level] || 0,
      roundedScore
    );
    if (level >= progress.unlockedLevel && level < LEVELS.length) {
      progress.unlockedLevel = level + 1;
    }
    saveProgress(progress);
    playWinSound();
  }
}

function drawFinishLine() {
  if (finishLineY === null) {
    return;
  }

  const squareSize = 14;
  const rows = 2;
  const cols = Math.ceil(ROAD.width / squareSize);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#f8fafc' : '#0f172a';
      const x = ROAD.x + col * squareSize;
      const w = Math.min(squareSize, ROAD.x + ROAD.width - x);
      ctx.fillRect(x, finishLineY + row * squareSize, w, squareSize);
    }
  }
}

function drawNightAndHeadlights() {
  if (!levelConfig.nightOverlay) {
    return;
  }

  ctx.fillStyle = 'rgba(5, 8, 18, 0.45)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Player headlight cones lighting the road ahead
  const beamHeight = 200;
  const leftX = player.x + 10;
  const rightX = player.x + player.width - 10;
  const topY = player.y + 2;

  const grad = ctx.createLinearGradient(0, topY, 0, topY - beamHeight);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
  grad.addColorStop(1, 'rgba(254, 240, 138, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(leftX - 4, topY);
  ctx.lineTo(leftX - 36, topY - beamHeight);
  ctx.lineTo(leftX + 26, topY - beamHeight);
  ctx.lineTo(leftX + 4, topY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(rightX - 4, topY);
  ctx.lineTo(rightX - 26, topY - beamHeight);
  ctx.lineTo(rightX + 36, topY - beamHeight);
  ctx.lineTo(rightX + 4, topY);
  ctx.closePath();
  ctx.fill();
}

function drawRain() {
  if (!levelConfig.rain) {
    return;
  }

  ctx.strokeStyle = 'rgba(148, 197, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const drop of raindrops) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 3, drop.y + drop.len);
  }
  ctx.stroke();
}

function render() {
  ctx.save();
  if (shakeTimer > 0) {
    const magnitude = 6 * (shakeTimer / 0.35);
    const dx = (Math.random() * 2 - 1) * magnitude;
    const dy = (Math.random() * 2 - 1) * magnitude;
    ctx.translate(dx, dy);
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoad();
  drawFinishLine();
  obstacles.draw(ctx);
  pickups.draw(ctx);
  traffic.draw(ctx);
  player.draw(ctx);
  drawNightAndHeadlights();
  drawRain();

  if (flashAlpha > 0) {
    ctx.fillStyle = `rgba(239, 68, 68, ${flashAlpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ui.drawHUD(ctx, {
    score,
    level,
    timeRemaining,
    totalLevels: LEVELS.length,
    isFinalLevel: Boolean(levelConfig.isFinalLevel),
  });
  if (gameState === GAME_STATE.PLAYING) {
    ui.drawLevelBanner(ctx, level, levelConfig.name, introBannerTimer);
  }
  if (gameState !== GAME_STATE.PLAYING) {
    ui.drawOverlay(ctx, gameState, {
      score,
      level,
      totalScore,
      unlockedLevel: progress.unlockedLevel,
      highScores: progress.highScores,
      stars: lastWinStars,
    });
  }
  ctx.restore();
}

function gameLoop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
  }

  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  if (shakeTimer > 0) {
    shakeTimer = Math.max(0, shakeTimer - dt);
  }
  if (flashAlpha > 0) {
    flashAlpha = Math.max(0, flashAlpha - dt * 1.8);
  }

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
