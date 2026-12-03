const GRID_WIDTH = 10;
const GRID_HEIGHT = 20;
const CELL_SIZE = 32;

const PAL = {
    bg: '#0a0820', grid: '#1c1538',
    pink: '#ff5e94', gold: '#ffd86b',
    violet: '#b388ff', white: '#e0e6ff'
};

const COLORS = ['#4dd0ff', '#ffd86b', '#b388ff', '#ff8a3d', '#5f5fff', '#3eea8a', '#ff5e94'];
const SHAPES = [
    [[1,1,1,1]],
    [[1,1],[1,1]],
    [[0,1,0],[1,1,1]],
    [[1,0,0],[1,1,1]],
    [[0,0,1],[1,1,1]],
    [[0,1,1],[1,1,0]],
    [[1,1,0],[0,1,1]]
];

let game = {
    canvas: document.getElementById('gameCanvas'),
    ctx: null,
    nextCanvas: document.getElementById('nextPiece'),
    nextCtx: null,
    grid: [],
    currentPiece: null,
    nextPiece: null,
    score: 0,
    highScore: parseInt(localStorage.getItem('tetris-highscore') || '0', 10),
    lines: 0,
    level: 1,
    blocksPlaced: 0,
    isPaused: false,
    gameOver: false,
    dropSpeed: 0.5,
    baseDropSpeed: 0.5,
    lastDropTime: 0,
    screen: 'title',
    screenAlpha: 0,
    difficulty: localStorage.getItem('tetris-difficulty') || 'medium',
    diffIndex: 1,
    particles: [],
    popups: [],
    shakeAmount: 0, shakeDuration: 0, shakeX: 0, shakeY: 0,
    renderY: 0,
    
    celebrationImg: (() => {
        const img = new Image();
        img.src = "carlos.jpeg"; 
        return img;
    })(),
    celebrating: false,
    celebX: 0,
    celebY: 0,
    celebVx: 4,
    celebVy: -8,
    celebBounces: 0,

    init() {
        this.ctx = this.canvas.getContext('2d');
        this.nextCtx = this.nextCanvas.getContext('2d');
        this.diffIndex = ['easy','medium','hard'].indexOf(this.difficulty);
        if (this.diffIndex < 0) { this.diffIndex = 1; this.difficulty = 'medium'; }
        this.applyDifficulty();
        this.initGrid();
        this.spawn();
        this.draw();
        this.gameLoop();
        this.setupKeyBindings();
    },

    applyDifficulty() {
        this.baseDropSpeed = [0.35, 0.55, 0.85][this.diffIndex];
        this.dropSpeed = this.baseDropSpeed;
    },

    initGrid() {
        this.grid = [];
        for (let y = 0; y < GRID_HEIGHT; y++) {
            this.grid[y] = [];
            for (let x = 0; x < GRID_WIDTH; x++) this.grid[y][x] = 0;
        }
    },

    spawn() {
        if (!this.nextPiece) this.nextPiece = this.newPiece();
        this.currentPiece = this.nextPiece;
        this.nextPiece = this.newPiece();
        this.currentPiece.y = 0;
        this.renderY = 0;
        this.currentPiece.x = Math.floor((GRID_WIDTH - this.currentPiece.shape[0].length) / 2);
        if (this.collides()) {
            this.gameOver = true;
            this.shake(12, 30);
            if (this.score > this.highScore) {
                this.highScore = this.score;
                localStorage.setItem('tetris-highscore', String(this.highScore));
            }
            document.getElementById('gameStatus').textContent = 'GAME OVER!';
            this.screen = 'gameover';
            this.screenAlpha = 0;
        }
        this.drawNext();
    },

    newPiece() {
        const idx = Math.floor(Math.random() * SHAPES.length);
        return { shape: SHAPES[idx], x: 0, y: 0, color: COLORS[idx], rotation: 0 };
    },

    collides(piece = this.currentPiece, x = piece.x, y = piece.y) {
        for (let row = 0; row < piece.shape.length; row++) {
            for (let col = 0; col < piece.shape[row].length; col++) {
                if (piece.shape[row][col] === 0) continue;
                const newX = x + col;
                const newY = y + row;
                if (newX < 0 || newX >= GRID_WIDTH || newY >= GRID_HEIGHT) return true;
                if (newY >= 0 && this.grid[newY][newX] !== 0) return true;
            }
        }
        return false;
    },

    place() {
        for (let row = 0; row < this.currentPiece.shape.length; row++) {
            for (let col = 0; col < this.currentPiece.shape[row].length; col++) {
                if (this.currentPiece.shape[row][col] === 0) continue;
                const x = this.currentPiece.x + col;
                const y = this.currentPiece.y + row;
                if (y >= 0) this.grid[y][x] = this.currentPiece.color;
            }
        }
        this.blocksPlaced++;
        this.shake(2, 8);
        this.clearLines();
    },

    clearLines() {
        const rowsToClear = [];
        for (let y = GRID_HEIGHT - 1; y >= 0; y--) {
            if (this.grid[y].every(cell => cell !== 0)) rowsToClear.push(y);
        }
        const cleared = rowsToClear.length;
        if (cleared > 0) {
            for (const y of rowsToClear) {
                for (let x = 0; x < GRID_WIDTH; x++) {
                    this.emit(x * CELL_SIZE + CELL_SIZE/2, y * CELL_SIZE + CELL_SIZE/2, this.grid[y][x]);
                }
            }
            for (const y of rowsToClear) {
                this.grid.splice(y, 1);
                this.grid.unshift(Array(GRID_WIDTH).fill(0));
            }
            this.lines += cleared;
            const points = [0, 40, 100, 300, 1200];
            const gain = points[cleared] * this.level;
            this.score += gain;
            this.level = Math.floor(this.lines / 10) + 1;
            this.dropSpeed = this.baseDropSpeed + (this.level - 1) * 0.08;
            this.popups.push({ x: this.canvas.width/2, y: this.canvas.height/2, text: ['','SINGLE','DOUBLE','TRIPLE','TETRIS'][cleared] + ' +' + gain, color: cleared === 4 ? PAL.gold : PAL.violet, life: 60, max: 60 });
            this.shake(cleared === 4 ? 14 : 5, cleared === 4 ? 28 : 14);
            
            this.startCelebration();
        } else {
            this.spawn();
        }
    },

    startCelebration() {
        this.celebrating = true;
        this.celebBounces = 0;
        this.celebX = this.canvas.width / 2 - 40;
        this.celebY = this.canvas.height / 2 - 40;
        this.celebVx = (Math.random() > 0.5 ? 1 : -1) * 5;
        this.celebVy = -7;
    },

    emit(x, y, color) {
        for (let i = 0; i < 5; i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 6,
                vy: -Math.random() * 4 - 1,
                life: 40, max: 40,
                size: 2 + Math.random() * 3,
                color: color || PAL.violet,
                gravity: 0.18
            });
        }
        if (this.particles.length > 200) this.particles.splice(0, this.particles.length - 200);
    },

    shake(amount, dur) {
        this.shakeAmount = Math.max(this.shakeAmount, amount);
        this.shakeDuration = Math.max(this.shakeDuration, dur);
    },

    move(dx) {
        const newX = this.currentPiece.x + dx;
        if (!this.collides(this.currentPiece, newX, this.currentPiece.y)) {
            this.currentPiece.x = newX;
        }
    },

    rotate() {
        const originalShape = this.currentPiece.shape;
        const rotated = this.currentPiece.shape[0].map((_, i) => this.currentPiece.shape.map(row => row[i]).reverse());
        this.currentPiece.shape = rotated;
        if (this.collides()) {
            this.currentPiece.shape = originalShape;
        }
    },

    drop() {
        if (!this.collides(this.currentPiece, this.currentPiece.x, this.currentPiece.y + 1)) {
            this.currentPiece.y++;
        } else {
            this.place();
        }
    },

    hardDrop() {
        let dist = 0;
        while (!this.collides(this.currentPiece, this.currentPiece.x, this.currentPiece.y + 1)) {
            this.currentPiece.y++;
            dist++;
        }
        this.score += dist * 2;
        this.shake(4, 12);
        this.place();
    },

    ghostY() {
        let gy = this.currentPiece.y;
        while (!this.collides(this.currentPiece, this.currentPiece.x, gy + 1)) gy++;
        return gy;
    },

    drawBackground() {
        this.ctx.fillStyle = PAL.bg;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        const g = this.ctx.createRadialGradient(this.canvas.width/2, this.canvas.height/2, 20, this.canvas.width/2, this.canvas.height/2, this.canvas.width*0.8);
        g.addColorStop(0, 'rgba(179,136,255,0.08)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = g;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.strokeStyle = PAL.grid;
        this.ctx.lineWidth = 1;
        for (let x = 0; x <= GRID_WIDTH; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * CELL_SIZE + 0.5, 0);
            this.ctx.lineTo(x * CELL_SIZE + 0.5, this.canvas.height);
            this.ctx.stroke();
        }
        for (let y = 0; y <= GRID_HEIGHT; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * CELL_SIZE + 0.5);
            this.ctx.lineTo(this.canvas.width, y * CELL_SIZE + 0.5);
            this.ctx.stroke();
        }
    },

    drawCell(x, y, color) {
        const px = x * CELL_SIZE + 1;
        const py = y * CELL_SIZE + 1;
        const sz = CELL_SIZE - 2;
        const g = this.ctx.createLinearGradient(px, py, px, py + sz);
        g.addColorStop(0, this.lighten(color, 0.4));
        g.addColorStop(1, color);
        this.ctx.fillStyle = g;
        this.ctx.fillRect(px, py, sz, sz);
        this.ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(px + 1.5, py + 1.5, sz - 3, sz - 3);
        this.ctx.strokeStyle = 'rgba(0,0,0,0.55)';
        this.ctx.strokeRect(px + 0.5, py + 0.5, sz - 1, sz - 1);
    },

    lighten(hex, amt) {
        const c = hex.replace('#','');
        const r = parseInt(c.substr(0,2),16);
        const g = parseInt(c.substr(2,2),16);
        const b = parseInt(c.substr(4,2),16);
        const lr = Math.min(255, Math.round(r + (255-r)*amt));
        const lg = Math.min(255, Math.round(g + (255-g)*amt));
        const lb = Math.min(255, Math.round(b + (255-b)*amt));
        return 'rgb(' + lr + ',' + lg + ',' + lb + ')';
    },

    draw() {
        this.ctx.save();
        this.ctx.translate(this.shakeX, this.shakeY);
        this.drawBackground();

        for (let y = 0; y < GRID_HEIGHT; y++) {
            for (let x = 0; x < GRID_WIDTH; x++) {
                if (this.grid[y][x] !== 0) this.drawCell(x, y, this.grid[y][x]);
            }
        }

        if (this.celebrating) {
            this.celebX += this.celebVx;
            this.celebY += this.celebVy;
            this.celebVy += 0.4; // gravity

            const imgSize = 80;

            if (this.celebX <= 0) {
                this.celebX = 0;
                this.celebVx *= -1;
            } else if (this.celebX + imgSize >= this.canvas.width) {
                this.celebX = this.canvas.width - imgSize;
                this.celebVx *= -1;
            }

            if (this.celebY <= 0) {
                this.celebY = 0;
                this.celebVy *= -0.8;
            } else if (this.celebY + imgSize >= this.canvas.height) {
                this.celebY = this.canvas.height - imgSize;
                this.celebVy *= -0.75;
                this.celebBounces++;

                if (this.celebBounces >= 3) {
                    this.celebrating = false;
                    this.spawn(); 
                }
            }

            this.ctx.drawImage(this.celebrationImg, this.celebX, this.celebY, imgSize, imgSize);
        } 
        else {
            if (this.currentPiece && !this.gameOver) {
                const gy = this.ghostY();
                this.ctx.save();
                this.ctx.globalAlpha = 0.25;
                for (let row = 0; row < this.currentPiece.shape.length; row++) {
                    for (let col = 0; col < this.currentPiece.shape[row].length; col++) {
                        if (this.currentPiece.shape[row][col] !== 0) {
                            const x = this.currentPiece.x + col;
                            const y = gy + row;
                            this.ctx.fillStyle = this.currentPiece.color;
                            this.ctx.fillRect(x * CELL_SIZE + 3, y * CELL_SIZE + 3, CELL_SIZE - 6, CELL_SIZE - 6);
                        }
                    }
                }
                this.ctx.restore();
            }

            if (this.currentPiece && !this.gameOver) {
                this.renderY += (this.currentPiece.y - this.renderY) * 0.45;
                const rY = this.renderY;
                this.ctx.save();
                this.ctx.shadowColor = this.currentPiece.color;
                this.ctx.shadowBlur = 14;
                for (let row = 0; row < this.currentPiece.shape.length; row++) {
                    for (let col = 0; col < this.currentPiece.shape[row].length; col++) {
                        if (this.currentPiece.shape[row][col] !== 0) {
                            const x = this.currentPiece.x + col;
                            const y = rY + row;
                            const px = x * CELL_SIZE + 1;
                            const py = y * CELL_SIZE + 1;
                            const sz = CELL_SIZE - 2;
                            const g = this.ctx.createLinearGradient(px, py, px, py + sz);
                            g.addColorStop(0, this.lighten(this.currentPiece.color, 0.45));
                            g.addColorStop(1, this.currentPiece.color);
                            this.ctx.fillStyle = g;
                            this.ctx.fillRect(px, py, sz, sz);
                            this.ctx.strokeStyle = 'rgba(255,255,255,0.55)';
                            this.ctx.lineWidth = 1;
                            this.ctx.strokeRect(px + 1.5, py + 1.5, sz - 3, sz - 3);
                        }
                    }
                }
                this.ctx.restore();
            }
        }            

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx; p.y += p.vy; p.vy += p.gravity || 0;
            p.life--;
            this.ctx.globalAlpha = p.life / p.max;
            this.ctx.fillStyle = p.color;
            this.ctx.fillRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size);
            if (p.life <= 0) this.particles.splice(i, 1);
        }
        this.ctx.globalAlpha = 1;

        for (let i = this.popups.length - 1; i >= 0; i--) {
            const pp = this.popups[i];
            pp.y -= 0.7; pp.life--;
            this.ctx.globalAlpha = pp.life / pp.max;
            this.ctx.font = 'bold 18px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
            this.ctx.textAlign = 'center';
            this.ctx.lineWidth = 3;
            this.ctx.strokeStyle = '#000';
            this.ctx.strokeText(pp.text, pp.x, pp.y);
            this.ctx.fillStyle = pp.color;
            this.ctx.fillText(pp.text, pp.x, pp.y);
            if (pp.life <= 0) this.popups.splice(i, 1);
        }
        this.ctx.globalAlpha = 1;
        this.ctx.textAlign = 'left';

        this.ctx.font = 'bold 18px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        this.ctx.lineWidth = 3;
        this.ctx.strokeStyle = '#000';
        this.ctx.strokeText('SCORE ' + this.score, 8, 22);
        this.ctx.fillStyle = PAL.white;
        this.ctx.fillText('SCORE ' + this.score, 8, 22);

        if (this.isPaused) this.drawPause();
        if (this.screen === 'title') this.drawTitle();
        if (this.screen === 'gameover') this.drawGameOver();

        document.getElementById('score').textContent = this.score.toString().padStart(6, '0');
        document.getElementById('highScore').textContent = this.highScore.toString().padStart(6, '0');
        document.getElementById('level').textContent = this.level;
        document.getElementById('lines').textContent = this.lines;
        document.getElementById('blocksPlaced').textContent = this.blocksPlaced;
        document.getElementById('dropSpeed').textContent = this.dropSpeed.toFixed(2) + 'x';
        document.getElementById('difficultyLabel').textContent = this.difficulty.charAt(0).toUpperCase() + this.difficulty.slice(1);

        this.ctx.restore();

        if (this.shakeDuration > 0) {
            this.shakeDuration--;
            const decay = Math.exp(-0.05 * (30 - this.shakeDuration));
            this.shakeX = (Math.random() - 0.5) * this.shakeAmount * decay;
            this.shakeY = (Math.random() - 0.5) * this.shakeAmount * decay;
            if (this.shakeDuration <= 0) { this.shakeAmount = 0; this.shakeX = 0; this.shakeY = 0; }
        }
        this.screenAlpha = Math.min(1, this.screenAlpha + 0.04);
    },                

    drawPause() {
        this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.fillStyle = PAL.white;
        this.ctx.font = 'bold 30px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('PAUSED', this.canvas.width/2, this.canvas.height/2);
        this.ctx.textAlign = 'left';
    },

    drawTitle() {
        this.ctx.globalAlpha = this.screenAlpha;
        this.ctx.fillStyle = 'rgba(10,8,32,0.85)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = PAL.violet;
        this.ctx.shadowBlur = 18;
        this.ctx.fillStyle = PAL.violet;
        this.ctx.font = 'bold 42px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        this.ctx.fillText('TETRIS', this.canvas.width/2, 120);
        this.ctx.shadowBlur = 0;
        this.ctx.font = 'bold 16px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        this.ctx.fillStyle = PAL.white;
        this.ctx.fillText('DIFFICULTY: ' + this.difficulty.toUpperCase(), this.canvas.width/2, 170);
        this.ctx.font = '11px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        this.ctx.fillStyle = PAL.gold;
        this.ctx.fillText('1=Easy  2=Med  3=Hard', this.canvas.width/2, 192);
        this.ctx.fillStyle = PAL.white;
        this.ctx.font = '12px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        const lines = [
            'Arrows move / soft-drop',
            'Z X rotate   SPACE hard-drop',
            'P pause',
            '',
            'Press ENTER to start'
        ];
        lines.forEach((l, i) => this.ctx.fillText(l, this.canvas.width/2, 232 + i * 22));
        this.ctx.textAlign = 'left';
        this.ctx.globalAlpha = 1;
    },

    drawGameOver() {
        this.ctx.globalAlpha = this.screenAlpha;
        this.ctx.fillStyle = 'rgba(10,8,32,0.9)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = PAL.pink;
        this.ctx.shadowBlur = 18;
        this.ctx.fillStyle = PAL.pink;
        this.ctx.font = 'bold 36px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        this.ctx.fillText('GAME OVER', this.canvas.width/2, this.canvas.height/2 - 50);
        this.ctx.shadowBlur = 0;
        this.ctx.fillStyle = PAL.white;
        this.ctx.font = 'bold 18px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        this.ctx.fillText('Final: ' + this.score, this.canvas.width/2, this.canvas.height/2);
        this.ctx.fillStyle = PAL.gold;
        this.ctx.fillText('High: ' + this.highScore, this.canvas.width/2, this.canvas.height/2 + 26);
        this.ctx.fillStyle = PAL.violet;
        this.ctx.font = '13px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        this.ctx.fillText('Press ENTER to restart', this.canvas.width/2, this.canvas.height/2 + 60);
        this.ctx.textAlign = 'left';
        this.ctx.globalAlpha = 1;
    },

    drawNext() {
        this.nextCtx.fillStyle = PAL.bg;
        this.nextCtx.fillRect(0, 0, 100, 100);
        const piece = this.nextPiece;
        const startX = (100 - piece.shape[0].length * 20) / 2;
        const startY = (100 - piece.shape.length * 20) / 2;
        this.nextCtx.save();
        this.nextCtx.shadowColor = piece.color;
        this.nextCtx.shadowBlur = 10;
        for (let row = 0; row < piece.shape.length; row++) {
            for (let col = 0; col < piece.shape[row].length; col++) {
                if (piece.shape[row][col] !== 0) {
                    const px = startX + col * 20;
                    const py = startY + row * 20;
                    const g = this.nextCtx.createLinearGradient(px, py, px, py + 18);
                    g.addColorStop(0, this.lighten(piece.color, 0.4));
                    g.addColorStop(1, piece.color);
                    this.nextCtx.fillStyle = g;
                    this.nextCtx.fillRect(px, py, 18, 18);
                    this.nextCtx.strokeStyle = 'rgba(255,255,255,0.5)';
                    this.nextCtx.strokeRect(px + 1, py + 1, 16, 16);
                }
            }
        }
        this.nextCtx.restore();
    },

    gameLoop() {
        const now = Date.now();
        const deltaTime = (now - this.lastDropTime) / 1000;
        if (this.screen === 'playing' && !this.gameOver && !this.isPaused && !this.celebrating && deltaTime > 1 / this.dropSpeed) {
            this.drop();
            this.lastDropTime = now;
        }
        if (this.screen !== 'playing') this.lastDropTime = now;
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    },

    setDifficulty(idx) {
        this.diffIndex = idx;
        this.difficulty = ['easy','medium','hard'][idx];
        localStorage.setItem('tetris-difficulty', this.difficulty);
        this.applyDifficulty();
    },

    startGame() {
        this.screen = 'playing';
        this.lastDropTime = Date.now();
        document.getElementById('gameStatus').textContent = 'Playing';
    },

    setupKeyBindings() {
        document.addEventListener('keydown', (e) => {
            if (this.screen === 'title') {
                if (e.key === '1') this.setDifficulty(0);
                if (e.key === '2') this.setDifficulty(1);
                if (e.key === '3') this.setDifficulty(2);
                if (e.key === 'Enter' || e.key === ' ') { this.startGame(); e.preventDefault(); return; }
            }
            if (this.screen === 'gameover' && e.key === 'Enter') { this.restart(); return; }

            // Block controls during celebration, pause, or game over
            if (this.gameOver || this.isPaused || this.celebrating) {
                if (e.key === 'p' || e.key === 'P') this.togglePause();
                return;
            }
            if (this.screen !== 'playing') return;
            switch(e.key) {
                case 'ArrowLeft': this.move(-1); break;
                case 'ArrowRight': this.move(1); break;
                case 'z': case 'Z': this.rotate(); break;
                case 'x': case 'X': this.rotate(); this.rotate(); this.rotate(); break;
                case ' ': this.hardDrop(); e.preventDefault(); break;
                case 'p': case 'P': this.togglePause(); break;
                case 'ArrowDown': this.drop(); break;
            }
        });
    },

    togglePause() {
        if (!this.gameOver) {
            this.isPaused = !this.isPaused;
            document.getElementById('gameStatus').textContent = this.isPaused ? 'PAUSED' : 'Playing';
        }
    },

    restart() {
        this.initGrid();
        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.blocksPlaced = 0;
        this.applyDifficulty();
        this.gameOver = false;
        this.isPaused = false;
        this.celebrating = false;
        this.particles = [];
        this.popups = [];
        this.lastDropTime = Date.now();
        this.screen = 'title';
        this.screenAlpha = 0;
        this.nextPiece = null;
        document.getElementById('gameStatus').textContent = 'Ready to play';
        this.spawn();
        this.draw();
    }
};

game.init();
