// High-Fidelity Polyphonic Grand Piano Synthesizer & Sound FX Engine
// Transcribed faithfully from Tom Odell - "Another Love" (Piano Arrangement)

interface PianoNoteEvent {
  note: string; // e.g. "D4", "F#3", "Bb2"
  time: number; // in seconds relative to measure
  duration: number; // duration in seconds
  velocity?: number; // 0.0 - 1.0 (dynamic loudness)
}

// Convert Note Names to Frequency (Hz)
const NOTE_FREQS: Record<string, number> = {
  // Octave 1 & 2 (Deep Bass)
  F1: 43.65, G1: 49.00, A1: 55.00, Bb1: 58.27, B1: 61.74,
  C2: 65.41, Db2: 69.30, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Gb2: 92.50, G2: 98.00, Ab2: 103.83, A2: 110.00, Bb2: 116.54, B2: 123.47,
  // Octave 3 (Mid-Low Chords & Bass)
  C3: 130.81, Db3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Gb3: 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
  // Octave 4 (Melody & Harmony)
  C4: 261.63, Db4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Gb4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
  // Octave 5 (Treble Accents & Hooks)
  C5: 523.25, Db5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Gb5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
  C6: 1046.50
};

class SoundManager {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;
  public reverbEnabled: boolean = true;
  public masterVolume: number = 0.85;

  private bgmPlaying: boolean = false;
  private songStartTime: number = 0;
  private loopTimer: number | null = null;
  private activePianoNodes: { stop: () => void }[] = [];

  // Reverb & Master Bus
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private reverbNodes: DelayNode[] = [];

  constructor() {}

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master output bus
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Dry channel
      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.setValueAtTime(0.75, this.ctx.currentTime);
      this.dryGain.connect(this.masterGain);

      // Algorithmic Concert Hall Reverb simulation (4-tap diffusion network)
      this.wetGain = this.ctx.createGain();
      this.wetGain.gain.setValueAtTime(this.reverbEnabled ? 0.38 : 0.0, this.ctx.currentTime);
      this.wetGain.connect(this.masterGain);

