window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.particles = [];

TankGame.spawnParticles = function(x, y, color, count, type) {
  type = type || 'spark';
  for (let i = 0; i < count; i++) {
    if (TankGame.particles.length >= TankGame.MAX_PARTICLES) TankGame.particles.shift();
    const angle = Math.random() * Math.PI * 2;
    let speed, life, size, gravity, alpha;

    switch (type) {
      case 'spark':
        speed = 2 + Math.random() * 4;
        life = 10 + Math.random() * 15;
        size = 1 + Math.random() * 2;
        gravity = 0;
        alpha = 1;
        break;
      case 'debris':
        speed = 1 + Math.random() * 2;
        life = 20 + Math.random() * 30;
        size = 3 + Math.random() * 4;
        gravity = 0.1;
        alpha = 1;
        break;
      case 'smoke':
        speed = 0.3 + Math.random() * 0.5;
        life = 30 + Math.random() * 40;
        size = 5 + Math.random() * 8;
        gravity = -0.02;
        alpha = 0.5;
        break;
      default:
        speed = 1 + Math.random() * 3;
        life = 20 + Math.random() * 20;
        size = 2 + Math.random() * 3;
        gravity = 0;
        alpha = 1;
    }

    TankGame.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: life,
      maxLife: life,
      color: color,
      size: size,
      baseSize: size,
      gravity: gravity,
      alpha: alpha,
      type: type,
    });
  }
};

TankGame.updateParticles = function() {
  for (let i = TankGame.particles.length - 1; i >= 0; i--) {
    const p = TankGame.particles[i];
    p.vy += p.gravity;
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    p.size = p.baseSize * (p.life / p.maxLife);
    if (p.life <= 0 || p.size < 0.5) TankGame.particles.splice(i, 1);
  }
};
