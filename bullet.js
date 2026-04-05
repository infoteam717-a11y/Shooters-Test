function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r}, ${g}, ${b}`;
}

class Bullet {
  constructor(x, y, angle, owner) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.owner = owner;
    this.speed = owner === 'player' ? 580 : 170;
    this.radius = owner === 'player' ? 5 : 7;
    this.color = owner === 'player' ? '#ffee00' : '#ff3333';
    this.glowColor = owner === 'player' ? '#ff8800' : '#ff0000';
    this.dead = false;
    this.trail = [];
    this.dx = Math.cos(angle) * this.speed;
    this.dy = Math.sin(angle) * this.speed;
  }

  update(dt, canvasW, canvasH) {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 7) this.trail.shift();

    this.x += this.dx * dt;
    this.y += this.dy * dt;

    if (this.x < -30 || this.x > canvasW + 30 || this.y < -30 || this.y > canvasH + 30) {
      this.dead = true;
    }
  }

  draw(ctx) {
    if (this.dead) return;

    // Trail
    for (let i = 0; i < this.trail.length; i++) {
      const t = i / this.trail.length;
      ctx.save();
      ctx.globalAlpha = t * 0.4;
      ctx.beginPath();
      ctx.arc(this.trail[i].x, this.trail[i].y, this.radius * t * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = this.glowColor;
      ctx.fill();
      ctx.restore();
    }

    // Outer glow
    const grd = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius * 3);
    grd.addColorStop(0, `rgba(${hexToRgb(this.color)}, 0.4)`);
    grd.addColorStop(1, `rgba(${hexToRgb(this.color)}, 0)`);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 3, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();

    // Core white
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Inner color
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }
}
