class UI {
  constructor(canvasWidth) {
    this.canvasWidth = canvasWidth;
    this.buttonBounds = null;
    this.restartButtonBounds = null;
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const paddedSecs = secs < 10 ? `0${secs}` : `${secs}`;
    return `${mins}:${paddedSecs}`;
  }

  drawHUD(ctx, { score, level, timeRemaining, isFinalLevel = false }) {
    const barHeight = 40;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(0, 0, this.canvasWidth, barHeight);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 15px sans-serif';
    ctx.textBaseline = 'middle';

    ctx.textAlign = 'left';
    ctx.fillText(`SCORE: ${Math.floor(score)}`, 16, barHeight / 2);

    ctx.textAlign = 'center';
    ctx.fillStyle = isFinalLevel ? '#facc15' : '#f8fafc';
    ctx.fillText(
      isFinalLevel ? 'FINAL LEVEL' : `LEVEL ${level}`,
      this.canvasWidth / 2,
      barHeight / 2
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = timeRemaining <= 5 ? '#f87171' : '#f8fafc';
    ctx.fillText(
      `TIME: ${this.formatTime(Math.ceil(timeRemaining))}`,
      this.canvasWidth - 52,
      barHeight / 2
    );

    // Compact HUD restart button
    const rSize = 26;
    const rX = this.canvasWidth - rSize - 12;
    const rY = (barHeight - rSize) / 2;
    this.restartButtonBounds = { x: rX, y: rY, width: rSize, height: rSize };

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.roundRect(rX, rY, rSize, rSize, 5);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('↻', rX + rSize / 2, rY + rSize / 2 + 1);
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
    let buttonLabel = 'START GAME';
    let buttonColor = '#3b82f6';

    if (state === 'win') {
      const isFinalLevel = level >= LEVELS.length;
      title = isFinalLevel ? 'GAME COMPLETE!' : 'LEVEL COMPLETE!';
      titleColor = '#4ade80';
      subtitle = isFinalLevel
        ? `All Levels Cleared! Final Score: ${Math.floor(score)}`
        : `Level ${level} Complete • Score: ${Math.floor(score)}`;
      buttonLabel = isFinalLevel ? 'PLAY AGAIN' : 'NEXT LEVEL';
      buttonColor = '#22c55e';
    } else if (state === 'lose') {
      title = 'GAME OVER';
      titleColor = '#f87171';
      subtitle = `Final Score: ${Math.floor(score)}`;
      buttonLabel = 'TRY AGAIN';
      buttonColor = '#ef4444';
    }

    ctx.fillStyle = titleColor;
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText(title, width / 2, height / 2 - 60);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px sans-serif';
    ctx.fillText(subtitle, width / 2, height / 2 - 14);

    // Action button
    const btnW = 180;
    const btnH = 44;
    const btnX = width / 2 - btnW / 2;
    const btnY = height / 2 + 24;
    this.buttonBounds = { x: btnX, y: btnY, width: btnW, height: btnH };

    ctx.fillStyle = buttonColor;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, 8);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(buttonLabel, width / 2, btnY + btnH / 2 + 1);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px sans-serif';
    ctx.fillText('or press SPACE / ENTER', width / 2, btnY + btnH + 24);
  }

  isButtonClicked(x, y) {
    if (!this.buttonBounds) {
      return false;
    }
    const { x: bx, y: by, width, height } = this.buttonBounds;
    return x >= bx && x <= bx + width && y >= by && y <= by + height;
  }

  isRestartClicked(x, y) {
    if (!this.restartButtonBounds) {
      return false;
    }
    const { x: bx, y: by, width, height } = this.restartButtonBounds;
    return x >= bx && x <= bx + width && y >= by && y <= by + height;
  }
}
