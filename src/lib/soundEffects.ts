// Reliable, clearly audible WAV-based HTMLAudioElement sound effects
// for sent and received messages (matches the browser media pipeline used by MP3s).

let sentWavUrl: string | null = null;
let receivedWavUrl: string | null = null;

function encodePcm16Wav(samples: Float32Array, sampleRate: number): string {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  const blob = new Blob([buffer], { type: "audio/wav" });
  return URL.createObjectURL(blob);
}

function getSentWavUrl(): string | null {
  if (typeof window === "undefined") return null;
  if (sentWavUrl) return sentWavUrl;

  const sampleRate = 22050;
  const duration = 0.18;
  const length = Math.floor(sampleRate * duration);
  const samples = new Float32Array(length);

  for (let i = 0; i < length; i += 1) {
    const t = i / sampleRate;
    const progress = t / duration;
    const freq = 520 + 480 * progress;
    const envelope = Math.sin(Math.min(1, t / 0.015) * (Math.PI / 2)) * Math.pow(1 - progress, 1.4);
    samples[i] = Math.sin(2 * Math.PI * freq * t) * 0.65 * envelope;
  }

  sentWavUrl = encodePcm16Wav(samples, sampleRate);
  return sentWavUrl;
}

function getReceivedWavUrl(): string | null {
  if (typeof window === "undefined") return null;
  if (receivedWavUrl) return receivedWavUrl;

  const sampleRate = 22050;
  const duration = 0.36;
  const length = Math.floor(sampleRate * duration);
  const samples = new Float32Array(length);

  for (let i = 0; i < length; i += 1) {
    const t = i / sampleRate;
    let val = 0;

    // Note 1: D5 (587.33 Hz) from 0.00s to 0.15s
    if (t < 0.16) {
      const env1 = Math.sin(Math.min(1, t / 0.012) * (Math.PI / 2)) * Math.pow(1 - t / 0.16, 1.3);
      val += Math.sin(2 * Math.PI * 587.33 * t) * 0.6 * env1;
    }

    // Note 2: A5 (880 Hz) from 0.11s to 0.36s
    if (t >= 0.11) {
      const t2 = t - 0.11;
      const d2 = 0.25;
      const env2 = Math.sin(Math.min(1, t2 / 0.012) * (Math.PI / 2)) * Math.pow(1 - t2 / d2, 1.4);
      val += Math.sin(2 * Math.PI * 880 * t2) * 0.7 * env2;
    }

    samples[i] = val;
  }

  receivedWavUrl = encodePcm16Wav(samples, sampleRate);
  return receivedWavUrl;
}

export function playMessageSentSound(): void {
  try {
    const url = getSentWavUrl();
    if (!url) return;
    const audio = new Audio(url);
    audio.volume = 0.9;
    void audio.play();
  } catch {
    // Ignore playback errors if blocked by browser autoplay policy
  }
}

export function playMessageReceivedSound(): void {
  try {
    const url = getReceivedWavUrl();
    if (!url) return;
    const audio = new Audio(url);
    audio.volume = 0.95;
    void audio.play();
  } catch {
    // Ignore playback errors if blocked by browser autoplay policy
  }
}
