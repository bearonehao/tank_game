window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.map = [];
TankGame.currentMapData = TankGame.MAPS[0]; // 默认地图

TankGame.init = function() {
  TankGame.initInput();
  TankGame.uiSelection = 0;
  TankGame.gameState = 'modeSelect';

  // 菜单按键处理
  document.addEventListener('keydown', e => {
    // 模式选择
    if (TankGame.gameState === 'modeSelect') {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        TankGame.uiSelection = Math.max(0, TankGame.uiSelection - 1);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        TankGame.uiSelection = Math.min(1, TankGame.uiSelection + 1);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        TankGame.selectedMode = TankGame.uiSelection === 0 ? 'single' : 'multi';
        TankGame.uiSelection = 0;
        if (TankGame.selectedMode === 'single') {
          TankGame.gameState = 'difficultySelect';
        } else {
          TankGame.gameState = 'mapSelect';
        }
      }
      return;
    }

    // 难度选择
    if (TankGame.gameState === 'difficultySelect') {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        TankGame.uiSelection = Math.max(0, TankGame.uiSelection - 1);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        TankGame.uiSelection = Math.min(2, TankGame.uiSelection + 1);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        const diffs = ['easy', 'normal', 'hard'];
        TankGame.selectedDifficulty = diffs[TankGame.uiSelection];
        TankGame.uiSelection = 0;
        TankGame.gameState = 'mapSelect';
      } else if (e.code === 'Escape') {
        TankGame.gameState = 'modeSelect';
        TankGame.uiSelection = 0;
      }
      return;
    }

    // 地图选择
    if (TankGame.gameState === 'mapSelect') {
      const maxIdx = TankGame.MAPS.length - 1;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        TankGame.uiSelection = Math.max(0, TankGame.uiSelection - 1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        TankGame.uiSelection = Math.min(maxIdx, TankGame.uiSelection + 1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        TankGame.uiSelection = Math.max(0, TankGame.uiSelection - 3);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        TankGame.uiSelection = Math.min(maxIdx, TankGame.uiSelection + 3);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        TankGame.currentMapIndex = TankGame.uiSelection;
        TankGame.initGame();
        TankGame.startGame();
      } else if (e.code === 'Escape') {
        if (TankGame.selectedMode === 'single') {
          TankGame.gameState = 'difficultySelect';
        } else {
          TankGame.gameState = 'modeSelect';
        }
        TankGame.uiSelection = 0;
      }
      return;
    }

    // 游戏结束
    if (TankGame.gameState === 'gameover') {
      if (e.code === 'KeyR') {
        TankGame.initGame();
        TankGame.startGame();
      } else if (e.code === 'Escape') {
        TankGame.returnToMenu();
      }
      return;
    }
  });
};

TankGame.gameLoop = function() {
  TankGame.update();
  TankGame.draw();
  requestAnimationFrame(TankGame.gameLoop);
};

// 启动
TankGame.init();
TankGame.gameLoop();
