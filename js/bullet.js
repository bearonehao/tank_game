window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.bullets = [];

TankGame.shoot = function(p, idx) {
  if (p.cooldown > 0) return;
  const cx = p.x + TankGame.TANK_SIZE/2, cy = p.y + TankGame.TANK_SIZE/2;
  const offsets = { up:[0,-TankGame.TANK_SIZE/2], down:[0,TankGame.TANK_SIZE/2], left:[-TankGame.TANK_SIZE/2,0], right:[TankGame.TANK_SIZE/2,0] };
  const [ox, oy] = offsets[p.dir];

  // 主子弹
  var mainBullet = {
    x: cx + ox - TankGame.BULLET_SIZE/2,
    y: cy + oy - TankGame.BULLET_SIZE/2,
    dir: p.dir,
    owner: idx,
  };
  // 导弹效果
  if (TankGame.playerHasEffect && TankGame.playerHasEffect(idx, 'missile')) {
    mainBullet.homing = true;
  }
  TankGame.bullets.push(mainBullet);

  // 散弹效果：额外2颗子弹，垂直偏移
  if (TankGame.playerHasEffect && TankGame.playerHasEffect(idx, 'spread')) {
    var perpOffsets;
    if (p.dir === 'up' || p.dir === 'down') {
      perpOffsets = [[-8, 0], [8, 0]];
    } else {
      perpOffsets = [[0, -8], [0, 8]];
    }
    for (var si = 0; si < perpOffsets.length; si++) {
      var sb = {
        x: cx + ox - TankGame.BULLET_SIZE/2 + perpOffsets[si][0],
        y: cy + oy - TankGame.BULLET_SIZE/2 + perpOffsets[si][1],
        dir: p.dir,
        owner: idx,
      };
      if (TankGame.playerHasEffect(idx, 'missile')) sb.homing = true;
      TankGame.bullets.push(sb);
    }
  }

  p.cooldown = TankGame.SHOOT_COOLDOWN;
  // 枪口闪光粒子
  const muzzleX = cx + ox, muzzleY = cy + oy;
  TankGame.spawnParticles(muzzleX, muzzleY, '#ff8', 5, 'spark');
  if (TankGame.audio) TankGame.audio.playShoot();
};

