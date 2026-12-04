(() => {
  const canvas = document.querySelector("#playground");
  const clearButton = document.querySelector("#clear-balls");
  const hueStart = document.querySelector("#hue-start");
  const hueEnd = document.querySelector("#hue-end");
  const hueRange = document.querySelector("#hue-range");
  const hueStartValue = document.querySelector("#hue-start-value");
  const hueEndValue = document.querySelector("#hue-end-value");
  const saturationInput = document.querySelector("#saturation");
  const saturationValue = document.querySelector("#saturation-value");
  const ctx = canvas.getContext("2d");
  const balls = [];
  const radius = 18;
  const speed = 2.1;
  const gravity = 0.18;
  const wallBounce = 0.82;
  const minHueRange = 10;
  let lowHue = 165;
  let highHue = 245;
  let saturation = 65;
  let activeThumb = null;
  let width = 0;
  let height = 0;
  let previousTime = 0;

  function resize() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    for (const ball of balls) {
      ball.x = Math.max(radius, Math.min(width - radius, ball.x));
      ball.y = Math.max(radius, Math.min(height - radius, ball.y));
    }
  }

  function addBall(x, y) {
    const angle = Math.random() * Math.PI * 2;
    const hue = lowHue + Math.random() * (highHue - lowHue);
    balls.push({
      x: Math.max(radius, Math.min(width - radius, x)),
      y: Math.max(radius, Math.min(height - radius, y)),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: `hsl(${hue} ${saturation}% 30%)`,
    });
    clearButton.hidden = false;
  }

  function updateColorRange() {
    hueStartValue.value = `${lowHue}°`;
    hueEndValue.value = `${highHue}°`;
    hueStart.style.setProperty("--hue", lowHue);
    hueEnd.style.setProperty("--hue", highHue);
    hueStart.style.setProperty("--position", `${(lowHue / 360) * 100}%`);
    hueEnd.style.setProperty("--position", `${(highHue / 360) * 100}%`);
    hueStart.setAttribute("aria-valuenow", String(lowHue));
    hueStart.setAttribute("aria-valuemax", String(highHue - minHueRange));
    hueEnd.setAttribute("aria-valuenow", String(highHue));
    hueEnd.setAttribute("aria-valuemin", String(lowHue + minHueRange));
    updateSaturationPreview();
  }

  function updateSaturationPreview() {
    const previewHue = (lowHue + highHue) / 2;
    saturationInput.style.setProperty("--preview-hue", previewHue);
    saturationInput.style.setProperty("--preview-color", `hsl(${previewHue} ${saturation}% 30%)`);
  }

  function updateSaturation() {
    saturation = Number(saturationInput.value);
    saturationValue.value = `${saturation}%`;
    updateSaturationPreview();
  }

  function hueAtPointer(event) {
    const bounds = hueRange.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    return Math.round(percent * 360);
  }

  function moveThumb(thumb, value) {
    if (thumb === hueStart) {
      lowHue = Math.max(0, Math.min(value, highHue - minHueRange));
    } else {
      highHue = Math.min(360, Math.max(value, lowHue + minHueRange));
    }
    updateColorRange();
  }

  hueRange.addEventListener("pointerdown", (event) => {
    const value = hueAtPointer(event);
    activeThumb = Math.abs(value - lowHue) <= Math.abs(value - highHue) ? hueStart : hueEnd;
    hueRange.setPointerCapture(event.pointerId);
    moveThumb(activeThumb, hueAtPointer(event));
    event.preventDefault();
  });

  hueRange.addEventListener("pointermove", (event) => {
    if (activeThumb) moveThumb(activeThumb, hueAtPointer(event));
  });

  function endThumbDrag(event) {
    if (!activeThumb) return;
    activeThumb = null;
    if (hueRange.hasPointerCapture(event.pointerId)) hueRange.releasePointerCapture(event.pointerId);
  }

  hueRange.addEventListener("pointerup", endThumbDrag);
  hueRange.addEventListener("pointercancel", endThumbDrag);

  function onThumbKeydown(event, thumb) {
    let nextValue = thumb === hueStart ? lowHue : highHue;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") nextValue += 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") nextValue -= 1;
    else if (event.key === "PageUp") nextValue += 10;
    else if (event.key === "PageDown") nextValue -= 10;
    else if (event.key === "Home") nextValue = thumb === hueStart ? 0 : lowHue + minHueRange;
    else if (event.key === "End") nextValue = thumb === hueStart ? highHue - minHueRange : 360;
    else return;
    event.preventDefault();
    moveThumb(thumb, nextValue);
  }

  function resolveWallCollision(ball) {
    if (ball.x < radius) {
      ball.x = radius;
      ball.vx = Math.abs(ball.vx);
    } else if (ball.x > width - radius) {
      ball.x = width - radius;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y < radius) {
      ball.y = radius;
      ball.vy = Math.abs(ball.vy) * wallBounce;
    } else if (ball.y > height - radius) {
      ball.y = height - radius;
      ball.vy = -Math.abs(ball.vy) * wallBounce;
      if (Math.abs(ball.vy) < 0.45) ball.vy = 0;
      ball.vx *= 0.985;
    }
  }

  function resolveBallCollisions() {
    const diameter = radius * 2;
    for (let i = 0; i < balls.length; i += 1) {
      for (let j = i + 1; j < balls.length; j += 1) {
        const a = balls[i];
        const b = balls[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let distance = Math.hypot(dx, dy);

        if (distance >= diameter) continue;
        if (distance === 0) {
          dx = 0.01;
          dy = 0;
          distance = 0.01;
        }

        const nx = dx / distance;
        const ny = dy / distance;
        const overlap = diameter - distance;
        a.x -= nx * overlap / 2;
        a.y -= ny * overlap / 2;
        b.x += nx * overlap / 2;
        b.y += ny * overlap / 2;

        const relativeVelocity = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relativeVelocity < 0) {
          a.vx += relativeVelocity * nx;
          a.vy += relativeVelocity * ny;
          b.vx -= relativeVelocity * nx;
          b.vy -= relativeVelocity * ny;
        }
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (const ball of balls) {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = ball.color;
      ctx.fill();
    }
  }

  function animate(time) {
    const delta = previousTime ? Math.min((time - previousTime) / 16.67, 2) : 1;
    previousTime = time;

    for (const ball of balls) {
      ball.vy += gravity * delta;
      ball.x += ball.vx * delta;
      ball.y += ball.vy * delta;
      resolveWallCollision(ball);
    }
    resolveBallCollisions();
    draw();
    requestAnimationFrame(animate);
  }

  canvas.addEventListener("pointerdown", (event) => {
    const bounds = canvas.getBoundingClientRect();
    addBall(event.clientX - bounds.left, event.clientY - bounds.top);
  });
  clearButton.addEventListener("click", () => {
    balls.length = 0;
    clearButton.hidden = true;
  });
  hueStart.addEventListener("keydown", (event) => onThumbKeydown(event, hueStart));
  hueEnd.addEventListener("keydown", (event) => onThumbKeydown(event, hueEnd));
  saturationInput.addEventListener("input", updateSaturation);
  window.addEventListener("resize", resize);

  updateColorRange();
  updateSaturation();
  resize();
  requestAnimationFrame(animate);
})();
