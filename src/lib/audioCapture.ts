export interface MicCaptureHandle {
  stop: () => void;
}

const TARGET_SAMPLE_RATE = 16000;
const WINDOW_SECONDS = 2.8;
const EMIT_INTERVAL_MS = 900;
const VAD_RMS_THRESHOLD = 0.004;

function computeRms(samples: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.sqrt(sum / samples.length);
}

export async function startMicCapture(
  onAudioWindow: (pcm16k: Float32Array) => void,
  onLevel?: (rms: number) => void,
): Promise<MicCaptureHandle> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      sampleRate: TARGET_SAMPLE_RATE,
      echoCancellation: true,
      noiseSuppression: true,
    },
  });

  const audioCtx = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE });
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  const source = audioCtx.createMediaStreamSource(stream);
  const processor = audioCtx.createScriptProcessor(4096, 1, 1);

  const maxSamples = Math.floor(TARGET_SAMPLE_RATE * WINDOW_SECONDS);
  let ringBuffer = new Float32Array(0);
  let hasSpeechSinceEmit = false;

  processor.onaudioprocess = (event) => {
    const input = event.inputBuffer.getChannelData(0);
    const rms = computeRms(input);
    onLevel?.(rms);

    if (rms >= VAD_RMS_THRESHOLD) {
      hasSpeechSinceEmit = true;
    }

    const combined = new Float32Array(ringBuffer.length + input.length);
    combined.set(ringBuffer);
    combined.set(input, ringBuffer.length);
    ringBuffer = combined.length > maxSamples ? combined.slice(combined.length - maxSamples) : combined;
  };

  source.connect(processor);
  processor.connect(audioCtx.destination);

  const timer = window.setInterval(() => {
    if (hasSpeechSinceEmit && ringBuffer.length >= TARGET_SAMPLE_RATE) {
      hasSpeechSinceEmit = false;
      onAudioWindow(new Float32Array(ringBuffer));
    }
  }, EMIT_INTERVAL_MS);

  return {
    stop: () => {
      window.clearInterval(timer);
      processor.disconnect();
      source.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      audioCtx.close().catch(() => {});
    },
  };
}
