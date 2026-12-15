class Obstacle {
  constructor(lane, road, type, speed) {
    this.lane = lane;
    this.road = road;
    this.type = type;
    this.speed = speed;

    if (type === 'barrier') {
      this.width = 64;
      this.height = 22;
    } else {
      this.width = 24;
      this.height = 24;
    }

    const laneWidth = road.width / road.lanes;
    this.x = road.x + lane * laneWidth + (laneWidth - this.width) / 2;
    this.y = -this.height;
  }

  update(dt) {
    this.y += this.speed * dt;
  }

  isOffScreen(canvasHeight) {
    return this.y > canvasHeight + 20;
  }

  draw(ctx) {
    if (this.type === 'barrier') {
      this._drawBarrier(ctx);
    } else {
      this._drawCone(ctx);
    }
  }

  _drawCone(ctx) {
    const { x, y, width, height } = this;

    // Base
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(x, y + height - 6, width, 6);

    // Cone body
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(x + width / 2, y);
    ctx.lineTo(x + width - 2, y + height - 5);
    ctx.lineTo(x + 2, y + height - 5);
    ctx.closePath();
    ctx.fill();

    // Reflective stripe
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x + 6, y + height * 0.42, width - 12, 4);
  }

  _drawBarrier(ctx) {
    const { x, y, width, height } = this;

    // Support legs
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 6, y + height - 5, 6, 5);
    ctx.fillRect(x + width - 12, y + height - 5, 6, 5);

    // Main bar
    ctx.fillStyle = '#f97316';
    ctx.fillRect(x, y, width, height - 4);

    // White warning stripes
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x + 10, y + 2, 10, height - 8);
    ctx.fillRect(x + 30, y + 2, 10, height - 8);
    ctx.fillRect(x + 50, y + 2, 10, height - 8);
  }
}

class ObstacleManager {
  constructor(road, canvasHeight, roadSpeed) {
    this.road = road;
    this.canvasHeight = canvasHeight;
    this.roadSpeed = roadSpeed;
    this.obstacles = [];
    this.spawnTimer = 1.8;
  }

  update(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnObstacle();
      this.spawnTimer = 1.8 + Math.random() * 1.6;
    }

    for (const obstacle of this.obstacles) {
      obstacle.update(dt);
    }

    this.obstacles = this.obstacles.filter(
      (obstacle) => !obstacle.isOffScreen(this.canvasHeight)
    );
  }

  spawnObstacle() {
    const lane = Math.floor(Math.random() * this.road.lanes);
    const blocked = this.obstacles.some(
      (obstacle) => obstacle.lane === lane && obstacle.y < 120
    );
    if (blocked) {
      return;
    }

    const type = Math.random() < 0.45 ? 'barrier' : 'cone';
    this.obstacles.push(new Obstacle(lane, this.road, type, this.roadSpeed));
  }

  draw(ctx) {
    for (const obstacle of this.obstacles) {
      obstacle.draw(ctx);
    }
  }
}
