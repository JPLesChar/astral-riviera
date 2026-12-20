// Centralized SoundManager: authentic physical pinball machine sound synthesizer
// modeled after real 1960s electromechanical (EM) pinball hardware using the Web Audio API.
//
// Acoustic focus (ZERO xylophone/marimba bars or toy synth chimes):
//   - Heavy solenoid coil impulses (flippers, jet bumpers, slingshots, saucer kick-out, up-post)
//   - Wooden cabinet body resonance & birch plywood knocker ("THWACK!")
//   - Mechanical score-reel drum ratchet clicks & rotary score-motor clatter
//   - Stamped-steel cabinet dome bell (clangy real bell partials, used sparingly on big awards)
//   - Leaf-switch wire clicks, drop-target acrylic slaps, steel ball clacks & trough roll
//
// Two authentic hardware profiles:
//   - 'em' ("Mechanical"): pure raw solenoids, relays, steel-ball physics, score-reel clacks,
//     and single brass/steel service bell on major awards.
//   - 'combo' ("Steel Bell"): same raw mechanical hardware plus real cabinet-mounted steel
//     score bells ("DING!") on bumpers, target sets, orbits, and bonus countdowns.

import { SoundMode } from './types';

export class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private cabinetFilter: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean = false;
  private soundMode: SoundMode = 'combo';
  private unlocked: boolean = false;

  // Plunger spring coil step tracker
  private lastChargeCoilStep: number = -1;

  private lastWallSoundTime: number = 0;
  private lastBallSoundTime: number = 0;
  private lastReelSoundTime: number = 0;

  constructor() {
    try {
      const savedMute = localStorage.getItem('astral_riviera_muted');
      if (savedMute === 'true') this.muted = true;
      const savedMode = localStorage.getItem('astral_riviera_sound_mode');
      if (savedMode === 'em' || savedMode === 'combo') {
        this.soundMode = savedMode;
      }
    } catch {
      // Ignore storage failures
    }

    if (typeof window !== 'undefined') {
      const handleFirstGesture = () => {
        this.unlock();
        if (this.unlocked) {
          window.removeEventListener('pointerdown', handleFirstGesture);
          window.removeEventListener('keydown', handleFirstGesture);
          window.removeEventListener('touchstart', handleFirstGesture);
        }
      };
      window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
      window.addEventListener('keydown', handleFirstGesture, { passive: true });
      window.addEventListener('touchstart', handleFirstGesture, { passive: true });
    }
  }

  public unlock(): void {
    const audio = this.initAudioNodes();
    if (!audio) return;
    if (audio.ctx.state === 'suspended') {
      audio.ctx
        .resume()
        .then(() => {
          this.unlocked = true;
        })
        .catch(() => {});
    } else {
      this.unlocked = true;
    }
  }

  private initAudioNodes(): { ctx: AudioContext; out: AudioNode } | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (!this.noiseBuffer) {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.65);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    if (!this.compressor || !this.masterGain || !this.cabinetFilter) {
      const ctx = this.ctx;
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.94;

      // Subtle warm plywood cabinet EQ (tames harsh digital fizz, boosts physical body)
      const cabinet = ctx.createBiquadFilter();
      cabinet.type = 'peaking';
      cabinet.frequency.value = 185;
      cabinet.Q.value = 0.8;
      cabinet.gain.value = 3.2;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 10;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.085;

      master.connect(cabinet);
      cabinet.connect(compressor);
      compressor.connect(ctx.destination);

      this.masterGain = master;
      this.cabinetFilter = cabinet;
      this.compressor = compressor;
    }

    return { ctx: this.ctx, out: this.masterGain };
  }

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted) return null;
    const audio = this.initAudioNodes();
    if (!audio) return null;
    if (audio.ctx.state === 'suspended') {
      audio.ctx.resume().catch(() => {});
    }
    return audio;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getSoundMode(): SoundMode {
    return this.soundMode;
  }

  public setSoundMode(mode: SoundMode): void {
    this.unlock();
    this.soundMode = mode;
    try {
      localStorage.setItem('astral_riviera_sound_mode', mode);
    } catch {
      // Ignore storage failures
    }
    // Authentic preview: relay clack or stamped-steel cabinet bell ding
    if (mode === 'em') {
      this.playRelayClack(1.0);
    } else {
      this.playSteelBell('mid');
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopPlungerCharge();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.94, this.ctx.currentTime, 0.015);
    }
    try {
      localStorage.setItem('astral_riviera_muted', String(muted));
    } catch {
      // Ignore storage failures
    }
  }

  public toggleMute(): boolean {
    this.unlock();
    this.setMuted(!this.muted);
    return this.muted;
  }

  // --- Low-level Physical Synthesis Primitives ---

  private playNoiseBurst(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    gainVal: number
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(time);
    src.stop(time + duration + 0.012);
  }

  // Physical solenoid piston impulse (sharp magnetic pull-in + stop thump)
  private playSolenoidThump(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + duration);
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + duration + 0.008);
    osc.connect(g);
    g.connect(out);
    osc.start(time);
    osc.stop(time + duration + 0.012);
  }

  // Wooden cabinet box resonance body (short, tight 100-220Hz wood knock)
  private playWoodResonance(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    freq: number,
    volume: number,
    duration: number = 0.055
  ): void {
    this.playNoiseBurst(ctx, out, time, duration * 0.7, 'bandpass', freq * 2.1, 2.2, volume * 0.6);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.58, time + duration);
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + duration + 0.01);
    osc.connect(g);
    g.connect(out);
    osc.start(time);
    osc.stop(time + duration + 0.015);
  }

  // Crisp dry electromechanical relay armature click-clack
  public playRelayClack(pitchScale: number = 1, delaySec: number = 0): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime + delaySec;

    // Contact blade snap
    this.playNoiseBurst(ctx, out, t, 0.008, 'bandpass', 2600 * pitchScale, 2.0, 0.16);
    // Steel armature stop click
    this.playSolenoidThump(ctx, out, t, 310 * pitchScale, 92 * pitchScale, 0.02, 0.14);
  }

  // Authentic stamped-steel EM pinball cabinet DOME BELL (clangy metallic ring, NOT xylophone!)
  // Uses realistic dome-bell mode ratios (1.0, 1.56, 2.0, 2.68, 3.12, 4.1) + sharp steel striker hit
  public playSteelBell(tier: 'low' | 'mid' | 'high' = 'mid', delaySec: number = 0, volScale: number = 1): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime + delaySec;

    const baseFreq = tier === 'low' ? 980 : tier === 'mid' ? 1315 : 1740;
    const dur = tier === 'low' ? 0.34 : tier === 'mid' ? 0.28 : 0.24;

    // Sharp steel clapper hammer impact against bell lip
    this.playNoiseBurst(ctx, out, t, 0.007, 'highpass', 3800, 1.5, 0.19 * volScale);

    // Metallic dome-bell partials (dense slightly detuned high ring — unmistakable real pinball bell)
    const modes = [
      { ratio: 1.0, gain: 0.13, decay: 1.0 },
      { ratio: 1.007, gain: 0.07, decay: 0.9 }, // slight asymmetry shimmer of stamped steel
      { ratio: 1.56, gain: 0.085, decay: 0.65 },
      { ratio: 2.01, gain: 0.06, decay: 0.45 },
      { ratio: 2.68, gain: 0.045, decay: 0.3 },
      { ratio: 3.12, gain: 0.035, decay: 0.22 },
    ];

    for (const m of modes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * m.ratio, t);
      g.gain.setValueAtTime(0.0005, t);
      g.gain.linearRampToValueAtTime(m.gain * volScale, t + 0.0015);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur * m.decay);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + dur * m.decay + 0.015);
    }
  }

  // Authentic mechanical score-reel ratchet click (throttled so fast hits never smear)
  public playScoreMotorTick(pitchScale: number = 1, delaySec: number = 0): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime + delaySec;

    if (delaySec === 0) {
      if (t - this.lastReelSoundTime < 0.035) return;
      this.lastReelSoundTime = t;
    }

    // Dry nylon/brass gear pawl snap advancing a number drum inside the backbox
    this.playNoiseBurst(ctx, out, t, 0.009, 'bandpass', 1850 * pitchScale, 1.8, 0.2);
    this.playSolenoidThump(ctx, out, t, 220 * pitchScale, 68 * pitchScale, 0.022, 0.16);
  }

  // Keep public name for compatibility, now mapped strictly to real steel cabinet bell (NOT xylophone!)
  public playChime(tier: 'low' | 'mid' | 'high' = 'mid', delaySec: number = 0): void {
    this.playSteelBell(tier, delaySec, 0.9);
  }

  // Loud wooden cabinet Knocker (iconic real pinball FREE REPLAY / SPECIAL / MATCH sound!)
  public playKnocker(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // 1. Heavy steel rod slamming straight into birch plywood side wall
    this.playSolenoidThump(ctx, out, now, 165, 38, 0.085, 0.72);
    this.playWoodResonance(ctx, out, now, 130, 0.45, 0.08);
    // 2. Sharp wooden slap transient
    this.playNoiseBurst(ctx, out, now, 0.022, 'bandpass', 920, 1.1, 0.58);
    this.playNoiseBurst(ctx, out, now, 0.011, 'bandpass', 2500, 1.3, 0.34);
    // 3. Tiny coil-return rebound click 52ms later
    this.playSolenoidThump(ctx, out, now + 0.052, 118, 48, 0.035, 0.2);
    this.playNoiseBurst(ctx, out, now + 0.052, 0.01, 'bandpass', 1400, 1.4, 0.16);
  }

  // Real brass pendulum tilt-warning ring (sharp, metallic double-ping)
  public playWarningBell(): void {
    this.playSteelBell('high', 0, 1.0);
    this.playRelayClack(1.15, 0.01);
  }

  // Authentic 1960s game-start reset motor drum sequence (zero melody — pure EM machine clatter!)
  public playNewGameReset(): void {
    const audio = this.ensureContext();
    if (!audio) return;

    // Backbox relays drop, all score reels ratchet back to 000000, ball kicks into shooter trough
    this.playRelayClack(0.9, 0.0);
    for (let i = 0; i < 7; i++) {
      this.playScoreMotorTick(0.88 + (i % 3) * 0.09, 0.06 + i * 0.052);
    }
    // Ball-serve solenoid clunks the steel ball into the shooter lane
    this.playSaucerKick(0.45);
    if (this.soundMode === 'combo') {
      this.playSteelBell('mid', 0.48, 0.85);
    }
  }

  // Bonus countdown step-down (authentic score-motor relay clack + optional steel bell on 10K steps)
  public playBonusStep(step: number): void {
    this.playScoreMotorTick(0.96 + (step % 4) * 0.05);
    this.playRelayClack(1.0 + step * 0.025, 0.015);
    if (this.soundMode === 'combo' || step >= 8 || step === 1) {
      const tier: 'low' | 'mid' | 'high' = step >= 8 ? 'high' : step >= 5 ? 'mid' : 'low';
      this.playSteelBell(tier, 0.008, 0.72);
    }
  }

  // End-of-game Match stepper drum tick & win knock
  public playMatchTick(): void {
    this.playScoreMotorTick(1.22);
    this.playRelayClack(1.1, 0.012);
  }

  public playMatchWin(): void {
    // Classic real machine: loud wooden KNOCKER + rapid triple cabinet bell ring!
    this.playKnocker();
    this.playSteelBell('high', 0.14, 1.0);
    this.playSteelBell('high', 0.25, 1.0);
    this.playSteelBell('high', 0.36, 1.05);
  }

  // Center brass up-post solenoid clack
  public playUpPost(up: boolean): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    this.playNoiseBurst(ctx, out, now, 0.015, 'bandpass', up ? 1480 : 860, 1.4, 0.24);
    this.playSolenoidThump(ctx, out, now, up ? 150 : 190, up ? 235 : 58, 0.048, 0.28);
    if (up) {
      this.playWoodResonance(ctx, out, now, 195, 0.16, 0.04);
    }
  }

  // 1. Plunger / Ball Launch: Mechanical spring coil notches & wooden rail release
  private playSpringCoilTick(step: number): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    this.playNoiseBurst(ctx, out, now, 0.009, 'bandpass', 1420 + step * 145, 1.3, 0.1);
    this.playSolenoidThump(ctx, out, now, 210 + step * 28, 105 + step * 14, 0.018, 0.08);
  }

  public startPlungerCharge(): void {
    this.lastChargeCoilStep = 0;
    this.playSpringCoilTick(0);
  }

  public updatePlungerCharge(pull: number): void {
    if (this.muted) return;
    const clamped = Math.max(0, Math.min(1, pull));
    const step = Math.floor(clamped * 7);
    if (step > this.lastChargeCoilStep) {
      this.lastChargeCoilStep = step;
      this.playSpringCoilTick(step);
    }
  }

  public stopPlungerCharge(): void {
    this.lastChargeCoilStep = -1;
  }

  public playLaunch(power: number): void {
    this.stopPlungerCharge();
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const p = Math.max(0.25, Math.min(1, power));

    // Heavy rubber plunger tip striking chrome ball
    this.playSolenoidThump(ctx, out, now, 215 + p * 50, 48, 0.052, 0.44);
    this.playNoiseBurst(ctx, out, now, 0.016, 'bandpass', 1750, 1.0, 0.34);

    // Steel coil spring uncoiling snap
    const spring = ctx.createOscillator();
    const springFilter = ctx.createBiquadFilter();
    const springG = ctx.createGain();
    spring.type = 'sawtooth';
    spring.frequency.setValueAtTime(340 + p * 85, now + 0.004);
    spring.frequency.exponentialRampToValueAtTime(112, now + 0.072);
    springFilter.type = 'lowpass';
    springFilter.Q.value = 0.85;
    springFilter.frequency.setValueAtTime(980, now + 0.004);
    springFilter.frequency.exponentialRampToValueAtTime(280, now + 0.072);
    springG.gain.setValueAtTime(0.14, now + 0.004);
    springG.gain.exponentialRampToValueAtTime(0.001, now + 0.078);
    spring.connect(springFilter);
    springFilter.connect(springG);
    springG.connect(out);
    spring.start(now + 0.004);
    spring.stop(now + 0.082);

    // Brief wooden shooter lane roll rumble
    this.playNoiseBurst(ctx, out, now + 0.014, 0.08, 'lowpass', 780, 0.8, 0.1 * p);
  }

  // 2. Flippers: Crisp loud real pinball solenoid CLACK + softer spring return clunk
  public playFlipper(up: boolean): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (up) {
      // Heavy coil pull-in + nylon link slamming end-of-stroke switch
      this.playNoiseBurst(ctx, out, now, 0.014, 'bandpass', 2450, 1.5, 0.32);
      this.playNoiseBurst(ctx, out, now, 0.018, 'bandpass', 920, 1.2, 0.22);
      this.playSolenoidThump(ctx, out, now, 225, 46, 0.044, 0.42);
    } else {
      // Softer return spring stop thud
      this.playNoiseBurst(ctx, out, now, 0.012, 'bandpass', 1080, 1.5, 0.13);
      this.playSolenoidThump(ctx, out, now, 128, 42, 0.036, 0.16);
    }
  }

  // 3. Jet Pop Bumpers: Brutal authentic electromagnetic coil THWACK + wafer snap (ZERO xylophone!)
  public playBumper(level: number = 1): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const jitter = 0.94 + Math.random() * 0.12;
    const pitchLift = 1 + (level - 1) * 0.07;

    // 1. Crisp phenolic skirt & metal bumper ring crack (0-11ms)
    this.playNoiseBurst(ctx, out, now, 0.012, 'bandpass', 2350 * jitter, 1.6, 0.34);
    this.playNoiseBurst(ctx, out, now, 0.02, 'bandpass', 1150 * pitchLift, 1.3, 0.24);

    // 2. Heavy under-playfield electromagnetic plunger kick (tight, punchy chest thump!)
    this.playSolenoidThump(ctx, out, now, 255 * jitter, 49, 0.046, 0.5);
    this.playWoodResonance(ctx, out, now, 175 * jitter, 0.22, 0.05);

    // 3. Steel score-reel advancement click (just like real 100-point relay firing!)
    this.playScoreMotorTick(1.0 + (level - 1) * 0.06, 0.012);

    // 4. Only in "Steel Bell" mode: occasional single real stamped-steel bell ping on high-level jets
    if (this.soundMode === 'combo' && level >= 2) {
      this.playSteelBell(level >= 3 ? 'high' : 'mid', 0.008, 0.55);
    }
  }

  // 4. Slingshots: Explosive real rubber kicker snap + solenoid thump (ZERO synth zap!)
  public playSlingshot(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const jitter = 0.95 + Math.random() * 0.1;
    // Rubber band snapping against steel ball
    this.playNoiseBurst(ctx, out, now, 0.014, 'bandpass', 2200 * jitter, 1.4, 0.3);
    // Kicker arm solenoid kick
    this.playSolenoidThump(ctx, out, now, 275 * jitter, 58, 0.042, 0.42);
    this.playWoodResonance(ctx, out, now, 195 * jitter, 0.18, 0.045);
    // Score reel advance tick
    this.playScoreMotorTick(0.95, 0.012);
  }

  // 5. Rollovers & Targets: Real acrylic slaps, leaf-switch wire ticks & score motor clicks
  public playTarget(
    index: number = 0,
    kind: 'drop' | 'standup' | 'fuel' | 'rollover' = 'standup',
    setCompleted: boolean = false
  ): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (kind === 'drop') {
      // Heavy acrylic drop-target blade slapping down into wooden slot
      this.playNoiseBurst(ctx, out, now, 0.019, 'bandpass', 1650 + index * 120, 1.3, 0.3);
      this.playSolenoidThump(ctx, out, now, 195, 58, 0.045, 0.32);
      this.playWoodResonance(ctx, out, now + 0.008, 160, 0.2, 0.048);
    } else if (kind === 'standup') {
      // Spring-steel backing plate slap + leaf switch tick
      this.playNoiseBurst(ctx, out, now, 0.012, 'bandpass', 2400 + index * 150, 1.7, 0.22);
      this.playSolenoidThump(ctx, out, now, 290, 95, 0.025, 0.22);
    } else if (kind === 'fuel') {
      // Hard plastic standup + real cabinet bell ring for Reserve boost
      this.playNoiseBurst(ctx, out, now, 0.014, 'bandpass', 2250, 1.5, 0.24);
      this.playSolenoidThump(ctx, out, now, 240, 74, 0.032, 0.26);
      this.playSteelBell('high', 0.008, 0.72);
    } else {
      // Tiny spring-wire rollover switch brushing past contact
      this.playNoiseBurst(ctx, out, now, 0.007, 'highpass', 3400, 2.0, 0.12);
      this.playRelayClack(1.08 + index * 0.06, 0.004);
    }

    if (setCompleted) {
      // Real EM bank-complete reward: crisp score motor burst + triple stamped-steel bell ring!
      this.playScoreMotorTick(1.05, 0.02);
      this.playScoreMotorTick(1.15, 0.085);
      this.playSteelBell('mid', 0.015, 0.85);
      this.playSteelBell('high', 0.11, 0.9);
      this.playSteelBell('high', 0.21, 0.95);
      return;
    }

    this.playScoreMotorTick(1.0 + index * 0.04, 0.01);
    if (this.soundMode === 'combo' && kind !== 'rollover' && kind !== 'fuel') {
      this.playSteelBell(index >= 2 ? 'mid' : 'low', 0.008, 0.42);
    }
  }

  public playDropBankReset(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Loud under-playfield steel reset bar slamming all 3 plastic targets back up
    this.playSolenoidThump(ctx, out, now, 165, 40, 0.088, 0.48);
    this.playWoodResonance(ctx, out, now, 138, 0.3, 0.075);
    this.playNoiseBurst(ctx, out, now, 0.026, 'bandpass', 1280, 1.2, 0.32);
    this.playNoiseBurst(ctx, out, now + 0.025, 0.018, 'bandpass', 2100, 1.4, 0.2);
  }

  // 6. Orbits & Spinner: Rapid metallic wire-bail flap ticks
  public playOrbitalWhoosh(): void {
    this.playRelayClack(1.18, 0);
    if (this.soundMode === 'combo') {
      this.playSteelBell('high', 0.02, 0.65);
    }
  }

  public playSpinner(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Unmistakable thin steel spinner blade whipping past wire switch!
    const jitter = 0.92 + Math.random() * 0.16;
    this.playNoiseBurst(ctx, out, now, 0.006, 'bandpass', 2950 * jitter, 2.4, 0.15);
    this.playSolenoidThump(ctx, out, now, 1320 * jitter, 580, 0.012, 0.06);
  }

  // Real playfield guide-rail / rubber-ring / chrome-ball impact physics
  public playWallImpact(speed: number, isMetal: boolean): void {
    if (speed < 120) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (now - this.lastWallSoundTime < 0.042) return;
    this.lastWallSoundTime = now;

    const intensity = Math.min(1, (speed - 120) / 850);
    if (intensity < 0.05) return;

    if (isMetal) {
      // High crisp ping of chrome steel ball hitting brass wire rail
      this.playNoiseBurst(ctx, out, now, 0.008, 'highpass', 3600, 1.8, 0.06 * intensity);
      const ping = ctx.createOscillator();
      const g = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(2480 + Math.random() * 260, now);
      g.gain.setValueAtTime(0.055 * intensity, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.022);
      ping.connect(g);
      g.connect(out);
      ping.start(now);
      ping.stop(now + 0.026);
    } else {
      // Warm dull thock of steel ball bouncing off rubber rail / varnished maple wood
      this.playNoiseBurst(ctx, out, now, 0.012, 'lowpass', 720, 0.9, 0.11 * intensity);
      this.playSolenoidThump(ctx, out, now, 178, 66, 0.026, 0.1 * intensity);
    }
  }

  // Authentic heavy chrome-on-chrome pinball clack
  public playBallCollision(speed: number): void {
    if (speed < 80) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (now - this.lastBallSoundTime < 0.04) return;
    this.lastBallSoundTime = now;

    const intensity = Math.min(1, speed / 680);
    this.playNoiseBurst(ctx, out, now, 0.006, 'highpass', 4200, 2.0, 0.14 * intensity);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3420 + Math.random() * 180, now);
    g.gain.setValueAtTime(0.095 * intensity, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  // Saucer hole drop: steel ball thuds into plywood cup + mechanical score motor steps
  public playSaucerCapture(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    this.playWoodResonance(ctx, out, now, 145, 0.34, 0.065);
    this.playNoiseBurst(ctx, out, now, 0.018, 'bandpass', 1100, 1.3, 0.2);
    // Double bounce rattle inside routed hole
    this.playWoodResonance(ctx, out, now + 0.065, 165, 0.14, 0.04);
    this.playScoreMotorTick(0.95, 0.11);
    this.playScoreMotorTick(1.08, 0.175);
    if (this.soundMode === 'combo') {
      this.playSteelBell('mid', 0.16, 0.78);
    }
  }

  // Loud vertical saucer kick-out hole / left-outlane kickback solenoid THUNK
  public playSaucerKick(delaySec: number = 0): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + delaySec;

    this.playSolenoidThump(ctx, out, now, 185, 44, 0.072, 0.52);
    this.playWoodResonance(ctx, out, now, 145, 0.24, 0.06);
    this.playNoiseBurst(ctx, out, now, 0.022, 'bandpass', 1480, 1.3, 0.3);
  }

  // 7. Ball Drain: Heavy steel ball clunking into sheet-metal apron & bouncing in trough
  public playDrain(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // First drop onto lower wooden trough
    this.playNoiseBurst(ctx, out, now, 0.03, 'lowpass', 640, 0.9, 0.28);
    this.playWoodResonance(ctx, out, now, 118, 0.34, 0.09);

    // Metallic clank settling into shooter trough rail
    this.playNoiseBurst(ctx, out, now + 0.11, 0.015, 'bandpass', 2100, 1.7, 0.16);
    this.playWoodResonance(ctx, out, now + 0.12, 138, 0.18, 0.06);
    this.playRelayClack(0.84, 0.2);
  }

  // 8. Grand Tour Complete / Extra Ball: Authentic EM motor burst + loud cabinet bell / knocker!
  public playMissionComplete(): void {
    const audio = this.ensureContext();
    if (!audio) return;

    this.playScoreMotorTick(1.0, 0);
    this.playScoreMotorTick(1.1, 0.07);
    this.playScoreMotorTick(1.2, 0.14);
    this.playSteelBell('low', 0.02, 0.85);
    this.playSteelBell('mid', 0.12, 0.9);
    this.playSteelBell('high', 0.22, 0.95);
    this.playSteelBell('high', 0.35, 1.0);
  }

  public playExtraBall(): void {
    // Real pinball Extra Ball = unmistakable wooden KNOCKER + urgent triple bell ring!
    this.playKnocker();
    this.playSteelBell('high', 0.12, 0.95);
    this.playSteelBell('high', 0.23, 0.95);
    this.playSteelBell('high', 0.34, 1.0);
  }

  public playFanfare(): void {
    this.playMissionComplete();
  }

  public playSkillShot(): void {
    this.playKnocker();
    this.playSteelBell('high', 0.1, 0.95);
    this.playSteelBell('mid', 0.21, 0.85);
  }

  public playCombo(comboCount: number): void {
    this.playRelayClack(1.05 + Math.min(comboCount, 5) * 0.04);
    if (this.soundMode === 'combo' || comboCount >= 3) {
      this.playSteelBell(comboCount >= 4 ? 'high' : 'mid', 0.008, 0.6);
    }
  }

  public playOverdrive(): void {
    this.playMissionComplete();
  }

  // Authentic harsh 1960s electromechanical TILT relay buzzer + power cutoff clunk
  public playTilt(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Heavy tilt-hold relay snapping shut
    this.playSolenoidThump(ctx, out, now, 145, 48, 0.05, 0.38);

    // Classic 60Hz vibrating steel-reed buzzer
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(118, now);
    osc2.frequency.setValueAtTime(123, now);
    filter.type = 'bandpass';
    filter.frequency.value = 640;
    filter.Q.value = 1.6;
    g.gain.setValueAtTime(0.3, now);
    g.gain.setValueAtTime(0.28, now + 0.36);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.54);
    osc2.stop(now + 0.54);

    this.playNoiseBurst(ctx, out, now, 0.1, 'bandpass', 1450, 1.8, 0.16);
  }
}

export const soundManager = new SoundManager();
export const soundEngine = soundManager;
