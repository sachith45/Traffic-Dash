class Obstacle {
  constructor(lane, road, type, speed, moving = false) {
    this.lane = lane;
    this.road = road;
    this.type = type;
    this.speed = speed;
    this.moving = moving;
    this.vx = moving ? (Math.random() < 0.5 ? -90 : 90) : 0;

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
    if (this.moving) {
      this.x += this.vx * dt;
      const minX = this.road.x + this.road.shoulderWidth;
      const maxX =
        this.road.x + this.road.width - this.road.shoulderWidth - this.width;
      if (this.x <= minX) {
        this.x = minX;
        this.vx = Math.abs(this.vx);
      } else if (this.x >= maxX) {
        this.x = maxX;
        this.vx = -Math.abs(this.vx);
      }
    }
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
  constructor(road, canvasHeight, roadSpeed, config = {}) {
    this.road = road;
    this.canvasHeight = canvasHeight;
    this.roadSpeed = roadSpeed;
    this.obstacles = [];
    this.spawnTimer = 1.8;
    this.applyConfig(config);
  }

  applyConfig(config) {
    this.spawnMin = config.obstacleDensity?.min ?? 1.8;
    this.spawnMax = config.obstacleDensity?.max ?? 3.4;
    this.barrierChance = config.obstacleDensity?.barrierChance ?? 0.45;
    this.movingBarrierChance = config.movingBarriers ? 0.5 : 0;
  }

  update(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnObstacle();
      this.spawnTimer =
        this.spawnMin + Math.random() * (this.spawnMax - this.spawnMin);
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

    const type = Math.random() < this.barrierChance ? 'barrier' : 'cone';
    const moving =
      type === 'barrier' && Math.random() < this.movingBarrierChance;
    this.obstacles.push(
      new Obstacle(lane, this.road, type, this.roadSpeed, moving)
    );
  }

  draw(ctx) {
    for (const obstacle of this.obstacles) {
      obstacle.draw(ctx);
    }
  }
}

class Pickup {
  constructor(lane, road, speed) {
    this.lane = lane;
    this.road = road;
    this.speed = speed;
    this.width = 24;
    this.height = 24;
    this.points = 50;

    const laneWidth = road.width / road.lanes;
    this.x = road.x + lane * laneWidth + (laneWidth - this.width) / 2;
    this.y = -this.height;
  }

  update(dt) {
    this.y += this.speed * dt;
    if (this.moving) {
      this.x += this.vx * dt;
      const minX = this.road.x + this.road.shoulderWidth;
      const maxX =
        this.road.x + this.road.width - this.road.shoulderWidth - this.width;
      if (this.x <= minX) {
        this.x = minX;
        this.vx = Math.abs(this.vx);
      } else if (this.x >= maxX) {
        this.x = maxX;
        this.vx = -Math.abs(this.vx);
      }
    }
  }

  isOffScreen(canvasHeight) {
    return this.y > canvasHeight + 20;
  }

  draw(ctx) {
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    const r = this.width / 2;

    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ca8a04';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', cx, cy + 1);
  }
}

class PickupManager {
  constructor(road, canvasHeight, roadSpeed, config = {}) {
    this.road = road;
    this.canvasHeight = canvasHeight;
    this.roadSpeed = roadSpeed;
    this.pickups = [];
    this.spawnTimer = 1.5;
    this.applyConfig(config);
  }

  applyConfig(config) {
    this.spawnMin = config.bonusFrequency?.min ?? 2.0;
    this.spawnMax = config.bonusFrequency?.max ?? 3.5;
  }

  update(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnPickup();
      this.spawnTimer =
        this.spawnMin + Math.random() * (this.spawnMax - this.spawnMin);
    }

    for (const pickup of this.pickups) {
      pickup.update(dt);
    }

    this.pickups = this.pickups.filter(
      (pickup) => !pickup.isOffScreen(this.canvasHeight)
    );
  }

  spawnPickup() {
    const lane = Math.floor(Math.random() * this.road.lanes);
    const blocked = this.pickups.some(
      (pickup) => pickup.lane === lane && pickup.y < 120
    );
    if (blocked) {
      return;
    }

    this.pickups.push(new Pickup(lane, this.road, this.roadSpeed));
  }

  collectCollisions(player, checkFn) {
    let earned = 0;
    this.pickups = this.pickups.filter((pickup) => {
      if (checkFn(player, pickup)) {
        earned += pickup.points;
        return false;
      }
      return true;
    });
    return earned;
  }

  draw(ctx) {
    for (const pickup of this.pickups) {
      pickup.draw(ctx);
    }
  }
}
