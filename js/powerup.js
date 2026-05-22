window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

// 道具类型注册表
TankGame.POWERUP_TYPES = {
  star:     { color: '#ff0', duration: 600, label: '星星' },
  bomb:     { color: '#f44', duration: 0,   label: '炸弹' },
  shovel:   { color: '#a85', duration: 480, label: '铁锹' },
  tank:     { color: '#4f4', duration: 0,   label: '坦克' },
  helmet:   { color: '#8cf', duration: 480, label: '头盔' },
  clock:    { color: '#aaf', duration: 360, label: '时钟' },
  apBullet: { color: '#f80', duration: 600, label: '穿甲弹' },
  spread:   { color: '#ff0', duration: 600, label: '散弹' },
  missile:  { color: '#f00', duration: 480, label: '导弹' },
  shield:   { color: '#48f', duration: 0,   label: '护盾' },
  extraLife:{ color: '#0f0', duration: 0,   label: '加分' },
  mine:     { color: '#844', duration: 0,   label: '地雷' },
};

// 道具数据
TankGame.powerupItems = [];
TankGame.mines = [];
TankGame.notifications = [];
TankGame.frameCount = 0;
TankGame.powerupSpawnTimer = 0;
TankGame.shovelOriginalTiles = [];

// 工具函数：检查玩家是否有某效果
TankGame.playerHasEffect = function(idx, type) {
  if (!TankGame.players[idx].activeEffects) return false;
  return TankGame.players[idx].activeEffects.some(function(e) { return e.type === type && e.remaining > 0; });
};

// 工具函数：获取效果剩余帧数
TankGame.getEffectRemaining = function(idx, type) {
  if (!TankGame.players[idx].activeEffects) return 0;
  var eff = TankGame.players[idx].activeEffects.find(function(e) { return e.type === type; });
  return eff ? eff.remaining : 0;
};

// 添加或刷新效果
TankGame.addEffect = function(idx, type, duration) {
  var p = TankGame.players[idx];
  if (!p.activeEffects) p.activeEffects = [];
  var existing = p.activeEffects.find(function(e) { return e.type === type; });
  if (existing) {
    existing.remaining = duration;
  } else {
    p.activeEffects.push({ type: type, remaining: duration });
  }
};

// 查找随机空瓦片（无墙壁、无已有道具）
TankGame._findEmptyTile = function() {
  var emptyTiles = [];
  for (var r = 0; r < TankGame.ROWS; r++) {
    for (var c = 0; c < TankGame.COLS; c++) {
      if (TankGame.map[r][c] !== 0) continue;
      // 排除已有道具的位置
      var occupied = false;
      var cx = c * TankGame.TILE + TankGame.TILE / 2;
      var cy = r * TankGame.TILE + TankGame.TILE / 2;
      for (var i = 0; i < TankGame.powerupItems.length; i++) {
        var item = TankGame.powerupItems[i];
        if (Math.abs(item.x - cx) < TankGame.TILE && Math.abs(item.y - cy) < TankGame.TILE) {
          occupied = true;
          break;
        }
      }
      if (!occupied) emptyTiles.push({ c: c, r: r });
    }
  }
  if (emptyTiles.length === 0) return null;
  return emptyTiles[Math.floor(Math.random() * emptyTiles.length)];
};

// 定时刷新道具
TankGame._spawnPowerup = function() {
  var tile = TankGame._findEmptyTile();
  if (!tile) return;
  var types = Object.keys(TankGame.POWERUP_TYPES);
  var type = types[Math.floor(Math.random() * types.length)];
  TankGame.powerupItems.push({
    x: tile.c * TankGame.TILE + TankGame.TILE / 2,
    y: tile.r * TankGame.TILE + TankGame.TILE / 2,
    type: type,
    spawnFrame: TankGame.frameCount,
  });
  if (TankGame.audio) TankGame.audio.playPowerupCollect();
};

