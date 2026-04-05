const LEVELS = [
  {
    num: 1, title: 'SECTOR 1',
    totalEnemies: 10, spawnRate: 2.2,
    types: ['runner'], weights: [1.0],
    briefing: 'HOSTILES INCOMING'
  },
  {
    num: 2, title: 'SECTOR 2',
    totalEnemies: 18, spawnRate: 1.7,
    types: ['runner', 'fast'], weights: [0.6, 0.4],
    briefing: 'FAST UNITS DETECTED'
  },
  {
    num: 3, title: 'SECTOR 3',
    totalEnemies: 25, spawnRate: 1.4,
    types: ['runner', 'fast', 'tank'], weights: [0.5, 0.3, 0.2],
    briefing: 'HEAVY ARMOUR DEPLOYED'
  },
  {
    num: 4, title: 'SECTOR 4',
    totalEnemies: 30, spawnRate: 1.1,
    types: ['runner', 'fast', 'tank', 'shooter'], weights: [0.3, 0.3, 0.2, 0.2],
    briefing: 'ENEMIES ARE RETURNING FIRE'
  },
  {
    num: 5, title: 'FINAL SECTOR',
    totalEnemies: 40, spawnRate: 0.85,
    types: ['runner', 'fast', 'tank', 'shooter'], weights: [0.22, 0.25, 0.28, 0.25],
    briefing: 'ALL UNITS — LAST STAND'
  }
];

class LevelManager {
  constructor() {
    this.index = 0;
    this.spawnTimer = 1.0;
    this.spawned = 0;
  }

  get config() { return LEVELS[this.index]; }
  get isLast() { return this.index >= LEVELS.length - 1; }
  get allSpawned() { return this.spawned >= this.config.totalEnemies; }

  reset() {
    this.index = 0;
    this.spawnTimer = 1.0;
    this.spawned = 0;
  }

  startLevel(index) {
    this.index = index;
    this.spawnTimer = 1.2;
    this.spawned = 0;
  }

  nextLevel() {
    if (!this.isLast) {
      this.startLevel(this.index + 1);
      return true;
    }
    return false;
  }

  update(dt, canvasW, canvasH) {
    if (this.allSpawned) return null;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return null;
    this.spawnTimer = this.config.spawnRate;
    return this._spawn(canvasW, canvasH);
  }

  _pickType() {
    const r = Math.random();
    let cum = 0;
    const { types, weights } = this.config;
    for (let i = 0; i < types.length; i++) {
      cum += weights[i];
      if (r < cum) return types[i];
    }
    return types[0];
  }

  _spawn(canvasW, canvasH) {
    this.spawned++;
    const edge = Math.floor(Math.random() * 4);
    const m = 50;
    let x, y;
    switch (edge) {
      case 0: x = Math.random() * canvasW; y = -m; break;
      case 1: x = canvasW + m; y = Math.random() * canvasH; break;
      case 2: x = Math.random() * canvasW; y = canvasH + m; break;
      default: x = -m; y = Math.random() * canvasH; break;
    }
    return new Enemy(x, y, this._pickType());
  }
}
