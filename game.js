"use strict";
// Canvas rendering, input, physics and state are separated into small functions.
const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const status = document.querySelector("#status");
const W = canvas.width,
  H = canvas.height,
  floor = 570;
const gravity = 1050,
  flapVelocity = -355,
  radius = 15;
let best = 0;
try {
  best = Math.max(0, Number(localStorage.getItem("flappy-best")) || 0);
} catch (_) {}
let bird,
  pipes,
  score,
  state,
  reason,
  spawn,
  flash,
  lastTime = 0;
function difficulty(points) {
  return {
    level: 1 + Math.min(5, Math.floor(points / 5)),
    speed: Math.min(245, 145 + points * 4),
    gap: Math.max(145, 205 - points * 2.5),
  };
}
function reset() {
  bird = { x: 155, y: 285, vy: 0 };
  pipes = [];
  score = 0;
  spawn = 0;
  flash = 0;
  reason = "";
  state = "ready";
  status.textContent = "Ready. Press Space to start.";
  document.querySelector("#pause").textContent = "Pause";
}
function flap() {
  if (state === "over") reset();
  if (state === "paused") return;
  if (state === "ready") {
    state = "playing";
    spawn = 0;
  }
  bird.vy = flapVelocity;
}
function togglePause() {
  if (state === "playing") state = "paused";
  else if (state === "paused") state = "playing";
  document.querySelector("#pause").textContent =
    state === "paused" ? "Resume" : "Pause";
}
function makePipe() {
  const { gap } = difficulty(score);
  const top = 90 + Math.random() * (floor - gap - 180);
  pipes.push({ x: W + 30, top, gap, width: 72, passed: false });
}
function circleRect(x, y, r, left, top, width, height) {
  const nx = Math.max(left, Math.min(x, left + width));
  const ny = Math.max(top, Math.min(y, top + height));
  return (x - nx) ** 2 + (y - ny) ** 2 <= r ** 2;
}
function endGame(message) {
  state = "over";
  reason = message;
  if (score > best) {
    best = score;
    try {
      localStorage.setItem("flappy-best", String(best));
    } catch (_) {}
  }
  status.textContent = `Game over. ${reason}. Score ${score}. Best ${best}.`;
}
function update(dt) {
  if (state !== "playing") return;
  const { speed } = difficulty(score);
  bird.vy += gravity * dt;
  bird.y += bird.vy * dt;
  if (bird.y - radius <= 0) return endGame("Hit the ceiling");
  if (bird.y + radius >= floor) return endGame("Hit the ground");
  spawn -= dt;
  if (spawn <= 0) {
    makePipe();
    spawn += 265 / speed;
  }
  for (const p of pipes) {
    p.x -= speed * dt;
    if (
      circleRect(bird.x, bird.y, radius, p.x, 0, p.width, p.top) ||
      circleRect(
        bird.x,
        bird.y,
        radius,
        p.x,
        p.top + p.gap,
        p.width,
        floor - p.top - p.gap,
      )
    )
      return endGame("Hit a pipe");
    if (!p.passed && p.x + p.width < bird.x - radius) {
      p.passed = true;
      score++;
      flash = 0.55;
      status.textContent = `Score ${score}. Level ${difficulty(score).level}.`;
    }
  }
  pipes = pipes.filter((p) => p.x + p.width > -10);
  flash = Math.max(0, flash - dt);
}
function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function text(
  s,
  x,
  y,
  size = 22,
  color = "#17364b",
  align = "left",
  weight = 700,
) {
  ctx.font = `${weight} ${size}px system-ui`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}
function cloud(x, y) {
  ctx.fillStyle = "#e4f7fa";
  for (const [dx, dy, r] of [
    [0, 0, 24],
    [26, -12, 30],
    [55, 0, 22],
  ]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
function draw() {
  rect(0, 0, W, H, "#91dce7");
  cloud(65, 130);
  cloud(390, 100);
  cloud(530, 245);
  for (let i = 0; i < 9; i++) {
    const h = 30 + ((i * 37) % 90);
    rect(i * 80, floor - h, 68, h, "#79bdbf");
  }
  for (const p of pipes) {
    for (const [y, h] of [
      [0, p.top],
      [p.top + p.gap, floor - p.top - p.gap],
    ]) {
      rect(p.x, y, p.width, h, "#227b55");
      rect(p.x + 5, y, p.width - 10, h, "#48a76b");
      rect(p.x + 9, y, 8, h, "#81c987");
    }
  }
  rect(0, floor, W, H - floor, "#ecd49a");
  rect(0, floor, W, 9, "#4d9461");
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(Math.max(-0.35, Math.min(0.65, bird.vy / 700)));
  ctx.fillStyle = "#f9c75a";
  ctx.strokeStyle = "#694823";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffe8a0";
  ctx.beginPath();
  ctx.ellipse(-8, 4, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(8, -5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#142938";
  ctx.beginPath();
  ctx.arc(10, -5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  rect(14, 1, 10, 6, "#e98243");
  ctx.restore();
  rect(16, 16, 608, 58, "#17364b");
  text(`SCORE ${score}`, 32, 52, 22, "#fff");
  text(`LEVEL ${difficulty(score).level}`, 320, 52, 20, "#f9ca68", "center");
  text(`BEST ${Math.max(best, score)}`, 608, 52, 22, "#fff", "right");
  if (flash > 0) text("+1", bird.x + 28, bird.y - 25, 24, "#17364b");
  text("FLAP  /  DODGE  /  REPEAT", 320, 611, 17, "#694823", "center");
  if (state !== "playing") {
    rect(80, 185, 480, 248, "#17364b");
    const title =
      state === "ready"
        ? "READY TO FLY?"
        : state === "paused"
          ? "PAUSED"
          : "GAME OVER";
    text(title, 320, 244, 34, "#f9ca68", "center");
    text(
      state === "ready"
        ? "Pass through the gaps."
        : state === "paused"
          ? "Take a break."
          : reason,
      320,
      291,
      23,
      "#fff",
      "center",
    );
    text(
      state === "over"
        ? `Score ${score}  ·  Best ${best}`
        : state === "ready"
          ? "The challenge grows with your score."
          : "Press P to resume.",
      320,
      328,
      19,
      "#bde4eb",
      "center",
    );
    text(
      state === "over"
        ? "Space or tap to try again"
        : state === "ready"
          ? "Space, ↑ or tap to start"
          : "",
      320,
      390,
      20,
      "#fff",
      "center",
    );
  }
}
function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
window.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp") {
    if (e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    if (!e.repeat) flap();
  } else if (e.code === "KeyP" && !e.repeat) togglePause();
  else if (e.code === "KeyR" && !e.repeat) reset();
});
canvas.addEventListener("pointerdown", flap);
document.querySelector("#restart").addEventListener("click", reset);
document.querySelector("#pause").addEventListener("click", togglePause);
reset();
requestAnimationFrame(frame);
