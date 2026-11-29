import React, { useEffect, useRef, useState } from 'react';
import { Circle, Square, Download, FileText, RefreshCw, Video } from 'lucide-react';
import { CaptureSourceInfo } from '../types';
import { TranscriptChunk } from '../lib/useWhisper';

interface RecorderViewProps {
  onTranscribeAudio: (
    audio: Float32Array,
    returnTimestamps?: boolean,
  ) => Promise<{ text: string; chunks: TranscriptChunk[] }>;
}

async function decodeTo16kMono(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer();
  const audioCtx = new AudioContext();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);
    const targetRate = 16000;
    const frameCount = Math.ceil(decoded.duration * targetRate);
    const offline = new OfflineAudioContext(1, frameCount, targetRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return rendered.getChannelData(0);
  } finally {
    await audioCtx.close();
  }
}

export const RecorderView: React.FC<RecorderViewProps> = ({ onTranscribeAudio }) => {
  const [sources, setSources] = useState<CaptureSourceInfo[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string>('');
  const [includeMic, setIncludeMic] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string>('');
  const [transcribing, setTranscribing] = useState(false);
  const [statusNote, setStatusNote] = useState<string>('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamsRef = useRef<MediaStream[]>([]);
  const chunksRef = useRef<Blob[]>([]);

  const loadSources = async () => {
    const list = await window.notchApi.getCaptureSources();
    setSources(list);
    if (list.length > 0 && !selectedSourceId) {
      setSelectedSourceId(list[0].id);
    }
  };

  useEffect(() => {
    loadSources();
    return () => {
      streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    };
  }, []);

  const startRecording = async () => {
    if (!selectedSourceId) return;
    setStatusNote('');
    setTranscript('');
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedBlob(null);
    setRecordedUrl(null);

    try {
      const displayStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: selectedSourceId,
          },
        } as unknown as MediaTrackConstraints,
      });

      const tracks = [...displayStream.getVideoTracks()];
      const activeStreams = [displayStream];

      if (includeMic) {
        const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        tracks.push(...micStream.getAudioTracks());
        activeStreams.push(micStream);
      }

      streamsRef.current = activeStreams;
      const combined = new MediaStream(tracks);
      const recorder = new MediaRecorder(combined, { mimeType: 'video/webm;codecs=vp9,opus' });

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        activeStreams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
      };

      recorder.start(500);
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : String(err));
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const handleSave = async () => {
    if (!recordedBlob) return;
    const buffer = await recordedBlob.arrayBuffer();
    const savedPath = await window.notchApi.saveRecording(
      buffer,
      `notch-recording-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.webm`,
    );
    if (savedPath) setStatusNote(`Saved to ${savedPath}`);
  };

  const handleTranscribe = async () => {
    if (!recordedBlob) return;
    setTranscribing(true);
    setStatusNote('Decoding audio and running local Whisper…');
    try {
      const pcm = await decodeTo16kMono(recordedBlob);
      const result = await onTranscribeAudio(pcm, true);
      setTranscript(result.text || '(No speech detected)');
      setStatusNote('Local transcript complete.');
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : String(err));
    } finally {
      setTranscribing(false);
    }
  };

  return (
    <div className="recorder-root">
      <div className="recorder-toolbar">
        <select
          className="source-select"
          value={selectedSourceId}
          onChange={(e) => setSelectedSourceId(e.target.value)}
          disabled={recording}
        >
          {sources.map((src) => (
            <option key={src.id} value={src.id}>
              {src.name}
            </option>
          ))}
        </select>

        <button className="btn-icon" onClick={loadSources} disabled={recording} title="Refresh screens">
          <RefreshCw size={14} />
        </button>

        <label className="checkbox-pill">
          <input
            type="checkbox"
            checked={includeMic}
            onChange={(e) => setIncludeMic(e.target.checked)}
            disabled={recording}
          />
          <span>Mic</span>
        </label>

        {!recording ? (
          <button className="btn-pill active-red" onClick={startRecording}>
            <Circle size={12} fill="currentColor" />
            <span>Record</span>
          </button>
        ) : (
          <button className="btn-pill active-blue" onClick={stopRecording}>
            <Square size={12} fill="currentColor" />
            <span>Stop</span>
          </button>
        )}

        {recordedBlob && (
          <>
            <button className="btn-pill" onClick={handleSave}>
              <Download size={14} />
              <span>Save .webm</span>
            </button>
            <button className="btn-pill active-green" onClick={handleTranscribe} disabled={transcribing}>
              <FileText size={14} />
              <span>{transcribing ? 'Transcribing…' : 'Whisper Transcript'}</span>
            </button>
          </>
        )}
      </div>

      {statusNote && <div className="status-note">{statusNote}</div>}

      <div className="recorder-body">
        {recordedUrl ? (
          <video className="preview-video" src={recordedUrl} controls />
        ) : (
          <div className="preview-placeholder">
            <Video size={28} />
            <p>Select a screen or window above and click Record. Your Notch teleprompter stays invisible in the recording.</p>
          </div>
        )}

        {transcript && (
          <div className="transcript-box">
            <h4>Local Whisper Transcript</h4>
            <p>{transcript}</p>
          </div>
        )}
      </div>
    </div>
  );
};
