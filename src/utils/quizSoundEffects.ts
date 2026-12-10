/**
 * BỘ TỔNG HỢP ÂM THANH SÔI ĐỘNG WEB AUDIO API (KHÔNG CẦN TẢI FILE MP3)
 * Phục vụ phòng thi Đề Kiểm Tra 15 Phút Online
 */

class QuizSoundEffects {
  private ctx: AudioContext | null = null;
  private enabled = true;

  constructor() {
    try {
      const saved = localStorage.getItem('gvai_quiz15m_sfx_enabled');
      if (saved === 'false') this.enabled = false;
    } catch {}
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    try {
      localStorage.setItem('gvai_quiz15m_sfx_enabled', String(val));
    } catch {}
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', delay = 0, gainVal = 0.12) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {}
  }

  public playSelect(): void {
    this.playTone(540, 0.07, 'triangle', 0, 0.08);
  }

  public playDiceRoll(): void {
    [420, 520, 640, 760, 880].forEach((f, i) => {
      this.playTone(f, 0.06, 'triangle', i * 0.045, 0.09);
    });
  }

  public playCorrect(streak = 1): void {
    const boost = Math.min(streak - 1, 5) * 45;
    this.playTone(523.25 + boost, 0.12, 'triangle', 0, 0.13);
    this.playTone(659.25 + boost, 0.14, 'triangle', 0.07, 0.13);
    this.playTone(783.99 + boost, 0.22, 'sine', 0.14, 0.15);
  }

  public playWrong(): void {
    this.playTone(290, 0.14, 'sawtooth', 0, 0.06);
    this.playTone(230, 0.22, 'sawtooth', 0.11, 0.06);
  }

  public playFinish(highScore: boolean): void {
    if (highScore) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playTone(f, 0.22, 'triangle', i * 0.09, 0.14);
      });
    } else {
      this.playTone(440, 0.16, 'sine', 0, 0.1);
      this.playTone(523.25, 0.24, 'sine', 0.12, 0.1);
    }
  }
}

export const quizSoundEffects = new QuizSoundEffects();
