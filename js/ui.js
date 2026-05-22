window.TankGame = window.TankGame || {};
var TankGame = window.TankGame;

TankGame.selectedMode = null; // 'single', 'multi'
TankGame.selectedDifficulty = 'normal';
TankGame.uiSelection = 0;

TankGame.drawModeSelect = function(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillRect(0, 0, TankGame.CANVAS_W, TankGame.CANVAS_H);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 42px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText('选择模式', TankGame.CANVAS_W/2, 120);

  const modes = ['单人模式 (vs AI)', '双人对战'];
  const desc = ['挑战电脑对手', '与朋友本地对战'];

  for (let i = 0; i < modes.length; i++) {
    const y = 250 + i * 120;
    const selected = TankGame.uiSelection === i;

    // 选项框
    ctx.fillStyle = selected ? '#4af' : '#333';
    ctx.fillRect(TankGame.CANVAS_W/2 - 200, y - 35, 400, 70);
    ctx.strokeStyle = selected ? '#8cf' : '#555';
    ctx.lineWidth = 2;
    ctx.strokeRect(TankGame.CANVAS_W/2 - 200, y - 35, 400, 70);

    // 文字
    ctx.fillStyle = selected ? '#fff' : '#aaa';
    ctx.font = 'bold 24px Courier New';
    ctx.fillText(modes[i], TankGame.CANVAS_W/2, y);

    ctx.fillStyle = '#888';
    ctx.font = '16px Courier New';
    ctx.fillText(desc[i], TankGame.CANVAS_W/2, y + 25);
  }

  // 提示
  ctx.fillStyle = '#ff0';
  ctx.font = '18px Courier New';
  const blink = Math.floor(Date.now() / 500) % 2;
  if (blink) ctx.fillText('↑↓ 选择 / Enter 确认', TankGame.CANVAS_W/2, 530);
};

TankGame.drawDifficultySelect = function(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillRect(0, 0, TankGame.CANVAS_W, TankGame.CANVAS_H);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 42px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText('选择难度', TankGame.CANVAS_W/2, 100);

  const diffs = [
    { id: 'easy', name: '简单', desc: 'AI 反应慢，精度低', color: '#4a4' },
    { id: 'normal', name: '普通', desc: '均衡的 AI 表现', color: '#aa4' },
    { id: 'hard', name: '困难', desc: 'AI 反应快，精度高', color: '#a44' },
  ];

  for (let i = 0; i < diffs.length; i++) {
    const y = 220 + i * 110;
    const selected = TankGame.uiSelection === i;
    const d = diffs[i];

    ctx.fillStyle = selected ? d.color : '#333';
    ctx.fillRect(TankGame.CANVAS_W/2 - 200, y - 30, 400, 65);
    ctx.strokeStyle = selected ? '#fff' : '#555';
    ctx.lineWidth = 2;
    ctx.strokeRect(TankGame.CANVAS_W/2 - 200, y - 30, 400, 65);

    ctx.fillStyle = selected ? '#fff' : '#aaa';
    ctx.font = 'bold 24px Courier New';
    ctx.fillText(d.name, TankGame.CANVAS_W/2, y + 5);

    ctx.fillStyle = '#888';
    ctx.font = '16px Courier New';
    ctx.fillText(d.desc, TankGame.CANVAS_W/2, y + 28);
  }

  ctx.fillStyle = '#ff0';
  ctx.font = '18px Courier New';
  const blink = Math.floor(Date.now() / 500) % 2;
  if (blink) ctx.fillText('↑↓ 选择 / Enter 确认 / Esc 返回', TankGame.CANVAS_W/2, 560);
};

TankGame.drawMapSelect = function(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillRect(0, 0, TankGame.CANVAS_W, TankGame.CANVAS_H);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 36px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText('选择地图', TankGame.CANVAS_W/2, 55);

  const maps = TankGame.MAPS;
  const cols = 3;
  const startX = 100;
  const startY = 90;
  const cardW = 200;
  const cardH = 200;
  const gap = 20;

  for (let i = 0; i < maps.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (cardW + gap);
    const y = startY + row * (cardH + gap + 30);
    const selected = TankGame.uiSelection === i;
    const m = maps[i];

    // 卡片背景
    ctx.fillStyle = selected ? '#2a3a4a' : '#1a1a1a';
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeStyle = selected ? '#4af' : '#333';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.strokeRect(x, y, cardW, cardH);

    // 地图缩略图
    const scale = 6;
    const ox = x + (cardW - TankGame.COLS * scale) / 2;
    const oy = y + 10;
    for (let r = 0; r < TankGame.ROWS; r++) {
      for (let c = 0; c < TankGame.COLS; c++) {
        const tile = m.grid[r][c];
        if (tile === 0) {
          ctx.fillStyle = '#2a2a2a';
        } else if (tile === 1) {
          ctx.fillStyle = '#a0522d';
        } else {
          ctx.fillStyle = '#888';
        }
        ctx.fillRect(ox + c * scale, oy + r * scale, scale - 1, scale - 1);
      }
    }

    // 地图名称
    ctx.fillStyle = selected ? '#fff' : '#aaa';
    ctx.font = 'bold 16px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText(m.name, x + cardW/2, y + cardH - 35);

    // 难度
    const diffColors = { '简单': '#4a4', '中等': '#aa4', '困难': '#a44' };
    ctx.fillStyle = diffColors[m.difficulty] || '#888';
    ctx.font = '14px Courier New';
    ctx.fillText(m.difficulty, x + cardW/2, y + cardH - 15);
  }

  // 选中地图的描述
  if (TankGame.uiSelection < maps.length) {
    const m = maps[TankGame.uiSelection];
    ctx.fillStyle = '#fff';
    ctx.font = '18px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText(m.name + ' - ' + m.description, TankGame.CANVAS_W/2, TankGame.CANVAS_H - 40);
  }

  ctx.fillStyle = '#ff0';
  ctx.font = '16px Courier New';
  ctx.textAlign = 'center';
  const blink = Math.floor(Date.now() / 500) % 2;
  if (blink) ctx.fillText('←→↑↓ 选择 / Enter 确认 / Esc 返回', TankGame.CANVAS_W/2, TankGame.CANVAS_H - 10);
};
