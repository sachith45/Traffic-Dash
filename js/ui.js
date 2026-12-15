class UI {
  constructor(canvasWidth) {
    this.canvasWidth = canvasWidth;
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const paddedSecs = secs < 10 ? `0${secs}` : `${secs}`;
    return `${mins}:${paddedSecs}`;
  }

  drawHUD(ctx, { score, level, timeRemaining }) {
    const barHeight = 40;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(0, 0, this.canvasWidth, barHeight);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 15px sans-serif';
    ctx.textBaseline = 'middle';

    ctx.textAlign = 'left';
    ctx.fillText(`SCORE: ${Math.floor(score)}`, 16, barHeight / 2);

    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${level}`, this.canvasWidth / 2, barHeight / 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = timeRemaining <= 5 ? '#f87171' : '#f8fafc';
    ctx.fillText(
      `TIME: ${this.formatTime(Math.ceil(timeRemaining))}`,
      this.canvasWidth - 16,
      barHeight / 2
    );
  }
}