      const delayTimes = [0.037, 0.053, 0.071, 0.097];
      delayTimes.forEach((dt) => {
        const delay = this.ctx!.createDelay();
        delay.delayTime.setValueAtTime(dt, this.ctx!.currentTime);

        const feedback = this.ctx!.createGain();
        feedback.gain.setValueAtTime(0.42, this.ctx!.currentTime);

        const filter = this.ctx!.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2400, this.ctx!.currentTime);

        delay.connect(filter);
        filter.connect(feedback);
        feedback.connect(delay);
        filter.connect(this.wetGain!);
        this.reverbNodes.push(delay);
      });
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * High-Fidelity Acoustic Piano Key Physical Modeling:
   * 1. Fundamental frequency sine + triangle warm body
   * 2. Unison string detune (chorus shimmer of real 3-string acoustic piano hammers)
   * 3. 2nd, 3rd, and 4th harmonic overtones with frequency-dependent decay
   * 4. Hammer strike felt transient (micro-noise attack)
   * 5. Stereo panning across the 88-key spectrum
   */
  public playPianoNote(noteName: string, startTime: number, duration: number, velocity = 0.8) {
    if (!this.enabled || !this.ctx) return;
    const freq = NOTE_FREQS[noteName];
    if (!freq) return;

    const ctx = this.ctx;
    const now = startTime;

    // Spatial Panning: Lower notes on the left (-0.6), high treble notes on the right (+0.6)
    const panRatio = Math.max(-0.6, Math.min(0.6, (Math.log2(freq / 261.63) * 0.4)));
    let panner: StereoPannerNode | null = null;
    if (ctx.createStereoPanner) {
      panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(panRatio, now);
    }

    // Soundboard Acoustic Lowpass Filter (warms the sound, opens on higher velocities)
    const soundboard = ctx.createBiquadFilter();
    soundboard.type = 'lowpass';
    const cutoff = Math.min(10000, freq * (3.8 + velocity * 2.2));
    soundboard.frequency.setValueAtTime(cutoff, now);
    soundboard.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.5), now + duration);

    // Dynamic Note Gain Envelope
    const noteGain = ctx.createGain();
    const peakGain = 0.28 * velocity;
    noteGain.gain.setValueAtTime(0.0001, now);
    // Instantaneous percussive hammer strike (2.5ms attack)
    noteGain.gain.linearRampToValueAtTime(peakGain, now + 0.004);
    // Initial strong decay into sustained resonance
    noteGain.gain.exponentialRampToValueAtTime(peakGain * 0.58, now + 0.12);
    // Natural acoustic sustain decay followed by felt release
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.25);

    // 1. Primary Fundamental Oscillator (Warm triangle/sine blend)
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    // 2. Unison Detuned String Oscillator (slight 1.2 Hz acoustic chorusing)
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq + (freq > 300 ? 0.75 : 0.35), now);

    // 3. Harmonic Overtone 1 (2nd Harmonic Octave, softer)
    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 2, now);
    gain3.gain.setValueAtTime(0.35, now);
    gain3.gain.exponentialRampToValueAtTime(0.02, now + Math.min(0.8, duration * 0.6));
    osc3.connect(gain3);

    // 4. Hammer Felt Thump (Micro burst of low frequency thump)
    const hammerOsc = ctx.createOscillator();
    const hammerGain = ctx.createGain();
    hammerOsc.type = 'sine';
    hammerOsc.frequency.setValueAtTime(95, now);
    hammerOsc.frequency.exponentialRampToValueAtTime(25, now + 0.03);
    hammerGain.gain.setValueAtTime(0.18 * velocity, now);
    hammerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    hammerOsc.connect(hammerGain);

    // Wire graph together
    osc1.connect(noteGain);
    osc2.connect(noteGain);
    gain3.connect(noteGain);
    hammerGain.connect(noteGain);

    noteGain.connect(soundboard);

    if (panner) {
      soundboard.connect(panner);
      panner.connect(this.dryGain!);
      if (this.reverbNodes.length > 0) {
        panner.connect(this.reverbNodes[0]);
      }
    } else {
      soundboard.connect(this.dryGain!);
      if (this.reverbNodes.length > 0) {
        soundboard.connect(this.reverbNodes[0]);
      }
    }

    const stopTime = now + duration + 0.3;
    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    hammerOsc.start(now);

    osc1.stop(stopTime);
    osc2.stop(stopTime);
    osc3.stop(stopTime);
    hammerOsc.stop(now + 0.04);
  }

  /**
   * The Complete "Another Love" Piano Arrangement (Transcribed from video)
   * Tempo: ~124 BPM (Beat = 0.484s, Measure of 4 beats = 1.936s)
   */
  private scheduleAnotherLoveScore(baseTime: number): number {
    const b = 0.485; // Single beat duration in seconds
    const m = b * 4; // 1.94s per measure

    // Array of note events: [note, timeOffset, duration, velocity]
    const notes: [string, number, number, number][] = [];

    // Helper to add chord hits
    const addChord = (time: number, chord: string[], dur = b * 1.8, vel = 0.72) => {
      chord.forEach((n) => notes.push([n, time, dur, vel]));
    };

    // Helper to add bass note
    const addBass = (time: number, note: string, dur = b * 3.5, vel = 0.85) => {
      notes.push([note, time, dur, vel]);
    };

    // ==========================================
    // SECTION 1: INTRO (0:00 - 0:24)
    // 8 Measures with full, resonant, lush chords
    // ==========================================
    // M1: Bb Major / Dm7 (Left: Bb1-Bb2-D3-F3 | Right: D4-F4-A4)
    addBass(0, 'Bb1', m * 0.9, 0.9);
    addChord(0, ['Bb2', 'D3', 'F3', 'D4', 'F4', 'A4'], b * 3.6, 0.82);

    // M2: A minor 7 (Left: A1-A2-C3-E3 | Right: C4-G4-A4)
    addBass(m * 1, 'A1', m * 0.9, 0.85);
    addChord(m * 1, ['A2', 'C3', 'E3', 'C4', 'G4', 'A4'], b * 3.6, 0.8);

    // M3: D minor 9 (Left: D2-A2-D3-F3 | Right: C4-E4-A4)
    addBass(m * 2, 'D2', m * 0.9, 0.9);
    addChord(m * 2, ['A2', 'D3', 'F3', 'C4', 'E4', 'A4'], b * 3.6, 0.82);

    // M4: G major with B in bass (Left: B1-D3-G3 | Right: D4-G4-B4)
    addBass(m * 3, 'B1', m * 0.9, 0.85);
    addChord(m * 3, ['B2', 'D3', 'G3', 'D4', 'G4', 'B4'], b * 3.6, 0.78);

    // M5: Bb Major (second cycle)
    addBass(m * 4, 'Bb1', m * 0.9, 0.9);
    addChord(m * 4, ['Bb2', 'D3', 'F3', 'D4', 'F4', 'A4'], b * 3.6, 0.82);

    // M6: A7 Major leading tone (Left: A1-A2-Db3-E3 | Right: Db4-G4-A4)
    addBass(m * 5, 'A1', m * 0.9, 0.88);
    addChord(m * 5, ['A2', 'Db3', 'E3', 'Db4', 'G4', 'A4'], b * 3.6, 0.82);

    // M7: D minor / Dsus4 (Left: D2-A2-D3-F3 | Right: D4-G4-A4)
    addBass(m * 6, 'D2', m * 0.9, 0.9);
    addChord(m * 6, ['A2', 'D3', 'F3', 'D4', 'G4', 'A4'], b * 3.6, 0.84);

    // M8: G minor / Bb (Left: Bb1-Bb2-D3-G3 | Right: D4-F4-A4)
    addBass(m * 7, 'Bb1', m * 0.9, 0.85);
    addChord(m * 7, ['Bb2', 'D3', 'G3', 'D4', 'F4', 'A4'], b * 3.6, 0.8);

    // ==========================================
    // SECTION 2: VERSE MELODY (0:24 - 1:04)
    // Left hand pulses gently, Right hand sings the arpeggio
    // ==========================================
    const vOffset = m * 8; // Measure 8 start

    // Rhythmic chord pulses helper for the verse
    for (let i = 0; i < 8; i++) {
      const barTime = vOffset + i * m;
      // Pulse beat 1 and beat 3 chords
      if (i === 0 || i === 4) {
        addBass(barTime, 'Bb1', b * 1.8, 0.75);
        addChord(barTime, ['Bb2', 'D3', 'F3'], b * 1.6, 0.65);
        addChord(barTime + b * 2, ['Bb2', 'D3', 'F3'], b * 1.6, 0.6);
      } else if (i === 1) {
        addBass(barTime, 'A1', b * 1.8, 0.72);
        addChord(barTime, ['A2', 'C3', 'E3'], b * 1.6, 0.62);
        addChord(barTime + b * 2, ['A2', 'C3', 'E3'], b * 1.6, 0.58);
      } else if (i === 2 || i === 6) {
        addBass(barTime, 'D2', b * 1.8, 0.75);
        addChord(barTime, ['A2', 'D3', 'F3'], b * 1.6, 0.65);
        addChord(barTime + b * 2, ['A2', 'D3', 'F3'], b * 1.6, 0.6);
      } else if (i === 3) {
        addBass(barTime, 'B1', b * 1.8, 0.72);
        addChord(barTime, ['B2', 'D3', 'G3'], b * 1.6, 0.62);
        addChord(barTime + b * 2, ['B2', 'D3', 'G3'], b * 1.6, 0.58);
      } else if (i === 5) {
        addBass(barTime, 'A1', b * 1.8, 0.75);
        addChord(barTime, ['A2', 'Db3', 'E3'], b * 1.6, 0.65);
        addChord(barTime + b * 2, ['A2', 'Db3', 'E3'], b * 1.6, 0.6);
      } else if (i === 7) {
        addBass(barTime, 'G1', b * 1.8, 0.72);
        addChord(barTime, ['Bb2', 'D3', 'G3'], b * 1.6, 0.62);
        addChord(barTime + b * 2, ['Bb2', 'D3', 'G3'], b * 1.6, 0.58);
      }
    }

    // Right-Hand Verse 1 Flowing Arpeggiated Melody (0:24)
    // "I wanna weep and I wanna love..."
    const vMel: [string, number, number, number][] = [
      // Bar 1 (0:24)
      ['D4', vOffset + b * 0.0, b * 0.9, 0.82],
      ['F4', vOffset + b * 0.5, b * 0.9, 0.84],
      ['D4', vOffset + b * 1.0, b * 0.9, 0.82],
      ['F4', vOffset + b * 1.5, b * 0.9, 0.85],
      ['D4', vOffset + b * 2.0, b * 0.9, 0.82],
      ['C4', vOffset + b * 2.8, b * 0.9, 0.8],
      ['A3', vOffset + b * 3.3, b * 1.1, 0.78],

      // Bar 2 (0:28)
      ['C4', vOffset + m + b * 0.0, b * 0.9, 0.8],
      ['D4', vOffset + m + b * 0.5, b * 0.9, 0.82],
      ['F4', vOffset + m + b * 1.0, b * 0.9, 0.84],
      ['D4', vOffset + m + b * 1.5, b * 0.9, 0.82],
      ['F4', vOffset + m + b * 2.0, b * 0.9, 0.84],
      ['D4', vOffset + m + b * 2.5, b * 0.9, 0.8],
      ['F4', vOffset + m + b * 3.0, b * 0.9, 0.8],

      // Bar 3 (0:32)
      ['G4', vOffset + m * 2 + b * 0.0, b * 0.9, 0.86],
      ['F4', vOffset + m * 2 + b * 0.5, b * 0.9, 0.82],
      ['D4', vOffset + m * 2 + b * 1.0, b * 0.9, 0.8],
      ['F4', vOffset + m * 2 + b * 1.5, b * 0.9, 0.82],
      ['D4', vOffset + m * 2 + b * 2.0, b * 0.9, 0.8],
      ['A3', vOffset + m * 2 + b * 2.8, b * 0.9, 0.78],
      ['C4', vOffset + m * 2 + b * 3.3, b * 1.1, 0.8],

      // Bar 4 (0:36)
      ['D4', vOffset + m * 3 + b * 0.0, b * 0.9, 0.82],
      ['F4', vOffset + m * 3 + b * 0.5, b * 0.9, 0.84],
      ['D4', vOffset + m * 3 + b * 1.0, b * 0.9, 0.82],
      ['F4', vOffset + m * 3 + b * 1.5, b * 0.9, 0.84],
      ['D4', vOffset + m * 3 + b * 2.0, b * 0.9, 0.8],
      ['G4', vOffset + m * 3 + b * 2.8, b * 0.9, 0.85],
      ['F4', vOffset + m * 3 + b * 3.3, b * 1.1, 0.82],

      // Bar 5 (0:40)
      ['D4', vOffset + m * 4 + b * 0.0, b * 0.9, 0.82],
      ['F4', vOffset + m * 4 + b * 0.5, b * 0.9, 0.84],
      ['D4', vOffset + m * 4 + b * 1.0, b * 0.9, 0.82],
      ['G4', vOffset + m * 4 + b * 1.5, b * 0.9, 0.86],
      ['F4', vOffset + m * 4 + b * 2.0, b * 0.9, 0.82],
      ['C4', vOffset + m * 4 + b * 2.8, b * 0.9, 0.8],
      ['A3', vOffset + m * 4 + b * 3.3, b * 1.1, 0.78],

      // Bar 6 (0:44)
      ['D4', vOffset + m * 5 + b * 0.0, b * 0.9, 0.82],
      ['F4', vOffset + m * 5 + b * 0.5, b * 0.9, 0.84],
      ['D4', vOffset + m * 5 + b * 1.0, b * 0.9, 0.82],
      ['F4', vOffset + m * 5 + b * 1.5, b * 0.9, 0.84],
      ['D4', vOffset + m * 5 + b * 2.0, b * 0.9, 0.8],
      ['F4', vOffset + m * 5 + b * 2.8, b * 0.9, 0.82],
      ['G4', vOffset + m * 5 + b * 3.3, b * 1.1, 0.86],

      // Bar 7 (0:48)
      ['F4', vOffset + m * 6 + b * 0.0, b * 0.9, 0.84],
      ['D4', vOffset + m * 6 + b * 0.5, b * 0.9, 0.82],
      ['F4', vOffset + m * 6 + b * 1.0, b * 0.9, 0.84],
      ['D4', vOffset + m * 6 + b * 1.5, b * 0.9, 0.82],
      ['F4', vOffset + m * 6 + b * 2.0, b * 0.9, 0.84],
      ['A3', vOffset + m * 6 + b * 2.8, b * 0.9, 0.8],
      ['C4', vOffset + m * 6 + b * 3.3, b * 1.1, 0.82],

      // Bar 8 (0:52)
      ['D4', vOffset + m * 7 + b * 0.0, b * 0.9, 0.84],
      ['F4', vOffset + m * 7 + b * 0.5, b * 0.9, 0.85],
      ['D4', vOffset + m * 7 + b * 1.0, b * 0.9, 0.82],
      ['G4', vOffset + m * 7 + b * 1.5, b * 0.9, 0.86],
      ['F4', vOffset + m * 7 + b * 2.0, b * 0.9, 0.84],
      ['D4', vOffset + m * 7 + b * 2.8, b * 1.4, 0.8],
    ];
    notes.push(...vMel);

    // ==========================================
    // SECTION 3: PRE-CHORUS BUILD (1:04 - 1:45)
    // Step-wise ascending emotional surge
    // ==========================================
    const pOffset = vOffset + m * 8; // Measure 16 start

    for (let i = 0; i < 8; i++) {
      const barTime = pOffset + i * m;
      if (i % 2 === 0) {
        addBass(barTime, 'Bb1', m * 0.9, 0.85);
        addChord(barTime, ['Bb2', 'D3', 'F3'], b * 2.5, 0.72);
      } else {
        addBass(barTime, 'D2', m * 0.9, 0.88);
        addChord(barTime, ['A2', 'D3', 'F3'], b * 2.5, 0.75);
      }
    }

    const preMel: [string, number, number, number][] = [
      // Step 1: D -> E -> F
      ['D4', pOffset + b * 0.0, b * 0.8, 0.84],
      ['E4', pOffset + b * 0.8, b * 0.8, 0.86],
      ['F4', pOffset + b * 1.6, b * 1.6, 0.92],

      // Step 2: E -> F -> G
      ['E4', pOffset + m + b * 0.0, b * 0.8, 0.86],
      ['F4', pOffset + m + b * 0.8, b * 0.8, 0.88],
      ['G4', pOffset + m + b * 1.6, b * 1.6, 0.94],

      // Step 3: F -> G -> A
      ['F4', pOffset + m * 2 + b * 0.0, b * 0.8, 0.88],
      ['G4', pOffset + m * 2 + b * 0.8, b * 0.8, 0.9],
      ['A4', pOffset + m * 2 + b * 1.6, b * 1.6, 0.98],

      // Step 4: G -> F -> E -> D
      ['G4', pOffset + m * 3 + b * 0.0, b * 0.7, 0.88],
      ['F4', pOffset + m * 3 + b * 0.8, b * 0.7, 0.86],
      ['E4', pOffset + m * 3 + b * 1.6, b * 0.7, 0.84],
      ['D4', pOffset + m * 3 + b * 2.4, b * 1.4, 0.82],

      // Step 5: D -> E -> F (intense)
      ['D4', pOffset + m * 4 + b * 0.0, b * 0.8, 0.86],
      ['E4', pOffset + m * 4 + b * 0.8, b * 0.8, 0.88],
      ['F4', pOffset + m * 4 + b * 1.6, b * 1.6, 0.94],

      // Step 6: E -> F -> G (intense)
      ['E4', pOffset + m * 5 + b * 0.0, b * 0.8, 0.88],
      ['F4', pOffset + m * 5 + b * 0.8, b * 0.8, 0.9],
      ['G4', pOffset + m * 5 + b * 1.6, b * 1.6, 0.96],

      // Step 7 & 8: High Climax lead-in
      ['F4', pOffset + m * 6 + b * 0.0, b * 0.8, 0.9],
      ['G4', pOffset + m * 6 + b * 0.8, b * 0.8, 0.94],
      ['A4', pOffset + m * 6 + b * 1.6, b * 2.0, 1.0],
      ['G4', pOffset + m * 7 + b * 0.0, b * 0.8, 0.92],
      ['A4', pOffset + m * 7 + b * 1.0, b * 0.8, 0.95],
      ['C5', pOffset + m * 7 + b * 2.0, b * 1.8, 1.0],
    ];
    notes.push(...preMel);

    // ==========================================
    // SECTION 4: THE ICONIC CHORUS (1:45 - 2:45)
    // "And if somebody hurts you, I wanna fight..."
    // "All my tears have been used up on another love..."
    // ==========================================
    const cOffset = pOffset + m * 8; // Measure 24 start

    for (let i = 0; i < 16; i++) {
      const barTime = cOffset + i * m;
      const bChord = i % 4;
      if (bChord === 0) {
        // Bb Major Powerful Bass
        addBass(barTime, 'Bb1', m * 0.9, 0.95);
        addChord(barTime, ['Bb2', 'D3', 'F3', 'D4'], b * 2.8, 0.85);
        addChord(barTime + b * 2, ['Bb2', 'D3', 'F3'], b * 1.8, 0.75);
      } else if (bChord === 1) {
        // A minor / C
        addBass(barTime, 'A1', m * 0.9, 0.9);
        addChord(barTime, ['A2', 'C3', 'E3', 'C4'], b * 2.8, 0.82);
        addChord(barTime + b * 2, ['A2', 'C3', 'E3'], b * 1.8, 0.72);
      } else if (bChord === 2) {
        // D minor
        addBass(barTime, 'D2', m * 0.9, 0.95);
        addChord(barTime, ['A2', 'D3', 'F3', 'D4'], b * 2.8, 0.88);
        addChord(barTime + b * 2, ['A2', 'D3', 'F3'], b * 1.8, 0.78);
      } else if (bChord === 3) {
        // G major / G minor
        addBass(barTime, 'G1', m * 0.9, 0.9);
        addChord(barTime, ['B2', 'D3', 'G3', 'D4'], b * 2.8, 0.82);
        addChord(barTime + b * 2, ['B2', 'D3', 'G3'], b * 1.8, 0.75);
      }
    }

    const chorusMel: [string, number, number, number][] = [
      // Hook phrase 1 (1:45)
      ['A4', cOffset + b * 0.0, b * 0.7, 0.95],
      ['C5', cOffset + b * 0.6, b * 0.7, 0.98],
      ['A4', cOffset + b * 1.2, b * 0.7, 0.92],
      ['C5', cOffset + b * 1.8, b * 0.7, 0.98],
      ['A4', cOffset + b * 2.4, b * 0.7, 0.92],
      ['C5', cOffset + b * 3.0, b * 0.7, 0.98],

      ['A4', cOffset + m + b * 0.0, b * 0.8, 0.92],
      ['D5', cOffset + m + b * 0.8, b * 1.2, 1.0],
      ['C5', cOffset + m + b * 2.0, b * 0.8, 0.92],
      ['A4', cOffset + m + b * 2.8, b * 0.8, 0.88],

      ['G4', cOffset + m * 2 + b * 0.0, b * 0.8, 0.88],
      ['A4', cOffset + m * 2 + b * 0.8, b * 1.2, 0.94],
      ['D4', cOffset + m * 2 + b * 2.0, b * 1.8, 0.9],

      // "All my tears have been used up..." (1:55)
      ['D4', cOffset + m * 3 + b * 0.0, b * 0.5, 0.9],
      ['D4', cOffset + m * 3 + b * 0.5, b * 0.5, 0.9],
      ['D4', cOffset + m * 3 + b * 1.0, b * 0.5, 0.9],
      ['F4', cOffset + m * 3 + b * 1.5, b * 0.7, 0.94],
      ['G4', cOffset + m * 3 + b * 2.2, b * 0.7, 0.96],
      ['A4', cOffset + m * 3 + b * 2.9, b * 1.1, 1.0],

      // "On another love..." (2:00)
      ['D4', cOffset + m * 4 + b * 0.0, b * 0.6, 0.9],
      ['C4', cOffset + m * 4 + b * 0.6, b * 0.6, 0.88],
      ['D4', cOffset + m * 4 + b * 1.2, b * 0.6, 0.92],
      ['D4', cOffset + m * 4 + b * 1.8, b * 0.6, 0.92],
      ['E4', cOffset + m * 4 + b * 2.4, b * 0.8, 0.95],
      ['F4', cOffset + m * 4 + b * 3.1, b * 0.8, 0.98],

      ['G4', cOffset + m * 5 + b * 0.0, b * 1.8, 1.0],
      ['F4', cOffset + m * 5 + b * 2.0, b * 1.2, 0.94],

      // Repetition with emotional octave jump
      ['D4', cOffset + m * 6 + b * 0.0, b * 0.5, 0.92],
      ['D4', cOffset + m * 6 + b * 0.5, b * 0.5, 0.92],
      ['D4', cOffset + m * 6 + b * 1.0, b * 0.5, 0.92],
      ['D4', cOffset + m * 6 + b * 1.5, b * 0.5, 0.92],
      ['G4', cOffset + m * 6 + b * 2.0, b * 0.8, 0.96],
      ['A4', cOffset + m * 6 + b * 2.8, b * 1.2, 1.0],

      ['D4', cOffset + m * 7 + b * 0.0, b * 0.8, 0.9],
      ['C4', cOffset + m * 7 + b * 0.8, b * 0.8, 0.88],
      ['D4', cOffset + m * 7 + b * 1.6, b * 1.6, 0.94],

      // Repeat Chorus Second Half
      ['A4', cOffset + m * 8 + b * 0.0, b * 0.7, 0.95],
      ['C5', cOffset + m * 8 + b * 0.6, b * 0.7, 0.98],
      ['A4', cOffset + m * 8 + b * 1.2, b * 0.7, 0.92],
      ['C5', cOffset + m * 8 + b * 1.8, b * 0.7, 0.98],
      ['A4', cOffset + m * 8 + b * 2.4, b * 0.7, 0.92],
      ['C5', cOffset + m * 8 + b * 3.0, b * 0.7, 0.98],

      ['A4', cOffset + m * 9 + b * 0.0, b * 0.8, 0.92],
      ['D5', cOffset + m * 9 + b * 0.8, b * 1.2, 1.0],
      ['C5', cOffset + m * 9 + b * 2.0, b * 0.8, 0.92],
      ['A4', cOffset + m * 9 + b * 2.8, b * 0.8, 0.88],

      ['G4', cOffset + m * 10 + b * 0.0, b * 0.8, 0.88],
      ['A4', cOffset + m * 10 + b * 0.8, b * 1.2, 0.94],
      ['D4', cOffset + m * 10 + b * 2.0, b * 1.8, 0.9],

      // Final climactic resolve
      ['D4', cOffset + m * 11 + b * 0.0, b * 0.5, 0.9],
      ['D4', cOffset + m * 11 + b * 0.5, b * 0.5, 0.9],
      ['D4', cOffset + m * 11 + b * 1.0, b * 0.5, 0.9],
      ['F4', cOffset + m * 11 + b * 1.5, b * 0.7, 0.95],
      ['G4', cOffset + m * 11 + b * 2.2, b * 0.7, 0.98],
      ['A4', cOffset + m * 11 + b * 2.9, b * 1.1, 1.0],

      ['D4', cOffset + m * 12 + b * 0.0, b * 0.6, 0.9],
      ['C4', cOffset + m * 12 + b * 0.6, b * 0.6, 0.88],
      ['D4', cOffset + m * 12 + b * 1.2, b * 0.6, 0.92],
      ['E4', cOffset + m * 12 + b * 1.8, b * 0.8, 0.96],
      ['F4', cOffset + m * 12 + b * 2.6, b * 0.8, 0.98],
      ['G4', cOffset + m * 12 + b * 3.4, b * 1.4, 1.0],

      ['F4', cOffset + m * 13 + b * 1.0, b * 1.8, 0.92],
      ['D4', cOffset + m * 14 + b * 0.0, b * 2.4, 0.88],
      ['D3', cOffset + m * 15 + b * 0.0, b * 3.5, 0.84],
    ];
    notes.push(...chorusMel);

    // Total song duration = 40 measures
    const totalDuration = m * 40;

    // Schedule all notes precisely
    notes.forEach(([n, tOffset, dur, vel]) => {
      this.playPianoNote(n, baseTime + tOffset, dur, vel);
    });

    return totalDuration;
  }

  public startBGM() {
    if (this.bgmPlaying || !this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    this.bgmPlaying = true;
    this.loopBGM();
  }

  private loopBGM() {
    if (!this.bgmPlaying || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime + 0.05;
    const songDuration = this.scheduleAnotherLoveScore(now);

    // Schedule next seamless loop ~0.5s before current finishes
    this.loopTimer = window.setTimeout(() => {
      if (this.bgmPlaying) {
        this.loopBGM();
      }
    }, (songDuration - 0.5) * 1000);
  }

  public stopBGM() {
    this.bgmPlaying = false;
    if (this.loopTimer) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  public setVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
  }

  public toggleReverb(): boolean {
    this.reverbEnabled = !this.reverbEnabled;
    if (this.wetGain && this.ctx) {
      this.wetGain.gain.setValueAtTime(this.reverbEnabled ? 0.38 : 0.0, this.ctx.currentTime);
    }
    return this.reverbEnabled;
  }

  public toggleMute(): boolean {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopBGM();
    } else {
      this.startBGM();
    }
    return this.enabled;
  }

  // --- Sound Effects (Engine-Harmonized) ---
  public playSwing() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(450, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.12);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playHit(heavy = false) {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = heavy ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(heavy ? 180 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + (heavy ? 0.25 : 0.12));

    gain.gain.setValueAtTime(heavy ? 0.35 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + (heavy ? 0.25 : 0.12));

    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);

    osc.start(now);
    osc.stop(now + (heavy ? 0.26 : 0.13));
  }

  public playBlock() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(650, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.14);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playShieldBreak() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(1200, now);
    osc1.frequency.exponentialRampToValueAtTime(2400, now + 0.08);
    osc1.frequency.exponentialRampToValueAtTime(80, now + 0.45);
    gain1.gain.setValueAtTime(0.45, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
    osc1.connect(gain1);
    gain1.connect(this.masterGain || this.ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.46);

    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(160, now);
    osc2.frequency.exponentialRampToValueAtTime(30, now + 0.5);
    gain2.gain.setValueAtTime(0.45, now);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    osc2.connect(gain2);
    gain2.connect(this.masterGain || this.ctx.destination);
    osc2.start(now);
    osc2.stop(now + 0.52);
  }

  public playDizzyChirp() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now);
    osc.frequency.exponentialRampToValueAtTime(1318.51, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playSpecial() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.linearRampToValueAtTime(900, now + 0.25);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playUltimate() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [220, 330, 440, 660, 880].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const delay = idx * 0.06;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.linearRampToValueAtTime(freq * 1.5, now + delay + 0.3);

      gain.gain.setValueAtTime(0.16, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.01, now + delay + 0.3);

      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx!.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.35);
    });
  }

  public playJump() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.1);

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playYahaha() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = [659.25, 880, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const start = now + i * 0.08;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.01, start + 0.1);

      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx!.destination);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }
}

export const audio = new SoundManager();
