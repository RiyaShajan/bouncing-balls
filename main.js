
// canvas setup
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");

canvas.width = canvas.clientWidth;
canvas.height = canvas.clientHeight;

let width = canvas.width;
let height = canvas.height;

let balls = [];
let score = 0;
let paused = false;

// random number
function random(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// random colour
function randomColor() {
    return `rgb(${random(0,255)}, ${random(0,255)}, ${random(0,255)})`;
}

// parent class
class Shape {
    constructor(x, y, velX, velY) {
        this.x = x;
        this.y = y;
        this.velX = velX;
        this.velY = velY;
    }
}

// ball class
class Ball extends Shape {
    constructor(x, y, velX, velY, color, size) {
        super(x, y, velX, velY);

        this.color = color;
        this.size = size;
        this.exists = true;
    }

    draw() {
        ctx.beginPath();
        ctx.fillStyle = this.color;

        if (document.getElementById("glow").checked) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = this.color;
        }

        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    update() {
        let speed = Number(document.getElementById("speed").value);
        let gravity = Number(document.getElementById("gravity").value);

        this.velY += gravity;
        this.velY = Math.min(this.velY, 10);

        this.x += this.velX * speed;
        this.y += this.velY * speed;

        // horizontal collision
        if (this.x + this.size >= width) {
            this.x = width - this.size;
            this.velX = -Math.abs(this.velX);
        }

        if (this.x - this.size <= 0) {
            this.x = this.size;
            this.velX = Math.abs(this.velX);
        }

        // vertical collision
        if (this.y + this.size >= height) {
            this.y = height - this.size;
            this.velY = -Math.abs(this.velY);
        }

        if (this.y - this.size <= 0) {
            this.y = this.size;
            this.velY = Math.abs(this.velY);
        }
    }

    collisionDetect(other) {
        let dx = this.x - other.x;
        let dy = this.y - other.y;

        let distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < this.size + other.size) {
            let color = randomColor();

            this.color = color;
            other.color = color;
        }
    }
}

// player circle
class EvilCircle extends Shape {
    constructor(x, y) {
        super(x, y, 15, 15);

        this.color = "white";
        this.size = 12;
    }

    draw() {
        ctx.beginPath();
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3;

        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.stroke();
    }

    checkBounds() {
        this.x = Math.max(this.size,
            Math.min(width - this.size, this.x));

        this.y = Math.max(this.size,
            Math.min(height - this.size, this.y));
    }

    collisionDetect() {
        for (let ball of balls) {
            let dx = this.x - ball.x;
            let dy = this.y - ball.y;

            let distance = Math.sqrt(dx * dx + dy * dy);

            if (ball.exists && distance < this.size + ball.size) {
                ball.exists = false;
                score += 10;
            }
        }
    }
}

const player = new EvilCircle(width / 2, height / 2);

// add a new ball
function addBall(x, y) {
    if (balls.length >= 100) {
        return;
    }

    let size = random(8, 18);

    if (x === undefined) {
        x = random(size, width - size);
    }

    if (y === undefined) {
        y = random(size, height - size);
    }

    x = Math.max(size, Math.min(width - size, x));
    y = Math.max(size, Math.min(height - size, y));

    let ball = new Ball(
        x,
        y,
        random(1, 3),
        random(1, 3),
        randomColor(),
        size
    );

    balls.push(ball);
}

// keyboard controls
window.addEventListener("keydown", function(event) {
    if (paused || event.target.tagName === "INPUT") {
        return;
    }

    let key = event.key.toLowerCase();

    if (key === "a" || key === "arrowleft") {
        player.x -= player.velX;
    }

    if (key === "d" || key === "arrowright") {
        player.x += player.velX;
    }

    if (key === "w" || key === "arrowup") {
        player.y -= player.velY;
    }

    if (key === "s" || key === "arrowdown") {
        player.y += player.velY;
    }

    if (["arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key)) {
        event.preventDefault();
    }

    player.checkBounds();
});

// click to add balls
canvas.addEventListener("click", function(event) {
    let rect = canvas.getBoundingClientRect();

    let x = (event.clientX - rect.left) * width / rect.width;
    let y = (event.clientY - rect.top) * height / rect.height;

    addBall(x, y);
});

// pause and resume
function pauseGame() {
    paused = !paused;

    if (paused) {
        document.getElementById("pause").textContent = "Resume";
    } else {
        document.getElementById("pause").textContent = "Pause";
    }
}

// clear all balls
function clearBalls() {
    balls = [];
    score = 0;
}

// reset the game
function resetGame() {
    balls = [];
    score = 0;
    paused = false;

    player.x = width / 2;
    player.y = height / 2;

    document.getElementById("speed").value = 1;
    document.getElementById("gravity").value = 0;
    document.getElementById("pause").textContent = "Pause";

    for (let i = 0; i < 25; i++) {
        addBall();
    }
}

// animation
function loop() {

    if (document.getElementById("trail").checked && !paused) {
        ctx.fillStyle = "rgba(5, 8, 22, 0.3)";
    } else {
        ctx.fillStyle = "#050816";
    }

    ctx.fillRect(0, 0, width, height);

    if (!paused) {
        for (let ball of balls) {
            ball.update();
        }

        for (let i = 0; i < balls.length; i++) {
            for (let j = i + 1; j < balls.length; j++) {
                balls[i].collisionDetect(balls[j]);
            }
        }

        player.collisionDetect();

        balls = balls.filter(ball => ball.exists);
    }

    for (let ball of balls) {
        ball.draw();
    }

    player.draw();

    document.getElementById("count").textContent = balls.length;
    document.getElementById("score").textContent = score;

    requestAnimationFrame(loop);
}

// start
resetGame();
loop();