// 击毁砖墙时掉落道具
TankGame.tryDropPowerup = function(tileC, tileR) {
  if (Math.random() >= TankGame.POWERUP_DROP_CHANCE) return;
  var types = Object.keys(TankGame.POWERUP_TYPES);
  var type = types[Math.floor(Math.random() * types.length)];
  TankGame.powerupItems.push({
    x: tileC * TankGame.TILE + TankGame.TILE / 2,
    y: tileR * TankGame.TILE + TankGame.TILE / 2,
    type: type,
    spawnFrame: TankGame.frameCount,
  });
};

// 拾取检测
TankGame.collectPowerups = function(playerIndex) {
  var p = TankGame.players[playerIndex];
  if (!p.alive) return;
  var px = p.x + TankGame.TANK_SIZE / 2;
  var py = p.y + TankGame.TANK_SIZE / 2;
  var dist2 = TankGame.POWERUP_COLLECT_DIST * TankGame.POWERUP_COLLECT_DIST;

  for (var i = TankGame.powerupItems.length - 1; i >= 0; i--) {
    var item = TankGame.powerupItems[i];
    var dx = px - item.x;
    var dy = py - item.y;
    if (dx * dx + dy * dy < dist2) {
      TankGame.applyPowerup(playerIndex, item.type);
      TankGame.spawnParticles(item.x, item.y, TankGame.POWERUP_TYPES[item.type].color, 10, 'spark');
      if (TankGame.audio) TankGame.audio.playPowerupCollect();
      TankGame.notifications.push({
        x: item.x, y: item.y,
        text: TankGame.POWERUP_TYPES[item.type].label,
        color: TankGame.POWERUP_TYPES[item.type].color,
        life: 60,
      });
      TankGame.powerupItems.splice(i, 1);
    }
  }
};

// 应用道具效果
TankGame.applyPowerup = function(playerIndex, type) {
  var p = TankGame.players[playerIndex];
  var dur = TankGame.POWERUP_TYPES[type].duration;

  switch (type) {
    case 'star':
      TankGame.addEffect(playerIndex, 'star', dur);
      break;

    case 'bomb':
      for (var j = 0; j < TankGame.players.length; j++) {
        if (j === playerIndex) continue;
        if (TankGame.players[j].alive) {
          TankGame.killPlayer(j);
          TankGame.scores[playerIndex]++;
        }
      }
      TankGame.updateScoreUI();
      if (TankGame.audio) TankGame.audio.playBomb();
      if (TankGame.screenShake) TankGame.screenShake.start(12, 20);
      if (TankGame.scores[playerIndex] >= TankGame.WIN_SCORE) TankGame.gameState = 'gameover';
      break;

    case 'shovel':
      TankGame._applyShovel(playerIndex, dur);
      break;

    case 'tank':
    case 'extraLife':
      TankGame.scores[playerIndex]++;
      TankGame.updateScoreUI();
      if (TankGame.scores[playerIndex] >= TankGame.WIN_SCORE) TankGame.gameState = 'gameover';
      break;

    case 'helmet':
      p.invincible = dur;
      TankGame.addEffect(playerIndex, 'helmet', dur);
      break;

    case 'clock':
      for (var j = 0; j < TankGame.players.length; j++) {
        if (j === playerIndex) continue;
        TankGame.addEffect(j, 'frozen', TankGame.CLOCK_FREEZE_DURATION);
      }
      if (TankGame.audio) TankGame.audio.playFreeze();
      break;

    case 'apBullet':
      TankGame.addEffect(playerIndex, 'apBullet', dur);
      break;

    case 'spread':
      TankGame.addEffect(playerIndex, 'spread', dur);
      break;

    case 'missile':
      TankGame.addEffect(playerIndex, 'missile', dur);
      break;

    case 'shield':
      p.hasShield = true;
      break;

    case 'mine':
      p.mineCount = TankGame.MINE_MAX_PER_PLAYER;
      break;
  }
};

