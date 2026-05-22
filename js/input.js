window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.keysDown = {};

TankGame.initInput = function() {
  document.addEventListener('keydown', e => {
    TankGame.keysDown[e.code] = true;
    // 只阻止游戏用到的按键的默认行为
    const gameKeys = ['KeyW','KeyA','KeyS','KeyD','Space',
                      'ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',
                      'KeyR','KeyP','Escape','KeyQ','ShiftRight'];
    if (gameKeys.includes(e.code)) e.preventDefault();
  });
  document.addEventListener('keyup', e => {
    TankGame.keysDown[e.code] = false;
  });
};
