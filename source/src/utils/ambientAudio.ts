// Ultra-soft, soothing offline acoustic soundscapes synthesized via Web Audio API
// Warm low-passed envelopes, smooth fade-ins, zero harsh static!

export type AmbientTrack =
  | "off"
  | "rain"
  | "fireplace"
  | "nightwind"
  | "ocean"
  | "lullaby"
  | "catpurr";

export const AMBIENT_TRACKS: { id: AmbientTrack; label: string; hint: string }[] = [
  { id: "off", label: "quiet", hint: "no sound" },
  { id: "rain", label: "soft rain", hint: "distant roof drizzle" },
  { id: "fireplace", label: "warm fire", hint: "soft hearth glow" },
  { id: "ocean", label: "slow waves", hint: "calm night shore" },
  { id: "lullaby", label: "soft chords", hint: "dreamy warm hum" },
  { id: "catpurr", label: "cat purr", hint: "sleepy kitten purr" },
  { id: "nightwind", label: "night breeze", hint: "velvet window air" },
];

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private trackGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private timers: number[] = [];
  private currentTrack: AmbientTrack = "off";
  private volume = 0.28;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  private createVelvetNoise(ctx: AudioContext, warmth: "silky" | "deep"): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = sr * 6;
    const buffer = ctx.createBuffer(2, len, sr);

    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      let last1 = 0;
      let last2 = 0;
      const alpha = warmth === "deep" ? 0.012 : 0.035;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last1 = (last1 + alpha * white) / (1 + alpha);
        // Second smoothing pass removes all harsh digital grit
        last2 = (last2 + 0.08 * last1) / 1.08;
        out[i] = last2 * (warmth === "deep" ? 4.2 : 2.6);
      }
      // Crossfade loop ends so the 6-second loop has zero click
      const fadeSamples = Math.floor(sr * 0.25);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        out[i] = out[i] * t + out[len - fadeSamples + i] * (1 - t);
      }
    }
    return buffer;
  }

  public stop() {
    for (const t of this.timers) {
      window.clearInterval(t);
    }
    this.timers = [];

    for (const node of this.activeNodes) {
      try {
        if ("stop" in node && typeof (node as AudioBufferSourceNode).stop === "function") {
          (node as AudioBufferSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // already stopped
      }
    }
    this.activeNodes = [];
    if (this.trackGain) {
      try {
        this.trackGain.disconnect();
      } catch {
        // ignore
      }
      this.trackGain = null;
    }
    this.currentTrack = "off";
  }

  public setTrack(track: AmbientTrack) {
    if (this.currentTrack === track) return;
    this.stop();
    if (track === "off") return;

    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    // Gentle 0.8s fade-in envelope so starting any sound feels dreamy and soothing
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.exponentialRampToValueAtTime(1.0, now + 0.85);
    tg.connect(this.masterGain!);
    this.trackGain = tg;
    this.currentTrack = track;

    if (track === "rain") {
      // Soft distant roof rain — warm low-pass rolloff (no hissy high frequencies)
      const src = ctx.createBufferSource();
      src.buffer = this.createVelvetNoise(ctx, "silky");
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 620;
      lp.Q.value = 0.5;

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 110;

      // Subtle breathing rain swell
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);

      const g = ctx.createGain();
      g.gain.value = 0.65;

      src.connect(lp);
      lp.connect(hp);
      hp.connect(g);
      g.connect(tg);
      src.start();
      lfo.start();
      this.activeNodes.push(src, lp, hp, lfo, lfoGain, g);
    } else if (track === "fireplace") {
      // Pillow-soft hearth warmth + super gentle muffled wooden embers
      const src = ctx.createBufferSource();
      src.buffer = this.createVelvetNoise(ctx, "deep");
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 175;

      const g = ctx.createGain();
      g.gain.value = 0.8;

      src.connect(lp);
      lp.connect(g);
      g.connect(tg);
      src.start();
      this.activeNodes.push(src, lp, g);

      // Very gentle warm ember pops (soft sine thumps, never sharp clicks)
      const id = window.setInterval(() => {
        if (!this.ctx || !this.trackGain || Math.random() > 0.35) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        const lpPop = this.ctx.createBiquadFilter();
        lpPop.type = "lowpass";
        lpPop.frequency.value = 650;
        osc.type = "sine";
        osc.frequency.setValueAtTime(160 + Math.random() * 210, t);
        osc.frequency.exponentialRampToValueAtTime(75, t + 0.055);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(0.032 + Math.random() * 0.025, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
        osc.connect(lpPop);
        lpPop.connect(env);
        env.connect(this.trackGain);
        osc.start(t);
        osc.stop(t + 0.08);
      }, 420);
      this.timers.push(id);
    } else if (track === "ocean") {
      // Slow 9-second soothing ocean waves rolling softly in and out
      const src = ctx.createBufferSource();
      src.buffer = this.createVelvetNoise(ctx, "silky");
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 340;

      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.42;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.11; // ~9 sec wave cycle

      const lfoVol = ctx.createGain();
      lfoVol.gain.value = 0.24;
      lfo.connect(lfoVol);
      lfoVol.connect(waveGain.gain);

      const lfoFreq = ctx.createGain();
      lfoFreq.gain.value = 170;
      lfo.connect(lfoFreq);
      lfoFreq.connect(lp.frequency);

      src.connect(lp);
      lp.connect(waveGain);
      waveGain.connect(tg);
      src.start();
      lfo.start();
      this.activeNodes.push(src, lp, waveGain, lfo, lfoVol, lfoFreq);
    } else if (track === "lullaby") {
      // Dreamy warm slow-breathing Fmaj7 ambient pad (soft Rhodes-like sine overtones)
      const freqs = [174.61, 220.0, 261.63, 329.63]; // F3, A3, C4, E4
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 520;

      const padGain = ctx.createGain();
      padGain.gain.value = 0.18;

      const breathLfo = ctx.createOscillator();
      breathLfo.frequency.value = 0.14;
      const breathAmt = ctx.createGain();
      breathAmt.gain.value = 0.05;
      breathLfo.connect(breathAmt);
      breathAmt.connect(padGain.gain);

      lp.connect(padGain);
      padGain.connect(tg);
      breathLfo.start();
      this.activeNodes.push(lp, padGain, breathLfo, breathAmt);

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = f;
        osc.detune.value = (idx - 1.5) * 4;
        const og = ctx.createGain();
        og.gain.value = idx === 0 ? 0.36 : 0.22;
        osc.connect(og);
        og.connect(lp);
        osc.start();
        this.activeNodes.push(osc, og);
      });
    } else if (track === "catpurr") {
      // Cozy sleeping kitten purr (~26Hz warm softly modulated rumble)
      const carrier = ctx.createOscillator();
      carrier.type = "sine";
      carrier.frequency.value = 54;

      const harmonic = ctx.createOscillator();
      harmonic.type = "triangle";
      harmonic.frequency.value = 81;

      const purrMod = ctx.createOscillator();
      purrMod.type = "sine";
      purrMod.frequency.value = 25;
      const purrDepth = ctx.createGain();
      purrDepth.gain.value = 0.18;

      const breathMod = ctx.createOscillator();
      breathMod.type = "sine";
      breathMod.frequency.value = 0.34; // cozy inhale/exhale rhythm
      const breathDepth = ctx.createGain();
      breathDepth.gain.value = 0.14;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 145;

      const g = ctx.createGain();
      g.gain.value = 0.36;

      purrMod.connect(purrDepth);
      purrDepth.connect(g.gain);
      breathMod.connect(breathDepth);
      breathDepth.connect(g.gain);

      const hGain = ctx.createGain();
      hGain.gain.value = 0.25;

      carrier.connect(lp);
      harmonic.connect(hGain);
      hGain.connect(lp);
      lp.connect(g);
      g.connect(tg);

      carrier.start();
      harmonic.start();
      purrMod.start();
      breathMod.start();
      this.activeNodes.push(
        carrier,
        harmonic,
        hGain,
        purrMod,
        purrDepth,
        breathMod,
        breathDepth,
        lp,
        g
      );
    } else if (track === "nightwind") {
      // Pillow-soft velvet breeze outside the library window
      const src = ctx.createBufferSource();
      src.buffer = this.createVelvetNoise(ctx, "deep");
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 230;
      bp.Q.value = 1.2;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.09;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 75;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);

      const g = ctx.createGain();
      g.gain.value = 0.58;

      src.connect(bp);
      bp.connect(g);
      g.connect(tg);
      src.start();
      lfo.start();
      this.activeNodes.push(src, bp, lfo, lfoGain, g);
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public getTrack(): AmbientTrack {
    return this.currentTrack;
  }

  public getVolume(): number {
    return this.volume;
  }

  // Tiny soft acoustic chime / purr sound for interactive cats, hugs, and timer finish
  public playSoftChime(kind: "purr" | "hug" | "crow" | "done" = "hug") {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;

      if (kind === "purr") {
        // Gentle cute little "mrrp~" rising soft sine trill
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(460, now + 0.24);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.055, now + 0.04);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        osc.connect(env);
        env.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (kind === "crow") {
        // Soft airy wing-flutter swoosh (never loud/jarring)
        const src = ctx.createBufferSource();
        src.buffer = this.createVelvetNoise(ctx, "silky");
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(480, now);
        bp.frequency.exponentialRampToValueAtTime(220, now + 0.45);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.09, now + 0.08);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
        src.connect(bp);
        bp.connect(env);
        env.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.52);
      } else {
        // Warm soft harp arpeggio (hug / timer complete)
        const notes = kind === "done" ? [392.0, 493.88, 587.33, 783.99] : [329.63, 392.0, 493.88];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;
          const start = now + i * 0.09;
          env.gain.setValueAtTime(0.0001, start);
          env.gain.exponentialRampToValueAtTime(0.045, start + 0.03);
          env.gain.exponentialRampToValueAtTime(0.0001, start + 0.75);
          osc.connect(env);
          env.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.8);
        });
      }
    } catch {
      // ignore if audio blocked
    }
  }
}

export const audioEngine = new CozyAudioEngine();