// 铁锹：基地加固
TankGame._applyShovel = function(playerIndex, duration) {
  var mapData = TankGame.currentMapData;
  var base = mapData.baseTile || { c: 9, r: 13 };
  // 保存原始瓦片并替换为钢墙
  TankGame.shovelOriginalTiles = [];
  var offsets = [
    [-1, -1], [0, -1], [1, -1],
    [-1,  0],          [1,  0],
    [-1,  1], [0,  1], [1,  1],
  ];
  for (var i = 0; i < offsets.length; i++) {
    var nc = base.c + offsets[i][0];
    var nr = base.r + offsets[i][1];
    if (nc >= 0 && nc < TankGame.COLS && nr >= 0 && nr < TankGame.ROWS) {
      TankGame.shovelOriginalTiles.push({ c: nc, r: nr, type: TankGame.map[nr][nc] });
      if (TankGame.map[nr][nc] === 1) TankGame.map[nr][nc] = 2;
    }
  }
  TankGame.addEffect(playerIndex, 'shovel', duration);
};

// 恢复铁锹效果
TankGame._restoreShovel = function() {
  for (var i = 0; i < TankGame.shovelOriginalTiles.length; i++) {
    var t = TankGame.shovelOriginalTiles[i];
    if (t.c >= 0 && t.c < TankGame.COLS && t.r >= 0 && t.r < TankGame.ROWS) {
      TankGame.map[t.r][t.c] = t.type;
    }
  }
  TankGame.shovelOriginalTiles = [];
};

// 放置地雷
TankGame.placeMine = function(playerIndex) {
  var p = TankGame.players[playerIndex];
  if (p.mineCount <= 0 || !p.alive) return false;

  // 吸附到瓦片中心
  var tc = Math.floor((p.x + TankGame.TANK_SIZE / 2) / TankGame.TILE);
  var tr = Math.floor((p.y + TankGame.TANK_SIZE / 2) / TankGame.TILE);
  var mx = tc * TankGame.TILE + TankGame.TILE / 2;
  var my = tr * TankGame.TILE + TankGame.TILE / 2;

  // 检查该位置是否已有地雷
  for (var i = 0; i < TankGame.mines.length; i++) {
    var m = TankGame.mines[i];
    if (Math.abs(m.x - mx) < TankGame.TILE && Math.abs(m.y - my) < TankGame.TILE) return false;
  }

  TankGame.mines.push({
    x: mx, y: my,
    owner: playerIndex,
    armedFrame: TankGame.frameCount + TankGame.MINE_ARM_TIME,
    armed: false,
  });
  p.mineCount--;
  if (TankGame.audio) TankGame.audio.playMinePlace();
  return true;
};

