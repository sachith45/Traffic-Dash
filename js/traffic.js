const TRAFFIC_COLORS = ['#ef4444', '#f59e0b', '#10b981', '#a855f7', '#ec4899'];

class TrafficCar {
  constructor(lane, road, options = {}) {
    this.lane = lane;
    this.road = road;
    this.width = options.width || 44;
    this.height = options.height || 80;

    const laneWidth = road.width / road.lanes;
    this.x = road.x + lane * laneWidth + (laneWidth - this.width) / 2;
    this.y = -this.height - (options.yOffset || 0);
    this.speed = options.speed || 180;
    this.targetX = this.x;
    this.canShift = Boolean(options.canShift);
    this.hasShifted = false;
    this.pendingShift = null;
    this.shiftSpeed = 140;
    this.color =
      options.color ||
      TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
  }

  update(dt) {
    this.y += this.speed * dt;
    if (this.x !== this.targetX) {
      const diff = this.targetX - this.x;
      const step = this.shiftSpeed * dt;
      if (Math.abs(diff) <= step) {
        this.x = this.targetX;
      } else {
        this.x += Math.sign(diff) * step;
      }
    }
  }

  isOffScreen(canvasHeight) {
    return this.y > canvasHeight + 20;
  }

  draw(ctx) {
    const { x, y, width, height, color } = this;

    // Wheels
    ctx.fillStyle = '#11141a';
    const wheelW = 6;
    const wheelH = 16;
    ctx.fillRect(x - 3, y + 12, wheelW, wheelH);
    ctx.fillRect(x + width - 3, y + 12, wheelW, wheelH);
    ctx.fillRect(x - 3, y + height - 28, wheelW, wheelH);
    ctx.fillRect(x + width - 3, y + height - 28, wheelW, wheelH);

    // Car body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 8);
    ctx.fill();

    // Windshield (facing down)
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(x + 6, y + height - 34, width - 12, 18, 4);
    ctx.fill();

    // Rear window
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(x + 8, y + 10, width - 16, 12, 3);
    ctx.fill();

    // Headlights (bottom)
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 6, y + height - 6, 8, 4);
    ctx.fillRect(x + width - 14, y + height - 6, 8, 4);

    // Taillights (top)
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(x + 6, y + 2, 8, 4);
    ctx.fillRect(x + width - 14, y + 2, 8, 4);

    // Lane-change indicator blink
    if (this.pendingShift && Math.floor(this.pendingShift.timer * 12) % 2 === 0) {
      ctx.fillStyle = '#facc15';
      const indX = this.pendingShift.dir < 0 ? x - 2 : x + width - 4;
      ctx.fillRect(indX, y + 4, 6, 8);
      ctx.fillRect(indX, y + height - 12, 6, 8);
    }
  }
}

class TrafficManager {
  constructor(road, canvasHeight, config = {}) {
    this.road = road;
    this.canvasHeight = canvasHeight;
    this.cars = [];
    this.spawnTimer = 0.6;
    this.applyConfig(config);
  }

  applyConfig(config) {
    this.spawnMin = config.trafficDensity?.min ?? 0.8;
    this.spawnMax = config.trafficDensity?.max ?? 1.6;
    this.speedMin = config.trafficSpeedMin ?? 140;
    this.speedMax = config.trafficSpeedMax ?? 250;
    this.laneShiftChance = config.laneShift ? 0.35 : 0;
  }

  update(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnCar();
      this.spawnTimer =
        this.spawnMin + Math.random() * (this.spawnMax - this.spawnMin);
    }

    for (const car of this.cars) {
      car.update(dt);
      this.updatePendingShift(car, dt);
      this.tryLaneShift(car);
    }

    this.resolveLaneSpacing();
    this.cars = this.cars.filter((car) => !car.isOffScreen(this.canvasHeight));
  }

  updatePendingShift(car, dt) {
    if (!car.pendingShift) {
      return;
    }
    car.pendingShift.timer -= dt;
    if (car.pendingShift.timer <= 0) {
      const { nextLane } = car.pendingShift;
      car.pendingShift = null;
      car.lane = nextLane;
      car.hasShifted = true;
      const laneWidth = this.road.width / this.road.lanes;
      car.targetX =
        this.road.x + nextLane * laneWidth + (laneWidth - car.width) / 2;
    }
  }

  tryLaneShift(car) {
    if (
      !car.canShift ||
      car.hasShifted ||
      car.pendingShift ||
      car.y < 80 ||
      car.y > 420
    ) {
      return;
    }
    const dir = Math.random() < 0.5 ? -1 : 1;
    const nextLane = car.lane + dir;
    if (nextLane < 0 || nextLane >= this.road.lanes) {
      return;
    }
    const occupied = this.cars.some(
      (other) =>
        other !== car &&
        other.lane === nextLane &&
        Math.abs(other.y - car.y) < car.height + 30
    );
    if (occupied) {
      return;
    }
    car.pendingShift = { nextLane, dir, timer: 0.45 };
  }

  resolveLaneSpacing() {
    const minGap = 24;
    for (let lane = 0; lane < this.road.lanes; lane++) {
      const laneCars = this.cars
        .filter((car) => car.lane === lane)
        .sort((a, b) => b.y - a.y);

      for (let i = 1; i < laneCars.length; i++) {
        const ahead = laneCars[i - 1];
        const behind = laneCars[i];
        const maxAllowedY = ahead.y - behind.height - minGap;
        if (behind.y > maxAllowedY) {
          behind.y = maxAllowedY;
          behind.speed = Math.min(behind.speed, ahead.speed);
        }
      }
    }
  }

  spawnCar() {
    const minSpawnY = 140;
    const openLanes = [];
    for (let lane = 0; lane < this.road.lanes; lane++) {
      const blocked = this.cars.some(
        (car) => car.lane === lane && car.y < minSpawnY
      );
      if (!blocked) {
        openLanes.push(lane);
      }
    }

    if (openLanes.length === 0) {
      return;
    }

    const lane = openLanes[Math.floor(Math.random() * openLanes.length)];
    const baseSpeed = this.speedMin + lane * 15;
    const speed = baseSpeed + Math.random() * (this.speedMax - this.speedMin);
    const canShift = Math.random() < this.laneShiftChance;
    this.cars.push(new TrafficCar(lane, this.road, { speed, canShift }));
  }

  draw(ctx) {
    for (const car of this.cars) {
      car.draw(ctx);
    }
  }
}
