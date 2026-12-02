import type { MockResultView } from '@/lib/mock-config';

export default function MockSpeakingReview({ result }: { result: MockResultView['speaking'] }) {
  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-black/[0.07] bg-white p-6 text-card-foreground shadow-[0_8px_24px_rgba(14,34,50,0.045)]">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Part 2 · Cue card</p>
        <h2 className="mt-2 text-lg font-semibold">{result.topic}</h2>
        {result.audioUrl && <audio controls src={result.audioUrl} className="mt-4 w-full" preload="none" />}
        {result.status !== 'done' && (
          <p className="mt-4 text-sm text-muted-foreground">
            {result.status === 'failed'
              ? 'The recording was saved, but AI feedback could not be completed.'
              : 'No Speaking answer was submitted for this mock test.'}
          </p>
        )}
      </div>
      {result.evaluation && (
        <>
          <div className="rounded-2xl border border-black/[0.07] bg-white p-6 text-card-foreground shadow-[0_8px_24px_rgba(14,34,50,0.045)]">
            <p className="text-sm text-muted-foreground">Estimated overall band</p>
            <p className="mt-1 text-4xl font-bold tabular-nums">{result.evaluation.overall.toFixed(1)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Speaking duration: {result.durationSeconds} seconds</p>
          </div>
          <ul className="space-y-3">
            {result.evaluation.criteria.map((criterion) => (
              <li key={criterion.key} className="rounded-xl border bg-white p-5">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-sm font-medium">{criterion.label}</h3>
                  <span className="text-lg font-bold tabular-nums">{criterion.band.toFixed(1)}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{criterion.comment}</p>
              </li>
            ))}
          </ul>
          <div className="rounded-xl border bg-white p-5">
            <h3 className="font-medium">How to improve</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
              {result.evaluation.improvements.map((tip, index) => <li key={index}>{tip}</li>)}
            </ul>
          </div>
          <details className="rounded-xl border bg-white p-5">
            <summary className="cursor-pointer text-sm font-medium">Speaking transcript</summary>
            <p className="mt-4 whitespace-pre-wrap font-serif text-[1.0625rem] leading-8">
              {result.transcript || '(no speech detected)'}
            </p>
          </details>
        </>
      )}
    </section>
  );
}
