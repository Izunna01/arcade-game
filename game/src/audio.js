// Every sound the game makes, synthesised with plain WebAudio: no audio files, no network.
// Short effects (a grab blip that climbs with the size of the hold, a bank chime, a mine thud,
// a power-up arpeggio, a wave horn, a game-over descent) and a quiet music loop — a low pulse
// and a wandering sparkle — that starts on the first input and stays out of the way. If the
// browser gives no audio, every call here is a no-op.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = 0;
  let beat = 0;
  let started = false;

  function ensure() {
    if (ctx !== null) return ctx !== null;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
      return false;
    }
    return true;
  }

  function tone(freq, seconds, type, volume, when, slideTo) {
    if (!ensure() || ctx.state === 'suspended') return;
    const start = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function noise(seconds, volume, lowpass) {
    if (!ensure() || ctx.state === 'suspended') return;
    const start = ctx.currentTime;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 900;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  /** The first user gesture unlocks audio and starts the music loop. */
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (!started) {
      started = true;
      musicTimer = 0;
    }
  }

  /** A blip that climbs a little with each shard already held. */
  function grab(held) {
    tone(520 + held * 90, 0.12, 'triangle', 0.22, 0, 780 + held * 90);
  }

  /** A bright arpeggio for a bank: more notes for a bigger payout. */
  function bank(points) {
    const notes = points >= 500 ? [523, 659, 784, 1047] : [523, 659, 784];
    notes.forEach((freq, index) => tone(freq, 0.22, 'triangle', 0.2, index * 0.07));
  }

  /** A mine hit: a burst of noise and a low thud. */
  function hit() {
    noise(0.28, 0.5, 700);
    tone(110, 0.3, 'sawtooth', 0.3, 0, 55);
  }

  /** The shield catching a mine instead of the hull. */
  function shield() {
    tone(880, 0.1, 'square', 0.14, 0, 1320);
    tone(1320, 0.16, 'triangle', 0.16, 0.08);
  }

  /** A power-up: a quick rising run. */
  function power() {
    [440, 554, 659, 880].forEach((freq, index) => tone(freq, 0.14, 'square', 0.1, index * 0.05));
  }

  /** A new wave: two low horn notes. */
  function wave() {
    tone(196, 0.35, 'sawtooth', 0.12, 0, 196);
    tone(294, 0.4, 'sawtooth', 0.12, 0.12, 294);
  }

  /** Game over: four notes falling away. */
  function over() {
    [392, 330, 262, 196].forEach((freq, index) => tone(freq, 0.4, 'triangle', 0.2, index * 0.16));
  }

  /** A soft click for menus and restarts. */
  function click() {
    tone(660, 0.07, 'triangle', 0.16);
  }

  /** Call every frame: schedules the quiet pulse-and-sparkle loop while it is unlocked. */
  function update(dt) {
    if (!started || !ensure() || ctx.state === 'suspended') return;
    musicTimer -= dt;
    if (musicTimer > 0) return;
    musicTimer = 0.42;
    beat += 1;
    if (beat % 2 === 0) tone(98, 0.4, 'sine', 0.07);
    if (beat % 8 === 4) tone(147, 0.5, 'sine', 0.05);
    if (beat % 16 === 12) tone(392 + (beat % 32 === 12 ? 98 : 0), 0.3, 'triangle', 0.045);
  }

  return { unlock, grab, bank, hit, shield, power, wave, over, click, update };
}
