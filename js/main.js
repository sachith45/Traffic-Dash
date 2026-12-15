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

let lastTime = 0;
let roadOffset = 0;
let level = 1;
let levelConfig = getLevelConfig(level);
let roadSpeed = levelConfig.roadSpeed;
let gameState = GAME_STATE.START;
let score = 0;
let timeRemaining = levelConfig.timeLimit;
let distance = 0;
let levelDistance = levelConfig.levelDistance;
const finishLineHeight = 28;
let finishLineY = null;

const player = new Player(canvas.width, canvas.height, ROAD);
const traffic = new TrafficManager(ROAD, canvas.height, levelConfig);
const obstacles = new ObstacleManager(ROAD, canvas.height, roadSpeed, levelConfig);
const pickups = new PickupManager(ROAD, canvas.height, roadSpeed);
const ui = new UI(canvas.width);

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
  if (gameState === GAME_STATE.WIN) {
    level = level < LEVELS.length ? level + 1 : 1;
  }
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
    if (ui.isButtonClicked(x, y)) {
      handleOverlayAction();
    }
  } else if (ui.isRestartClicked(x, y)) {
    startOrRestartGame();
  }
});

function startOrRestartGame() {
  levelConfig = getLevelConfig(level);
  roadSpeed = levelConfig.roadSpeed;
  levelDistance = levelConfig.levelDistance;

  score = 0;
  timeRemaining = levelConfig.timeLimit;
  distance = 0;
  finishLineY = null;
  roadOffset = 0;

  input.left = false;
  input.right = false;
  input.up = false;
  input.down = false;

  player.x = ROAD.x + ROAD.width / 2 - player.width / 2;
  player.y = canvas.height - player.height - 30;
  player.vx = 0;
  player.vy = 0;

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
  ctx.fillStyle = '#1b2b22';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Asphalt road surface
  ctx.fillStyle = '#262a33';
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

function checkCollisions() {
  for (const car of traffic.cars) {
    if (checkAABB(player, car)) {
      gameState = GAME_STATE.LOSE;
      return;
    }
  }
  for (const obstacle of obstacles.obstacles) {
    if (checkAABB(player, obstacle)) {
      gameState = GAME_STATE.LOSE;
      return;
    }
  }
}

function update(dt) {
  if (gameState !== GAME_STATE.PLAYING) {
    return;
  }

  const dashPattern = ROAD.dashLength + ROAD.dashGap;
  roadOffset = (roadOffset + roadSpeed * dt) % dashPattern;
  const stepDistance = roadSpeed * dt;
  timeRemaining = Math.max(0, timeRemaining - dt);
  if (timeRemaining <= 0) {
    gameState = GAME_STATE.LOSE;
    return;
  }
  distance += stepDistance;
  score += stepDistance * 0.1;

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

  score += pickups.collectCollisions(player, checkAABB);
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

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoad();
  drawFinishLine();
  obstacles.draw(ctx);
  pickups.draw(ctx);
  traffic.draw(ctx);
  player.draw(ctx);
  ui.drawHUD(ctx, { score, level, timeRemaining });
  if (gameState !== GAME_STATE.PLAYING) {
    ui.drawOverlay(ctx, gameState, { score, level });
  }
}

function gameLoop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
  }

  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