TankGame.updateBullets = function() {
  for (let i = TankGame.bullets.length - 1; i >= 0; i--) {
    const b = TankGame.bullets[i];

    // 导弹追踪：调整方向朝向最近敌人
    if (b.homing) {
      var bestDist = Infinity, bestDir = b.dir;
      for (let hi = 0; hi < TankGame.players.length; hi++) {
        if (hi === b.owner || !TankGame.players[hi].alive) continue;
        var hp = TankGame.players[hi];
        var hdx = (hp.x + TankGame.TANK_SIZE/2) - (b.x + TankGame.BULLET_SIZE/2);
        var hdy = (hp.y + TankGame.TANK_SIZE/2) - (b.y + TankGame.BULLET_SIZE/2);
        var hdist = Math.sqrt(hdx*hdx + hdy*hdy);
        if (hdist < bestDist) {
          bestDist = hdist;
          if (Math.abs(hdx) > Math.abs(hdy)) {
            bestDir = hdx > 0 ? 'right' : 'left';
          } else {
            bestDir = hdy > 0 ? 'down' : 'up';
          }
        }
      }
      b.dir = bestDir;
    }

    const spd = TankGame.BULLET_SPEED;
    if (b.dir === 'up')    b.y -= spd;
    if (b.dir === 'down')  b.y += spd;
    if (b.dir === 'left')  b.x -= spd;
    if (b.dir === 'right') b.x += spd;

    // 出界
    if (b.x + TankGame.BULLET_SIZE < 0 || b.x > TankGame.CANVAS_W ||
        b.y + TankGame.BULLET_SIZE < 0 || b.y > TankGame.CANVAS_H) {
      TankGame.bullets.splice(i, 1); continue;
    }

    // 撞墙
    const bc = Math.floor((b.x + TankGame.BULLET_SIZE/2) / TankGame.TILE);
    const br = Math.floor((b.y + TankGame.BULLET_SIZE/2) / TankGame.TILE);
    if (TankGame.isSolid(bc, br)) {
      if (bc >= 0 && bc < TankGame.COLS && br >= 0 && br < TankGame.ROWS) {
        if (TankGame.map[br][bc] === 1) {
          // 砖墙：摧毁
          TankGame.map[br][bc] = 0;
          TankGame.spawnParticles(bc * TankGame.TILE + TankGame.TILE/2, br * TankGame.TILE + TankGame.TILE/2, '#a85', 8, 'debris');
          if (TankGame.audio) TankGame.audio.playWallBreak();
          if (TankGame.screenShake) TankGame.screenShake.start(3, 5);
          // 击毁砖墙时尝试掉落道具
          if (TankGame.tryDropPowerup) TankGame.tryDropPowerup(bc, br);
        } else if (TankGame.map[br][bc] === 2 && TankGame.playerHasEffect && TankGame.playerHasEffect(b.owner, 'apBullet')) {
          // 穿甲弹：摧毁钢墙
          TankGame.map[br][bc] = 0;
          TankGame.spawnParticles(bc * TankGame.TILE + TankGame.TILE/2, br * TankGame.TILE + TankGame.TILE/2, '#aaa', 10, 'debris');
          if (TankGame.audio) TankGame.audio.playWallBreak();
          if (TankGame.screenShake) TankGame.screenShake.start(5, 8);
        } else {
          if (TankGame.audio) TankGame.audio.playBulletHit();
        }
      }
      TankGame.bullets.splice(i, 1); continue;
    }

    // 子弹撞地雷
    let mineHit = false;
    if (TankGame.mines) {
      for (let mi = TankGame.mines.length - 1; mi >= 0; mi--) {
        var mine = TankGame.mines[mi];
        if (!mine.armed) continue;
        var mdx = (b.x + TankGame.BULLET_SIZE/2) - mine.x;
        var mdy = (b.y + TankGame.BULLET_SIZE/2) - mine.y;
        if (mdx*mdx + mdy*mdy < (TankGame.TILE/2)*(TankGame.TILE/2)) {
          TankGame.explodeMine(mi, b.owner);
          mineHit = true;
          break;
        }
      }
    }
    if (mineHit) { TankGame.bullets.splice(i, 1); continue; }

    // 撞坦克
    let hit = false;
    for (let j = 0; j < 2; j++) {
      if (j === b.owner || !TankGame.players[j].alive) continue;
      if (TankGame.players[j].invincible > 0) continue;
      if (TankGame.rectsOverlap(b.x, b.y, TankGame.BULLET_SIZE, TankGame.BULLET_SIZE,
                          TankGame.players[j].x, TankGame.players[j].y, TankGame.TANK_SIZE, TankGame.TANK_SIZE)) {
        TankGame.scores[b.owner]++;
        TankGame.updateScoreUI();
        TankGame.killPlayer(j);
        if (TankGame.scores[b.owner] >= TankGame.WIN_SCORE) TankGame.gameState = 'gameover';
        hit = true; break;
      }
    }
    if (hit) { TankGame.bullets.splice(i, 1); continue; }

    // 子弹互撞
    let removed = false;
    for (let k = TankGame.bullets.length - 1; k > i; k--) {
      const ob = TankGame.bullets[k];
      if (ob.owner !== b.owner &&
          TankGame.rectsOverlap(b.x, b.y, TankGame.BULLET_SIZE, TankGame.BULLET_SIZE,
                          ob.x, ob.y, TankGame.BULLET_SIZE, TankGame.BULLET_SIZE)) {
        TankGame.spawnParticles((b.x+ob.x)/2+TankGame.BULLET_SIZE/2, (b.y+ob.y)/2+TankGame.BULLET_SIZE/2, '#ff0', 6, 'spark');
        TankGame.bullets.splice(k, 1);
        if (TankGame.audio) TankGame.audio.playBulletHit();
        removed = true; break;
      }
    }
    if (removed) TankGame.bullets.splice(i, 1);
  }
};
