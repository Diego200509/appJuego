const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const targetShapeText = document.getElementById("targetShape");
const scoreText = document.getElementById("score");
const bestScoreText = document.getElementById("bestScore");
const livesText = document.getElementById("lives");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const btnRestart = document.getElementById("btn-restart");

const questionOverlay = document.getElementById("question-overlay");
const questionText = document.getElementById("question-text");
const questionOptions = document.getElementById("question-options");

const messageOverlay = document.getElementById("message-overlay");
const messageTitle = document.getElementById("message-title");
const messageText = document.getElementById("message-text");
const btnMessageOk = document.getElementById("btn-message-ok");

const mobileControls = document.getElementById("mobile-controls");
const btnLeft = document.getElementById("btn-left");
const btnRight = document.getElementById("btn-right");
const btnShoot = document.getElementById("btn-shoot");

// ---------- DETECCIÓN DE MÓVIL ----------
function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || 
           (window.innerWidth <= 768);
}

// Ajustar canvas para móviles
function resizeCanvas() {
    const isMobile = isMobileDevice();
    if (isMobile && mobileControls) {
        // Calcular espacio disponible (altura total - HUD - controles)
        const hudHeight = 60; // Altura aproximada del HUD
        const controlsHeight = 100; // Altura de los controles
        const availableHeight = window.innerHeight - hudHeight - controlsHeight;
        const maxWidth = window.innerWidth;
        const maxHeight = availableHeight;
        
        // Mantener proporción 16:10 (800:500)
        const aspectRatio = 800 / 500;
        let newWidth = maxWidth;
        let newHeight = newWidth / aspectRatio;
        
        if (newHeight > maxHeight) {
            newHeight = maxHeight;
            newWidth = newHeight * aspectRatio;
        }
        
        canvas.style.width = newWidth + 'px';
        canvas.style.height = newHeight + 'px';
        canvas.style.maxWidth = '100%';
        canvas.style.display = 'block';
        canvas.style.margin = '0 auto';
        
        // Mostrar controles móviles
        if (mobileControls) {
            mobileControls.classList.remove("hidden");
        }
    } else {
        canvas.style.width = '';
        canvas.style.height = '';
        canvas.style.maxWidth = '';
        canvas.style.margin = '';
        if (mobileControls) {
            mobileControls.classList.add("hidden");
        }
    }
}

// Prevenir zoom en doble toque (solo en el canvas, no en botones)
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
    // No prevenir en botones o elementos interactivos
    if (e.target.closest('button') || e.target.closest('#mobile-controls')) {
        return;
    }
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
        e.preventDefault();
    }
    lastTouchEnd = now;
}, false);

// Prevenir scroll en canvas
canvas.addEventListener('touchmove', (e) => {
    if (e.target === canvas) {
        e.preventDefault();
    }
}, { passive: false });

// ---------- SISTEMA DE SONIDOS ----------
let audioContext = null;

function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    // Reanudar si está suspendido (algunos navegadores requieren interacción del usuario)
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

function playSound(frequency, duration, type = 'sine', volume = 0.3) {
    if (!audioContext) {
        initAudio();
    }
    
    try {
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(volume, audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        // Silenciar errores de audio si no está disponible
        console.log('Audio no disponible');
    }
}

function playShootSound() {
    // Sonido de disparo: tono corto y agudo
    playSound(800, 0.1, 'square', 0.2);
}

function playWrongTargetSound() {
    // Sonido de error: tono descendente
    if (!audioContext) {
        initAudio();
    }
    
    try {
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + 0.3);
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    } catch (e) {
        console.log('Audio no disponible');
    }
}

function playCorrectAnswerSound() {
    // Sonido de acierto: tono ascendente y alegre
    if (!audioContext) {
        initAudio();
    }
    
    try {
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // Do
        oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1); // Mi
        oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2); // Sol
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.4);
    } catch (e) {
        console.log('Audio no disponible');
    }
}

function playWrongAnswerSound() {
    // Sonido de error: tono bajo y triste
    playSound(200, 0.4, 'sawtooth', 0.25);
}

