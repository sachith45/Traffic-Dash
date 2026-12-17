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

  onCollide() {
    return { crash: true };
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

class OilSpill {
  constructor(lane, road, speed) {
    this.lane = lane;
    this.road = road;
    this.speed = speed;
    this.width = 48;
    this.height = 30;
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

  onCollide(player, canvasHeight) {
    player.triggerControlLoss(0.85);
    this.y = canvasHeight + 100;
    return { crash: false };
  }

  draw(ctx) {
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    ctx.fillStyle = '#090b10';
    ctx.beginPath();
    ctx.ellipse(cx, cy, this.width / 2, this.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(139, 92, 246, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy - 3, this.width * 0.22, this.height * 0.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

class ConstructionZone {
  constructor(lane, road, speed) {
    this.lane = lane;
    this.road = road;
    this.speed = speed;
    this.width = 108;
    this.height = 44;
    const laneWidth = road.width / road.lanes;
    this.x = Math.min(
      road.x + road.width - road.shoulderWidth - this.width,
      Math.max(
        road.x + road.shoulderWidth,
        road.x + lane * laneWidth + (laneWidth - this.width) / 2
      )
    );
    this.y = -this.height;
  }

  update(dt) {
    this.y += this.speed * dt;
  }

  isOffScreen(canvasHeight) {
    return this.y > canvasHeight + 20;
  }

  onCollide() {
    return { crash: true };
  }

  draw(ctx) {
    const { x, y, width, height } = this;
    ctx.fillStyle = 'rgba(249, 115, 22, 0.28)';
    ctx.fillRect(x, y, width, height);

    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, width, height);

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WORK ZONE', x + width / 2, y + height / 2);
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
    this.oilSpills = Boolean(config.oilSpills);
    this.constructionZones = Boolean(config.constructionZones);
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

    const roll = Math.random();
    if (this.oilSpills && roll < 0.22) {
      this.obstacles.push(new OilSpill(lane, this.road, this.roadSpeed));
      return;
    }
    if (this.constructionZones && roll >= 0.22 && roll < 0.38) {
      this.obstacles.push(new ConstructionZone(lane, this.road, this.roadSpeed));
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
  constructor(lane, road, speed, type = 'coin') {
    this.lane = lane;
    this.road = road;
    this.speed = speed;
    this.type = type;
    this.width = 24;
    this.height = 24;
    this.points = type === 'boost' ? 75 : 50;
    this.boostDuration = type === 'boost' ? 3.5 : 0;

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

    ctx.fillStyle = this.type === 'boost' ? '#0284c7' : '#eab308';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = this.type === 'boost' ? '#7dd3fc' : '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = this.type === 'boost' ? '#0c4a6e' : '#ca8a04';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.type === 'boost' ? '⚡' : '$', cx, cy + 1);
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
    this.boostMin = config.boostFrequency?.min ?? null;
    this.boostMax = config.boostFrequency?.max ?? null;
    this.boostTimer = this.boostMin ?? 0;
  }

  update(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnPickup('coin');
      this.spawnTimer =
        this.spawnMin + Math.random() * (this.spawnMax - this.spawnMin);
    }

    if (this.boostMin !== null && this.boostMax !== null) {
      this.boostTimer -= dt;
      if (this.boostTimer <= 0) {
        this.spawnPickup('boost');
        this.boostTimer =
          this.boostMin + Math.random() * (this.boostMax - this.boostMin);
      }
    }

    for (const pickup of this.pickups) {
      pickup.update(dt);
    }

    this.pickups = this.pickups.filter(
      (pickup) => !pickup.isOffScreen(this.canvasHeight)
    );
  }

  spawnPickup(type = 'coin') {
    const lane = Math.floor(Math.random() * this.road.lanes);
    const blocked = this.pickups.some(
      (pickup) => pickup.lane === lane && pickup.y < 120
    );
    if (blocked) {
      return;
    }

    this.pickups.push(new Pickup(lane, this.road, this.roadSpeed, type));
  }

  collectCollisions(player, checkFn) {
    let earned = 0;
    let boostDuration = 0;
    this.pickups = this.pickups.filter((pickup) => {
      if (checkFn(player, pickup)) {
        earned += pickup.points;
        boostDuration = Math.max(boostDuration, pickup.boostDuration);
        return false;
      }
      return true;
    });
    return { earned, boostDuration };
  }

  draw(ctx) {
    for (const pickup of this.pickups) {
      pickup.draw(ctx);
    }
  }
}
