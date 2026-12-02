// Short-lived sparks: the burst when ore is grabbed, the shower when a bank lands, the flash
// when a mine bites, and the floating text that names what a bank paid. The world raises the
// events; this module only draws their aftermath, and forgets each one after a second or so.

const MAX_PARTICLES = 240;
const MAX_TEXTS = 12;

export function createParticles() {
  const sparks = [];
  const texts = [];
  for (let index = 0; index < MAX_PARTICLES; index += 1) {
    sparks.push({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, colour: '#ffffff' });
  }
  for (let index = 0; index < MAX_TEXTS; index += 1) {
    texts.push({ alive: false, x: 0, y: 0, text: '', life: 0, max: 1, colour: '#ffffff', size: 20 });
  }

  function freeSpark() {
    for (let index = 0; index < sparks.length; index += 1) {
      if (!sparks[index].alive) return sparks[index];
    }
    return sparks[0];
  }

  function freeText() {
    for (let index = 0; index < texts.length; index += 1) {
      if (!texts[index].alive) return texts[index];
    }
    return texts[0];
  }

  /** A spray of `count` sparks from (x, y) in `colour`, flying out at up to `speed`. */
  function burst(x, y, colour, count, speed) {
    for (let index = 0; index < count; index += 1) {
      const spark = freeSpark();
      const angle = Math.random() * Math.PI * 2;
      const push = speed * (0.3 + Math.random() * 0.7);
      spark.alive = true;
      spark.x = x;
      spark.y = y;
      spark.vx = Math.cos(angle) * push;
      spark.vy = Math.sin(angle) * push - speed * 0.25;
      spark.life = 0;
      spark.max = 0.45 + Math.random() * 0.45;
      spark.size = 2 + Math.random() * 3;
      spark.colour = colour;
    }
  }

  /** A ring that opens from (x, y): the shockwave of a bank or a mine. */
  function ring(x, y, colour) {
    const spark = freeSpark();
    spark.alive = true;
    spark.x = x;
    spark.y = y;
    spark.vx = 0;
    spark.vy = 0;
    spark.life = 0;
    spark.max = 0.6;
    spark.size = 130;
    spark.colour = colour;
    spark.ring = true;
  }

  /** Words that rise and fade above (x, y). */
  function floatText(x, y, text, colour, size) {
    const item = freeText();
    item.alive = true;
    item.x = x;
    item.y = y;
    item.text = text;
    item.colour = colour;
    item.size = size || 22;
    item.life = 0;
    item.max = 1.1;
  }

  function update(dt) {
    for (const spark of sparks) {
      if (!spark.alive) continue;
      spark.life += dt;
      if (spark.life >= spark.max) {
        spark.alive = false;
        continue;
      }
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 190 * dt;
      spark.vx *= 1 - 1.6 * dt;
    }
    for (const item of texts) {
      if (!item.alive) continue;
      item.life += dt;
      if (item.life >= item.max) item.alive = false;
      else item.y -= 34 * dt;
    }
  }

  function draw(ctx) {
    for (const spark of sparks) {
      if (!spark.alive) continue;
      const left = 1 - spark.life / spark.max;
      ctx.globalAlpha = left;
      if (spark.ring) {
        ctx.strokeStyle = spark.colour;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, (1 - left) * spark.size + 8, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = spark.colour;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, spark.size * left + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const item of texts) {
      if (!item.alive) continue;
      const left = 1 - item.life / item.max;
      ctx.globalAlpha = Math.min(1, left * 2);
      ctx.fillStyle = item.colour;
      ctx.font = `700 ${item.size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(item.text, item.x, item.y);
    }
    ctx.globalAlpha = 1;
  }

  function clear() {
    for (const spark of sparks) spark.alive = false;
    for (const item of texts) item.alive = false;
  }

  return { burst, ring, floatText, update, draw, clear };
}
