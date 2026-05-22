window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.TILE = 40;
TankGame.COLS = 20;
TankGame.ROWS = 15;
TankGame.CANVAS_W = 800;
TankGame.CANVAS_H = 600;
TankGame.TANK_SIZE = 34;
TankGame.TANK_SPEED = 2.5;
TankGame.BULLET_SIZE = 6;
TankGame.BULLET_SPEED = 5;
TankGame.SHOOT_COOLDOWN = 25;
TankGame.WIN_SCORE = 5;
TankGame.RESPAWN_TIME = 90;
TankGame.INVINCIBLE_TIME = 60;
TankGame.MAX_PARTICLES = 500;

// 道具系统常量
TankGame.POWERUP_SPAWN_INTERVAL = 600;
TankGame.POWERUP_BLINK_AT = 480;
TankGame.POWERUP_EXPIRE = 720;
TankGame.POWERUP_DROP_CHANCE = 0.15;
TankGame.POWERUP_SIZE = 30;
TankGame.POWERUP_COLLECT_DIST = 24;
TankGame.STAR_SPEED_MULT = 1.6;
TankGame.CLOCK_FREEZE_DURATION = 300;
TankGame.MINE_ARM_TIME = 60;
TankGame.MINE_EXPLODE_RADIUS = 60;
TankGame.MINE_MAX_PER_PLAYER = 3;
