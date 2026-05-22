window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.getTile = function(px, py) {
  const c = Math.floor(px / TankGame.TILE), r = Math.floor(py / TankGame.TILE);
  if (c < 0 || c >= TankGame.COLS || r < 0 || r >= TankGame.ROWS) return 2;
  return TankGame.map[r][c];
};

TankGame.isSolid = function(c, r) {
  if (c < 0 || c >= TankGame.COLS || r < 0 || r >= TankGame.ROWS) return true;
  return TankGame.map[r][c] !== 0;
};

TankGame.canMove = function(x, y, w, h) {
  const c1 = Math.floor(x / TankGame.TILE), r1 = Math.floor(y / TankGame.TILE);
  const c2 = Math.floor((x + w - 1) / TankGame.TILE), r2 = Math.floor((y + h - 1) / TankGame.TILE);
  for (let r = r1; r <= r2; r++)
    for (let c = c1; c <= c2; c++)
      if (TankGame.isSolid(c, r)) return false;
  return true;
};

TankGame.rectsOverlap = function(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
};

TankGame.tanksOverlap = function(x, y, idx) {
  for (let i = 0; i < 2; i++) {
    if (i === idx || !TankGame.players[i].alive) continue;
    const other = TankGame.players[i];
    // 如果新位置与其他坦克重叠
    if (TankGame.rectsOverlap(x, y, TankGame.TANK_SIZE, TankGame.TANK_SIZE,
                        other.x, other.y, TankGame.TANK_SIZE, TankGame.TANK_SIZE)) {
      // 如果当前位置已经重叠（卡住了），允许移动以分开
      const self = TankGame.players[idx];
      if (TankGame.rectsOverlap(self.x, self.y, TankGame.TANK_SIZE, TankGame.TANK_SIZE,
                          other.x, other.y, TankGame.TANK_SIZE, TankGame.TANK_SIZE)) {
        continue; // 已经重叠，允许移动
      }
      return true; // 新位置会碰撞，阻止
    }
  }
  return false;
};
