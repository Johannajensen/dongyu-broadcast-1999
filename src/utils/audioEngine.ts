// Procedural Web Audio Synthesizer & Analog Horror Psychoacoustic Engine
// Zero external audio assets required.

type AudioStateListener = (enabled: boolean) => void;

const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
};

// Morse pattern for "4493" -> 4(....-) 4(....-) 9(----.) 3(...--)
const MORSE_4493 = [
  1, 0, 1, 0, 1, 0, 1, 0, 3, 0, 0, 0,
  1, 0, 1, 0, 1, 0, 1, 0, 3, 0, 0, 0,
  3, 0, 3, 0, 3, 0, 3, 0, 1, 0, 0, 0,
  1, 0, 1, 0, 1, 0, 3, 0, 3, 0, 0, 0,
];

class BureauAudioEngine {
  private ctx: AudioContext | null = null;
  private isEnabled = false;
  private crtActive = false;
  private towerShutdown = false;
  private suppressHiss = false;
  private infrasoundActive = false;
  private listeners: Set<AudioStateListener> = new Set();

  private flybackGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private hissGain: GainNode | null = null;
  private subDroneGain: GainNode | null = null;

  private easOsc1: OscillatorNode | null = null;
  private easOsc2: OscillatorNode | null = null;
  private easLfo: OscillatorNode | null = null;
  private easGain: GainNode | null = null;

  private carrierOsc: OscillatorNode | null = null;
  private carrierGain: GainNode | null = null;
  private carrierMode: string = '';
  private morseTimer: number | null = null;
  private morseIdx = 0;

  public subscribe(listener: AudioStateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    for (const listener of this.listeners) {
      listener(this.isEnabled);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtx();
        this.setupAmbientNodes();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private setupAmbientNodes() {
    if (!this.ctx) return;

    const flyOsc = this.ctx.createOscillator();
    flyOsc.type = 'sine';
    flyOsc.frequency.setValueAtTime(15734, this.ctx.currentTime);
    const flyGain = this.ctx.createGain();
    flyGain.gain.setValueAtTime(0, this.ctx.currentTime);
    flyOsc.connect(flyGain);
    flyGain.connect(this.ctx.destination);
    flyOsc.start();
    this.flybackGain = flyGain;

    const humOsc = this.ctx.createOscillator();
    humOsc.type = 'triangle';
    humOsc.frequency.setValueAtTime(50, this.ctx.currentTime);
    const flutterLfo = this.ctx.createOscillator();
    flutterLfo.frequency.setValueAtTime(0.65, this.ctx.currentTime);
    const flutterDepth = this.ctx.createGain();
    flutterDepth.gain.setValueAtTime(1.8, this.ctx.currentTime);
    flutterLfo.connect(flutterDepth);
    flutterDepth.connect(humOsc.frequency);
    flutterLfo.start();

    const humFilter = this.ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(160, this.ctx.currentTime);
    const humGain = this.ctx.createGain();
    humGain.gain.setValueAtTime(0, this.ctx.currentTime);
    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(this.ctx.destination);
    humOsc.start();
    this.humGain = humGain;

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const hissSource = this.ctx.createBufferSource();
    hissSource.buffer = buffer;
    hissSource.loop = true;
    const hissFilter = this.ctx.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.setValueAtTime(1400, this.ctx.currentTime);
    hissFilter.Q.setValueAtTime(0.9, this.ctx.currentTime);
    const hissGain = this.ctx.createGain();
    hissGain.gain.setValueAtTime(0, this.ctx.currentTime);
    hissSource.connect(hissFilter);
    hissFilter.connect(hissGain);
    hissGain.connect(this.ctx.destination);
    hissSource.start();
    this.hissGain = hissGain;

    // 36Hz + 39.2Hz binaural dread drone
    const subA = this.ctx.createOscillator();
    const subB = this.ctx.createOscillator();
    subA.type = 'sine';
    subB.type = 'sine';
    subA.frequency.setValueAtTime(36, this.ctx.currentTime);
    subB.frequency.setValueAtTime(39.2, this.ctx.currentTime);
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0, this.ctx.currentTime);
    subA.connect(subGain);
    subB.connect(subGain);
    subGain.connect(this.ctx.destination);
    subA.start();
    subB.start();
    this.subDroneGain = subGain;
  }

  private updateAmbientMix() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const active = this.isEnabled && this.crtActive;
    const scale = this.towerShutdown ? 0.25 : 1;

    this.flybackGain?.gain.setTargetAtTime(active ? 0.008 * scale : 0, now, 0.06);
    this.humGain?.gain.setTargetAtTime(
      active ? (this.suppressHiss ? 0.004 : 0.026 * scale) : 0,
      now,
      0.06
    );
    this.hissGain?.gain.setTargetAtTime(
      active ? (this.suppressHiss ? 0 : 0.015 * scale) : 0,
      now,
      0.04
    );
    this.subDroneGain?.gain.setTargetAtTime(
      active && (!this.towerShutdown || this.infrasoundActive)
        ? this.infrasoundActive
          ? 0.085
          : 0.032
        : 0,
      now,
      0.1
    );

    if (!active) {
      this.stopEasTone();
      this.stopCarrierTone();
    }
  }

