window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.AudioManager = class {
  constructor() {
    this.ctx = null;
    this.volume = 0.5;
    this.muted = false;
    this.bgmPlaying = false;
    this.bgmNodes = null;
  }

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API not supported');
    }
  }

  _createGain(vol) {
    const gain = this.ctx.createGain();
    gain.gain.value = this.muted ? 0 : vol * this.volume;
    gain.connect(this.ctx.destination);
    return gain;
  }

  _noise(duration) {
    const sampleRate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, sampleRate * duration, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    return source;
  }

  playShoot() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const gain = this._createGain(0.3);
    // 锯齿波频率扫描
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.08);
    osc.connect(gain);
    gain.gain.setValueAtTime(0.3 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
    // 白噪声爆发
    const noise = this._noise(0.05);
    const noiseGain = this._createGain(0.15);
    noiseGain.gain.setValueAtTime(0.15 * this.volume, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    noise.connect(noiseGain);
    noise.start(now);
    noise.stop(now + 0.05);
  }

  playExplosion() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // 低频噪声
    const noise = this._noise(0.4);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 200;
    const gain = this._createGain(0.5);
    gain.gain.setValueAtTime(0.5 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    noise.connect(filter);
    filter.connect(gain);
    noise.start(now);
    noise.stop(now + 0.4);
    // 低频正弦波
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 60;
    const oscGain = this._createGain(0.4);
    oscGain.gain.setValueAtTime(0.4 * this.volume, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(oscGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playBulletHit() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 1200;
    const gain = this._createGain(0.2);
    gain.gain.setValueAtTime(0.2 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playWallBreak() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const noise = this._noise(0.15);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 400;
    filter.Q.value = 2;
    const gain = this._createGain(0.3);
    gain.gain.setValueAtTime(0.3 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    noise.connect(filter);
    filter.connect(gain);
    noise.start(now);
    noise.stop(now + 0.15);
  }

  playKill() {
    if (!this.ctx) return;
    this.playExplosion();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.5);
    const gain = this._createGain(0.4);
    gain.gain.setValueAtTime(0.4 * this.volume, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(gain);
    osc.start(now + 0.05);
    osc.stop(now + 0.5);
  }

  playBGM() {
    if (!this.ctx || this.bgmPlaying) return;
    this.bgmPlaying = true;
    const now = this.ctx.currentTime;
    // 两个失谐三角波创建 ambient drone
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = 55;
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 55.5;
    // LFO 调制
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.2;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 10;
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    // 低通滤波
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 200;
    const gain = this._createGain(0.08);
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    this.bgmNodes = [osc1, osc2, lfo, gain];
  }

  stopBGM() {
    if (!this.bgmNodes) return;
    const now = this.ctx.currentTime;
    this.bgmNodes.forEach(node => {
      if (node.stop) node.stop(now + 0.1);
    });
    this.bgmNodes = null;
    this.bgmPlaying = false;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playPowerupCollect() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // 上升双音叮 C5 -> G5
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 523;
    const gain1 = this._createGain(0.25);
    gain1.gain.setValueAtTime(0.25 * this.volume, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc1.connect(gain1);
    osc1.start(now);
    osc1.stop(now + 0.12);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 784;
    const gain2 = this._createGain(0.25);
    gain2.gain.setValueAtTime(0.001, now);
    gain2.gain.linearRampToValueAtTime(0.25 * this.volume, now + 0.04);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc2.connect(gain2);
    osc2.start(now + 0.04);
    osc2.stop(now + 0.2);
  }

  playBomb() {
    if (!this.ctx) return;
    this.playExplosion();
    const now = this.ctx.currentTime;
    // 额外低频轰鸣
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 40;
    const gain = this._createGain(0.6);
    gain.gain.setValueAtTime(0.6 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.6);
    // 低频噪声爆发
    const noise = this._noise(0.5);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 100;
    const noiseGain = this._createGain(0.4);
    noiseGain.gain.setValueAtTime(0.4 * this.volume, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    noise.connect(filter);
    filter.connect(noiseGain);
    noise.start(now);
    noise.stop(now + 0.5);
  }

  playMineExplode() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // 带通噪声爆裂
    const noise = this._noise(0.15);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 3;
    const gain = this._createGain(0.5);
    gain.gain.setValueAtTime(0.5 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    noise.connect(filter);
    filter.connect(gain);
    noise.start(now);
    noise.stop(now + 0.15);
    // 频率扫描 400->60Hz
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.2);
    const oscGain = this._createGain(0.4);
    oscGain.gain.setValueAtTime(0.4 * this.volume, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(oscGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playFreeze() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2000, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.4);
    const gain = this._createGain(0.2);
    gain.gain.setValueAtTime(0.2 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.4);
    // 失谐第二振荡器
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(2010, now);
    osc2.frequency.exponentialRampToValueAtTime(210, now + 0.4);
    const gain2 = this._createGain(0.15);
    gain2.gain.setValueAtTime(0.15 * this.volume, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc2.connect(gain2);
    osc2.start(now);
    osc2.stop(now + 0.4);
  }

  playMinePlace() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const noise = this._noise(0.03);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2000;
    const gain = this._createGain(0.15);
    gain.gain.setValueAtTime(0.15 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    noise.connect(filter);
    filter.connect(gain);
    noise.start(now);
    noise.stop(now + 0.03);
  }

  playShieldBreak() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const noise = this._noise(0.2);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3000, now);
    filter.frequency.exponentialRampToValueAtTime(500, now + 0.2);
    const gain = this._createGain(0.3);
    gain.gain.setValueAtTime(0.3 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    noise.connect(filter);
    filter.connect(gain);
    noise.start(now);
    noise.stop(now + 0.2);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 1200;
    const oscGain = this._createGain(0.2);
    oscGain.gain.setValueAtTime(0.2 * this.volume, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(oscGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }
};

TankGame.audio = new TankGame.AudioManager();
