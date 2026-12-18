// Sparks: the small bright things that fly off a struck card, a healing heart and a won duel.
// They are drawn on one canvas over the table and need no image files.
export function createSparks(canvas) {
  const context = canvas.getContext('2d');
  const sparks = [];
  let running = false;

  function frame() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (let index = sparks.length - 1; index >= 0; index -= 1) {
      const spark = sparks[index];
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vy += spark.gravity;
      spark.life -= 1;
      if (spark.life <= 0) {
        sparks.splice(index, 1);
        continue;
      }
      const fade = spark.life / spark.span;
      context.globalAlpha = Math.max(0, fade);
      context.fillStyle = spark.color;
      context.beginPath();
      context.arc(spark.x, spark.y, spark.size * (0.4 + fade * 0.6), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    if (sparks.length > 0) requestAnimationFrame(frame);
    else running = false;
  }

  function launch() {
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  }

  return {
    /** A burst of sparks at a point on the table. */
    burst(x, y, color, count = 16, speed = 3.2, gravity = 0.06) {
      for (let index = 0; index < count; index += 1) {
        const angle = (index / count) * Math.PI * 2 + Math.random() * 0.6;
        const pace = speed * (0.45 + Math.random() * 0.75);
        sparks.push({
          x, y,
          vx: Math.cos(angle) * pace,
          vy: Math.sin(angle) * pace - 0.6,
          gravity,
          size: 2 + Math.random() * 2.6,
          color,
          life: 30 + Math.random() * 22,
          span: 52,
        });
      }
      launch();
    },
    /** A shower from above, for the flourish a won duel ends on. */
    shower(colors, count = 170) {
      for (let index = 0; index < count; index += 1) {
        sparks.push({
          x: 60 + Math.random() * 1160,
          y: -20 + Math.random() * 220,
          vx: (Math.random() - 0.5) * 2.4,
          vy: 2.2 + Math.random() * 3.4,
          gravity: 0.035,
          size: 3.2 + Math.random() * 4.2,
          color: colors[index % colors.length],
          life: 90 + Math.random() * 70,
          span: 160,
        });
      }
      for (let index = 0; index < 46; index += 1) {
        const angle = (index / 46) * Math.PI * 2;
        const pace = 4 + Math.random() * 4;
        sparks.push({
          x: 640,
          y: 250,
          vx: Math.cos(angle) * pace,
          vy: Math.sin(angle) * pace,
          gravity: 0.05,
          size: 3 + Math.random() * 3,
          color: colors[index % colors.length],
          life: 50 + Math.random() * 30,
          span: 80,
        });
      }
      launch();
    },
  };
}
