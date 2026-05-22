window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.ScreenShake = class {
  constructor() {
    this.intensity = 0;
    this.duration = 0;
    this.timer = 0;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  start(intensity, duration) {
    this.intensity = intensity;
    this.duration = duration;
    this.timer = duration;
  }

  update() {
    if (this.timer > 0) {
      const decay = this.timer / this.duration;
      this.offsetX = (Math.random() * 2 - 1) * this.intensity * decay;
      this.offsetY = (Math.random() * 2 - 1) * this.intensity * decay;
      this.timer--;
    } else {
      this.offsetX = 0;
      this.offsetY = 0;
    }
  }

  getOffset() {
    return { x: this.offsetX, y: this.offsetY };
  }
};

TankGame.KillFlash = class {
  constructor() {
    this.alpha = 0;
  }

  trigger() {
    this.alpha = 0.6;
  }

  update() {
    if (this.alpha > 0) this.alpha -= 0.06;
    if (this.alpha < 0) this.alpha = 0;
  }

  draw(ctx) {
    if (this.alpha > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.alpha})`;
      ctx.fillRect(0, 0, TankGame.CANVAS_W, TankGame.CANVAS_H);
    }
  }
};

TankGame.WeatherSystem = class {
  constructor() {
    this.particles = [];
    this.type = 'none';
  }

  setType(type) {
    this.type = type;
    this.particles = [];
    if (type === 'dust') {
      for (let i = 0; i < 30; i++) {
        this.particles.push(this._createDust());
      }
    } else if (type === 'rain') {
      for (let i = 0; i < 60; i++) {
        this.particles.push(this._createRain());
      }
    }
  }

  _createDust() {
    return {
      x: Math.random() * TankGame.CANVAS_W,
      y: Math.random() * TankGame.CANVAS_H,
      vx: 0.5 + Math.random() * 1,
      vy: -0.1 + Math.random() * 0.2,
      size: 2 + Math.random() * 4,
      alpha: 0.1 + Math.random() * 0.2,
    };
  }

  _createRain() {
    return {
      x: Math.random() * TankGame.CANVAS_W,
      y: Math.random() * TankGame.CANVAS_H,
      vx: -0.5,
      vy: 4 + Math.random() * 3,
      length: 8 + Math.random() * 12,
      alpha: 0.15 + Math.random() * 0.15,
    };
  }

  update() {
    if (this.type === 'none') return;
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x > TankGame.CANVAS_W + 20) p.x = -20;
      if (p.x < -20) p.x = TankGame.CANVAS_W + 20;
      if (p.y > TankGame.CANVAS_H + 20) { p.y = -20; p.x = Math.random() * TankGame.CANVAS_W; }
      if (p.y < -20) { p.y = TankGame.CANVAS_H + 20; p.x = Math.random() * TankGame.CANVAS_W; }
    }
  }

  draw(ctx) {
    if (this.type === 'none') return;
    if (this.type === 'dust') {
      ctx.fillStyle = '#d4a050';
      for (const p of this.particles) {
        ctx.globalAlpha = p.alpha;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    } else if (this.type === 'rain') {
      ctx.strokeStyle = '#6688aa';
      ctx.lineWidth = 1;
      for (const p of this.particles) {
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 2, p.y + p.length);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
};

TankGame.screenShake = new TankGame.ScreenShake();
TankGame.killFlash = new TankGame.KillFlash();
TankGame.weather = new TankGame.WeatherSystem();
