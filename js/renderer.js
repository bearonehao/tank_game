window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.drawTile = function(ctx, x, y, type) {
  const theme = TankGame.THEMES[TankGame.currentMapData.bgTheme] || TankGame.THEMES.desert;
  if (type === 1) {
    ctx.fillStyle = theme.brick;
    ctx.fillRect(x, y, TankGame.TILE, TankGame.TILE);
    ctx.fillStyle = theme.brickLight;
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++)
        if ((r + c) % 2 === 0)
          ctx.fillRect(x + c * 10 + 1, y + r * 10 + 1, 8, 8);
    ctx.strokeStyle = theme.brickDark;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, TankGame.TILE - 1, TankGame.TILE - 1);
  } else if (type === 2) {
    ctx.fillStyle = theme.steel;
    ctx.fillRect(x, y, TankGame.TILE, TankGame.TILE);
    ctx.fillStyle = theme.steelLight;
    ctx.fillRect(x + 2, y + 2, TankGame.TILE - 4, 6);
    ctx.fillStyle = theme.steelDark;
    ctx.fillRect(x + 2, y + TankGame.TILE - 8, TankGame.TILE - 4, 6);
    ctx.strokeStyle = theme.steelDark;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, TankGame.TILE - 1, TankGame.TILE - 1);
  }
};

TankGame.drawTank = function(ctx, p, idx) {
  if (!p.alive) return;
  if (p.invincible > 0 && Math.floor(p.invincible / 3) % 2 === 0) return;

  const cx = p.x + TankGame.TANK_SIZE/2, cy = p.y + TankGame.TANK_SIZE/2;
  ctx.save();
  ctx.translate(cx, cy);

  const angles = { up: 0, right: Math.PI/2, down: Math.PI, left: -Math.PI/2 };
  ctx.rotate(angles[p.dir]);

  const s = TankGame.TANK_SIZE, hs = s / 2;

  // 履带
  ctx.fillStyle = p.color;
  ctx.fillRect(-hs, -hs, 8, s);
  ctx.fillRect(hs - 8, -hs, 8, s);

  // 履带纹理
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 5; i++) {
    const ty = -hs + 1 + i * 7;
    ctx.fillRect(-hs, ty, 8, 3);
    ctx.fillRect(hs - 8, ty, 8, 3);
  }

  // 车身
  ctx.fillStyle = p.color;
  ctx.fillRect(-hs + 9, -hs + 3, s - 18, s - 6);

  // 高光
  ctx.fillStyle = p.lightColor;
  ctx.fillRect(-hs + 11, -hs + 5, s - 22, s / 2 - 6);

  // 炮塔
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(0, 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.arc(0, 2, 9, -0.4, 0.8);
  ctx.fill();

  // 炮管
  ctx.fillStyle = p.color;
  ctx.fillRect(-3, -hs - 2, 6, hs);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(-3, -hs - 2, 2, hs);

  ctx.restore();
};

TankGame.drawBullets = function(ctx) {
  TankGame.bullets.forEach(b => {
    ctx.fillStyle = '#ff0';
    ctx.fillRect(b.x, b.y, TankGame.BULLET_SIZE, TankGame.BULLET_SIZE);
    ctx.fillStyle = '#fff';
    ctx.fillRect(b.x + 1, b.y + 1, TankGame.BULLET_SIZE - 4, TankGame.BULLET_SIZE - 4);
  });
};

TankGame.drawParticles = function(ctx) {
  TankGame.particles.forEach(p => {
    const alpha = Math.min(1, p.life / 15) * (p.alpha || 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size);
  });
  ctx.globalAlpha = 1;
};

TankGame.drawStartScreen = function(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, TankGame.CANVAS_W, TankGame.CANVAS_H);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText('坦克双人对战', TankGame.CANVAS_W/2, TankGame.CANVAS_H/2 - 60);

  ctx.font = '20px Courier New';
  ctx.fillStyle = '#4af';
  ctx.fillText('玩家1: WASD 移动 / 空格射击', TankGame.CANVAS_W/2, TankGame.CANVAS_H/2 + 10);
  ctx.fillStyle = '#f55';
  ctx.fillText('玩家2: 方向键移动 / Enter 射击', TankGame.CANVAS_W/2, TankGame.CANVAS_H/2 + 45);

  ctx.fillStyle = '#ff0';
  ctx.font = 'bold 22px Courier New';
  const blink = Math.floor(Date.now() / 500) % 2;
  if (blink) ctx.fillText('按任意键开始', TankGame.CANVAS_W/2, TankGame.CANVAS_H/2 + 110);
};

