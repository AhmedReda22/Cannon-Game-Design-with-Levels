document.addEventListener('DOMContentLoaded', () => {
    // Page elements
    const welcomePage = document.getElementById('welcome-page');
    const levelSelectionPage = document.getElementById('level-selection-page');
    const gameplayPage = document.getElementById('gameplay-page');
    const gameOverPage = document.getElementById('game-over-page');

    // Button elements
    const startGameBtn = document.getElementById('start-game-btn');
    const levelButtons = document.querySelectorAll('.level-btn');
    const backToWelcomeBtn = document.getElementById('back-to-welcome-btn');
    const fireBtn = document.getElementById('fire-btn');
    const backToLevelsBtn = document.getElementById('back-to-levels-btn');
    const retryBtn = document.getElementById('retry-btn');
    const nextLevelBtn = document.getElementById('next-level-btn');
    const chooseLevelBtn = document.getElementById('choose-level-btn');
    const returnToWelcomeBtn = document.getElementById('return-to-welcome-btn');

    // Display elements
    const gameOverMessage = document.getElementById('game-over-message');
    const chancesLeftSpan = document.getElementById('chances-left');
    const currentLevelDisplay = document.getElementById('current-level-display');
    const angleSlider = document.getElementById('angle-slider');
    const powerSlider = document.getElementById('power-slider');
    const angleValue = document.getElementById('angle-value');
    const powerValue = document.getElementById('power-value');

    // Canvas setup
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 700;
    canvas.height = 400;

    // Game state
    let currentLevel = 1;
    let chances = 3;
    let gameWon = false;
    const completedLevels = new Set();
    let angle = 45;
    let power = 50;
    let isFiring = false;
    let ball = null;

    // Level configurations
    const levels = [
        { targetX: 550, targetY: 300, targetWidth: 50, targetHeight: 70, obstacleX: null },
        { targetX: 500, targetY: 280, targetWidth: 50, targetHeight: 70, obstacleX: 300 },
        { targetX: 600, targetY: 250, targetWidth: 40, targetHeight: 60, obstacleX: 350 },
        { targetX: 450, targetY: 320, targetWidth: 45, targetHeight: 65, obstacleX: 250 },
        { targetX: 620, targetY: 200, targetWidth: 35, targetHeight: 50, obstacleX: 400 }
    ];

    // Cannon properties
    const cannon = {
        x: 50,
        y: canvas.height - 50,
        width: 70,
        height: 50,
        barrelLength: 50
    };

    // Physics constants
    const GRAVITY = 0.3;
    const BALL_RADIUS = 8;

    // Show specific page
    const showPage = (pageToShow) => {
        [welcomePage, levelSelectionPage, gameplayPage, gameOverPage].forEach(page => {
            page.classList.remove('active');
        });
        pageToShow.classList.add('active');
    };

    // Initialize game
    const initializeGame = () => {
        currentLevel = 1;
        chances = 3;
        gameWon = false;
        completedLevels.clear();
        updateLevelButtons();
        showPage(welcomePage);
    };

    // Update level buttons
    const updateLevelButtons = () => {
        levelButtons.forEach(button => {
            const level = parseInt(button.dataset.level);
            if (completedLevels.has(level)) {
                button.classList.add('completed');
            } else {
                button.classList.remove('completed');
            }
        });
    };

    // Start a level
    const startLevel = (level) => {
        currentLevel = level;
        chances = 3;
        gameWon = false;
        isFiring = false;
        ball = null;
        chancesLeftSpan.textContent = chances;
        currentLevelDisplay.textContent = `Level ${currentLevel}`;
        fireBtn.disabled = false;
        showPage(gameplayPage);
        drawGame();
    };

    // Draw game elements
    const drawGame = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const levelConfig = levels[currentLevel - 1];

        // Draw ground
        ctx.fillStyle = '#654321';
        ctx.fillRect(0, canvas.height - 30, canvas.width, 30);

        // Draw cannon base
        ctx.fillStyle = '#555';
        ctx.fillRect(cannon.x - 10, cannon.y, cannon.width, cannon.height);

        // Draw cannon barrel
        ctx.save();
        ctx.translate(cannon.x + 30, cannon.y + 10);
        ctx.rotate(-angle * Math.PI / 180);
        ctx.fillStyle = '#333';
        ctx.fillRect(0, -8, cannon.barrelLength, 16);
        ctx.restore();

        // Draw obstacle if exists
        if (levelConfig.obstacleX !== null) {
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(levelConfig.obstacleX, canvas.height - 130, 20, 100);
        }

        // Draw target
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(levelConfig.targetX, levelConfig.targetY, levelConfig.targetWidth, levelConfig.targetHeight);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(levelConfig.targetX + levelConfig.targetWidth / 2, levelConfig.targetY + 20, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(levelConfig.targetX + levelConfig.targetWidth / 2, levelConfig.targetY + 20, 5, 0, Math.PI * 2);
        ctx.fill();

        // Draw ball if exists
        if (ball) {
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
            ctx.fill();
        }
    };

    // Fire the cannon
    const fireCannon = () => {
        if (isFiring || chances === 0 || gameWon) return;

        isFiring = true;
        fireBtn.disabled = true;
        chances--;
        chancesLeftSpan.textContent = chances;

        // Calculate initial velocity
        const angleRad = angle * Math.PI / 180;
        const velocity = power / 5;
        const vx = Math.cos(angleRad) * velocity;
        const vy = -Math.sin(angleRad) * velocity;

        // Create ball
        ball = {
            x: cannon.x + 30 + Math.cos(angleRad) * cannon.barrelLength,
            y: cannon.y + 10 - Math.sin(angleRad) * cannon.barrelLength,
            vx: vx,
            vy: vy
        };

        playSound('fire');
        animateBall();
    };

    // Animate ball movement
    const animateBall = () => {
        if (!ball) return;

        ball.vy += GRAVITY;
        ball.x += ball.vx;
        ball.y += ball.vy;

        drawGame();

        const levelConfig = levels[currentLevel - 1];

        // Check collision with target
        if (ball.x + BALL_RADIUS >= levelConfig.targetX &&
            ball.x - BALL_RADIUS <= levelConfig.targetX + levelConfig.targetWidth &&
            ball.y + BALL_RADIUS >= levelConfig.targetY &&
            ball.y - BALL_RADIUS <= levelConfig.targetY + levelConfig.targetHeight) {
            
            playSound('hit');
            gameWon = true;
            completedLevels.add(currentLevel);
            updateLevelButtons();
            setTimeout(() => {
                gameOverMessage.textContent = `🎉 Level ${currentLevel} Complete!`;
                if (currentLevel < 5) {
                    nextLevelBtn.style.display = 'inline-block';
                } else {
                    nextLevelBtn.style.display = 'none';
                    gameOverMessage.textContent = `🎉 Congratulations! You completed all levels!`;
                }
                showPage(gameOverPage);
            }, 500);
            return;
        }

        // Check collision with obstacle
        if (levelConfig.obstacleX !== null) {
            if (ball.x + BALL_RADIUS >= levelConfig.obstacleX &&
                ball.x - BALL_RADIUS <= levelConfig.obstacleX + 20 &&
                ball.y + BALL_RADIUS >= canvas.height - 130) {
                playSound('miss');
                ball = null;
                isFiring = false;
                fireBtn.disabled = false;
                checkGameOver();
                return;
            }
        }

        // Check if ball is out of bounds
        if (ball.y > canvas.height || ball.x > canvas.width || ball.x < 0) {
            playSound('miss');
            ball = null;
            isFiring = false;
            fireBtn.disabled = false;
            checkGameOver();
            return;
        }

        requestAnimationFrame(animateBall);
    };

    // Check if game is over
    const checkGameOver = () => {
        if (chances === 0 && !gameWon) {
            gameOverMessage.textContent = `😞 Level ${currentLevel} Failed!`;
            nextLevelBtn.style.display = 'none';
            showPage(gameOverPage);
        }
    };

    // Sound effects (using Web Audio API)
    const playSound = (type) => {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        if (type === 'fire') {
            oscillator.frequency.value = 200;
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        } else if (type === 'hit') {
            oscillator.frequency.value = 800;
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        } else if (type === 'miss') {
            oscillator.frequency.value = 100;
            gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.4);
        }
    };

    // Event Listeners
    startGameBtn.addEventListener('click', () => {
        showPage(levelSelectionPage);
        updateLevelButtons();
    });

    levelButtons.forEach(button => {
        button.addEventListener('click', () => {
            const level = parseInt(button.dataset.level);
            startLevel(level);
        });
    });

    backToWelcomeBtn.addEventListener('click', () => {
        showPage(welcomePage);
    });

    fireBtn.addEventListener('click', fireCannon);

    backToLevelsBtn.addEventListener('click', () => {
        showPage(levelSelectionPage);
        updateLevelButtons();
    });

    retryBtn.addEventListener('click', () => {
        startLevel(currentLevel);
    });

    nextLevelBtn.addEventListener('click', () => {
        if (currentLevel < 5) {
            startLevel(currentLevel + 1);
        } else {
            showPage(welcomePage);
        }
    });

    chooseLevelBtn.addEventListener('click', () => {
        showPage(levelSelectionPage);
        updateLevelButtons();
    });

    returnToWelcomeBtn.addEventListener('click', () => {
        showPage(welcomePage);
    });

    angleSlider.addEventListener('input', (e) => {
        angle = parseInt(e.target.value);
        angleValue.textContent = angle;
        if (!isFiring) drawGame();
    });

    powerSlider.addEventListener('input', (e) => {
        power = parseInt(e.target.value);
        powerValue.textContent = power;
    });

    // Initialize
    initializeGame();
});