function playGameOverSound() {
    // Sonido de fin de juego: tono dramático descendente
    if (!audioContext) {
        initAudio();
    }
    
    try {
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.8);
        
        gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.8);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.8);
    } catch (e) {
        console.log('Audio no disponible');
    }
}

// ---------- CONFIGURACIÓN ----------
const SHAPES = ["CÍRCULO", "CUADRADO", "TRIÁNGULO", "RECTÁNGULO"];
let currentTarget = "CÍRCULO";

let aliens = [];
let bullets = [];
let lastSpawn = 0;
let spawnInterval = 1500; // ms
let lastTime = 0;
let gameOver = false;
let gamePaused = false;

let score = 0;
let lives = 3;

// Preguntas educativas
const QUESTIONS = [
    {
        question: "¿Qué número viene después de 12?",
        options: ["9", "10", "13"],
        answer: "13"
    },
    {
        question: "¿Cuál número es mayor?",
        options: ["5", "7"],
        answer: "7"
    },
    {
        question: "¿Qué número falta? 5, 6, _, 8",
        options: ["7", "4", "9"],
        answer: "7"
    },
    {
        question: "¿Qué figura tiene 3 lados?",
        options: ["Cuadrado", "Rectángulo", "Triángulo"],
        answer: "Triángulo"
    },
    {
        question: "¿Qué viene después de este patrón? 🟡🟢🟡",
        options: ["🔴", "🟠", "🟢"],
        answer: "🟢"
    },
    {
        question: "Si tengo dos pelotas y me dan 1 más, ¿cuántas tengo?",
        options: ["2", "3", "4"],
        answer: "3"
    },
    {
        question: "Tenía 4 caramelos y me comí dos, ¿Cuántos me quedan?",
        options: ["2", "1", "3"],
        answer: "2"
    }
];

let currentQuestion = null;

// Jugador
const player = {
    x: canvas.width / 2 - 25,
    y: canvas.height - 50,
    w: 50,
    h: 20,
    speed: 5,
    moveLeft: false,
    moveRight: false
};

// Cargar récord desde localStorage
let bestScore = parseInt(localStorage.getItem("bestScore") || "0");
bestScoreText.textContent = bestScore;

// ---------- CONTROLES ----------
document.addEventListener("keydown", (e) => {
    // Inicializar audio en la primera interacción del usuario
    if (!audioContext) {
        initAudio();
    }
    
    if (e.code === "ArrowLeft") player.moveLeft = true;
    if (e.code === "ArrowRight") player.moveRight = true;
    if (e.code === "Space") shoot();
});

document.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft") player.moveLeft = false;
    if (e.code === "ArrowRight") player.moveRight = false;
});

btnRestart.addEventListener("click", () => {
    resetGame();
    overlay.classList.add("hidden");
});

// ---------- CONTROLES MÓVILES ----------
function setupMobileControls() {
    if (!btnLeft || !btnRight || !btnShoot) return;
    
    // Botón izquierda
    const handleLeftStart = (e) => {
        e.preventDefault();
        e.stopPropagation();
        player.moveLeft = true;
        if (!audioContext) initAudio();
    };
    
    const handleLeftEnd = (e) => {
        e.preventDefault();
        e.stopPropagation();
        player.moveLeft = false;
    };
    
    btnLeft.addEventListener("touchstart", handleLeftStart, { passive: false });
    btnLeft.addEventListener("touchend", handleLeftEnd, { passive: false });
    btnLeft.addEventListener("touchcancel", handleLeftEnd, { passive: false });
    btnLeft.addEventListener("mousedown", handleLeftStart);
    btnLeft.addEventListener("mouseup", handleLeftEnd);
    btnLeft.addEventListener("mouseleave", handleLeftEnd);
    
    // Botón derecha
    const handleRightStart = (e) => {
        e.preventDefault();
        e.stopPropagation();
        player.moveRight = true;
        if (!audioContext) initAudio();
    };
    
    const handleRightEnd = (e) => {
        e.preventDefault();
        e.stopPropagation();
        player.moveRight = false;
    };
    
    btnRight.addEventListener("touchstart", handleRightStart, { passive: false });
    btnRight.addEventListener("touchend", handleRightEnd, { passive: false });
    btnRight.addEventListener("touchcancel", handleRightEnd, { passive: false });
    btnRight.addEventListener("mousedown", handleRightStart);
    btnRight.addEventListener("mouseup", handleRightEnd);
    btnRight.addEventListener("mouseleave", handleRightEnd);
    
    // Botón disparar
    const handleShoot = (e) => {
        e.preventDefault();
        e.stopPropagation();
        shoot();
        if (!audioContext) initAudio();
    };
    
    btnShoot.addEventListener("touchstart", handleShoot, { passive: false });
    btnShoot.addEventListener("click", handleShoot);
}

