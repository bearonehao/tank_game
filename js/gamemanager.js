window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.gameState = 'modeSelect'; // 'modeSelect', 'difficultySelect', 'mapSelect', 'playing', 'paused', 'gameover'
TankGame.scores = [0, 0];
TankGame.aiController = null;
TankGame.pausePressed = false;

TankGame.updateScoreUI = function() {
  document.getElementById('score1').textContent = TankGame.scores[0];
  document.getElementById('score2').textContent = TankGame.scores[1];
};

TankGame.initGame = function() {
  TankGame.loadMap(TankGame.currentMapIndex);
  TankGame.bullets = [];
  TankGame.particles = [];
  TankGame.scores = [0, 0];

  // 设置出生点
  const sp = TankGame.currentMapData.spawnPoints;
  TankGame.players[0].x = sp[0].x;
  TankGame.players[0].y = sp[0].y;
  TankGame.players[0].dir = sp[0].dir;
  TankGame.players[1].x = sp[1].x;
  TankGame.players[1].y = sp[1].y;
  TankGame.players[1].dir = sp[1].dir;

  TankGame.players.forEach(p => {
    p.alive = true;
    p.cooldown = 0;
    p.respawnTimer = 0;
    p.invincible = TankGame.INVINCIBLE_TIME;
    p.activeEffects = [];
    p.hasShield = false;
    p.mineCount = 0;
  });

  // 道具系统重置
  TankGame.powerupItems = [];
  TankGame.mines = [];
  TankGame.powerupSpawnTimer = TankGame.POWERUP_SPAWN_INTERVAL;
  TankGame.shovelOriginalTiles = [];
  TankGame.notifications = [];
  TankGame.frameCount = 0;

  // AI 设置
  if (TankGame.selectedMode === 'single') {
    TankGame.players[1].isAI = true;
    TankGame.aiController = new TankGame.AIController(TankGame.selectedDifficulty);
  } else {
    TankGame.players[1].isAI = false;
    TankGame.aiController = null;
  }

  TankGame.updateScoreUI();
  TankGame.weather.setType(TankGame.currentMapData.weather || 'none');
};

TankGame.handleInput = function() {
  // 暂停切换
  if (TankGame.keysDown['KeyP'] || TankGame.keysDown['Escape']) {
    if (!TankGame.pausePressed) {
      TankGame.pausePressed = true;
      if (TankGame.gameState === 'playing') {
        TankGame.gameState = 'paused';
        TankGame.audio.stopBGM();
      } else if (TankGame.gameState === 'paused') {
        TankGame.gameState = 'playing';
        TankGame.audio.playBGM();
      }
    }
  } else {
    TankGame.pausePressed = false;
  }

  if (TankGame.gameState !== 'playing') return;

  const p1 = TankGame.players[0];
  const p2 = TankGame.players[1];

  // 玩家1 输入
  if (p1.alive) {
    if (TankGame.keysDown['KeyW']) { p1.dir = 'up'; TankGame.moveTank(p1, 0); }
    else if (TankGame.keysDown['KeyS']) { p1.dir = 'down'; TankGame.moveTank(p1, 0); }
    else if (TankGame.keysDown['KeyA']) { p1.dir = 'left'; TankGame.moveTank(p1, 0); }
    else if (TankGame.keysDown['KeyD']) { p1.dir = 'right'; TankGame.moveTank(p1, 0); }
    if (TankGame.keysDown['Space']) TankGame.shoot(p1, 0);
    // 地雷放置
    if (TankGame.keysDown['KeyQ']) { TankGame.placeMine(0); TankGame.keysDown['KeyQ'] = false; }
  }

  // 玩家2 / AI 输入
  if (p2.alive) {
    if (p2.isAI && TankGame.aiController) {
      const aiDecision = TankGame.aiController.update(1, TankGame.players, TankGame.map, TankGame.bullets, TankGame.powerupItems, TankGame.mines);
      p2.dir = aiDecision.dir;
      TankGame.moveTank(p2, 1);
      if (aiDecision.shoot) TankGame.shoot(p2, 1);
    } else {
      if (TankGame.keysDown['ArrowUp']) { p2.dir = 'up'; TankGame.moveTank(p2, 1); }
      else if (TankGame.keysDown['ArrowDown']) { p2.dir = 'down'; TankGame.moveTank(p2, 1); }
      else if (TankGame.keysDown['ArrowLeft']) { p2.dir = 'left'; TankGame.moveTank(p2, 1); }
      else if (TankGame.keysDown['ArrowRight']) { p2.dir = 'right'; TankGame.moveTank(p2, 1); }
      if (TankGame.keysDown['Enter']) TankGame.shoot(p2, 1);
      // 地雷放置
      if (TankGame.keysDown['ShiftRight']) { TankGame.placeMine(1); TankGame.keysDown['ShiftRight'] = false; }
    }
  }
};

TankGame.update = function() {
  if (TankGame.gameState !== 'playing') return;

  TankGame.frameCount++;

  // 复活
  TankGame.players.forEach((p, idx) => {
    if (!p.alive) {
      p.respawnTimer--;
      if (p.respawnTimer <= 0) {
        TankGame.respawnPlayer(idx);
      }
    }
    if (p.invincible > 0) p.invincible--;
    if (p.cooldown > 0) p.cooldown--;
  });

  TankGame.handleInput();
  TankGame.updateBullets();
  TankGame.updateParticles();
  TankGame.updatePowerups();
  TankGame.collectPowerups(0);
  TankGame.collectPowerups(1);
  TankGame.checkMines();
  TankGame.screenShake.update();
  TankGame.killFlash.update();
  TankGame.weather.update();
};

TankGame.startGame = function() {
  TankGame.gameState = 'playing';
  TankGame.audio.init();
  TankGame.audio.playBGM();
};

TankGame.returnToMenu = function() {
  TankGame.gameState = 'modeSelect';
  TankGame.uiSelection = 0;
  TankGame.audio.stopBGM();
  // 道具清理
  TankGame.powerupItems = [];
  TankGame.mines = [];
  TankGame.notifications = [];
  TankGame.shovelOriginalTiles = [];
};
