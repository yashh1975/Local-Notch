import { useCallback, useEffect, useRef, useState } from 'react';

export type WhisperStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface TranscriptChunk {
  timestamp: [number, number | null];
  text: string;
}

interface PendingJob {
  resolve: (res: { text: string; chunks: TranscriptChunk[] }) => void;
  reject: (err: Error) => void;
}

export function useWhisper() {
  const workerRef = useRef<Worker | null>(null);
  const pendingRef = useRef<Map<number, PendingJob>>(new Map());
  const nextIdRef = useRef(1);

  const [status, setStatus] = useState<WhisperStatus>('idle');
  const [statusMessage, setStatusMessage] = useState('Whisper not loaded');
  const [progress, setProgress] = useState<number>(0);

  const getWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;

    const worker = new Worker(new URL('../workers/whisper.worker.ts', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (event: MessageEvent) => {
      const data = event.data;
      if (data.type === 'status') {
        setStatus(data.status);
        setStatusMessage(data.message);
      } else if (data.type === 'progress') {
        setProgress(data.progress);
      } else if (data.type === 'result') {
        const job = pendingRef.current.get(data.id);
        if (job) {
          pendingRef.current.delete(data.id);
          job.resolve({ text: data.text, chunks: data.chunks ?? [] });
        }
      } else if (data.type === 'error') {
        setStatus('error');
        setStatusMessage(data.message);
        if (data.id && pendingRef.current.has(data.id)) {
          const job = pendingRef.current.get(data.id)!;
          pendingRef.current.delete(data.id);
          job.reject(new Error(data.message));
        }
      }
    };

    workerRef.current = worker;
    return worker;
  }, []);

  const initModel = useCallback(
    (modelId = 'Xenova/whisper-tiny.en') => {
      const worker = getWorker();
      worker.postMessage({ type: 'init', modelId });
    },
    [getWorker],
  );

  const transcribe = useCallback(
    (audio: Float32Array, returnTimestamps = false, modelId = 'Xenova/whisper-tiny.en') => {
      const worker = getWorker();
      const id = nextIdRef.current++;
      return new Promise<{ text: string; chunks: TranscriptChunk[] }>((resolve, reject) => {
        pendingRef.current.set(id, { resolve, reject });
        worker.postMessage(
          { type: 'transcribe', id, audio, returnTimestamps, modelId },
          [audio.buffer],
        );
      });
    },
    [getWorker],
  );

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  return { status, statusMessage, progress, initModel, transcribe };
}
