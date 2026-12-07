export interface TonePlayer {
  playPositive: () => Promise<void>;
  playNegative: () => Promise<void>;
  playCompletion: () => Promise<void>;
  stopAll: () => void;
  get unavailable(): boolean;
}

export class BrowserTonePlayer implements TonePlayer {
  private context: AudioContext | null = null;
  private activeNodes = new Set<OscillatorNode>();

  get unavailable(): boolean {
    return typeof window === "undefined" || typeof window.AudioContext === "undefined";
  }

  async playPositive(): Promise<void> {
    await this.playTone(620, 0.18, 0);
  }

  async playNegative(): Promise<void> {
    await this.playTone(180, 0.35, -8);
  }

  async playCompletion(): Promise<void> {
    await this.playTone(523.25, 0.16, 0);
    await this.playTone(659.25, 0.16, 0.17);
    await this.playTone(783.99, 0.28, 0.34);
  }

  stopAll(): void {
    for (const node of this.activeNodes) {
      try {
        node.stop();
      } catch {
        // An already-ended oscillator is harmless.
      }
    }
    this.activeNodes.clear();
  }

  private async getContext(): Promise<AudioContext> {
    if (this.unavailable) throw new Error("Web Audio is unavailable.");
    this.context ??= new window.AudioContext();
    if (this.context.state === "suspended") await this.context.resume();
    return this.context;
  }

  private async playTone(frequency: number, durationSeconds: number, delaySeconds: number): Promise<void> {
    const context = await this.getContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + delaySeconds;
    const end = start + durationSeconds;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.16, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain);
    gain.connect(context.destination);
    this.activeNodes.add(oscillator);
    oscillator.onended = () => this.activeNodes.delete(oscillator);
    oscillator.start(start);
    oscillator.stop(end);
  }
}

export class SilentTonePlayer implements TonePlayer {
  readonly unavailable = true;
  async playPositive(): Promise<void> {}
  async playNegative(): Promise<void> {}
  async playCompletion(): Promise<void> {}
  stopAll(): void {}
}
