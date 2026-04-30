class BallGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvasContainer = document.getElementById('canvas-container');
        
        // 游戏状态
        this.gameState = 'menu'; // menu, playing, paused, gameover, levelup
        this.currentLevel = 1;
        this.score = 0;
        this.levelScore = 0;
        
        // 音频系统
        this.audioContext = null;
        this.masterGain = null;
        this.backgroundMusicNode = null;
        this.isMusicPlaying = false;
        this.isSoundEnabled = true;
        
        // 游戏对象
        this.player = null;
        this.enemies = [];
        this.energyBalls = [];
        
        // 输入控制
        this.mouseX = 0;
        this.mouseY = 0;
        this.touchX = 0;
        this.touchY = 0;
        this.isTouching = false;
        
        // 玩家信息
        this.playerName = '';
        this.playerAvatar = '';
        
        // 游戏配置
        this.gameConfig = {
            baseRadius: 20,
            maxRadius: 150,
            baseSpeed: 4,
            minSpeed: 1,
            energyValue: 10,
            enemyBaseCount: 5,
            energyBaseCount: 20
        };
        
        // 颜色配置
        this.colors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
            '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
            '#F8B739', '#52B788', '#FF9FF3', '#54A0FF', '#5F27CD'
        ];
        
        // 昵称库
        this.names = [
            '闪电球王', '极速闪电', '贪吃小球', '无敌球霸', '滚动之王',
            '速度之星', '灵活小球', '超级球迷', '球球达人', '游戏高手',
            '小小球手', '大胃球球', '飞速滚球', '球体大师', '圆滚滚',
            '小胖球', '快如闪电', '球中豪杰', '滚动高手', '球球先锋',
            '可爱小球', '勇敢球球', '智慧球王', '快乐滚动', '球技非凡'
        ];
        
        // 关卡配置
        this.levelConfigs = this.generateLevelConfigs();
        
        this.init();
    }
    
    generateLevelConfigs() {
        const configs = [];
        for (let i = 1; i <= 100; i++) {
            configs.push({
                level: i,
                enemyCount: Math.min(5 + Math.floor(i * 0.8), 20),
                energyCount: Math.min(40 + i * 3, 100),
                enemyBaseSize: Math.min(1 + i * 0.05, 1.8),
                enemySpeedMultiplier: Math.min(1 + i * 0.03, 2),
                aiAggression: Math.min(0.5 + i * 0.03, 0.9)
            });
        }
        return configs;
    }
    
    init() {
        this.setupCanvas();
        this.setupEventListeners();
        this.generatePlayerInfo();
        this.updatePlayerDisplay();
        this.initAudio();
        this.gameLoop();
    }
    
    initAudio() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContext();
            this.masterGain = this.audioContext.createGain();
            this.masterGain.gain.value = 0.3;
            this.masterGain.connect(this.audioContext.destination);
        } catch (e) {
            console.log('Web Audio API not supported:', e);
            this.isSoundEnabled = false;
        }
    }
    
    playBackgroundMusic() {
        if (!this.isSoundEnabled || !this.audioContext || this.isMusicPlaying) return;
        
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
        
        this.isMusicPlaying = true;
        
        // 创建简单的背景音乐（使用正弦波生成旋律）
        this.playMusicLoop();
    }
    
    playMusicLoop() {
        if (!this.isSoundEnabled || !this.isMusicPlaying || this.gameState !== 'playing') {
            this.isMusicPlaying = false;
            return;
        }
        
        // C大调音阶
        const notes = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25];
        const note = notes[Math.floor(Math.random() * notes.length)];
        const duration = 0.3 + Math.random() * 0.3;
        
        this.playTone(note, duration, 0.1, 'sine');
        
        // 循环播放
        setTimeout(() => {
            if (this.isMusicPlaying && this.gameState === 'playing') {
                this.playMusicLoop();
            }
        }, duration * 1000 + 200);
    }
    
    stopBackgroundMusic() {
        this.isMusicPlaying = false;
    }
    
    playTone(frequency, duration, volume, type = 'sine') {
        if (!this.isSoundEnabled || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.type = type;
        oscillator.frequency.value = frequency;
        
        gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(this.masterGain || this.audioContext.destination);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }
    
    playEatEnergySound() {
        // 吃掉能量球的音效 - 高音上升
        this.playTone(600 + Math.random() * 200, 0.15, 0.2, 'sine');
        setTimeout(() => {
            this.playTone(800 + Math.random() * 200, 0.1, 0.15, 'sine');
        }, 50);
    }
    
    playEatEnemySound() {
        // 吃掉敌人的音效 - 低音下降
        this.playTone(300, 0.3, 0.3, 'square');
        setTimeout(() => {
            this.playTone(200, 0.2, 0.2, 'square');
        }, 100);
        setTimeout(() => {
            this.playTone(100, 0.3, 0.15, 'sawtooth');
        }, 200);
    }
    
    playCollisionSound() {
        // 碰撞音效
        this.playTone(150, 0.1, 0.2, 'triangle');
    }
    
    playGameOverSound() {
        // 游戏结束音效
        this.playTone(400, 0.3, 0.3, 'sawtooth');
        setTimeout(() => {
            this.playTone(300, 0.3, 0.25, 'sawtooth');
        }, 200);
        setTimeout(() => {
            this.playTone(200, 0.5, 0.2, 'sawtooth');
        }, 400);
    }
    
    playLevelCompleteSound() {
        // 关卡完成音效 - 上升音阶
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((note, index) => {
            setTimeout(() => {
                this.playTone(note, 0.2, 0.25, 'sine');
            }, index * 100);
        });
    }
    
    playButtonSound() {
        // 按钮点击音效
        this.playTone(800, 0.1, 0.15, 'sine');
    }
    
    setupCanvas() {
        const container = this.canvasContainer;
        let size = Math.min(container.clientWidth, container.clientHeight);
        
        // 如果容器尺寸为0（可能是隐藏状态），使用默认尺寸
        if (size <= 0) {
            size = Math.min(window.innerWidth, window.innerHeight, 600);
        }
        
        this.canvas.width = size;
        this.canvas.height = size;
        
        // 游戏世界边界（正方形）
        this.worldPadding = 10;
        this.worldMinX = this.worldPadding;
        this.worldMaxX = this.canvas.width - this.worldPadding;
        this.worldMinY = this.worldPadding;
        this.worldMaxY = this.canvas.height - this.worldPadding;
        this.worldCenterX = this.canvas.width / 2;
        this.worldCenterY = this.canvas.height / 2;
    }
    
    setupEventListeners() {
        // 窗口大小变化
        window.addEventListener('resize', () => this.setupCanvas());
        
        // 鼠标控制
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });
        
        // 触摸控制
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.isTouching = true;
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            this.touchX = touch.clientX - rect.left;
            this.touchY = touch.clientY - rect.top;
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (this.isTouching) {
                const touch = e.touches[0];
                const rect = this.canvas.getBoundingClientRect();
                this.touchX = touch.clientX - rect.left;
                this.touchY = touch.clientY - rect.top;
            }
        });
        
        this.canvas.addEventListener('touchend', () => {
            this.isTouching = false;
        });
        
        // 按钮事件
        document.getElementById('start-btn').addEventListener('click', () => {
            this.playButtonSound();
            this.startGame();
        });
        document.getElementById('pause-btn').addEventListener('click', () => {
            this.playButtonSound();
            this.pauseGame();
        });
        document.getElementById('resume-btn').addEventListener('click', () => {
            this.playButtonSound();
            this.resumeGame();
        });
        document.getElementById('restart-btn').addEventListener('click', () => {
            this.playButtonSound();
            this.restartGame();
        });
        document.getElementById('menu-btn').addEventListener('click', () => {
            this.playButtonSound();
            this.goToMenu();
        });
        document.getElementById('retry-btn').addEventListener('click', () => {
            this.playButtonSound();
            this.restartGame();
        });
        document.getElementById('back-menu-btn').addEventListener('click', () => {
            this.playButtonSound();
            this.goToMenu();
        });
        document.getElementById('next-level-btn').addEventListener('click', () => {
            this.playButtonSound();
            this.nextLevel();
        });
    }
    
    generatePlayerInfo() {
        // 随机昵称
        this.playerName = this.names[Math.floor(Math.random() * this.names.length)];
        
        // 随机头像颜色
        const avatarColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#DDA0DD'];
        const avatarColor = avatarColors[Math.floor(Math.random() * avatarColors.length)];
        
        // 创建头像canvas
        const avatarCanvas = document.createElement('canvas');
        avatarCanvas.width = 100;
        avatarCanvas.height = 100;
        const avatarCtx = avatarCanvas.getContext('2d');
        
        // 绘制圆形头像
        avatarCtx.fillStyle = avatarColor;
        avatarCtx.beginPath();
        avatarCtx.arc(50, 50, 45, 0, Math.PI * 2);
        avatarCtx.fill();
        
        // 绘制笑脸
        avatarCtx.fillStyle = 'white';
        avatarCtx.beginPath();
        avatarCtx.arc(35, 40, 8, 0, Math.PI * 2);
        avatarCtx.arc(65, 40, 8, 0, Math.PI * 2);
        avatarCtx.fill();
        
        avatarCtx.fillStyle = '#333';
        avatarCtx.beginPath();
        avatarCtx.arc(35, 40, 4, 0, Math.PI * 2);
        avatarCtx.arc(65, 40, 4, 0, Math.PI * 2);
        avatarCtx.fill();
        
        avatarCtx.strokeStyle = '#333';
        avatarCtx.lineWidth = 3;
        avatarCtx.beginPath();
        avatarCtx.arc(50, 50, 25, 0.2 * Math.PI, 0.8 * Math.PI);
        avatarCtx.stroke();
        
        this.playerAvatar = avatarCanvas.toDataURL();
    }
    
    updatePlayerDisplay() {
        document.getElementById('player-name').textContent = this.playerName;
        document.getElementById('player-avatar').src = this.playerAvatar;
    }
    
    startGame() {
        this.gameState = 'playing';
        this.currentLevel = 1;
        this.score = 0;
        this.levelScore = 0;
        this.showScreen('game-screen');
        this.setupCanvas();
        this.initLevel();
        this.playBackgroundMusic();
    }
    
    initLevel() {
        const config = this.levelConfigs[this.currentLevel - 1];
        
        // 创建玩家
        this.player = {
            x: this.worldCenterX,
            y: this.worldCenterY,
            radius: this.gameConfig.baseRadius,
            targetRadius: this.gameConfig.baseRadius,
            vx: 0,
            vy: 0,
            color: this.colors[Math.floor(Math.random() * this.colors.length)],
            name: this.playerName
        };
        
        // 创建敌人
        this.enemies = [];
        for (let i = 0; i < config.enemyCount; i++) {
            this.enemies.push(this.createEnemy(config));
        }
        
        // 创建能量球
        this.energyBalls = [];
        for (let i = 0; i < config.energyCount; i++) {
            this.energyBalls.push(this.createEnergyBall());
        }
        
        this.updateGameInfo();
    }
    
    createEnemy(config) {
        // 确保敌人位置不与玩家重叠
        let x, y, distance;
        const margin = 50;
        do {
            // 正方形区域内随机位置
            x = this.worldMinX + margin + Math.random() * (this.worldMaxX - this.worldMinX - margin * 2);
            y = this.worldMinY + margin + Math.random() * (this.worldMaxY - this.worldMinY - margin * 2);
            distance = Math.sqrt(Math.pow(x - this.worldCenterX, 2) + Math.pow(y - this.worldCenterY, 2));
        } while (distance < this.gameConfig.baseRadius * 3);
        
        // 随机大小，有些比玩家大，有些比玩家小
        const sizeFactor = config.enemyBaseSize * (0.8 + Math.random() * 0.6);
        const radius = this.gameConfig.baseRadius * sizeFactor;
        
        return {
            x: x,
            y: y,
            radius: radius,
            targetRadius: radius,
            vx: (Math.random() - 0.5) * config.enemySpeedMultiplier * 2,
            vy: (Math.random() - 0.5) * config.enemySpeedMultiplier * 2,
            color: this.colors[Math.floor(Math.random() * this.colors.length)],
            name: this.names[Math.floor(Math.random() * this.names.length)],
            speedMultiplier: config.enemySpeedMultiplier,
            aiAggression: config.aiAggression,
            targetX: null,
            targetY: null
        };
    }
    
    createEnergyBall() {
        // 确保能量球不与其他物体重叠
        let x, y, valid;
        let attempts = 0;
        const margin = 20;
        do {
            valid = true;
            // 正方形区域内随机位置
            x = this.worldMinX + margin + Math.random() * (this.worldMaxX - this.worldMinX - margin * 2);
            y = this.worldMinY + margin + Math.random() * (this.worldMaxY - this.worldMinY - margin * 2);
            
            // 检查是否与玩家重叠
            if (this.player) {
                const playerDist = Math.sqrt(Math.pow(x - this.player.x, 2) + Math.pow(y - this.player.y, 2));
                if (playerDist < this.player.radius + 10) {
                    valid = false;
                }
            }
            
            attempts++;
        } while (!valid && attempts < 50);
        
        return {
            x: x,
            y: y,
            radius: 8 + Math.random() * 4,
            color: this.colors[Math.floor(Math.random() * this.colors.length)],
            value: this.gameConfig.energyValue
        };
    }
    
    updatePlayer() {
        if (!this.player || this.gameState !== 'playing') return;
        
        // 获取目标位置（鼠标或触摸）
        let targetX, targetY;
        if (this.isTouching) {
            targetX = this.touchX;
            targetY = this.touchY;
        } else {
            targetX = this.mouseX;
            targetY = this.mouseY;
        }
        
        // 计算移动方向
        const dx = targetX - this.player.x;
        const dy = targetY - this.player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // 只有当距离足够远时才移动
        if (distance > 5) {
            // 速度与大小成反比（越大越慢）
            const speed = Math.max(
                this.gameConfig.minSpeed,
                this.gameConfig.baseSpeed * (1 - (this.player.radius - this.gameConfig.baseRadius) / this.gameConfig.maxRadius * 0.7)
            );
            
            this.player.vx = (dx / distance) * speed;
            this.player.vy = (dy / distance) * speed;
            
            this.player.x += this.player.vx;
            this.player.y += this.player.vy;
        }
        
        // 边界检查（正方形边界）
        const minX = this.worldMinX + this.player.radius;
        const maxX = this.worldMaxX - this.player.radius;
        const minY = this.worldMinY + this.player.radius;
        const maxY = this.worldMaxY - this.player.radius;
        
        if (this.player.x < minX) {
            this.player.x = minX;
            this.player.vx = 0;
        }
        if (this.player.x > maxX) {
            this.player.x = maxX;
            this.player.vx = 0;
        }
        if (this.player.y < minY) {
            this.player.y = minY;
            this.player.vy = 0;
        }
        if (this.player.y > maxY) {
            this.player.y = maxY;
            this.player.vy = 0;
        }
        
        // 平滑大小变化
        if (this.player.radius !== this.player.targetRadius) {
            this.player.radius += (this.player.targetRadius - this.player.radius) * 0.1;
        }
    }
    
    updateEnemies() {
        if (this.gameState !== 'playing') return;
        
        const config = this.levelConfigs[this.currentLevel - 1];
        
        this.enemies.forEach(enemy => {
            // AI行为
            this.updateEnemyAI(enemy);
            
            // 移动敌人
            enemy.x += enemy.vx;
            enemy.y += enemy.vy;
            
            // 边界检查（正方形边界）
            const minX = this.worldMinX + enemy.radius;
            const maxX = this.worldMaxX - enemy.radius;
            const minY = this.worldMinY + enemy.radius;
            const maxY = this.worldMaxY - enemy.radius;
            
            if (enemy.x < minX) {
                enemy.x = minX;
                enemy.vx = Math.abs(enemy.vx) * 0.8;
            }
            if (enemy.x > maxX) {
                enemy.x = maxX;
                enemy.vx = -Math.abs(enemy.vx) * 0.8;
            }
            if (enemy.y < minY) {
                enemy.y = minY;
                enemy.vy = Math.abs(enemy.vy) * 0.8;
            }
            if (enemy.y > maxY) {
                enemy.y = maxY;
                enemy.vy = -Math.abs(enemy.vy) * 0.8;
            }
            
            // 平滑大小变化
            if (enemy.radius !== enemy.targetRadius) {
                enemy.radius += (enemy.targetRadius - enemy.radius) * 0.1;
            }
        });
    }
    
    updateEnemyAI(enemy) {
        // 简单AI：根据大小决定行为
        // 如果敌人比玩家大：尝试追逐玩家
        // 如果敌人比玩家小：尝试逃离玩家
        // 同时尝试吃掉能量球
        
        let targetX = null;
        let targetY = null;
        let shouldChase = false;
        
        // 检查与玩家的关系
        const dxToPlayer = this.player.x - enemy.x;
        const dyToPlayer = this.player.y - enemy.y;
        const distToPlayer = Math.sqrt(dxToPlayer * dxToPlayer + dyToPlayer * dyToPlayer);
        
        // 有一定概率主动决策
        if (Math.random() < enemy.aiAggression) {
            if (enemy.radius > this.player.radius * 1.1) {
                // 敌人比玩家大，尝试追逐
                targetX = this.player.x;
                targetY = this.player.y;
                shouldChase = true;
            } else if (enemy.radius < this.player.radius * 0.9) {
                // 敌人比玩家小，尝试逃离
                targetX = this.player.x - dxToPlayer;
                targetY = this.player.y - dyToPlayer;
                shouldChase = true;
            } else {
                // 大小相近，尝试找能量球
                let nearestEnergy = null;
                let nearestDist = Infinity;
                
                this.energyBalls.forEach(energy => {
                    const dist = Math.sqrt(Math.pow(energy.x - enemy.x, 2) + Math.pow(energy.y - enemy.y, 2));
                    if (dist < nearestDist) {
                        nearestDist = dist;
                        nearestEnergy = energy;
                    }
                });
                
                if (nearestEnergy) {
                    targetX = nearestEnergy.x;
                    targetY = nearestEnergy.y;
                    shouldChase = true;
                }
            }
        } else {
            // 随机移动
            if (Math.random() < 0.02) {
                enemy.vx = (Math.random() - 0.5) * enemy.speedMultiplier * 2;
                enemy.vy = (Math.random() - 0.5) * enemy.speedMultiplier * 2;
            }
            return;
        }
        
        if (shouldChase && targetX !== null && targetY !== null) {
            const dx = targetX - enemy.x;
            const dy = targetY - enemy.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist > 5) {
                const speed = Math.max(
                    this.gameConfig.minSpeed,
                    this.gameConfig.baseSpeed * enemy.speedMultiplier * (1 - (enemy.radius - this.gameConfig.baseRadius) / this.gameConfig.maxRadius * 0.7)
                );
                
                enemy.vx = (dx / dist) * speed;
                enemy.vy = (dy / dist) * speed;
            }
        }
    }
    
    checkCollisions() {
        if (this.gameState !== 'playing') return;
        
        // 检查玩家与能量球碰撞
        for (let i = this.energyBalls.length - 1; i >= 0; i--) {
            const energy = this.energyBalls[i];
            const dx = this.player.x - energy.x;
            const dy = this.player.y - energy.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < this.player.radius + energy.radius) {
                // 吃掉能量球 - 增加大小，基于面积增加而不是半径
                const currentArea = Math.PI * this.player.targetRadius * this.player.targetRadius;
                const energyArea = Math.PI * energy.radius * energy.radius;
                const newArea = currentArea + energyArea * 0.5;
                const newRadius = Math.sqrt(newArea / Math.PI);
                
                this.player.targetRadius = Math.min(
                    this.gameConfig.maxRadius,
                    Math.max(this.player.targetRadius + 1, newRadius)
                );
                this.score += energy.value;
                this.levelScore += energy.value;
                this.energyBalls.splice(i, 1);
                this.updateGameInfo();
                this.playEatEnergySound();
            }
        }
        
        // 检查敌人与能量球碰撞
        this.enemies.forEach(enemy => {
            for (let i = this.energyBalls.length - 1; i >= 0; i--) {
                const energy = this.energyBalls[i];
                const dx = enemy.x - energy.x;
                const dy = enemy.y - energy.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < enemy.radius + energy.radius) {
                    // 敌人吃掉能量球 - 基于面积增加
                    const currentArea = Math.PI * enemy.targetRadius * enemy.targetRadius;
                    const energyArea = Math.PI * energy.radius * energy.radius;
                    const newArea = currentArea + energyArea * 0.5;
                    const newRadius = Math.sqrt(newArea / Math.PI);
                    
                    enemy.targetRadius = Math.min(
                        this.gameConfig.maxRadius,
                        Math.max(enemy.targetRadius + 1, newRadius)
                    );
                    this.energyBalls.splice(i, 1);
                }
            }
        });
        
        // 检查玩家与敌人碰撞
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            const dx = this.player.x - enemy.x;
            const dy = this.player.y - enemy.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < this.player.radius + enemy.radius) {
                // 碰撞发生 - 检查中心点距离
                const centerDist = dist;
                const playerCanEat = this.player.radius > enemy.radius;
                const enemyCanEat = enemy.radius > this.player.radius;
                
                // 检查较小的球的中心是否在较大的球内
                // 这是更准确的"吃掉"判定
                const smallerRadius = Math.min(this.player.radius, enemy.radius);
                const largerRadius = Math.max(this.player.radius, enemy.radius);
                const canEat = centerDist < largerRadius - smallerRadius * 0.3;
                
                if (playerCanEat && canEat) {
                    // 玩家比敌人大，吃掉敌人 - 基于面积增加
                    const playerArea = Math.PI * this.player.targetRadius * this.player.targetRadius;
                    const enemyArea = Math.PI * enemy.radius * enemy.radius;
                    const newArea = playerArea + enemyArea * 0.5;
                    const newRadius = Math.sqrt(newArea / Math.PI);
                    
                    this.player.targetRadius = Math.min(
                        this.gameConfig.maxRadius,
                        Math.max(this.player.targetRadius + 2, newRadius)
                    );
                    this.score += Math.floor(enemy.radius * 5);
                    this.levelScore += Math.floor(enemy.radius * 5);
                    this.enemies.splice(i, 1);
                    this.updateGameInfo();
                    this.playEatEnemySound();
                } else if (enemyCanEat && canEat) {
                    // 敌人比玩家大，玩家被吃掉，游戏结束
                    this.gameOver();
                } else {
                    // 大小相近或没有完全包含，互相弹开
                    const overlap = (this.player.radius + enemy.radius - dist) / 2;
                    const angle = Math.atan2(dy, dx);
                    
                    this.player.x += Math.cos(angle) * overlap;
                    this.player.y += Math.sin(angle) * overlap;
                    enemy.x -= Math.cos(angle) * overlap;
                    enemy.y -= Math.sin(angle) * overlap;
                    
                    // 交换速度方向
                    const tempVx = this.player.vx;
                    const tempVy = this.player.vy;
                    this.player.vx = enemy.vx * 0.8;
                    this.player.vy = enemy.vy * 0.8;
                    enemy.vx = tempVx * 0.8;
                    enemy.vy = tempVy * 0.8;
                    
                    this.playCollisionSound();
                }
            }
        }
        
        // 检查敌人之间的碰撞
        for (let i = 0; i < this.enemies.length; i++) {
            for (let j = i + 1; j < this.enemies.length; j++) {
                const enemy1 = this.enemies[i];
                const enemy2 = this.enemies[j];
                
                const dx = enemy1.x - enemy2.x;
                const dy = enemy1.y - enemy2.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < enemy1.radius + enemy2.radius) {
                    const enemy1CanEat = enemy1.radius > enemy2.radius;
                    const enemy2CanEat = enemy2.radius > enemy1.radius;
                    
                    // 检查较小的球的中心是否在较大的球内
                    const smallerRadius = Math.min(enemy1.radius, enemy2.radius);
                    const largerRadius = Math.max(enemy1.radius, enemy2.radius);
                    const canEat = dist < largerRadius - smallerRadius * 0.3;
                    
                    if (enemy1CanEat && canEat) {
                        // enemy1 吃掉 enemy2 - 基于面积增加
                        const enemy1Area = Math.PI * enemy1.targetRadius * enemy1.targetRadius;
                        const enemy2Area = Math.PI * enemy2.radius * enemy2.radius;
                        const newArea = enemy1Area + enemy2Area * 0.5;
                        const newRadius = Math.sqrt(newArea / Math.PI);
                        
                        enemy1.targetRadius = Math.min(
                            this.gameConfig.maxRadius,
                            Math.max(enemy1.targetRadius + 2, newRadius)
                        );
                        this.enemies.splice(j, 1);
                        j--;
                    } else if (enemy2CanEat && canEat) {
                        // enemy2 吃掉 enemy1 - 基于面积增加
                        const enemy2Area = Math.PI * enemy2.targetRadius * enemy2.targetRadius;
                        const enemy1Area = Math.PI * enemy1.radius * enemy1.radius;
                        const newArea = enemy2Area + enemy1Area * 0.5;
                        const newRadius = Math.sqrt(newArea / Math.PI);
                        
                        enemy2.targetRadius = Math.min(
                            this.gameConfig.maxRadius,
                            Math.max(enemy2.targetRadius + 2, newRadius)
                        );
                        this.enemies.splice(i, 1);
                        i--;
                        break;
                    } else {
                        // 大小相近或没有完全包含，互相弹开
                        const overlap = (enemy1.radius + enemy2.radius - dist) / 2;
                        const angle = Math.atan2(dy, dx);
                        
                        enemy1.x += Math.cos(angle) * overlap;
                        enemy1.y += Math.sin(angle) * overlap;
                        enemy2.x -= Math.cos(angle) * overlap;
                        enemy2.y -= Math.sin(angle) * overlap;
                        
                        // 交换速度方向
                        const tempVx = enemy1.vx;
                        const tempVy = enemy1.vy;
                        enemy1.vx = enemy2.vx * 0.8;
                        enemy1.vy = enemy2.vy * 0.8;
                        enemy2.vx = tempVx * 0.8;
                        enemy2.vy = tempVy * 0.8;
                    }
                }
            }
        }
        
        // 检查关卡完成：当所有能量球被吃掉后，最大的球获胜
        if (this.energyBalls.length === 0 && this.gameState === 'playing') {
            // 找出最大的球
            let largestBall = this.player;
            let largestRadius = this.player.radius;
            let isPlayerLargest = true;
            
            this.enemies.forEach(enemy => {
                if (enemy.radius > largestRadius) {
                    largestRadius = enemy.radius;
                    largestBall = enemy;
                    isPlayerLargest = false;
                }
            });
            
            if (isPlayerLargest) {
                // 玩家是最大的，通关成功
                this.levelComplete();
            } else {
                // 玩家不是最大的，通关失败
                this.gameOver();
            }
        }
    }
    
    updateGameInfo() {
        document.getElementById('current-level').textContent = this.currentLevel;
        document.getElementById('current-score').textContent = this.score;
        document.getElementById('player-size').textContent = this.player ? Math.floor(this.player.radius) : 1;
    }
    
    draw() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制正方形背景
        const worldWidth = this.worldMaxX - this.worldMinX;
        const worldHeight = this.worldMaxY - this.worldMinY;
        
        this.ctx.fillStyle = '#e8f4f8';
        this.ctx.fillRect(this.worldMinX, this.worldMinY, worldWidth, worldHeight);
        
        // 绘制边界
        this.ctx.strokeStyle = '#45B7D1';
        this.ctx.lineWidth = 5;
        this.ctx.strokeRect(this.worldMinX, this.worldMinY, worldWidth, worldHeight);
        
        // 绘制网格装饰
        this.ctx.strokeStyle = 'rgba(69, 183, 209, 0.2)';
        this.ctx.lineWidth = 1;
        // 绘制水平线
        const gridLines = 8;
        const cellWidth = worldWidth / gridLines;
        const cellHeight = worldHeight / gridLines;
        for (let i = 1; i < gridLines; i++) {
            // 水平线
            this.ctx.beginPath();
            this.ctx.moveTo(this.worldMinX, this.worldMinY + cellHeight * i);
            this.ctx.lineTo(this.worldMaxX, this.worldMinY + cellHeight * i);
            this.ctx.stroke();
            // 垂直线
            this.ctx.beginPath();
            this.ctx.moveTo(this.worldMinX + cellWidth * i, this.worldMinY);
            this.ctx.lineTo(this.worldMinX + cellWidth * i, this.worldMaxY);
            this.ctx.stroke();
        }
        
        // 绘制能量球
        this.energyBalls.forEach(energy => {
            // 光晕效果
            const gradient = this.ctx.createRadialGradient(
                energy.x, energy.y, 0,
                energy.x, energy.y, energy.radius
            );
            gradient.addColorStop(0, energy.color);
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0.5)');
            
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(energy.x, energy.y, energy.radius, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        // 绘制敌人
        this.enemies.forEach(enemy => {
            this.drawBall(enemy, false);
        });
        
        // 绘制玩家
        if (this.player) {
            this.drawBall(this.player, true);
        }
    }
    
    drawBall(ball, isPlayer) {
        // 阴影效果
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        this.ctx.shadowBlur = 10;
        this.ctx.shadowOffsetX = 5;
        this.ctx.shadowOffsetY = 5;
        
        // 球体主体
        const gradient = this.ctx.createRadialGradient(
            ball.x - ball.radius * 0.3, ball.y - ball.radius * 0.3, 0,
            ball.x, ball.y, ball.radius
        );
        gradient.addColorStop(0, 'white');
        gradient.addColorStop(0.3, ball.color);
        gradient.addColorStop(1, this.darkenColor(ball.color, 0.5));
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 高光效果
        this.ctx.shadowColor = 'transparent';
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.beginPath();
        this.ctx.arc(ball.x - ball.radius * 0.3, ball.y - ball.radius * 0.3, ball.radius * 0.2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 玩家标记
        if (isPlayer) {
            this.ctx.strokeStyle = '#FFD700';
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.arc(ball.x, ball.y, ball.radius + 5, 0, Math.PI * 2);
            this.ctx.stroke();
        }
        
        // 名字标签
        const textSize = Math.max(10, Math.min(20, ball.radius * 0.6));
        this.ctx.font = `bold ${textSize}px Microsoft YaHei`;
        this.ctx.textAlign = 'center';
        this.ctx.fillStyle = 'white';
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.lineWidth = 2;
        this.ctx.strokeText(ball.name, ball.x, ball.y + ball.radius + textSize + 5);
        this.ctx.fillText(ball.name, ball.x, ball.y + ball.radius + textSize + 5);
    }
    
    darkenColor(color, amount) {
        // 简单的颜色变暗函数
        const hex = color.replace('#', '');
        const r = Math.max(0, parseInt(hex.substr(0, 2), 16) * (1 - amount));
        const g = Math.max(0, parseInt(hex.substr(2, 2), 16) * (1 - amount));
        const b = Math.max(0, parseInt(hex.substr(4, 2), 16) * (1 - amount));
        return `rgb(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)})`;
    }
    
    showScreen(screenId) {
        // 隐藏所有屏幕
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.add('hidden');
        });
        
        // 显示指定屏幕
        const screen = document.getElementById(screenId);
        if (screen) {
            screen.classList.remove('hidden');
        }
    }
    
    pauseGame() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            this.showScreen('pause-screen');
            this.stopBackgroundMusic();
        }
    }
    
    resumeGame() {
        if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.showScreen('game-screen');
            this.playBackgroundMusic();
        }
    }
    
    gameOver() {
        this.gameState = 'gameover';
        document.getElementById('final-level').textContent = this.currentLevel;
        document.getElementById('final-score').textContent = this.score;
        this.showScreen('gameover-screen');
        this.stopBackgroundMusic();
        this.playGameOverSound();
    }
    
    levelComplete() {
        this.gameState = 'levelup';
        document.getElementById('completed-level').textContent = this.currentLevel;
        document.getElementById('level-score').textContent = this.levelScore;
        this.showScreen('levelup-screen');
        this.stopBackgroundMusic();
        this.playLevelCompleteSound();
    }
    
    nextLevel() {
        this.currentLevel++;
        this.levelScore = 0;
        this.gameState = 'playing';
        this.showScreen('game-screen');
        this.initLevel();
        this.playBackgroundMusic();
    }
    
    restartGame() {
        this.currentLevel = 1;
        this.score = 0;
        this.levelScore = 0;
        this.gameState = 'playing';
        this.showScreen('game-screen');
        this.initLevel();
        this.playBackgroundMusic();
    }
    
    goToMenu() {
        this.gameState = 'menu';
        // 重新生成玩家信息
        this.generatePlayerInfo();
        this.updatePlayerDisplay();
        this.showScreen('start-screen');
        this.stopBackgroundMusic();
    }
    
    gameLoop() {
        if (this.gameState === 'playing') {
            this.updatePlayer();
            this.updateEnemies();
            this.checkCollisions();
        }
        
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 初始化游戏
window.addEventListener('load', () => {
    new BallGame();
});