// Configurar controles cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupMobileControls);
} else {
    setupMobileControls();
}

// Ajustar canvas al cargar y al redimensionar
window.addEventListener("resize", resizeCanvas);
window.addEventListener("orientationchange", () => {
    setTimeout(resizeCanvas, 100);
});

// ---------- LÓGICA DEL JUEGO ----------
function resetGame() {
    aliens = [];
    bullets = [];
    score = 0;
    lives = 3;
    gameOver = false;
    gamePaused = false;
    updateHud();
    pickNewTarget();
}

function pickNewTarget() {
    currentTarget = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    targetShapeText.textContent = currentTarget;
}

function spawnAlien(timestamp) {
    if (timestamp - lastSpawn < spawnInterval) return;

    lastSpawn = timestamp;
    const size = 30 + Math.random() * 20;
    const x = size + Math.random() * (canvas.width - size * 2);
    const y = -size;
    const speed = 1 + Math.random() * 1.5;
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];

    aliens.push({ x, y, size, speed, shape });
}

function shoot() {
    if (gameOver || gamePaused) return;
    bullets.push({
        x: player.x + player.w / 2 - 3,
        y: player.y,
        w: 6,
        h: 15,
        speed: 6
    });
    playShootSound();
}

function update(delta, timestamp) {
    if (gameOver || gamePaused) return;

    // Movimiento del jugador
    if (player.moveLeft) player.x -= player.speed;
    if (player.moveRight) player.x += player.speed;
    player.x = Math.max(0, Math.min(canvas.width - player.w, player.x));

    // Spawn de aliens
    spawnAlien(timestamp);

    // Actualizar aliens
    aliens.forEach((alien) => {
        alien.y += alien.speed;
    });

    // Actualizar balas
    bullets.forEach((b) => {
        b.y -= b.speed;
    });

    // Eliminar balas fuera de pantalla
    bullets = bullets.filter((b) => b.y + b.h > 0);

    // Colisiones bala–alien
    bullets.forEach((b) => {
        aliens.forEach((alien) => {
            if (rectCollision(b, alien)) {
                handleHit(alien);
                alien.hit = true;
                b.remove = true;
            }
        });
    });

    bullets = bullets.filter((b) => !b.remove);
    aliens = aliens.filter((a) => !a.hit);

    // Aliens que llegan al fondo
    aliens.forEach((alien) => {
        if (alien.y - alien.size > canvas.height) {
            if (alien.shape === currentTarget) {
                loseLife("¡Dejaste escapar un alien correcto!");
                pickNewTarget();
            }
            alien.remove = true;
        }
    });

    aliens = aliens.filter((a) => !a.remove);
}

function rectCollision(bullet, alien) {
    const ax = alien.x - alien.size;
    const ay = alien.y - alien.size;
    const aw = alien.size * 2;
    const ah = alien.size * 2;

    return (
        bullet.x < ax + aw &&
        bullet.x + bullet.w > ax &&
        bullet.y < ay + ah &&
        bullet.y + bullet.h > ay
    );
}

function handleHit(alien) {
    if (alien.shape === currentTarget) {
        score += 10;
        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem("bestScore", bestScore.toString());
            bestScoreText.textContent = bestScore;
        }
        updateHud();
        pickNewTarget();
    } else {
        // Disparó al alien equivocado → pregunta
        playWrongTargetSound();
        showQuestion();
    }
}

