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

let lastTime = 0;
let roadOffset = 0;
const roadSpeed = 240;
let isGameOver = false;
let score = 0;

const player = new Player(canvas.width, canvas.height, ROAD);
const traffic = new TrafficManager(ROAD, canvas.height);
const obstacles = new ObstacleManager(ROAD, canvas.height, roadSpeed);
const pickups = new PickupManager(ROAD, canvas.height, roadSpeed);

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

window.addEventListener('keydown', (e) => {
  if (setKeyState(e.code, true) && e.code.startsWith('Arrow')) {
    e.preventDefault();
  }
});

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
      isGameOver = true;
      return;
    }
  }
  for (const obstacle of obstacles.obstacles) {
    if (checkAABB(player, obstacle)) {
      isGameOver = true;
      return;
    }
  }
}

function update(dt) {
  if (isGameOver) {
    return;
  }

  const dashPattern = ROAD.dashLength + ROAD.dashGap;
  roadOffset = (roadOffset + roadSpeed * dt) % dashPattern;
  score += roadSpeed * dt * 0.1;

  player.update(dt, input);
  traffic.update(dt);
  obstacles.update(dt);
  pickups.update(dt);

  score += pickups.collectCollisions(player, checkAABB);
  checkCollisions();
}

function drawScore() {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 132, 34, 6);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE: ${Math.floor(score)}`, 22, 29);
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoad();
  obstacles.draw(ctx);
  pickups.draw(ctx);
  traffic.draw(ctx);
  player.draw(ctx);
  drawScore();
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
