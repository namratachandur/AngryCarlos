const COLS = 10;                                        
const ROWS = 20;                                        
const SIZE = 32;                                        

const COLORS = ['#4dd0ff', '#ffd86b', '#b388ff', '#ff8a3d', '#5f5fff', '#3eea8a', '#ff5e94']; 
const SHAPES = [                                        
    [[1, 1, 1, 1]],                                     
    [[1, 1], [1, 1]],                                  
    [[0, 1, 0], [1, 1, 1]],                             
    [[1, 0, 0], [1, 1, 1]],                            
    [[0, 0, 1], [1, 1, 1]],                           
    [[0, 1, 1], [1, 1, 0]],                 
    [[1, 1, 0], [0, 1, 1]]              
];                    

const game = {          
    canvas: document.getElementById('gameCanvas'),   
    ctx: null,                                    
    nextCanvas: document.getElementById('nextPiece'),  
    nextCtx: null,                     
    grid: [],                     
    current: null,                       
    next: null,                      
    score: 0,                       
    lines: 0,                             
    paused: false,        
    over: false,                               
    lastDrop: 0,                                
    particles: [],                                

    celebrationImg: (() => {                  // Initiating Carlos 1
        const img = new Image();               
        img.src = 'carlos.jpeg';                
        return img;                             
    })(),                                         
    celebrating: false,                         
    celebX: 0,                                   
    celebY: 0,                                 
    celebVx: 4,                               
    celebVy: -8,                                
    celebBounces: 0,   
    
    celebrationImg2: (() => {                   // Initiating Carlos 2
        const img = new Image();
        img.src = 'carlos2.png';
        return img;
    })(),
    celeb2X: 0,
    celeb2Y: 0,
    celeb2Vx: -5,
    celeb2Vy: -7,

    init() {                                       
        this.ctx = this.canvas.getContext('2d');     
        this.nextCtx = this.nextCanvas.getContext('2d');
        this.resetGrid();                          
        this.next = this.newPiece();        
        this.spawn();                               
        this.bindKeys();                       
        this.blindTouch();                       // To play on the phone
        this.lastDrop = Date.now();             
        this.loop();                                 
    },                                   

    resetGrid() {                                  
        this.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0)); 
    },                                           

    newPiece() {                              
        const i = Math.floor(Math.random() * SHAPES.length); 
        const shape = SHAPES[i];              
        return {                                 
            shape,                                  
            color: COLORS[i],                     
            x: Math.floor((COLS - shape[0].length) / 2),
            y: 0                         
        };                                  
    },                                      

    spawn() {                                     
        this.current = this.next;                
        this.next = this.newPiece();           
        if (this.collides(this.current, this.current.x, this.current.y)) { 
            this.over = true;                        
            document.getElementById('status').textContent = 'Game Over'; 
        }                                   
        this.drawNext();                         
    },                                        

    collides(piece, x, y) {                       
        for (let r = 0; r < piece.shape.length; r++) {  
            for (let c = 0; c < piece.shape[r].length; c++) {
                if (!piece.shape[r][c]) continue;   
                const nx = x + c;                
                const ny = y + r;                 
                if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
                if (ny >= 0 && this.grid[ny][nx]) return true;
            }                               
        }                                      
        return false;               
    },                  

    lock() {                                        
        const { shape, x, y, color } = this.current;  
        for (let r = 0; r < shape.length; r++) {     
            for (let c = 0; c < shape[r].length; c++) {
                if (shape[r][c] && y + r >= 0) {    
                    this.grid[y + r][x + c] = color;  
                }                     
            }                         
        }                                    
        this.clearLines();         
    },                                          

    clearLines() {                            
        const fullRows = [];                        
        for (let r = ROWS - 1; r >= 0; r--) {       
            if (this.grid[r].every(cell => cell !== 0)) fullRows.push(r); 
        }                                    

        if (fullRows.length > 0) {                   
            for (const r of fullRows) {             
                for (let c = 0; c < COLS; c++) {    
                    this.emitConfetti(c * SIZE + SIZE / 2, r * SIZE + SIZE / 2, this.grid[r][c]); 
                }                            
            }                                      

            for (const r of fullRows) {           
                this.grid.splice(r, 1);              
                this.grid.unshift(Array(COLS).fill(0)); 
            }                                         

            const points = [0, 100, 300, 500, 800];   
            this.lines += fullRows.length;            
            this.score += points[fullRows.length];  
            this.startCelebration();                 
        } else {                                      
            this.spawn();                           
        }                                            
    },                                             

    emitConfetti(x, y, color) {                      
        for (let i = 0; i < 5; i++) {                
            this.particles.push({                   
                x, y,                                  
                vx: (Math.random() - 0.5) * 6,      
                vy: -Math.random() * 4 - 1,        
                life: 40,                           
                max: 40,                           
                size: 2 + Math.random() * 3,      
                color                               
            });                                   
        }                                            
        if (this.particles.length > 200) {           
            this.particles.splice(0, this.particles.length - 200); 
        }                                   
    },                                               

    startCelebration() {                             
        this.celebrating = true;                     // Make celebrating TRUE   
        this.celebBounces = 0;    
        const imgSize = 80;

        this.celebX = this.canvas.width / 2 - 40;       
        this.celebY = this.canvas.height / 2 - 40;     
        this.celebVx = (Math.random() > 0.5 ? 1 : -1) * (3 + Math.random() * 4);           // Randomize x component for carlos 1
        this.celebVy = -(5 + Math.random() * 4);                                           // Randomize x component for carlos 2

        this.celeb2X = this.canvas.width -imgSize - 20;       
        this.celeb2Y = this.canvas.height / 2 - 40;     
        this.celeb2Vx = -(3 + Math.random() * 4);                                         // Randomize x component for carlos 2
        this.celeb2Vy = -(5 + Math.random() * 4);                                         // Randomize x component for carlos 2
    },                                               

    move(dx) {                                       
        if (this.paused || this.over || this.celebrating) return; 
        if (!this.collides(this.current, this.current.x + dx, this.current.y)) { 
            this.current.x += dx;                  
        }                                            
    },                                               

    rotate() {                                        
        if (this.paused || this.over || this.celebrating) return; 
        const old = this.current.shape;               
        this.current.shape = old[0].map((_, i) => old.map(row => row[i]).reverse()); 
        if (this.collides(this.current, this.current.x, this.current.y)) { 
            this.current.shape = old;              
        }                                        
    },                                           

    drop() {                                         
        if (this.paused || this.over || this.celebrating) return; 
        if (!this.collides(this.current, this.current.x, this.current.y + 1)) { 
            this.current.y++;                     
        } else {                                  
            this.lock();                          
        }                                           
    },                                            

    hardDrop() {                                   
        if (this.paused || this.over || this.celebrating) return;
        while (!this.collides(this.current, this.current.x, this.current.y + 1)) { 
            this.current.y++;                       
            this.score += 2;                    
        }                                          
        this.lock();                                 
    },                                                 

    drawBlock(ctx, x, y, color, cellSize = SIZE) {
        ctx.fillStyle = color;                   
        ctx.fillRect(x * cellSize + 1, y * cellSize + 1, cellSize - 2, cellSize - 2); 
    },                                            

    drawPiece(ctx, piece, offsetX = 0, offsetY = 0, cellSize = SIZE) { 
        piece.shape.forEach((row, r) => {             
            row.forEach((cell, c) => {             
                if (cell) this.drawBlock(ctx, offsetX + c, offsetY + r, piece.color, cellSize); 
            });                              
        });                                      
    },                                                 

    draw() {                                           
        this.ctx.fillStyle = '#0a0820';              
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.strokeStyle = '#1c1538';               
        for (let x = 0; x <= COLS; x++) {            
            this.ctx.beginPath();                 
            this.ctx.moveTo(x * SIZE, 0);         
            this.ctx.lineTo(x * SIZE, this.canvas.height); 
            this.ctx.stroke();               
        }                                         
        for (let y = 0; y <= ROWS; y++) {          
            this.ctx.beginPath();               
            this.ctx.moveTo(0, y * SIZE);          
            this.ctx.lineTo(this.canvas.width, y * SIZE); 
            this.ctx.stroke();
        }                                     

        for (let r = 0; r < ROWS; r++) {      
            for (let c = 0; c < COLS; c++) {         
                if (this.grid[r][c]) this.drawBlock(this.ctx, c, r, this.grid[r][c]); 
            }                                           
        }                                           

        if (this.celebrating) {                        
            const imgSize = 80;                       

            this.celebX += this.celebVx;              
            this.celebY += this.celebVy;             
            this.celebVy += 0.4;                      
            if (this.celebX <= 0) {                    
                this.celebX = 0;                       
                this.celebVx = Math.abs(this.celebVx) * (0.85 + Math.random() * 0.35); 
            } else if (this.celebX + imgSize >= this.canvas.width) { 
                this.celebX = this.canvas.width - imgSize; 
                this.celebVx = -Math.abs(this.celebVx) * (0.85 + Math.random() * 0.35);
            }

            if (this.celebY <= 0) {                  
                this.celebY = 0;                      
                this.celebVy *= -0.8;                  
            } else if (this.celebY + imgSize >= this.canvas.height) { 
                this.celebY = this.canvas.height - imgSize; 
                this.celebVy *= -0.75;                 
                this.celebVx += (Math.random() - 0.5) * 3; 
                this.celebBounces++;              
                if (this.celebBounces >= 3) {         
                    this.celebrating = false;      
                    this.lastDrop = Date.now();       
                    this.spawn();                  
                }
            }

            this.celeb2X += this.celeb2Vx;           
            this.celeb2Y += this.celeb2Vy;           
            this.celeb2Vy += 0.4;                  

            if (this.celeb2X <= 0) {                 
                this.celeb2X = 0;                 
                this.celeb2Vx = Math.abs(this.celeb2Vx) * (0.85 + Math.random() * 0.35); 
            } else if (this.celeb2X + imgSize >= this.canvas.width) { 
                this.celeb2X = this.canvas.width - imgSize; 
                this.celeb2Vx = -Math.abs(this.celeb2Vx) * (0.85 + Math.random() * 0.35); 
            }

            if (this.celeb2Y <= 0) {                 
                this.celeb2Y = 0;                 
                this.celeb2Vy *= -0.8;              
            } else if (this.celeb2Y + imgSize >= this.canvas.height) { 
                this.celeb2Y = this.canvas.height - imgSize; 
                this.celeb2Vy *= -0.75;       
                this.celeb2Vx += (Math.random() - 0.5) * 3; 
            }

            this.ctx.drawImage(this.celebrationImg, this.celebX, this.celebY, imgSize, imgSize); 
            this.ctx.drawImage(this.celebrationImg2, this.celeb2X, this.celeb2Y, imgSize, imgSize); 
        } else if (this.current && !this.over) {
            this.drawPiece(this.ctx, this.current, this.current.x, this.current.y);
        }                                     

        for (let i = this.particles.length - 1; i >= 0; i--) { 
            const p = this.particles[i];      
            p.x += p.vx;                            
            p.y += p.vy;                              
            p.vy += 0.18;                           
            p.life--;                               
            this.ctx.globalAlpha = p.life / p.max;     
            this.ctx.fillStyle = p.color;            
            this.ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); 
            if (p.life <= 0) this.particles.splice(i, 1); 
        }                                       
        this.ctx.globalAlpha = 1;               

        document.getElementById('score').textContent = this.score; 
        document.getElementById('lines').textContent = this.lines; 
    },                                             

    drawNext() {                                       
        this.nextCtx.fillStyle = '#0a0820';           
        this.nextCtx.fillRect(0, 0, 100, 100);     
        if (!this.next) return;                       
        const cell = 20;                            
        const ox = (100 - this.next.shape[0].length * cell) / 2 / cell; 
        const oy = (100 - this.next.shape.length * cell) / 2 / cell; 
        this.drawPiece(this.nextCtx, this.next, ox, oy, cell);
    },                                         

    loop() {                                         
        const now = Date.now();                        
        if (!this.paused && !this.over && !this.celebrating && now - this.lastDrop > 700) { 
            this.drop();                               
            this.lastDrop = now;                      
        }                                            
        this.draw();                                
        requestAnimationFrame(() => this.loop());     
    },                                            

    bindKeys() {                                    
        document.addEventListener('keydown', (e) => {  
            if (e.key === 'ArrowLeft') this.move(-1);  
            else if (e.key === 'ArrowRight') this.move(1); 
            else if (e.key === 'ArrowDown') this.drop(); 
            else if (e.key === 'ArrowUp' || e.key === 'z' || e.key === 'Z') this.rotate(); 
            else if (e.key === ' ') { e.preventDefault(); this.hardDrop(); } 
            else if (e.key === 'p' || e.key === 'P') this.togglePause(); 
        });                                          
    },                                                  

    blindTouch() {
        let startX = 0;
        let startY = 0;
        let lastMoveX = 0;

        this.canvas.addEventListener('touchstart', (e) => {
            if (this.paused || this.over || this.celebrating) return;
            e.preventDefault();
            const touch = e.touches[0];
            startX = lastMoveX = touch.clientX;
            startY = touch.clientY;
        }, { passive: false });

        this.canvas.addEventListener('touchmove', (e) => {
            if (this.paused || this.over || this.celebrating) return;
            e.preventDefault();
            const touch = e.touches[0];
            const stepSize = 28; 
            const diffX = touch.clientX - lastMoveX;

            if (Math.abs(diffX) >= stepSize) {
                this.move(diffX > 0 ? 1 : -1); 
                lastMoveX = touch.clientX;
            }
        }, { passive: false });

        this.canvas.addEventListener('touchend', (e) => {
            if (this.paused || this.over || this.celebrating) return;
            e.preventDefault();
            const touch = e.changedTouches[0];
            const totalX = touch.clientX - startX;
            const totalY = touch.clientY - startY;

            // Tap (very little movement) = rotate piece
            if (Math.abs(totalX) < 15 && Math.abs(totalY) < 15) {
                this.rotate();
            }
            // Fast downward swipe = hard drop
            else if (totalY > 45 && Math.abs(totalY) > Math.abs(totalX)) {
                this.hardDrop();
            }
        }, { passive: false });
    },

    togglePause() {                                 
        if (this.over) return;                       
        this.paused = !this.paused;                   
        document.getElementById('status').textContent = this.paused ? 'Paused' : 'Playing';
    },                                            

    restart() {                                    
        this.resetGrid();                           
        this.score = 0;                        
        this.lines = 0;                          
        this.paused = false;                          
        this.over = false;                           
        this.celebrating = false;                  
        this.particles = [];                         
        this.lastDrop = Date.now();                 
        this.next = this.newPiece();              
        this.spawn();                             
        document.getElementById('status').textContent = 'Playing'; 
    }                                          
};                                  

game.init();               
