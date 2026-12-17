class UI {
  constructor(canvasWidth) {
    this.canvasWidth = canvasWidth;
    this.buttonBounds = null;
    this.restartButtonBounds = null;
    this.levelButtons = [];
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const paddedSecs = secs < 10 ? `0${secs}` : `${secs}`;
    return `${mins}:${paddedSecs}`;
  }

  drawHUD(ctx, { score, level, timeRemaining, totalLevels = LEVELS.length, isFinalLevel = false }) {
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
      `LEVEL ${level} of ${totalLevels}`,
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

  drawOverlay(
    ctx,
    state,
    { score, level, totalScore = 0, unlockedLevel = 1, highScores = {}, stars = 0 }
  ) {
    const { width, height } = ctx.canvas;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    this.levelButtons = [];

    let title = 'TRAFFIC DASH';
    let titleColor = '#f8fafc';
    let subtitle = `Select a level or press Start`;
    let buttonLabel = 'START GAME';
    let buttonColor = '#3b82f6';

    if (state === 'win') {
      const isFinalLevel = level >= LEVELS.length;
      title = isFinalLevel ? 'GAME COMPLETE!' : 'LEVEL COMPLETE!';
      titleColor = '#4ade80';
      subtitle = isFinalLevel
        ? `All Levels Cleared! Total Score: ${Math.floor(totalScore)}`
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

    const titleY = state === 'start' ? height / 2 - 150 : height / 2 - 60;
    const subtitleY = state === 'start' ? height / 2 - 110 : height / 2 - 14;

    ctx.fillStyle = titleColor;
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText(title, width / 2, titleY);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '15px sans-serif';
    ctx.fillText(subtitle, width / 2, subtitleY);

    if (state === 'win') {
      ctx.font = '26px sans-serif';
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < stars ? '#facc15' : '#475569';
        ctx.fillText('★', width / 2 - 32 + i * 32, height / 2 + 8);
      }
    }

    if (state === 'start') {
      const btnW = 300;
      const btnH = 38;
      const startY = height / 2 - 80;
      const gap = 8;

      for (let i = 0; i < LEVELS.length; i++) {
        const lvl = LEVELS[i];
        const unlocked = lvl.id <= unlockedLevel;
        const bx = width / 2 - btnW / 2;
        const by = startY + i * (btnH + gap);
        const best = highScores[lvl.id] || 0;

        this.levelButtons.push({
          id: lvl.id,
          unlocked,
          x: bx,
          y: by,
          width: btnW,
          height: btnH,
        });

        ctx.fillStyle = unlocked
          ? lvl.id === level
            ? 'rgba(59, 130, 246, 0.35)'
            : 'rgba(30, 41, 59, 0.9)'
          : 'rgba(15, 23, 42, 0.65)';
        ctx.strokeStyle = unlocked ? '#475569' : '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, btnW, btnH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = unlocked ? '#f8fafc' : '#64748b';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        const label = unlocked
          ? `${lvl.id}. ${lvl.name}`
          : `🔒 ${lvl.id}. ${lvl.name}`;
        ctx.fillText(label, bx + 12, by + btnH / 2);

        if (unlocked && best > 0) {
          ctx.fillStyle = '#facc15';
          ctx.textAlign = 'right';
          ctx.font = '12px sans-serif';
          ctx.fillText(`Best: ${best}`, bx + btnW - 12, by + btnH / 2);
        }
      }
      ctx.textAlign = 'center';
    }

    // Action button
    const btnW = 180;
    const btnH = 44;
    const btnX = width / 2 - btnW / 2;
    const btnY = state === 'start' ? height / 2 + 165 : height / 2 + 24;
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

  getClickedLevel(x, y) {
    for (const btn of this.levelButtons) {
      if (
        btn.unlocked &&
        x >= btn.x &&
        x <= btn.x + btn.width &&
        y >= btn.y &&
        y <= btn.y + btn.height
      ) {
        return btn.id;
      }
    }
    return null;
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

  drawLevelBanner(ctx, level, name, timer) {
    if (timer <= 0) {
      return;
    }
    const alpha = Math.min(1, timer / 0.6);
    const { width } = ctx.canvas;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 150, 56, 300, 42, 8);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Level ${level}: ${name}`, width / 2, 77);
    ctx.restore();
  }
}
