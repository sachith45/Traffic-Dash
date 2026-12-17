class Player {
  constructor(canvasWidth, canvasHeight, road) {
    this.width = 44;
    this.height = 80;
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.road = road;
    this.x = road.x + road.width / 2 - this.width / 2;
    this.y = canvasHeight - this.height - 30;

    this.vx = 0;
    this.vy = 0;
    this.maxSpeedX = 320;
    this.maxSpeedY = 260;
    this.accel = 1800;
    this.friction = 1400;
    this.slippery = false;
    this.controlLostTimer = 0;
  }

  setSlippery(isSlippery) {
    this.slippery = Boolean(isSlippery);
  }

  triggerControlLoss(duration) {
    this.controlLostTimer = Math.max(this.controlLostTimer, duration);
  }

  update(dt, input) {
    if (this.controlLostTimer > 0) {
      this.controlLostTimer = Math.max(0, this.controlLostTimer - dt);
    }
    const hasControl = this.controlLostTimer <= 0;
    const dx = hasControl ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
    const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);

    const accelX = this.slippery ? 950 : this.accel;
    const frictionX = this.slippery ? 420 : this.friction;

    this.vx = this._applyAxisVelocity(this.vx, dx, this.maxSpeedX, accelX, frictionX, dt);
    this.vy = this._applyAxisVelocity(this.vy, dy, this.maxSpeedY, this.accel, this.friction, dt);

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.clampToRoad();
  }

  clampToRoad() {
    const minX = this.road.x + this.road.shoulderWidth;
    const maxX = this.road.x + this.road.width - this.road.shoulderWidth - this.width;
    if (this.x < minX) {
      this.x = minX;
      this.vx = 0;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = 0;
    }

    const minY = 10;
    const maxY = this.canvasHeight - this.height - 10;
    if (this.y < minY) {
      this.y = minY;
      this.vy = 0;
    } else if (this.y > maxY) {
      this.y = maxY;
      this.vy = 0;
    }
  }

  _applyAxisVelocity(vel, dir, maxSpeed, accel, friction, dt) {
    if (dir !== 0) {
      vel += dir * accel * dt;
      return Math.max(-maxSpeed, Math.min(maxSpeed, vel));
    }
    const decel = friction * dt;
    if (Math.abs(vel) <= decel) {
      return 0;
    }
    return vel - Math.sign(vel) * decel;
  }

  draw(ctx) {
    const { x, y, width, height } = this;

    // Wheels
    ctx.fillStyle = '#11141a';
    const wheelW = 6;
    const wheelH = 16;
    ctx.fillRect(x - 3, y + 12, wheelW, wheelH);
    ctx.fillRect(x + width - 3, y + 12, wheelW, wheelH);
    ctx.fillRect(x - 3, y + height - 28, wheelW, wheelH);
    ctx.fillRect(x + width - 3, y + height - 28, wheelW, wheelH);

    // Car body
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 8);
    ctx.fill();

    // Windshield
    ctx.fillStyle = '#93c5fd';
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 16, width - 12, 18, 4);
    ctx.fill();

    // Rear window
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.roundRect(x + 8, y + height - 22, width - 16, 12, 3);
    ctx.fill();

    // Headlights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 6, y + 2, 8, 5);
    ctx.fillRect(x + width - 14, y + 2, 8, 5);

    // Taillights
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + 6, y + height - 5, 8, 4);
    ctx.fillRect(x + width - 14, y + height - 5, 8, 4);
  }
}
