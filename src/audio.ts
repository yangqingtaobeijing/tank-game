export class Audio {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'square', volume = 0.15) {
    if (this.muted) return;
    try {
      const ctx = this.getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = volume;
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    } catch {}
  }

  private playNoise(duration: number, volume = 0.1) {
    if (this.muted) return;
    try {
      const ctx = this.getCtx();
      const bufferSize = ctx.sampleRate * duration;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } catch {}
  }

  shoot() {
    this.playTone(800, 0.08, 'square', 0.1);
  }

  explode() {
    this.playNoise(0.3, 0.15);
    this.playTone(100, 0.3, 'sawtooth', 0.08);
  }

  hitWall() {
    this.playTone(200, 0.05, 'square', 0.08);
  }

  powerUp() {
    this.playTone(600, 0.05, 'square', 0.1);
    setTimeout(() => this.playTone(900, 0.1, 'square', 0.1), 50);
  }

  extraLife() {
    this.playTone(400, 0.1, 'square', 0.1);
    setTimeout(() => this.playTone(600, 0.1, 'square', 0.1), 100);
    setTimeout(() => this.playTone(800, 0.15, 'square', 0.1), 200);
  }

  gameOver() {
    this.playTone(400, 0.2, 'square', 0.12);
    setTimeout(() => this.playTone(300, 0.2, 'square', 0.12), 200);
    setTimeout(() => this.playTone(200, 0.4, 'square', 0.12), 400);
  }

  stageStart() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.12, 'square', 0.1), i * 120);
    });
  }

  pauseSound() {
    this.playTone(300, 0.1, 'square', 0.08);
  }

  menuSelect() {
    this.playTone(500, 0.08, 'square', 0.08);
  }
}
