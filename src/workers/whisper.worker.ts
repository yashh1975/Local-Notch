import { pipeline, env } from '@huggingface/transformers';

env.allowLocalModels = false;
env.useBrowserCache = true;

type AsrPipeline = (
  audio: Float32Array,
  options?: Record<string, unknown>,
) => Promise<{ text: string; chunks?: Array<{ timestamp: [number, number | null]; text: string }> }>;

let transcriber: AsrPipeline | null = null;
let loadedModelId = '';

async function ensureModel(modelId: string): Promise<AsrPipeline> {
  if (transcriber && loadedModelId === modelId) {
    return transcriber;
  }

  self.postMessage({ type: 'status', status: 'loading', message: `Loading ${modelId}…` });

  const pipe = await pipeline('automatic-speech-recognition', modelId, {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: (progress: { status?: string; progress?: number; file?: string }) => {
      if (progress.status === 'progress' && typeof progress.progress === 'number') {
        self.postMessage({
          type: 'progress',
          progress: Math.round(progress.progress),
          file: progress.file ?? '',
        });
      }
    },
  });

  transcriber = pipe as unknown as AsrPipeline;
  loadedModelId = modelId;
  self.postMessage({ type: 'status', status: 'ready', message: 'Whisper ready (offline cached)' });
  return transcriber;
}

self.addEventListener('message', async (event: MessageEvent) => {
  const { type, id, audio, modelId = 'Xenova/whisper-tiny.en', returnTimestamps = false } = event.data;

  try {
    if (type === 'init') {
      await ensureModel(modelId);
      return;
    }

    if (type === 'transcribe' && audio instanceof Float32Array) {
      const model = await ensureModel(modelId);
      const output = await model(audio, {
        chunk_length_s: 30,
        stride_length_s: 5,
        return_timestamps: returnTimestamps,
      });

      self.postMessage({
        type: 'result',
        id,
        text: (output.text ?? '').trim(),
        chunks: output.chunks ?? [],
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    self.postMessage({ type: 'error', id, message });
  }
});
