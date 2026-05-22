window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.players = [
  { x:0, y:0, dir:'right', color:'#4af', lightColor:'#8cf', cooldown:0, alive:true, respawnTimer:0, invincible:0, isAI:false, activeEffects:[], hasShield:false, mineCount:0 },
  { x:0, y:0, dir:'left',  color:'#f55', lightColor:'#f99', cooldown:0, alive:true, respawnTimer:0, invincible:0, isAI:false, activeEffects:[], hasShield:false, mineCount:0 },
];

TankGame.moveTank = function(p, idx) {
  // 冻结效果：不能移动
  if (TankGame.playerHasEffect && TankGame.playerHasEffect(idx, 'frozen')) return false;

  let speed = TankGame.TANK_SPEED;
  if (TankGame.playerHasEffect && TankGame.playerHasEffect(idx, 'star')) speed *= TankGame.STAR_SPEED_MULT;

  let dx = 0, dy = 0;
  if (p.dir === 'up')    dy = -speed;
  if (p.dir === 'down')  dy =  speed;
  if (p.dir === 'left')  dx = -speed;
  if (p.dir === 'right') dx =  speed;

  const nx = p.x + dx, ny = p.y + dy;
  if (nx >= 0 && nx + TankGame.TANK_SIZE <= TankGame.CANVAS_W &&
      ny >= 0 && ny + TankGame.TANK_SIZE <= TankGame.CANVAS_H &&
      TankGame.canMove(nx, ny, TankGame.TANK_SIZE, TankGame.TANK_SIZE) &&
      !TankGame.tanksOverlap(nx, ny, idx)) {
    p.x = nx;
    p.y = ny;
    return true; // 移动成功
  }
  return false; // 移动失败
};

TankGame.killPlayer = function(idx) {
  const p = TankGame.players[idx];
  // 护盾抵挡一次伤害
  if (p.hasShield) {
    p.hasShield = false;
    TankGame.spawnParticles(p.x + TankGame.TANK_SIZE/2, p.y + TankGame.TANK_SIZE/2, '#48f', 12, 'spark');
    if (TankGame.audio) TankGame.audio.playShieldBreak();
    return;
  }
  p.alive = false;
  p.respawnTimer = TankGame.RESPAWN_TIME;
  TankGame.spawnParticles(p.x + TankGame.TANK_SIZE/2, p.y + TankGame.TANK_SIZE/2, p.color, 20, 'debris');
  // 触发屏幕震动和闪光
  if (TankGame.screenShake) TankGame.screenShake.start(8, 15);
  if (TankGame.killFlash) TankGame.killFlash.trigger();
  if (TankGame.audio) TankGame.audio.playKill();
};

TankGame.respawnPlayer = function(idx) {
  const p = TankGame.players[idx];

  // 收集所有空地
  const emptyTiles = [];
  for (let r = 0; r < TankGame.ROWS; r++) {
    for (let c = 0; c < TankGame.COLS; c++) {
      if (TankGame.map[r][c] === 0) {
        emptyTiles.push({ x: c * TankGame.TILE + 3, y: r * TankGame.TILE + 3 });
      }
    }
  }

  // 随机选择一个不与其他坦克重叠的空地
  let spawnX, spawnY;
  let attempts = 0;
  do {
    const tile = emptyTiles[Math.floor(Math.random() * emptyTiles.length)];
    spawnX = tile.x;
    spawnY = tile.y;
    attempts++;
  } while (attempts < 50 && TankGame.tanksOverlap(spawnX, spawnY, idx));

  p.x = spawnX;
  p.y = spawnY;
  p.dir = ['up', 'down', 'left', 'right'][Math.floor(Math.random() * 4)];
  p.alive = true;
  p.invincible = TankGame.INVINCIBLE_TIME;
  p.cooldown = 0;
  p.activeEffects = [];
  p.hasShield = false;
  p.mineCount = 0;
};
