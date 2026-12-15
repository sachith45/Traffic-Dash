class Player {
  constructor(canvasWidth, canvasHeight, road) {
    this.width = 44;
    this.height = 80;
    this.road = road;
    this.x = road.x + road.width / 2 - this.width / 2;
    this.y = canvasHeight - this.height - 30;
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
