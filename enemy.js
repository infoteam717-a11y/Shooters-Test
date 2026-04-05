const ENEMY_DEFS = {
  runner: {
    color: '#cc2200', strokeColor: '#ff4422',
    speed: 105, hp: 1, radius: 16, score: 10, shape: 'triangle',
    rotSpeed: 1.8
  },
  fast: {
    color: '#cc6600', strokeColor: '#ff9900',
    speed: 210, hp: 1, radius: 11, score: 20, shape: 'circle',
    rotSpeed: 4.0
  },
  tank: {
    color: '#6b0000', strokeColor: '#cc2200',
    speed: 58, hp: 4, radius: 24, score: 50, shape: 'hexagon',
    rotSpeed: 0.5
  },
  shooter: {
    color: '#550099', strokeColor: '#9933ff',
    speed: 50, hp: 2, radius: 17, score: 40, shape: 'square',
    rotSpeed: 1.0,
    shootRange: 310, shootRate: 2.8
  }
};

class Enemy {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type;
    const d = ENEMY_DEFS[type];
    Object.assign(this, d);
    this.maxHp = d.hp;
    this.angle = Math.random() * Math.PI * 2;
    this.dead = false;
    this.flashTimer = 0;
    this.zigzagTimer = Math.random() * Math.PI * 2;

    // Shooter specific
    this.shootTimer = d.shootRate ? Math.random() * d.shootRate : 999;
  }

  update(dt, player, enemyBullets) {
    if (this.dead) return;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = dx / dist, ny = dy / dist;

    this.angle += this.rotSpeed * dt;
    if (this.flashTimer > 0) this.flashTimer -= dt;

    if (this.type === 'fast') {
      this.zigzagTimer += dt * 3.5;
      const perpX = -ny, perpY = nx;
      const zz = Math.sin(this.zigzagTimer) * 90;
      this.x += (nx * this.speed + perpX * zz) * dt;
      this.y += (ny * this.speed + perpY * zz) * dt;
    } else if (this.type === 'shooter') {
      if (dist > this.shootRange * 0.85) {
        this.x += nx * this.speed * dt;
        this.y += ny * this.speed * dt;
      }
      this.shootTimer -= dt;
      if (this.shootTimer <= 0 && dist < this.shootRange + 60) {
        this.shootTimer = this.shootRate;
        const a = Math.atan2(dy, dx);
        enemyBullets.push(new Bullet(this.x, this.y, a, 'enemy'));
      }
    } else {
      this.x += nx * this.speed * dt;
      this.y += ny * this.speed * dt;
    }
  }

  hit() {
    this.hp--;
    this.flashTimer = 0.13;
    if (this.hp <= 0) { this.dead = true; return true; }
    return false;
  }

  draw(ctx) {
    if (this.dead) return;
    ctx.save();
    ctx.translate(this.x, this.y);

    const flashing = this.flashTimer > 0;
    const fc = flashing ? '#ffffff' : this.color;
    const sc = flashing ? '#ffffff' : this.strokeColor;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 2.5;

    switch (this.shape) {
      case 'triangle': this._drawTriangle(ctx, fc); break;
      case 'circle':   this._drawCircle(ctx, fc, sc); break;
      case 'hexagon':  this._drawHexagon(ctx, fc); break;
      case 'square':   this._drawSquare(ctx, fc, sc); break;
    }

    ctx.restore();
  }

  _drawTriangle(ctx, fc) {
    ctx.save();
    ctx.rotate(this.angle);
    // Glow
    ctx.shadowColor = this.strokeColor;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    const r = this.radius;
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.866, r * 0.5);
    ctx.lineTo(-r * 0.866, r * 0.5);
    ctx.closePath();
    ctx.fillStyle = fc;
    ctx.fill();
    ctx.stroke();
    // Inner detail
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.45);
    ctx.lineTo(r * 0.38, r * 0.22);
    ctx.lineTo(-r * 0.38, r * 0.22);
    ctx.closePath();
    ctx.fillStyle = this.strokeColor;
    ctx.fill();
    ctx.restore();
  }

  _drawCircle(ctx, fc, sc) {
    ctx.shadowColor = sc;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = fc;
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Spinning inner dot
    ctx.save();
    ctx.rotate(this.angle * 2);
    ctx.beginPath();
    ctx.arc(this.radius * 0.4, 0, this.radius * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = sc;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-this.radius * 0.4, 0, this.radius * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = sc;
    ctx.fill();
    ctx.restore();
  }

  _drawHexagon(ctx, fc) {
    ctx.save();
    ctx.rotate(this.angle);
    ctx.shadowColor = this.strokeColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const px = Math.cos(a) * this.radius;
      const py = Math.sin(a) * this.radius;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fc;
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Inner hex
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const px = Math.cos(a) * this.radius * 0.5;
      const py = Math.sin(a) * this.radius * 0.5;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = this.strokeColor;
    ctx.fill();
    ctx.restore();

    // HP bar
    if (this.maxHp > 1) {
      const bw = this.radius * 2.2, bh = 5;
      const bx = -this.radius * 1.1, by = this.radius + 6;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#ff2200';
      ctx.fillRect(bx, by, bw * (this.hp / this.maxHp), bh);
      ctx.strokeStyle = '#666';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
    }
  }

  _drawSquare(ctx, fc, sc) {
    ctx.save();
    ctx.rotate(this.angle * 0.6);
    ctx.shadowColor = sc;
    ctx.shadowBlur = 10;
    const s = this.radius * 1.5;
    ctx.fillStyle = fc;
    ctx.beginPath();
    ctx.roundRect(-s / 2, -s / 2, s, s, 3);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Inner
    const si = s * 0.45;
    ctx.fillStyle = sc;
    ctx.beginPath();
    ctx.roundRect(-si / 2, -si / 2, si, si, 2);
    ctx.fill();
    ctx.restore();
    // Shoot range indicator (subtle)
    ctx.beginPath();
    ctx.arc(0, 0, this.shootRange, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(153, 51, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}
