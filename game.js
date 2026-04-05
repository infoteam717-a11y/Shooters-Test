// ─── State constants ───────────────────────────────────────────────────────
const STATE = { MENU: 'MENU', HOW_TO_PLAY: 'HOW', PLAYING: 'PLAYING', LEVEL_CLEAR: 'LEVEL_CLEAR', GAME_OVER: 'GAME_OVER', VICTORY: 'VICTORY' };

// ─── Input ─────────────────────────────────────────────────────────────────
const input = {
  keys: {},
  mouse: { x: 0, y: 0 },
  clicked: false,
  justPressed: {}
};

// ─── Grid background ────────────────────────────────────────────────────────
function drawGrid(ctx, w, h, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.05)';
  ctx.lineWidth = 1;
  const sz = 48;
  const offX = (t * 8) % sz;
  const offY = (t * 5) % sz;
  for (let x = -sz + offX; x < w + sz; x += sz) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = -sz + offY; y < h + sz; y += sz) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  ctx.restore();
}

// ─── Retro text helpers ──────────────────────────────────────────────────────
function drawText(ctx, text, x, y, size, color, align = 'center', alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${size}px 'Press Start 2P', monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawTextStroke(ctx, text, x, y, size, fill, stroke, align = 'center') {
  ctx.save();
  ctx.font = `${size}px 'Press Start 2P', monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.shadowColor = fill;
  ctx.shadowBlur = 20;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// ─── HUD ────────────────────────────────────────────────────────────────────
function drawHUD(ctx, player, score, levelMgr, enemies) {
  const W = ctx.canvas.width, H = ctx.canvas.height;

  // Hearts
  for (let i = 0; i < player.maxHp; i++) {
    const filled = i < player.hp;
    ctx.save();
    ctx.translate(22 + i * 32, 24);
    ctx.scale(1.1, 1.1);
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.bezierCurveTo(0, -10, -10, -10, -10, -2);
    ctx.bezierCurveTo(-10, 4, 0, 10, 0, 10);
    ctx.bezierCurveTo(0, 10, 10, 4, 10, -2);
    ctx.bezierCurveTo(10, -10, 0, -10, 0, -5);
    ctx.fillStyle = filled ? '#ff2255' : '#331122';
    ctx.shadowColor = filled ? '#ff2255' : 'transparent';
    ctx.shadowBlur = filled ? 10 : 0;
    ctx.fill();
    ctx.strokeStyle = '#ff4477';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Score
  drawText(ctx, `SCORE  ${String(score).padStart(6, '0')}`, W - 16, 22, 11, '#ffee00', 'right');

  // Level
  const cfg = levelMgr.config;
  drawText(ctx, cfg.title, W / 2, 22, 11, '#00d4ff', 'center');

  // Enemies remaining
  const remaining = enemies.filter(e => !e.dead).length + (levelMgr.config.totalEnemies - levelMgr.spawned);
  drawText(ctx, `ENEMIES  ${remaining}`, W / 2, H - 22, 10, '#ff6644', 'center');

  // Crosshair
  const mx = input.mouse.x, my = input.mouse.y;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,238,0,0.85)';
  ctx.lineWidth = 1.5;
  const cs = 10;
  ctx.beginPath(); ctx.moveTo(mx - cs, my); ctx.lineTo(mx + cs, my); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx, my - cs); ctx.lineTo(mx, my + cs); ctx.stroke();
  ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// ─── Menu drifting enemies ────────────────────────────────────────────────
const menuDrifters = Array.from({ length: 14 }, () => ({
  x: Math.random() * 900,
  y: Math.random() * 600,
  type: ['runner','fast','tank','shooter'][Math.floor(Math.random()*4)],
  vx: (Math.random()-0.5) * 25,
  vy: (Math.random()-0.5) * 25,
  enemy: null
}));
menuDrifters.forEach(d => { d.enemy = new Enemy(d.x, d.y, d.type); });

function updateMenuDrifters(dt, W, H) {
  menuDrifters.forEach(d => {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    if (d.x < -60) d.x = W + 60;
    if (d.x > W + 60) d.x = -60;
    if (d.y < -60) d.y = H + 60;
    if (d.y > H + 60) d.y = -60;
    d.enemy.x = d.x;
    d.enemy.y = d.y;
    d.enemy.angle += dt * 0.5;
  });
}

// ─── Main Game ───────────────────────────────────────────────────────────────
class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.W = canvas.width;
    this.H = canvas.height;

    this.state = STATE.MENU;
    this.score = 0;
    this.time = 0;
    this.blinkTimer = 0;
    this.blinkOn = true;
    this.stateTimer = 0;
    this.flashAlpha = 0;

    this.player = new Player(this.W / 2, this.H / 2);
    this.enemies = [];
    this.bullets = [];
    this.particles = new ParticleSystem();
    this.levelMgr = new LevelManager();

    this._bindInput();
    this._loop();
  }

  _bindInput() {
    window.addEventListener('keydown', e => {
      if (!input.keys[e.key]) input.justPressed[e.key] = true;
      input.keys[e.key] = true;
      e.preventDefault();
    });
    window.addEventListener('keyup', e => { input.keys[e.key] = false; });
    this.canvas.addEventListener('mousemove', e => {
      const r = this.canvas.getBoundingClientRect();
      input.mouse.x = (e.clientX - r.left) * (this.W / r.width);
      input.mouse.y = (e.clientY - r.top) * (this.H / r.height);
    });
    this.canvas.addEventListener('mousedown', e => {
      if (e.button === 0) input.clicked = true;
    });
  }

  _startGame() {
    this.score = 0;
    this.enemies = [];
    this.bullets = [];
    this.particles.clear();
    this.player.reset(this.W / 2, this.H / 2);
    this.levelMgr.reset();
    this.flashAlpha = 1;
    this._setState(STATE.PLAYING);
  }

  _setState(s) {
    this.state = s;
    this.stateTimer = 0;
  }

  _loop() {
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this._update(dt);
      this._render();
      input.justPressed = {};
      input.clicked = false;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  _update(dt) {
    this.time += dt;
    this.stateTimer += dt;
    this.blinkTimer += dt;
    if (this.blinkTimer > 0.55) { this.blinkTimer = 0; this.blinkOn = !this.blinkOn; }
    if (this.flashAlpha > 0) this.flashAlpha -= dt * 3;

    switch (this.state) {
      case STATE.MENU:
        updateMenuDrifters(dt, this.W, this.H);
        if (input.justPressed['Enter'] || input.justPressed[' ']) this._startGame();
        if (input.justPressed['h'] || input.justPressed['H']) this._setState(STATE.HOW_TO_PLAY);
        break;

      case STATE.HOW_TO_PLAY:
        if (input.justPressed['Escape'] || input.justPressed['Enter'] || input.justPressed['h'] || input.justPressed['H']) {
          this._setState(STATE.MENU);
        }
        break;

      case STATE.PLAYING:
        this._updatePlaying(dt);
        break;

      case STATE.LEVEL_CLEAR:
        if (this.stateTimer > 0.8 && (input.justPressed['Enter'] || input.justPressed[' '] || this.stateTimer > 4)) {
          const hasNext = this.levelMgr.nextLevel();
          if (!hasNext) {
            this._setState(STATE.VICTORY);
          } else {
            this.enemies = [];
            this.bullets = [];
            this.flashAlpha = 1;
            this._setState(STATE.PLAYING);
          }
        }
        break;

      case STATE.GAME_OVER:
      case STATE.VICTORY:
        if (this.stateTimer > 1 && (input.justPressed['Enter'] || input.justPressed[' '])) {
          this._setState(STATE.MENU);
        }
        break;
    }
  }

  _updatePlaying(dt) {
    this.player.update(dt, input, this.W, this.H);

    // Shoot
    if (input.clicked) {
      const b = this.player.shoot();
      if (b) this.bullets.push(b);
    }

    // Spawn enemies
    const spawned = this.levelMgr.update(dt, this.W, this.H);
    if (spawned) this.enemies.push(spawned);

    // Update enemies
    this.enemies.forEach(e => e.update(dt, this.player, this.bullets));

    // Update bullets
    this.bullets.forEach(b => b.update(dt, this.W, this.H));

    // Player bullet vs enemy collisions
    for (let b of this.bullets) {
      if (b.dead || b.owner !== 'player') continue;
      for (let e of this.enemies) {
        if (e.dead) continue;
        const dx = b.x - e.x, dy = b.y - e.y;
        if (dx*dx + dy*dy < (b.radius + e.radius) ** 2) {
          b.dead = true;
          const killed = e.hit();
          if (killed) {
            this.score += e.score * this.levelMgr.config.num;
            this.particles.explode(e.x, e.y, e.strokeColor, 12);
          } else {
            this.particles.explode(e.x, e.y, e.strokeColor, 4);
          }
          break;
        }
      }
    }

    // Enemy bullet vs player collisions
    for (let b of this.bullets) {
      if (b.dead || b.owner !== 'enemy') continue;
      const dx = b.x - this.player.x, dy = b.y - this.player.y;
      if (dx*dx + dy*dy < (b.radius + this.player.radius - 4) ** 2) {
        b.dead = true;
        const hit = this.player.takeDamage();
        if (hit) this.particles.explode(this.player.x, this.player.y, '#00d4ff', 6);
      }
    }

    // Enemy body vs player
    for (let e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - this.player.x, dy = e.y - this.player.y;
      if (dx*dx + dy*dy < (e.radius + this.player.radius - 5) ** 2) {
        const hit = this.player.takeDamage();
        if (hit) this.particles.explode(this.player.x, this.player.y, '#00d4ff', 6);
      }
    }

    // Cleanup dead
    this.bullets  = this.bullets.filter(b => !b.dead);
    this.enemies  = this.enemies.filter(e => !e.dead);

    this.particles.update(dt);

    // Check game over
    if (this.player.hp <= 0) {
      this.particles.explode(this.player.x, this.player.y, '#00ffff', 20);
      this._setState(STATE.GAME_OVER);
      return;
    }

    // Check level clear
    if (this.levelMgr.allSpawned && this.enemies.length === 0) {
      this._setState(STATE.LEVEL_CLEAR);
    }
  }

  _render() {
    const ctx = this.ctx;
    const W = this.W, H = this.H;

    // Screen shake
    ctx.save();
    if (this.player.screenShake > 0 && this.state === STATE.PLAYING) {
      const s = this.player.screenShake * 10;
      ctx.translate((Math.random()-0.5)*s, (Math.random()-0.5)*s);
    }

    // Background
    ctx.fillStyle = '#080c14';
    ctx.fillRect(0, 0, W, H);
    drawGrid(ctx, W, H, this.time);

    switch (this.state) {
      case STATE.MENU:        this._renderMenu(ctx, W, H); break;
      case STATE.HOW_TO_PLAY: this._renderHowToPlay(ctx, W, H); break;
      case STATE.PLAYING:     this._renderPlaying(ctx, W, H); break;
      case STATE.LEVEL_CLEAR: this._renderPlaying(ctx, W, H); this._renderLevelClear(ctx, W, H); break;
      case STATE.GAME_OVER:   this._renderPlaying(ctx, W, H); this._renderGameOver(ctx, W, H); break;
      case STATE.VICTORY:     this._renderVictory(ctx, W, H); break;
    }

    // Flash overlay
    if (this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(0, 212, 255, ${Math.max(0, this.flashAlpha) * 0.25})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Scanlines
    ctx.save();
    for (let y = 0; y < H; y += 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, y, W, 2);
    }
    ctx.restore();

    ctx.restore();
  }

  _renderMenu(ctx, W, H) {
    // Drifting enemies
    menuDrifters.forEach(d => d.enemy.draw(ctx));

    // Dark overlay
    ctx.fillStyle = 'rgba(8,12,20,0.65)';
    ctx.fillRect(0, 0, W, H);

    // Title
    drawTextStroke(ctx, 'DEADZONE', W/2, H*0.28, 52, '#ffffff', '#00d4ff');
    drawText(ctx, 'TOP-DOWN SURVIVAL', W/2, H*0.28 + 52, 12, '#00d4ff');

    // Blink prompt
    if (this.blinkOn) {
      drawText(ctx, 'PRESS  ENTER  TO  PLAY', W/2, H*0.56, 14, '#ffee00');
    }

    drawText(ctx, '[H]  HOW TO PLAY', W/2, H*0.70, 10, 'rgba(0,212,255,0.7)');
    drawText(ctx, 'v1.0', W/2, H*0.88, 9, 'rgba(255,255,255,0.3)');

    // Decorative line
    ctx.save();
    ctx.strokeStyle = 'rgba(0,212,255,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W*0.2, H*0.36); ctx.lineTo(W*0.8, H*0.36); ctx.stroke();
    ctx.restore();
  }

  _renderHowToPlay(ctx, W, H) {
    ctx.fillStyle = 'rgba(8,12,20,0.92)';
    ctx.fillRect(0, 0, W, H);

    drawTextStroke(ctx, 'HOW TO PLAY', W/2, H*0.18, 22, '#00d4ff', '#003355');

    const lines = [
      ['MOVE',       'ARROW KEYS',  '#ffffff', '#ffee00'],
      ['AIM',        'MOUSE',       '#ffffff', '#ffee00'],
      ['SHOOT',      'LEFT CLICK',  '#ffffff', '#ffee00'],
      ['',           '',            '',        ''],
      ['RUNNER',     '1 HIT  —  MEDIUM',   '#ff4422', '#aaaaaa'],
      ['FAST',       '1 HIT  —  ZIGZAG',   '#ff9900', '#aaaaaa'],
      ['TANK',       '4 HITS  —  SLOW',    '#cc2200', '#aaaaaa'],
      ['SHOOTER',    '2 HITS  —  RANGED',  '#9933ff', '#aaaaaa'],
    ];

    lines.forEach(([label, desc, lc, dc], i) => {
      if (!label) return;
      drawText(ctx, label, W*0.32, H*0.32 + i*38, 11, lc, 'right');
      drawText(ctx, desc,  W*0.36, H*0.32 + i*38, 11, dc, 'left');
    });

    if (this.blinkOn) drawText(ctx, 'PRESS  H  OR  ENTER  TO  GO  BACK', W/2, H*0.88, 10, '#ffee00');
  }

  _renderPlaying(ctx, W, H) {
    this.particles.draw(ctx);
    this.enemies.forEach(e => e.draw(ctx));
    this.bullets.forEach(b => b.draw(ctx));
    this.player.draw(ctx);
    drawHUD(ctx, this.player, this.score, this.levelMgr, this.enemies);
  }

  _renderLevelClear(ctx, W, H) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, H);

    const t = Math.min(this.stateTimer * 2, 1);
    drawTextStroke(ctx, `SECTOR  ${this.levelMgr.config.num}  CLEAR`, W/2, H*0.38, 26, '#00ffcc', '#004433', 'center');
    drawText(ctx, `SCORE  ${String(this.score).padStart(6,'0')}`, W/2, H*0.52, 14, '#ffee00');

    if (this.stateTimer > 0.8 && this.blinkOn) {
      if (this.levelMgr.isLast) {
        drawText(ctx, 'PRESS  ENTER  FOR  FINAL  SECTOR', W/2, H*0.66, 10, '#ffffff');
      } else {
        drawText(ctx, 'PRESS  ENTER  FOR  NEXT  SECTOR', W/2, H*0.66, 10, '#ffffff');
      }
    }
  }

  _renderGameOver(ctx, W, H) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, W, H);

    drawTextStroke(ctx, 'GAME  OVER', W/2, H*0.36, 38, '#ff2255', '#220011');
    drawText(ctx, `FINAL SCORE  ${String(this.score).padStart(6,'0')}`, W/2, H*0.52, 14, '#ffee00');
    if (this.stateTimer > 1 && this.blinkOn) {
      drawText(ctx, 'PRESS  ENTER  TO  CONTINUE', W/2, H*0.67, 11, 'rgba(255,255,255,0.8)');
    }
  }

  _renderVictory(ctx, W, H) {
    ctx.fillStyle = 'rgba(8,12,20,0.92)';
    ctx.fillRect(0, 0, W, H);
    drawGrid(ctx, W, H, this.time);

    // Pulsing glow
    const pulse = 0.5 + Math.sin(this.time * 3) * 0.5;
    ctx.fillStyle = `rgba(0, 255, 200, ${pulse * 0.04})`;
    ctx.fillRect(0, 0, W, H);

    drawTextStroke(ctx, 'VICTORY', W/2, H*0.3, 52, '#00ffcc', '#003322');
    drawText(ctx, 'ALL SECTORS CLEARED', W/2, H*0.30 + 56, 12, '#ffffff');
    drawText(ctx, `FINAL SCORE  ${String(this.score).padStart(6,'0')}`, W/2, H*0.52, 16, '#ffee00');
    drawText(ctx, 'DEADZONE IS CLEAR', W/2, H*0.65, 11, 'rgba(0,255,200,0.7)');

    if (this.stateTimer > 1 && this.blinkOn) {
      drawText(ctx, 'PRESS  ENTER  TO  RETURN', W/2, H*0.8, 11, 'rgba(255,255,255,0.8)');
    }
  }
}

// ─── Boot ────────────────────────────────────────────────────────────────────
window.addEventListener('load', () => {
  const canvas = document.getElementById('game');
  new Game(canvas);
});
