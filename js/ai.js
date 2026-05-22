window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.AIController = class {
  constructor(difficulty) {
    this.difficulty = difficulty; // 'easy', 'normal', 'hard'
    this.path = [];
    this.pathTimer = 0;
    this.reactionTimer = 0;
    this.dirChangeTimer = 0;
    this.lastDecision = { dir: null, shoot: false };

    const params = {
      easy:   { reactionDelay: 30, accuracy: 15, dodgeRange: 2, pathInterval: 90, shootChance: 0.4 },
      normal: { reactionDelay: 15, accuracy: 5,  dodgeRange: 3, pathInterval: 60, shootChance: 0.6 },
      hard:   { reactionDelay: 5,  accuracy: 0,  dodgeRange: 5, pathInterval: 30, shootChance: 0.8 },
    };
    this.params = params[difficulty] || params.normal;
  }

  update(playerIndex, players, map, bullets, powerupItems, mines) {
    const me = players[playerIndex];
    const enemy = players[1 - playerIndex];
    if (!me.alive) return { dir: me.dir, shoot: false };

    // 冻结效果：不能行动
    if (TankGame.playerHasEffect && TankGame.playerHasEffect(playerIndex, 'frozen')) {
      return { dir: me.dir, shoot: false };
    }

    this.reactionTimer--;
    if (this.reactionTimer > 0) return this.lastDecision;

    let decision = { dir: me.dir, shoot: false };

    // 1. 威胁躲避（子弹 + 地雷）
    const dodge = this._checkThreat(me, bullets, map, mines);
    if (dodge) {
      decision.dir = dodge;
      this.reactionTimer = Math.floor(this.params.reactionDelay / 2);
      this.lastDecision = decision;
      return decision;
    }

    // 1.5 道具寻路（简单AI不寻路）
    if (this.difficulty !== 'easy' && powerupItems) {
      const nearbyPowerup = this._findNearbyPowerup(me, powerupItems, mines);
      if (nearbyPowerup) {
        const meC = Math.floor((me.x + TankGame.TANK_SIZE/2) / TankGame.TILE);
        const meR = Math.floor((me.y + TankGame.TANK_SIZE/2) / TankGame.TILE);
        const puC = Math.floor(nearbyPowerup.x / TankGame.TILE);
        const puR = Math.floor(nearbyPowerup.y / TankGame.TILE);
        decision.dir = this._dirFromDelta(puC - meC, puR - meR);
        this.reactionTimer = Math.floor(this.params.reactionDelay * 1.5);
        this.lastDecision = decision;
        return decision;
      }
    }

    // 2. 视线瞄准
    if (enemy.alive) {
      const los = this._lineOfSight(me, enemy, map);
      if (los.clear) {
        decision.dir = los.dir;
        if (Math.random() < this.params.shootChance) {
          decision.shoot = true;
        }
        this.reactionTimer = this.params.reactionDelay;
        this.lastDecision = decision;
        return decision;
      }
    }

    // 3. 导航
    this.pathTimer--;
    if (this.pathTimer <= 0 && enemy.alive) {
      this.path = this._findPath(me, enemy, map);
      this.pathTimer = this.params.pathInterval;
    }

    if (this.path.length > 0) {
      const next = this.path[0];
      const meC = Math.floor((me.x + TankGame.TANK_SIZE/2) / TankGame.TILE);
      const meR = Math.floor((me.y + TankGame.TANK_SIZE/2) / TankGame.TILE);
      if (meC === next.c && meR === next.r) {
        this.path.shift();
        if (this.path.length > 0) {
          decision.dir = this._dirFromDelta(this.path[0].c - meC, this.path[0].r - meR);
        }
      } else {
        decision.dir = this._dirFromDelta(next.c - meC, next.r - meR);
      }
    }

    // 4. 破墙
    if (this._isBrickAhead(me, map)) {
      decision.shoot = true;
    }

    this.reactionTimer = this.params.reactionDelay;
    this.lastDecision = decision;
    return decision;
  }

  _checkThreat(me, bullets, map, mines) {
    const range = this.params.dodgeRange * TankGame.TILE;
    const playerIdx = TankGame.players.indexOf(me);

    // 检查敌方地雷威胁
    if (mines) {
      for (var mi = 0; mi < mines.length; mi++) {
        var mine = mines[mi];
        if (!mine.armed || mine.owner === playerIdx) continue;
        var mdx = mine.x - (me.x + TankGame.TANK_SIZE/2);
        var mdy = mine.y - (me.y + TankGame.TANK_SIZE/2);
        var mdist = Math.sqrt(mdx*mdx + mdy*mdy);
        if (mdist < 2 * TankGame.TILE) {
          // 远离地雷
          if (Math.abs(mdx) > Math.abs(mdy)) {
            return mdx > 0 ? 'left' : 'right';
          } else {
            return mdy > 0 ? 'up' : 'down';
          }
        }
      }
    }

    for (const b of bullets) {
      if (b.owner === playerIdx) continue;
      const dx = b.x - me.x, dy = b.y - me.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist > range) continue;
      // 检查子弹是否朝向我们
      const bdirs = { up:[0,-1], down:[0,1], left:[-1,0], right:[1,0] };
      const [bdx, bdy] = bdirs[b.dir];
      const toMeX = me.x - b.x, toMeY = me.y - b.y;
      if (bdx * toMeX + bdy * toMeY > 0) {
        // 垂直闪避
        if (b.dir === 'up' || b.dir === 'down') {
          return dx > 0 ? 'right' : 'left';
        } else {
          return dy > 0 ? 'down' : 'up';
        }
      }
    }
    return null;
  }

  _findNearbyPowerup(me, powerupItems, mines) {
    if (!powerupItems || powerupItems.length === 0) return null;
    const meCx = me.x + TankGame.TANK_SIZE/2;
    const meCy = me.y + TankGame.TANK_SIZE/2;
    const seekRange = 5 * TankGame.TILE;
    const playerIdx = TankGame.players.indexOf(me);
    // 高价值道具
    var highValue = ['bomb', 'star', 'helmet', 'apBullet', 'shield'];

    var best = null, bestDist = Infinity;
    for (var i = 0; i < powerupItems.length; i++) {
      var item = powerupItems[i];
      var dx = item.x - meCx;
      var dy = item.y - meCy;
      var dist = Math.sqrt(dx*dx + dy*dy);
      if (dist > seekRange) continue;

      // 困难AI只追高价值道具
      if (this.difficulty === 'hard' && highValue.indexOf(item.type) === -1) continue;

      // 回避地雷附近的道具
      if (mines) {
        var nearMine = false;
        for (var mi = 0; mi < mines.length; mi++) {
          if (!mines[mi].armed || mines[mi].owner === playerIdx) continue;
          var mmdx = item.x - mines[mi].x;
          var mmdy = item.y - mines[mi].y;
          if (Math.sqrt(mmdx*mmdx + mmdy*mmdy) < 2 * TankGame.TILE) {
            nearMine = true;
            break;
          }
        }
        if (nearMine) continue;
      }

      if (dist < bestDist) {
        bestDist = dist;
        best = item;
      }
    }
    return best;
  }

  _lineOfSight(me, enemy, map) {
    const meC = Math.floor((me.x + TankGame.TANK_SIZE/2) / TankGame.TILE);
    const meR = Math.floor((me.y + TankGame.TANK_SIZE/2) / TankGame.TILE);
    const enC = Math.floor((enemy.x + TankGame.TANK_SIZE/2) / TankGame.TILE);
    const enR = Math.floor((enemy.y + TankGame.TANK_SIZE/2) / TankGame.TILE);

    // 简单射线检测：检查同行或同列
    let dir = null;
    if (meR === enR) {
      dir = enC > meC ? 'right' : 'left';
      const step = enC > meC ? 1 : -1;
      for (let c = meC + step; c !== enC; c += step) {
        if (TankGame.isSolid(c, meR)) return { clear: false, dir };
      }
      return { clear: true, dir };
    }
    if (meC === enC) {
      dir = enR > meR ? 'down' : 'up';
      const step = enR > meR ? 1 : -1;
      for (let r = meR + step; r !== enR; r += step) {
        if (TankGame.isSolid(meC, r)) return { clear: false, dir };
      }
      return { clear: true, dir };
    }
    return { clear: false, dir: me.dir };
  }

  _findPath(me, enemy, map) {
    const startC = Math.floor((me.x + TankGame.TANK_SIZE/2) / TankGame.TILE);
    const startR = Math.floor((me.y + TankGame.TANK_SIZE/2) / TankGame.TILE);
    const endC = Math.floor((enemy.x + TankGame.TANK_SIZE/2) / TankGame.TILE);
    const endR = Math.floor((enemy.y + TankGame.TANK_SIZE/2) / TankGame.TILE);

    if (startC === endC && startR === endR) return [];

    const visited = new Set();
    const queue = [{ c: startC, r: startR, path: [] }];
    visited.add(`${startC},${startR}`);

    const dirs = [[0,-1],[0,1],[-1,0],[1,0]];

    while (queue.length > 0) {
      const curr = queue.shift();
      for (const [dc, dr] of dirs) {
        const nc = curr.c + dc, nr = curr.r + dr;
        const key = `${nc},${nr}`;
        if (nc < 0 || nc >= TankGame.COLS || nr < 0 || nr >= TankGame.ROWS) continue;
        if (visited.has(key)) continue;
        if (TankGame.map[nr][nc] !== 0) continue;
        visited.add(key);
        const newPath = [...curr.path, { c: nc, r: nr }];
        if (nc === endC && nr === endR) return newPath;
        queue.push({ c: nc, r: nr, path: newPath });
      }
    }
    return [];
  }

  _dirFromDelta(dc, dr) {
    if (dc === 1) return 'right';
    if (dc === -1) return 'left';
    if (dr === 1) return 'down';
    if (dr === -1) return 'up';
    return 'up';
  }

  _isBrickAhead(me, map) {
    const offsets = { up:[0,-1], down:[0,1], left:[-1,0], right:[1,0] };
    const [dc, dr] = offsets[me.dir];
    const c = Math.floor((me.x + TankGame.TANK_SIZE/2) / TankGame.TILE) + dc;
    const r = Math.floor((me.y + TankGame.TANK_SIZE/2) / TankGame.TILE) + dr;
    return c >= 0 && c < TankGame.COLS && r >= 0 && r < TankGame.ROWS && TankGame.map[r][c] === 1;
  }
};