  public toggle(): boolean {
    this.ensureContext();
    this.isEnabled = !this.isEnabled;
    this.updateAmbientMix();
    if (this.isEnabled) {
      this.playClick(920);
    }
    this.notify();
    return this.isEnabled;
  }

  public setEnabled(enabled: boolean) {
    if (enabled) this.ensureContext();
    this.isEnabled = enabled;
    this.updateAmbientMix();
    this.notify();
  }

  // Unlock Web Audio cleanly via 1999 56K modem dial-up handshake
  public playDialupHandshake(enableAudio = true) {
    if (enableAudio) {
      this.isEnabled = true;
      this.notify();
    } else {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.updateAmbientMix();

    const now = ctx.currentTime;
    // Brief DTMF burst ("0-7-1")
    const digits: [number, number][] = [
      [941, 1336],
      [852, 1209],
      [697, 1209],
    ];
    digits.forEach(([f1, f2], i) => {
      const t = now + i * 0.095;
      [f1, f2].forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.035, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.08);
      });
    });

    // 2100 Hz V.34/V.90 answer tone + warble
    const ansOsc = ctx.createOscillator();
    const ansGain = ctx.createGain();
    ansOsc.type = 'sine';
    ansOsc.frequency.setValueAtTime(2100, now + 0.34);
    ansOsc.frequency.setValueAtTime(1650, now + 0.56);
    ansOsc.frequency.setValueAtTime(2400, now + 0.68);
    ansGain.gain.setValueAtTime(0.001, now + 0.34);
    ansGain.gain.linearRampToValueAtTime(0.042, now + 0.38);
    ansGain.gain.exponentialRampToValueAtTime(0.001, now + 0.86);
    ansOsc.connect(ansGain);
    ansGain.connect(ctx.destination);
    ansOsc.start(now + 0.34);
    ansOsc.stop(now + 0.88);

    // Carrier white-noise squelch handshake tail
    const sqDur = 0.42;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sqDur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now + 0.84);
    bp.Q.setValueAtTime(1.4, now + 0.84);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.065, now + 0.84);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.26);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(now + 0.84);
  }

  // Heavy coaxial video matrix relay switch + momentary sync static tear
  public playRelaySwitch() {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Mechanical solenoid clunk
    const thud = ctx.createOscillator();
    const thudG = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(140, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.065);
    thudG.gain.setValueAtTime(0.16, now);
    thudG.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    thud.connect(thudG);
    thudG.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.08);

    // Metallic relay contact snap
    const snap = ctx.createOscillator();
    const snapG = ctx.createGain();
    snap.type = 'square';
    snap.frequency.setValueAtTime(1550, now + 0.01);
    snap.frequency.exponentialRampToValueAtTime(280, now + 0.035);
    snapG.gain.setValueAtTime(0.045, now + 0.01);
    snapG.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    snap.connect(snapG);
    snapG.connect(ctx.destination);
    snap.start(now + 0.01);
    snap.stop(now + 0.045);

    this.playStaticBurst(0.45);
  }

  public getEnabled(): boolean {
    return this.isEnabled;
  }

  public setCrtActive(active: boolean) {
    this.crtActive = active;
    this.updateAmbientMix();
  }

  public setTowerShutdown(shutdown: boolean) {
    this.towerShutdown = shutdown;
    this.updateAmbientMix();
  }

  public setRadioNoiseSuppression(suppressed: boolean) {
    if (this.suppressHiss === suppressed) return;
    this.suppressHiss = suppressed;
    this.updateAmbientMix();
  }

  public setInfrasoundDread(active: boolean) {
    if (this.infrasoundActive === active) return;
    this.infrasoundActive = active;
    this.updateAmbientMix();
  }

  // Medical monitor flatline beep (880Hz continuous tone)
  public playFlatlineTone(duration = 2.0) {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.setValueAtTime(0.055, now + duration - 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  public playClick(freq = 780) {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.035);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  // Heavy muffled security door knocks (three slow thuds preceded by dead silence)
  public playDoorKnock(knocks = 3) {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Brief dead silence drop for dread
    this.humGain?.gain.setValueAtTime(0, now);
    this.hissGain?.gain.setValueAtTime(0, now);

    for (let i = 0; i < knocks; i++) {
      const t = now + 0.25 + i * 0.42;

      // Low body thud
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);

      // Door wood transient slap
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let j = 0; j < ch.length; j++) ch[j] = (Math.random() * 2 - 1) * Math.exp(-j / 400);
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, t);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(t);
    }

    window.setTimeout(() => this.updateAmbientMix(), 2000);
  }

  // Teletype urgent message beep-click
  public playTeletypeBeep() {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1320, 1760].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.028, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.055);
    });
  }

  // Cipher wheel ratchet & decode success
  public playDecodeSuccess() {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  // Visceral analog horror screech + sub impact (for peephole scares / breach / darkroom reveal)
  public playHorrorStinger(heavy = false) {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Dissonant distorted brass/tape shriek
    [110, 116.54, 311.13].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.65, now + (heavy ? 1.1 : 0.55));
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(heavy ? 1200 : 750, now);
      gain.gain.setValueAtTime(heavy ? 0.09 : 0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 1.2 : 0.6));
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (heavy ? 1.25 : 0.65));
    });
  }

  public playSubliminalStinger() {
    this.playHorrorStinger(false);
  }

  public playSystemAlertBeep() {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 392.0].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.04, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public speakGhostPhrase(text: string) {
    if (!this.isEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.pitch = 0.25;
      utter.rate = 0.62;
      utter.volume = 0.5;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore
    }
  }

  public playPowerToggle(turningOn: boolean) {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = turningOn ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(turningOn ? 110 : 880, now);
    osc.frequency.exponentialRampToValueAtTime(turningOn ? 55 : 42, now + 0.35);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playStaticBurst(duration = 0.22) {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  public playDtmf(digit: string) {
    if (!this.isEnabled) return;
    const pair = DTMF_FREQS[digit];
    if (!pair) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const gain = ctx.createGain();
    oscA.frequency.setValueAtTime(pair[0], now);
    oscB.frequency.setValueAtTime(pair[1], now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    oscA.connect(gain);
    oscB.connect(gain);
    gain.connect(ctx.destination);
    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 0.15);
    oscB.stop(now + 0.15);
  }

  public playEerieToneSequence(isAnomaly: boolean) {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isAnomaly) {
      [220, 207.65, 196, 138.59].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.24;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.35);
      });
      this.speakGhostPhrase('别回头……我在门外');
    } else {
      for (let i = 0; i < 2; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(480, now + i * 0.36);
        gain.gain.setValueAtTime(0.05, now + i * 0.36);
        gain.gain.setValueAtTime(0.001, now + i * 0.36 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.36);
        osc.stop(now + i * 0.36 + 0.2);
      }
    }
  }

  public startEasTone() {
    if (!this.isEnabled || !this.crtActive || this.easOsc1) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'square';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(853, now);
    osc2.frequency.setValueAtTime(960, now);

    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(1.4, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(11, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);
    lfo.start();

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.032, now);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start();
    this.easOsc1 = osc1;
    this.easOsc2 = osc2;
    this.easLfo = lfo;
    this.easGain = gain;
  }

  public stopEasTone() {
    if (this.easOsc1) {
      try {
        this.easOsc1.stop();
        this.easOsc2?.stop();
        this.easLfo?.stop();
        this.easOsc1.disconnect();
        this.easOsc2?.disconnect();
        this.easLfo?.disconnect();
        this.easGain?.disconnect();
      } catch {
        // ignore
      }
      this.easOsc1 = null;
      this.easOsc2 = null;
      this.easLfo = null;
      this.easGain = null;
    }
  }

  public setCarrierTone(strength: number, baseFreq = 440, callsign = '') {
    if (!this.isEnabled || !this.crtActive || strength <= 0.05) {
      this.stopCarrierTone();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (!this.carrierOsc || !this.carrierGain) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.carrierOsc = osc;
      this.carrierGain = gain;
    }

    this.carrierOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);

    if (callsign === 'DY-BEACON-4' && strength > 0.85) {
      if (this.carrierMode !== 'morse') {
        this.carrierMode = 'morse';
        this.morseIdx = 0;
        if (this.morseTimer) clearInterval(this.morseTimer);
        this.morseTimer = window.setInterval(() => {
          if (!this.ctx || !this.carrierGain || !this.isEnabled) return;
          const bit = MORSE_4493[this.morseIdx % MORSE_4493.length];
          this.carrierGain.gain.setTargetAtTime(bit > 0 ? 0.055 : 0.004, this.ctx.currentTime, 0.015);
          this.morseIdx++;
        }, 125);
      }
    } else {
      if (this.morseTimer) {
        clearInterval(this.morseTimer);
        this.morseTimer = null;
      }
      this.carrierMode = 'steady';
      this.carrierGain.gain.setTargetAtTime(Math.min(0.045, strength * 0.045), now, 0.05);
    }
  }

  public stopCarrierTone() {
    if (this.morseTimer) {
      clearInterval(this.morseTimer);
      this.morseTimer = null;
    }
    this.carrierMode = '';
    if (this.carrierOsc) {
      try {
        this.carrierOsc.stop();
        this.carrierOsc.disconnect();
        this.carrierGain?.disconnect();
      } catch {
        // ignore
      }
      this.carrierOsc = null;
      this.carrierGain = null;
    }
  }
}

export const soundEngine = new BureauAudioEngine();