// 地雷爆炸
TankGame.explodeMine = function(mineIndex, creditTo) {
  var mine = TankGame.mines[mineIndex];
  var radius = TankGame.MINE_EXPLODE_RADIUS;
  var radius2 = radius * radius;
  var tileRadius = Math.ceil(radius / TankGame.TILE);

  // 摧毁范围内砖墙
  var mc = Math.floor(mine.x / TankGame.TILE);
  var mr = Math.floor(mine.y / TankGame.TILE);
  for (var dr = -tileRadius; dr <= tileRadius; dr++) {
    for (var dc = -tileRadius; dc <= tileRadius; dc++) {
      var nc = mc + dc;
      var nr = mr + dr;
      if (nc >= 0 && nc < TankGame.COLS && nr >= 0 && nr < TankGame.ROWS) {
        if (TankGame.map[nr][nc] === 1) {
          var tdx = (nc * TankGame.TILE + TankGame.TILE / 2) - mine.x;
          var tdy = (nr * TankGame.TILE + TankGame.TILE / 2) - mine.y;
          if (tdx * tdx + tdy * tdy < radius2) {
            TankGame.map[nr][nc] = 0;
            TankGame.spawnParticles(nc * TankGame.TILE + TankGame.TILE / 2, nr * TankGame.TILE + TankGame.TILE / 2, '#a85', 4, 'debris');
          }
        }
      }
    }
  }

  // 伤害范围内敌人
  for (var j = 0; j < TankGame.players.length; j++) {
    if (j === mine.owner) continue;
    var p = TankGame.players[j];
    if (!p.alive) continue;
    var dx = (p.x + TankGame.TANK_SIZE / 2) - mine.x;
    var dy = (p.y + TankGame.TANK_SIZE / 2) - mine.y;
    if (dx * dx + dy * dy < radius2) {
      if (!p.hasShield && p.invincible <= 0) {
        TankGame.killPlayer(j);
        TankGame.scores[creditTo]++;
        TankGame.updateScoreUI();
        if (TankGame.scores[creditTo] >= TankGame.WIN_SCORE) TankGame.gameState = 'gameover';
      }
    }
  }

  // 视觉效果
  TankGame.spawnParticles(mine.x, mine.y, '#f80', 20, 'debris');
  TankGame.spawnParticles(mine.x, mine.y, '#ff0', 10, 'spark');
  TankGame.spawnParticles(mine.x, mine.y, '#888', 8, 'smoke');
  if (TankGame.audio) TankGame.audio.playMineExplode();
  if (TankGame.screenShake) TankGame.screenShake.start(10, 15);

  TankGame.mines.splice(mineIndex, 1);
};

// 地雷触发检测
TankGame.checkMines = function() {
  for (var i = TankGame.mines.length - 1; i >= 0; i--) {
    var mine = TankGame.mines[i];
    if (!mine.armed) continue;
    for (var j = 0; j < TankGame.players.length; j++) {
      if (j === mine.owner) continue;
      var p = TankGame.players[j];
      if (!p.alive) continue;
      var dx = (p.x + TankGame.TANK_SIZE / 2) - mine.x;
      var dy = (p.y + TankGame.TANK_SIZE / 2) - mine.y;
      if (dx * dx + dy * dy < TankGame.POWERUP_COLLECT_DIST * TankGame.POWERUP_COLLECT_DIST) {
        TankGame.explodeMine(i, mine.owner);
        break;
      }
    }
  }
};

// 更新道具系统（每帧调用）
TankGame.updatePowerups = function() {
  // 1. 定时刷新
  TankGame.powerupSpawnTimer--;
  if (TankGame.powerupSpawnTimer <= 0) {
    TankGame.powerupSpawnTimer = TankGame.POWERUP_SPAWN_INTERVAL;
    TankGame._spawnPowerup();
  }

  // 2. 过期道具移除
  for (var i = TankGame.powerupItems.length - 1; i >= 0; i--) {
    var age = TankGame.frameCount - TankGame.powerupItems[i].spawnFrame;
    if (age >= TankGame.POWERUP_EXPIRE) {
      TankGame.powerupItems.splice(i, 1);
    }
  }

  // 3. 效果计时
  for (var pi = 0; pi < TankGame.players.length; pi++) {
    var p = TankGame.players[pi];
    if (!p.activeEffects) continue;
    for (var i = p.activeEffects.length - 1; i >= 0; i--) {
      p.activeEffects[i].remaining--;
      if (p.activeEffects[i].remaining <= 0) {
        if (p.activeEffects[i].type === 'shovel') TankGame._restoreShovel();
        p.activeEffects.splice(i, 1);
      }
    }
  }

  // 4. 地雷激活
  for (var i = 0; i < TankGame.mines.length; i++) {
    if (!TankGame.mines[i].armed && TankGame.frameCount >= TankGame.mines[i].armedFrame) {
      TankGame.mines[i].armed = true;
    }
  }

  // 5. 浮动通知更新
  for (var i = TankGame.notifications.length - 1; i >= 0; i--) {
    TankGame.notifications[i].life--;
    TankGame.notifications[i].y -= 0.5;
    if (TankGame.notifications[i].life <= 0) TankGame.notifications.splice(i, 1);
  }
};

// ==================== 渲染函数 ====================

