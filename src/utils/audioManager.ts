export class AudioManager {
  private ctx: AudioContext | null = null;
  private initialized = false;

  init() {
    if (this.initialized) return;
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.initialized = true;
    } catch (e) {
      console.error("Web Audio API not supported", e);
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, vol: number, slideFreq?: number) {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (slideFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideFreq, this.ctx.currentTime + duration);
    }

    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playTwink() {
    this.playTone(600, 'sine', 0.15, 0.05, 1200);
  }

  playPop() {
    this.playTone(300, 'sine', 0.1, 0.05, 150);
  }

  playCoin() {
    if (!this.ctx) return;
    this.playTone(1200, 'square', 0.1, 0.02);
    setTimeout(() => this.playTone(1600, 'square', 0.15, 0.02), 100);
  }

  playBubble() {
    this.playTone(200 + Math.random() * 100, 'sine', 0.15, 0.03, 400 + Math.random() * 100);
  }

  playHealTick() {
    // Soft harmonic chime
    this.playTone(440 + Math.random() * 20, 'triangle', 0.2, 0.02);
  }
}

export const audioManager = new AudioManager();
