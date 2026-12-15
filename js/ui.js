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

  drawOverlay(ctx, state, { score, level }) {
    const { width, height } = ctx.canvas;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let title = 'TRAFFIC DASH';
    let titleColor = '#f8fafc';
    let subtitle = `Level ${level} — Dodge traffic & reach the finish!`;
    let prompt = 'Press SPACE or ENTER to Start';

    if (state === 'win') {
      title = 'LEVEL COMPLETE!';
      titleColor = '#4ade80';
      subtitle = `Final Score: ${Math.floor(score)}`;
      prompt = 'Press SPACE or ENTER to Play Again';
    } else if (state === 'lose') {
      title = 'GAME OVER';
      titleColor = '#f87171';
      subtitle = `Final Score: ${Math.floor(score)}`;
      prompt = 'Press SPACE or ENTER to Retry';
    }

    ctx.fillStyle = titleColor;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(title, width / 2, height / 2 - 44);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px sans-serif';
    ctx.fillText(subtitle, width / 2, height / 2 + 4);

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(prompt, width / 2, height / 2 + 52);
  }
}