// 绘制道具图标
TankGame._drawPowerupIcon = function(ctx, type, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  var hs = size / 2;

  switch (type) {
    case 'star':
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      for (var i = 0; i < 5; i++) {
        var angle = (i * 4 * Math.PI / 5) - Math.PI / 2;
        var px = Math.cos(angle) * hs * 0.8;
        var py = Math.sin(angle) * hs * 0.8;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;

    case 'bomb':
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 2, hs * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -hs * 0.3);
      ctx.lineTo(hs * 0.3, -hs * 0.7);
      ctx.stroke();
      break;

    case 'shovel':
      ctx.fillStyle = '#fff';
      ctx.fillRect(-2, -hs * 0.6, 4, hs * 0.8);
      ctx.fillRect(-hs * 0.4, hs * 0.1, hs * 0.8, hs * 0.3);
      break;

    case 'tank':
      ctx.fillStyle = '#fff';
      ctx.fillRect(-hs * 0.4, -hs * 0.5, hs * 0.8, hs);
      ctx.fillRect(-hs * 0.15, -hs * 0.7, hs * 0.3, hs * 0.3);
      break;

    case 'helmet':
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, hs * 0.6, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(-hs * 0.6, 0, hs * 1.2, hs * 0.2);
      break;

    case 'clock':
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, hs * 0.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -hs * 0.4);
      ctx.moveTo(0, 0);
      ctx.lineTo(hs * 0.3, 0);
      ctx.stroke();
      break;

    case 'apBullet':
      ctx.fillStyle = '#fff';
      ctx.fillRect(-2, -hs * 0.7, 4, hs * 1.4);
      ctx.beginPath();
      ctx.moveTo(-3, -hs * 0.7);
      ctx.lineTo(0, -hs * 0.9);
      ctx.lineTo(3, -hs * 0.7);
      ctx.fill();
      break;

    case 'spread':
      ctx.fillStyle = '#fff';
      ctx.fillRect(-hs * 0.5, -1, 3, 3);
      ctx.fillRect(-1, -1, 3, 3);
      ctx.fillRect(hs * 0.3, -1, 3, 3);
      break;

    case 'missile':
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(0, -hs * 0.7);
      ctx.lineTo(-hs * 0.4, hs * 0.3);
      ctx.lineTo(hs * 0.4, hs * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f80';
      ctx.fillRect(-2, hs * 0.3, 4, hs * 0.3);
      break;

    case 'shield':
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        var a = (i * Math.PI / 3) - Math.PI / 6;
        var px = Math.cos(a) * hs * 0.6;
        var py = Math.sin(a) * hs * 0.6;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      break;

    case 'extraLife':
      ctx.fillStyle = '#fff';
      ctx.font = 'bold ' + Math.floor(size * 0.7) + 'px Courier New';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', 0, 1);
      break;

    case 'mine':
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, hs * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f00';
      ctx.beginPath();
      ctx.arc(0, 0, hs * 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
  }
  ctx.restore();
};

// 绘制地图上的道具
TankGame.drawPowerups = function(ctx) {
  for (var i = 0; i < TankGame.powerupItems.length; i++) {
    var item = TankGame.powerupItems[i];
    var age = TankGame.frameCount - item.spawnFrame;
    var remaining = TankGame.POWERUP_EXPIRE - age;

    // 闪烁逻辑
    if (remaining < TankGame.POWERUP_BLINK_AT && Math.floor(TankGame.frameCount / 8) % 2 === 0) continue;

    var info = TankGame.POWERUP_TYPES[item.type];
    var alpha = 0.6 + 0.4 * Math.sin(TankGame.frameCount * 0.1);

    // 背景光圈
    ctx.globalAlpha = alpha * 0.4;
    ctx.fillStyle = info.color;
    ctx.beginPath();
    ctx.arc(item.x, item.y, TankGame.POWERUP_SIZE / 2 + 4, 0, Math.PI * 2);
    ctx.fill();

    // 背景方块
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(item.x - TankGame.POWERUP_SIZE / 2, item.y - TankGame.POWERUP_SIZE / 2, TankGame.POWERUP_SIZE, TankGame.POWERUP_SIZE);
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(item.x - TankGame.POWERUP_SIZE / 2, item.y - TankGame.POWERUP_SIZE / 2, TankGame.POWERUP_SIZE, TankGame.POWERUP_SIZE);

    // 图标
    ctx.globalAlpha = 1;
    TankGame._drawPowerupIcon(ctx, item.type, item.x, item.y, TankGame.POWERUP_SIZE * 0.7);
  }
  ctx.globalAlpha = 1;
};

// 绘制地雷
TankGame.drawMines = function(ctx) {
  for (var i = 0; i < TankGame.mines.length; i++) {
    var mine = TankGame.mines[i];

    // 放置者始终能看到自己的地雷
    // 敌方地雷仅在80像素内可见
    var visible = false;
    var isOwnerNear = false;

    for (var j = 0; j < TankGame.players.length; j++) {
      var p = TankGame.players[j];
      if (!p.alive) continue;
      var dx = (p.x + TankGame.TANK_SIZE / 2) - mine.x;
      var dy = (p.y + TankGame.TANK_SIZE / 2) - mine.y;
      var dist = Math.sqrt(dx * dx + dy * dy);

      if (j === mine.owner) {
        isOwnerNear = true;
        visible = true;
      } else if (dist < 80) {
        visible = true;
      }
    }

    if (!visible) continue;

    if (!mine.armed) {
      // 未激活：放置者看到虚线轮廓
      if (isOwnerNear) {
        ctx.strokeStyle = 'rgba(255,255,0,0.4)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(mine.x, mine.y, 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else {
      // 已激活：微弱红点脉冲
      var pulseAlpha = 0.3 + 0.3 * Math.sin(TankGame.frameCount * 0.15);
      ctx.fillStyle = 'rgba(255,50,50,' + pulseAlpha + ')';
      ctx.beginPath();
      ctx.arc(mine.x, mine.y, 4, 0, Math.PI * 2);
      ctx.fill();
      // 放置者看到更明显的标记
      if (isOwnerNear) {
        ctx.strokeStyle = 'rgba(255,100,100,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mine.x, mine.y, 8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
};

// 绘制坦克上的效果指示器
TankGame.drawTankEffects = function(ctx, p, idx) {
  if (!p.alive) return;
  var cx = p.x + TankGame.TANK_SIZE / 2;
  var cy = p.y + TankGame.TANK_SIZE / 2;

  // 星星效果
  if (TankGame.playerHasEffect(idx, 'star')) {
    ctx.fillStyle = '#ff0';
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(TankGame.frameCount * 0.2);
    ctx.font = '10px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('★', cx, p.y - 2);
    ctx.globalAlpha = 1;
  }

  // 穿甲弹效果 - 炮管橙色闪光
  if (TankGame.playerHasEffect(idx, 'apBullet')) {
    var dirOffsets = { up: [0, -TankGame.TANK_SIZE / 2 - 4], down: [0, TankGame.TANK_SIZE / 2 + 4], left: [-TankGame.TANK_SIZE / 2 - 4, 0], right: [TankGame.TANK_SIZE / 2 + 4, 0] };
    var off = dirOffsets[p.dir];
    ctx.fillStyle = '#f80';
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(TankGame.frameCount * 0.3);
    ctx.beginPath();
    ctx.arc(cx + off[0], cy + off[1], 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 散弹效果
  if (TankGame.playerHasEffect(idx, 'spread')) {
    ctx.fillStyle = '#ff0';
    ctx.globalAlpha = 0.6;
    ctx.font = '8px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('...', cx, p.y - 2);
    ctx.globalAlpha = 1;
  }

  // 导弹效果
  if (TankGame.playerHasEffect(idx, 'missile')) {
    var dirOffsets = { up: [0, -TankGame.TANK_SIZE / 2 - 4], down: [0, TankGame.TANK_SIZE / 2 + 4], left: [-TankGame.TANK_SIZE / 2 - 4, 0], right: [TankGame.TANK_SIZE / 2 + 4, 0] };
    var off = dirOffsets[p.dir];
    ctx.fillStyle = '#f00';
    ctx.beginPath();
    ctx.moveTo(cx + off[0], cy + off[1] - 4);
    ctx.lineTo(cx + off[0] - 3, cy + off[1] + 2);
    ctx.lineTo(cx + off[0] + 3, cy + off[1] + 2);
    ctx.closePath();
    ctx.fill();
  }

  // 护盾效果
  if (p.hasShield) {
    ctx.strokeStyle = '#48f';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.4 + 0.3 * Math.sin(TankGame.frameCount * 0.1);
    ctx.beginPath();
    ctx.arc(cx, cy, TankGame.TANK_SIZE / 2 + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 冻结效果
  if (TankGame.playerHasEffect(idx, 'frozen')) {
    ctx.fillStyle = 'rgba(100,180,255,0.3)';
    ctx.fillRect(p.x, p.y, TankGame.TANK_SIZE, TankGame.TANK_SIZE);
  }

  // 头盔效果（无敌光环）
  if (TankGame.playerHasEffect(idx, 'helmet')) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.3 + 0.3 * Math.sin(TankGame.frameCount * 0.15);
    ctx.beginPath();
    ctx.arc(cx, cy, TankGame.TANK_SIZE / 2 + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
};

// 绘制活跃效果HUD
TankGame.drawActiveEffects = function(ctx) {
  for (var pi = 0; pi < 2; pi++) {
    var p = TankGame.players[pi];
    var baseX = pi === 0 ? 10 : TankGame.CANVAS_W - 170;
    var baseY = TankGame.CANVAS_H - 35;
    var x = baseX;

    // 绘制持续效果
    if (p.activeEffects) {
      for (var i = 0; i < p.activeEffects.length; i++) {
        var eff = p.activeEffects[i];
        var info = TankGame.POWERUP_TYPES[eff.type];
        if (!info) continue;
        var maxDur = info.duration || 1;
        var ratio = eff.remaining / maxDur;

        // 小色块
        ctx.fillStyle = info.color;
        ctx.globalAlpha = 0.7;
        ctx.fillRect(x, baseY, 12, 12);

        // 进度条
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(x, baseY + 13, 12, 3);
        ctx.fillStyle = info.color;
        ctx.fillRect(x, baseY + 13, 12 * ratio, 3);

        // 标签
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff';
        ctx.font = '7px Courier New';
        ctx.textAlign = 'center';
        ctx.fillText(info.label.substring(0, 2), x + 6, baseY + 10);

        x += 16;
      }
    }

    // 护盾指示
    if (p.hasShield) {
      ctx.fillStyle = '#48f';
      ctx.globalAlpha = 0.7;
      ctx.fillRect(x, baseY, 12, 12);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff';
      ctx.font = '7px Courier New';
      ctx.textAlign = 'center';
      ctx.fillText('盾', x + 6, baseY + 10);
      x += 16;
    }

    // 地雷数量
    if (p.mineCount > 0) {
      ctx.fillStyle = '#844';
      ctx.globalAlpha = 0.7;
      ctx.fillRect(x, baseY, 12, 12);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff';
      ctx.font = '8px Courier New';
      ctx.textAlign = 'center';
      ctx.fillText('' + p.mineCount, x + 6, baseY + 10);
    }
    ctx.globalAlpha = 1;
  }
};

// 绘制浮动通知
TankGame.drawNotifications = function(ctx) {
  for (var i = 0; i < TankGame.notifications.length; i++) {
    var n = TankGame.notifications[i];
    var alpha = Math.min(1, n.life / 20);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = n.color;
    ctx.font = 'bold 14px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
};