TankGame.drawGameOver = function(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, TankGame.CANVAS_W, TankGame.CANVAS_H);

  const winner = TankGame.scores[0] >= TankGame.WIN_SCORE ? 1 : 2;
  const color = winner === 1 ? '#4af' : '#f55';

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 42px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText('游戏结束', TankGame.CANVAS_W/2, TankGame.CANVAS_H/2 - 50);

  ctx.fillStyle = color;
  ctx.font = 'bold 30px Courier New';
  ctx.fillText('玩家' + winner + ' 获胜!', TankGame.CANVAS_W/2, TankGame.CANVAS_H/2 + 10);

  ctx.fillStyle = '#ff0';
  ctx.font = '20px Courier New';
  const blink = Math.floor(Date.now() / 500) % 2;
  if (blink) ctx.fillText('按 R 重新开始', TankGame.CANVAS_W/2, TankGame.CANVAS_H/2 + 70);
};

TankGame.drawPauseScreen = function(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, TankGame.CANVAS_W, TankGame.CANVAS_H);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText('暂停', TankGame.CANVAS_W/2, TankGame.CANVAS_H/2 - 20);

  ctx.font = '20px Courier New';
  ctx.fillStyle = '#ff0';
  const blink = Math.floor(Date.now() / 500) % 2;
  if (blink) ctx.fillText('按 P 或 Escape 继续', TankGame.CANVAS_W/2, TankGame.CANVAS_H/2 + 30);
};

TankGame.draw = function() {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const theme = TankGame.THEMES[TankGame.currentMapData ? TankGame.currentMapData.bgTheme : 'desert'] || TankGame.THEMES.desert;

  // 屏幕震动偏移
  const shake = TankGame.screenShake.getOffset();
  ctx.save();
  ctx.translate(shake.x, shake.y);

  // 背景
  ctx.fillStyle = theme.bg1;
  ctx.fillRect(0, 0, TankGame.CANVAS_W, TankGame.CANVAS_H);

  // 只在游戏状态绘制游戏内容
  if (TankGame.gameState === 'playing' || TankGame.gameState === 'paused' || TankGame.gameState === 'gameover') {
    // 草地格子
    for (let r = 0; r < TankGame.ROWS; r++)
      for (let c = 0; c < TankGame.COLS; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? theme.bg1 : theme.bg2;
        ctx.fillRect(c * TankGame.TILE, r * TankGame.TILE, TankGame.TILE, TankGame.TILE);
      }

    // 地图
    for (let r = 0; r < TankGame.ROWS; r++)
      for (let c = 0; c < TankGame.COLS; c++)
        if (TankGame.map[r][c] !== 0) TankGame.drawTile(ctx, c * TankGame.TILE, r * TankGame.TILE, TankGame.map[r][c]);

    // 天气
    TankGame.weather.draw(ctx);

    // 道具层
    TankGame.drawPowerups(ctx);
    TankGame.drawMines(ctx);

    TankGame.drawBullets(ctx);
    TankGame.players.forEach((p, i) => {
      TankGame.drawTank(ctx, p, i);
      TankGame.drawTankEffects(ctx, p, i);
    });
    TankGame.drawParticles(ctx);
    TankGame.drawNotifications(ctx);
  }

  // 击杀闪光
  TankGame.killFlash.draw(ctx);

  ctx.restore(); // 恢复屏幕震动

  // UI 层（不受震动影响）
  if (TankGame.gameState === 'modeSelect') TankGame.drawModeSelect(ctx);
  if (TankGame.gameState === 'difficultySelect') TankGame.drawDifficultySelect(ctx);
  if (TankGame.gameState === 'mapSelect') TankGame.drawMapSelect(ctx);
  if (TankGame.gameState === 'gameover') TankGame.drawGameOver(ctx);
  if (TankGame.gameState === 'paused') TankGame.drawPauseScreen(ctx);

  // 活跃效果HUD（游戏中显示）
  if (TankGame.gameState === 'playing' || TankGame.gameState === 'paused') {
    TankGame.drawActiveEffects(ctx);
  }
};