function loseLife(reason) {
    lives--;
    updateHud();
    if (lives <= 0) {
        endGame(reason);
    }
}

function updateHud() {
    scoreText.textContent = score;
    livesText.textContent = lives;
}

// ---------- MENSAJES ----------
function showMessage(title, text, callback) {
    messageTitle.textContent = title;
    messageText.textContent = text;
    messageOverlay.classList.remove("hidden");
    
    // Guardar el callback para ejecutarlo cuando se cierre el modal
    btnMessageOk.onclick = () => {
        messageOverlay.classList.add("hidden");
        if (callback) callback();
    };
}

// ---------- PREGUNTAS ----------
function showQuestion() {
    if (gameOver) return;

    gamePaused = true;
    currentQuestion =
        QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];

    questionText.textContent = currentQuestion.question;

    // limpiar opciones
    questionOptions.innerHTML = "";

    currentQuestion.options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.textContent = opt;
        btn.addEventListener("click", () => handleAnswer(opt));
        questionOptions.appendChild(btn);
    });

    questionOverlay.classList.remove("hidden");
}

function handleAnswer(selectedOption) {
    questionOverlay.classList.add("hidden");
    
    if (selectedOption === currentQuestion.answer) {
        playCorrectAnswerSound();
        showMessage("¡Correcto! 😄", "Has respondido correctamente. +5 puntos", () => {
            score += 5;
            if (score > bestScore) {
                bestScore = score;
                localStorage.setItem("bestScore", bestScore.toString());
                bestScoreText.textContent = bestScore;
            }
            updateHud();
            currentQuestion = null;
            gamePaused = false;
        });
    } else {
        playWrongAnswerSound();
        showMessage("Incorrecto 😢", `La respuesta correcta era: ${currentQuestion.answer}`, () => {
            loseLife("Respuesta incorrecta");
            currentQuestion = null;
            gamePaused = false;
        });
    }
}

// ---------- FIN DEL JUEGO ----------
function endGame(reason) {
    gameOver = true;
    gamePaused = false;
    playGameOverSound();
    overlayTitle.textContent = "Juego terminado";
    overlayText.textContent = `${reason}. Tu puntaje: ${score}`;
    overlay.classList.remove("hidden");
}

// ---------- DIBUJO ----------
function drawPlayer() {
    ctx.fillStyle = "#0ff";
    ctx.fillRect(player.x, player.y, player.w, player.h);
}

function drawAliens() {
    aliens.forEach((alien) => {
        ctx.save();
        ctx.translate(alien.x, alien.y);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;

        switch (alien.shape) {
            case "CÍRCULO":
                ctx.beginPath();
                ctx.arc(0, 0, alien.size, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case "CUADRADO":
                ctx.strokeRect(
                    -alien.size,
                    -alien.size,
                    alien.size * 2,
                    alien.size * 2
                );
                break;
            case "TRIÁNGULO":
                ctx.beginPath();
                ctx.moveTo(0, -alien.size);
                ctx.lineTo(alien.size, alien.size);
                ctx.lineTo(-alien.size, alien.size);
                ctx.closePath();
                ctx.stroke();
                break;
            case "RECTÁNGULO":
                ctx.strokeRect(
                    -alien.size * 1.2,
                    -alien.size * 0.8,
                    alien.size * 2.4,
                    alien.size * 1.6
                );
                break;
        }

        ctx.restore();
    });
}

function drawBullets() {
    ctx.fillStyle = "#ff0";
    bullets.forEach((b) => {
        ctx.fillRect(b.x, b.y, b.w, b.h);
    });
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPlayer();
    drawAliens();
    drawBullets();
}

// ---------- LOOP PRINCIPAL ----------
function loop(timestamp) {
    const delta = timestamp - lastTime;
    lastTime = timestamp;

    update(delta, timestamp);
    render();

    requestAnimationFrame(loop);
}

// Iniciar
resizeCanvas();
resetGame();
requestAnimationFrame(loop);
