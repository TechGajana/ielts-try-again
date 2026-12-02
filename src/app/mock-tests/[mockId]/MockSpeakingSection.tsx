'use client';

import { useEffect, useRef, useState } from 'react';
import { CircleAlert, LoaderCircle, Mic, Square } from 'lucide-react';
import { MAX_SPEAK_SECONDS, PREP_SECONDS } from '@/lib/speaking-config';
import { SECTION_MINUTES } from '@/lib/mock-config';
import { submitMockSpeakingAction } from './actions';

export default function MockSpeakingSection({
  mockId,
  topic,
  bullets,
  secondsLeft,
  onComplete,
  onSubmittingChange,
}: {
  mockId: string;
  topic: string;
  bullets: string[];
  secondsLeft: number;
  onComplete: () => void;
  onSubmittingChange: (submitting: boolean) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedSeconds, setRecordedSeconds] = useState(0);
  const [uploaded, setUploaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  async function startRecording() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Audio recording is not supported by this browser. Please use a current version of Chrome, Edge or Safari.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
        .find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setRecordedBlob(blob);
        setRecordedSeconds(Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)));
        setRecording(false);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      recorder.start(250);
      setRecording(true);
      stopTimerRef.current = setTimeout(
        () => {
          if (recorder.state !== 'inactive') recorder.stop();
        },
        Math.min(MAX_SPEAK_SECONDS, Math.max(secondsLeft - 15, 1)) * 1000,
      );
    } catch (cause) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setError(cause instanceof Error ? cause.message : 'Could not start microphone recording.');
    }
  }

  function stopRecording() {
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop();
  }

  async function submitRecording() {
    if (!recordedBlob) return;
    setError('');
    setSubmitting(true);
    onSubmittingChange(true);
    try {
      if (!uploaded) {
        const contentType = recordedBlob.type.split(';')[0] || 'audio/webm';
        const response = await fetch(`/api/mock-tests/${encodeURIComponent(mockId)}/speaking`, {
          method: 'PUT',
          headers: { 'Content-Type': contentType },
          body: recordedBlob,
        });
        const body = await response.json();
        if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : 'Could not upload your recording.');
        setUploaded(true);
      }

      const result = await submitMockSpeakingAction(mockId, recordedSeconds);
      if (!result.ok) throw new Error(result.error);
      onComplete();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not submit your Speaking answer.');
    } finally {
      setSubmitting(false);
      onSubmittingChange(false);
    }
  }

  const prepActive = secondsLeft > SECTION_MINUTES.speaking * 60 - PREP_SECONDS;
  const canRecord = !recording && !recordedBlob && !prepActive && secondsLeft > 15;

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <section className="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Part 2 · Cue card</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">{topic}</h1>
        <p className="mt-5 text-sm text-muted-foreground">You should say:</p>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed">
          {bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
        </ul>

        <div className="mt-7 rounded-xl bg-muted/60 p-4 text-sm">
          {prepActive ? (
            <p>Use the first minute to prepare. Recording becomes available when 3:00 remains.</p>
          ) : recording ? (
            <p>Recording in progress. Speak for up to 2 minutes, then stop to submit your answer.</p>
          ) : recordedBlob ? (
            <p>Your answer is recorded ({recordedSeconds} seconds). Submit it for AI scoring.</p>
          ) : (
            <p>Start recording when you are ready. You have up to 2 minutes to speak.</p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {canRecord && (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Mic className="size-4" aria-hidden />
              Start recording
            </button>
          )}
          {recording && (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex h-11 items-center gap-2 rounded-lg border px-5 text-sm font-medium hover:bg-muted"
            >
              <Square className="size-4" aria-hidden />
              Stop recording
            </button>
          )}
          {recordedBlob && (
            <>
              <button
                type="button"
                onClick={() => void submitRecording()}
                disabled={submitting}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                {submitting && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
                {submitting ? 'Scoring…' : uploaded ? 'Retry AI scoring' : 'Submit for AI scoring'}
              </button>
            </>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}
      </section>
    </main>
  );
}
