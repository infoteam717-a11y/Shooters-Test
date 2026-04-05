class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 18;
    this.speed = 230;
    this.angle = 0;
    this.hp = 3;
    this.maxHp = 3;
    this.invincible = false;
    this.invincibleTimer = 0;
    this.invincibleDuration = 1.8;
    this.fireCooldown = 0;
    this.fireRate = 0.18;
    this.bobTimer = 0;
    this.bobOffset = 0;
    this.isMoving = false;
    this.muzzleFlashTimer = 0;
    this.screenShake = 0;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.hp = this.maxHp;
    this.invincible = false;
    this.invincibleTimer = 0;
    this.fireCooldown = 0;
    this.bobTimer = 0;
    this.bobOffset = 0;
    this.muzzleFlashTimer = 0;
    this.screenShake = 0;
  }

  update(dt, input, canvasW, canvasH) {
    let dx = 0, dy = 0;
    if (input.keys['ArrowLeft']  || input.keys['a']) dx -= 1;
    if (input.keys['ArrowRight'] || input.keys['d']) dx += 1;
    if (input.keys['ArrowUp']    || input.keys['w']) dy -= 1;
    if (input.keys['ArrowDown']  || input.keys['s']) dy += 1;

    this.isMoving = dx !== 0 || dy !== 0;

    if (this.isMoving) {
      const len = Math.sqrt(dx * dx + dy * dy);
      dx /= len; dy /= len;
      this.bobTimer += dt * 9;
      this.bobOffset = Math.sin(this.bobTimer) * 2.5;
    } else {
      this.bobOffset *= 0.85;
    }

    this.x += dx * this.speed * dt;
    this.y += dy * this.speed * dt;
    this.x = Math.max(this.radius, Math.min(canvasW - this.radius, this.x));
    this.y = Math.max(this.radius, Math.min(canvasH - this.radius, this.y));

    this.angle = Math.atan2(input.mouse.y - this.y, input.mouse.x - this.x);

    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer -= dt;

    if (this.invincible) {
      this.invincibleTimer -= dt;
      if (this.invincibleTimer <= 0) this.invincible = false;
    }

    if (this.screenShake > 0) this.screenShake -= dt * 5;
  }

  shoot() {
    if (this.fireCooldown > 0) return null;
    this.fireCooldown = this.fireRate;
    this.muzzleFlashTimer = 0.1;

    const barrelLen = 30;
    const bx = this.x + Math.cos(this.angle) * barrelLen;
    const by = this.y + Math.sin(this.angle) * barrelLen;
    return new Bullet(bx, by, this.angle, 'player');
  }

  takeDamage() {
    if (this.invincible) return false;
    this.hp--;
    this.invincible = true;
    this.invincibleTimer = this.invincibleDuration;
    this.screenShake = 0.35;
    return true;
  }

  draw(ctx) {
    const flickerVisible = !this.invincible || Math.floor(this.invincibleTimer * 12) % 2 === 0;
    if (!flickerVisible) return;

    ctx.save();
    ctx.translate(this.x, this.y + this.bobOffset);

    // Shadow
    ctx.beginPath();
    ctx.ellipse(2, 12, 14, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fill();

    // Outer glow ring
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.2)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Body
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#0d2b45';
    ctx.fill();
    ctx.strokeStyle = '#00d4ff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Visor
    ctx.beginPath();
    ctx.arc(0, -1, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#081c30';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,212,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Eyes
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(-4.5, -1, 2.8, 0, Math.PI * 2);
    ctx.arc(4.5,  -1, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = '#00ffff';
    ctx.fill();
    ctx.shadowBlur = 0;

    // Chest detail
    ctx.fillStyle = 'rgba(0,212,255,0.25)';
    ctx.fillRect(-5, 6, 10, 5);

    // Gun
    ctx.rotate(this.angle);

    // Gun body
    ctx.fillStyle = '#3a3a4a';
    ctx.beginPath();
    ctx.roundRect(8, -5, 16, 10, 2);
    ctx.fill();
    ctx.fillStyle = '#5a5a6a';
    ctx.fillRect(10, -3.5, 12, 7);

    // Barrel
    ctx.fillStyle = '#4a4a5a';
    ctx.fillRect(22, -3, 14, 6);
    ctx.fillStyle = '#6a6a7a';
    ctx.fillRect(23, -2, 12, 4);

    // Grip
    ctx.fillStyle = '#2a2a3a';
    ctx.beginPath();
    ctx.roundRect(10, 4, 8, 8, 2);
    ctx.fill();

    // Muzzle flash
    if (this.muzzleFlashTimer > 0) {
      const t = this.muzzleFlashTimer / 0.1;
      ctx.save();
      ctx.shadowColor = '#ffee00';
      ctx.shadowBlur = 15 * t;
      ctx.beginPath();
      ctx.arc(36, 0, 9 * t, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 238, 0, ${t * 0.7})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(36, 0, 5 * t, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${t})`;
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
