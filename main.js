
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const ballCount = document.getElementById("ballCount");
const scoreDisplay = document.getElementById("score");
const statusDisplay = document.getElementById("status");

const speedInput = document.getElementById("speed");
const gravityInput = document.getElementById("gravity");
const glowInput = document.getElementById("glow");
const trailsInput = document.getElementById("trails");

let width;
let height;

let balls = [];
let score = 0;
let paused = false;
let speed = 1;
let gravity = 0;

const MAX_BALLS = 100;
const keys = new Set();


// Generate random values
function random(min, max) {
    return Math.random() * (max - min) + min;
}

// Generate random colors
function randomColor() {
    return `hsl(${random(0, 360)}, 90%, 65%)`;
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}


// 1. Parent class
class Shape {
    constructor(x, y, velX, velY) {
        this.x = x;
        this.y = y;
        this.velX = velX;
        this.velY = velY;
    }
}


// 2. Ball class inherits Shape
class Ball extends Shape {

    constructor(x, y, velX, velY, size, color) {
        super(x, y, velX, velY);

        this.size = size;
        this.color = color;
        this.exists = true;
    }

    // Draw the ball
    draw() {
        ctx.beginPath();

        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = glowInput.checked ? 18 : 0;

        ctx.arc(
            this.x,
            this.y,
            this.size,
            0,
            Math.PI * 2
        );

        ctx.fill();
        ctx.shadowBlur = 0;
    }

    // Update movement and gravity
    update(delta) {

        this.velY += gravity * delta;

        // Prevent excessive velocity
        this.velY = clamp(this.velY, -12, 12);

        this.x += this.velX * speed * delta;
        this.y += this.velY * speed * delta;

        // Right wall
        if (this.x + this.size >= width) {
            this.x = width - this.size;
            this.velX = -Math.abs(this.velX);
        }

        // Left wall
        if (this.x - this.size <= 0) {
            this.x = this.size;
            this.velX = Math.abs(this.velX);
        }

        // Bottom wall
        if (this.y + this.size >= height) {
            this.y = height - this.size;
            this.velY = -Math.abs(this.velY);
        }

        // Top wall
        if (this.y - this.size <= 0) {
            this.y = this.size;
            this.velY = Math.abs(this.velY);
        }
    }

    // Ball-to-ball collision detection
    collisionDetect(other) {

        if (this === other || !this.exists || !other.exists) {
            return;
        }

        const dx = other.x - this.x;
        const dy = other.y - this.y;
        const distance = Math.hypot(dx, dy);
        const minDistance = this.size + other.size;

        if (distance < minDistance) {

            // Direction of collision
            const nx = distance === 0 ? 1 : dx / distance;
            const ny = distance === 0 ? 0 : dy / distance;

            // Separate overlapping balls
            const overlap = (minDistance - distance) / 2;

            this.x -= nx * overlap;
            this.y -= ny * overlap;
            other.x += nx * overlap;
            other.y += ny * overlap;

            const relativeX = this.velX - other.velX;
            const relativeY = this.velY - other.velY;

            const impact =
                relativeX * nx + relativeY * ny;

            // Bounce only when balls approach each other
            if (impact > 0) {

                this.velX -= impact * nx;
                this.velY -= impact * ny;

                other.velX += impact * nx;
                other.velY += impact * ny;

                // Change color after collision
                const newColor = randomColor();

                this.color = newColor;
                other.color = newColor;
            }
        }
    }
}


// 3. Player-controlled Evil Circle
class EvilCircle extends Shape {

    constructor(x, y) {
        super(x, y, 5, 5);

        this.color = "white";
        this.size = 14;
    }

