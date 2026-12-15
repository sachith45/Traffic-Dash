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
    this.color =
      options.color ||
      TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
  }

  update(dt) {
    this.y += this.speed * dt;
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
  }
}

class TrafficManager {
  constructor(road, canvasHeight) {
    this.road = road;
    this.canvasHeight = canvasHeight;
    this.cars = [];
    this.spawnTimer = 0.6;
  }

  update(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnCar();
      this.spawnTimer = 0.8 + Math.random() * 0.8;
    }

    for (const car of this.cars) {
      car.update(dt);
    }

    this.resolveLaneSpacing();
    this.cars = this.cars.filter((car) => !car.isOffScreen(this.canvasHeight));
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
    const baseSpeed = 140 + lane * 20;
    const speed = baseSpeed + Math.random() * 110;
    this.cars.push(new TrafficCar(lane, this.road, { speed }));
  }

  draw(ctx) {
    for (const car of this.cars) {
      car.draw(ctx);
    }
  }
}
