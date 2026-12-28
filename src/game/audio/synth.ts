import type { GameEvent } from "../core/types";

/** Аркадни звуци, синтезирани в кода. Няма нито един аудио файл. */
export function createSynth() {
  let context: AudioContext | null = null;
  let output: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let muted = false;

  /** Браузърът пуска звук само след действие на човека, затова се вика от клик или клавиш. */
  function unlock() {
    if (typeof AudioContext === "undefined") return;
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = muted ? 0 : 0.5;
      const limiter = context.createDynamicsCompressor();
      output.connect(limiter).connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (context.state === "suspended") void context.resume();
  }

  function envelope(volume: number, seconds: number, delay: number) {
    if (!context || !output) return null;
    const start = context.currentTime + delay;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    gain.connect(output);
    return { gain, start, end: start + seconds };
  }

  function tone(
    type: OscillatorType,
    from: number,
    to: number,
    seconds: number,
    volume: number,
    delay = 0,
  ) {
    const env = envelope(volume, seconds, delay);
    if (!env || !context) return;
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, env.start);
    osc.frequency.exponentialRampToValueAtTime(to, env.end);
    osc.connect(env.gain);
    osc.start(env.start);
    osc.stop(env.end);
  }

  function burst(cutoff: number, seconds: number, volume: number, delay = 0) {
    const env = envelope(volume, seconds, delay);
    if (!env || !context || !noise) return;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    source.connect(filter).connect(env.gain);
    source.start(env.start);
    source.stop(env.end);
  }

  const gong = (pitch: number) => {
    for (const [ratio, volume] of [
      [1, 0.4],
      [1.51, 0.2],
      [2.77, 0.12],
    ] as const) {
      tone("sine", pitch * ratio, pitch * ratio * 0.985, 1.3, volume);
    }
  };

  function play(event: GameEvent) {
    if (!context || muted) return;
    switch (event.type) {
      case "round":
        gong(170);
        break;
      case "fight":
        gong(255);
        break;
      case "whiff":
        burst(event.kind === "kick" ? 900 : 1500, 0.09, 0.16);
        break;
      case "jump":
        tone("sine", 240, 520, 0.14, 0.2);
        break;
      case "land":
        burst(420, 0.08, 0.24);
        break;
      case "hit":
        if (event.kind === "special") {
          tone("sawtooth", 190, 40, 0.42, 0.4);
          burst(1700, 0.3, 0.5);
        } else {
          const kick = event.kind === "kick";
          tone("square", kick ? 150 : 210, kick ? 48 : 80, kick ? 0.16 : 0.1, 0.26);
          burst(kick ? 1200 : 2200, 0.09, 0.36);
        }
        break;
      case "block":
        tone("square", 540, 430, 0.08, 0.15);
        tone("square", 760, 620, 0.06, 0.1, 0.02);
        break;
      case "counter":
        tone("triangle", 1180, 1160, 0.7, 0.28);
        tone("triangle", 1770, 1740, 0.5, 0.16);
        break;
      case "special":
        tone("sawtooth", 130, 780, 0.34, 0.2);
        tone("square", 65, 390, 0.34, 0.1);
        break;
      case "meterFull":
        [660, 880, 1320].forEach((pitch, i) => tone("square", pitch, pitch, 0.08, 0.1, i * 0.07));
        break;
      case "ko":
        tone("sawtooth", 230, 34, 0.7, 0.4);
        burst(700, 0.45, 0.45);
        break;
      case "finisher":
        // Микрофонът угасва, после печатът удря
        tone("sine", 1500, 90, 0.5, 0.14, 0.15);
        tone("square", 95, 36, 0.4, 0.5, 0.75);
        burst(520, 0.3, 0.7, 0.75);
        [392, 523, 659, 784].forEach((pitch, i) =>
          tone("square", pitch, pitch, 0.16, 0.12, 1.25 + i * 0.13),
        );
        break;
      default:
        break;
    }
  }

  return {
    unlock,
    play,
    setMuted(next: boolean) {
      muted = next;
      if (output) output.gain.value = muted ? 0 : 0.5;
    },
    close() {
      void context?.close();
      context = null;
    },
  };
}