    draw() {
        ctx.beginPath();

        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3;

        ctx.shadowColor = "white";
        ctx.shadowBlur = glowInput.checked ? 15 : 0;

        ctx.arc(
            this.x,
            this.y,
            this.size,
            0,
            Math.PI * 2
        );

        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    // Player movement
    update(delta) {

        let dx = 0;
        let dy = 0;

        if (keys.has("a") || keys.has("arrowleft")) {
            dx -= 1;
        }

        if (keys.has("d") || keys.has("arrowright")) {
            dx += 1;
        }

        if (keys.has("w") || keys.has("arrowup")) {
            dy -= 1;
        }

        if (keys.has("s") || keys.has("arrowdown")) {
            dy += 1;
        }

        // Normalize diagonal movement
        const length = Math.hypot(dx, dy) || 1;

        this.x += (dx / length) * this.velX * delta;
        this.y += (dy / length) * this.velY * delta;

        this.checkBounds();
    }

    // Keep player inside canvas
    checkBounds() {

        this.x = clamp(
            this.x,
            this.size,
            width - this.size
        );

        this.y = clamp(
            this.y,
            this.size,
            height - this.size
        );
    }

    // Eat balls and update score
    collisionDetect() {

        for (const ball of balls) {

            if (!ball.exists) continue;

            const dx = this.x - ball.x;
            const dy = this.y - ball.y;

            const distance = Math.hypot(dx, dy);

            if (distance < this.size + ball.size) {
                ball.exists = false;
                score += 10;
            }
        }
    }
}


const player = new EvilCircle(100, 100);


// Resize canvas
function resizeCanvas() {

    width = canvas.clientWidth;
    height = canvas.clientHeight;

    canvas.width = width;
    canvas.height = height;

    for (const ball of balls) {
        ball.x = clamp(ball.x, ball.size, width - ball.size);
        ball.y = clamp(ball.y, ball.size, height - ball.size);
    }

    player.checkBounds();
}

window.addEventListener("resize", resizeCanvas);

resizeCanvas();


// Create a new ball
function addBall(x, y) {

    if (balls.length >= MAX_BALLS) return;

    const size = random(7, 18);

    const positionX = x ?? random(size, width - size);
    const positionY = y ?? random(size, height - size);

    const ball = new Ball(
        clamp(positionX, size, width - size),
        clamp(positionY, size, height - size),
        random(1, 4) * (Math.random() < 0.5 ? -1 : 1),
        random(1, 4) * (Math.random() < 0.5 ? -1 : 1),
        size,
        randomColor()
    );

    balls.push(ball);
}


// Update scoreboard
function updateStats() {

    ballCount.textContent = balls.length;
    scoreDisplay.textContent = score;

    if (paused) {
        statusDisplay.textContent = "Paused";
    } else if (balls.length === 0) {
        statusDisplay.textContent =
            score > 0 ? "Empty Arena" : "Ready";
    } else {
        statusDisplay.textContent = "Playing";
    }
}


// Reset game
function resetGame() {

    balls = [];
    score = 0;
    paused = false;

    speed = 1;
    gravity = 0;

    speedInput.value = 1;
    gravityInput.value = 0;

    document.getElementById("speedValue").textContent = 1;
    document.getElementById("gravityValue").textContent = 0;

    glowInput.checked = true;
    trailsInput.checked = true;

    player.x = width / 2;
    player.y = height / 2;

    keys.clear();

    for (let i = 0; i < 25; i++) {
        addBall();
    }

    document.getElementById("pause").textContent = "⏸ Pause";

    updateStats();
}


// Pause and resume
function togglePause() {

    paused = !paused;

    keys.clear();

    document.getElementById("pause").textContent =
        paused ? "▶ Resume" : "⏸ Pause";

    updateStats();
}


// Button events
document.getElementById("add").addEventListener("click", () => {
    addBall();
});

document.getElementById("pause").addEventListener(
    "click", togglePause
);

document.getElementById("reset").addEventListener(
    "click", resetGame
);

document.getElementById("clear").addEventListener("click", () => {
    balls = [];
    score = 0;
    updateStats();
});


// Speed control
speedInput.addEventListener("input", (event) => {

    speed = Number(event.target.value);

    document.getElementById("speedValue").textContent =
        speed.toFixed(1);
});


// Gravity control
gravityInput.addEventListener("input", (event) => {

    gravity = Number(event.target.value);

    document.getElementById("gravityValue").textContent =
        gravity.toFixed(2);
});


// Click to create balls
canvas.addEventListener("pointerdown", (event) => {

    const rect = canvas.getBoundingClientRect();

    const x = (event.clientX - rect.left) *
        (width / rect.width);

    const y = (event.clientY - rect.top) *
        (height / rect.height);

    addBall(x, y);
});


// Keyboard controls
window.addEventListener("keydown", (event) => {

    if (event.target.matches("input, button, textarea")) {
        return;
    }

    const key = event.key.toLowerCase();

    const allowedKeys = [
        "w", "a", "s", "d",
        "arrowup", "arrowdown",
        "arrowleft", "arrowright"
    ];

    if (allowedKeys.includes(key)) {
        event.preventDefault();
        keys.add(key);
    }

    if (event.code === "Space") {
        event.preventDefault();

        if (!event.repeat) {
            togglePause();
        }
    }
});

window.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
});

window.addEventListener("blur", () => {
    keys.clear();
});


// Mobile directional controls
document.querySelectorAll("[data-direction]").forEach(button => {

    const directions = {
        left: "arrowleft",
        right: "arrowright",
        up: "arrowup",
        down: "arrowdown"
    };

    const key = directions[button.dataset.direction];

    button.addEventListener("pointerdown", event => {

        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        keys.add(key);
    });

    button.addEventListener("pointerup", () => {
        keys.delete(key);
    });

    button.addEventListener("pointercancel", () => {
        keys.delete(key);
    });

    button.addEventListener("lostpointercapture", () => {
        keys.delete(key);
    });
});


// 4. Animation loop
let lastTime = 0;

function animate(timestamp) {

    const delta = lastTime
        ? Math.min((timestamp - lastTime) / 16.67, 2)
        : 1;

    lastTime = timestamp;

    ctx.fillStyle =
        trailsInput.checked && !paused
            ? "rgba(5, 8, 22, 0.25)"
            : "#050816";

    ctx.fillRect(0, 0, width, height);

    if (!paused) {

        for (const ball of balls) {
            ball.update(delta);
        }

        // Check each pair of balls only once
        for (let i = 0; i < balls.length; i++) {
            for (let j = i + 1; j < balls.length; j++) {
                balls[i].collisionDetect(balls[j]);
            }
        }

        player.update(delta);
        player.collisionDetect();

        // Remove captured balls
        balls = balls.filter(ball => ball.exists);
    }

    for (const ball of balls) {
        ball.draw();
    }

    player.draw();

    updateStats();

    requestAnimationFrame(animate);
}


// Start game
resetGame();
requestAnimationFrame(animate);
