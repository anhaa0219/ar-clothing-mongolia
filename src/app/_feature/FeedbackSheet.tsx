'use client';

import { useState } from 'react';
import { StarRating } from '../_component';

type LookedReal = 'yes' | 'somewhat' | 'no';
type Step = 'trying' | 'answering' | 'thanks';
type FeedbackSheetProps = { garmentId: string | null; avgFps: number | null };

const LOOKED_REAL: { value: LookedReal; label: string }[] = [
  { value: 'yes', label: 'Тийм' },
  { value: 'somewhat', label: 'Дунд зэрэг' },
  { value: 'no', label: 'Үгүй' },
];

/** "Continue" opens the feedback form full screen. It only closes once the answers are sent. */
export function FeedbackSheet({ garmentId, avgFps }: FeedbackSheetProps) {
  const [step, setStep] = useState<Step>('trying');
  const [rating, setRating] = useState(0);
  const [lookedReal, setLookedReal] = useState<LookedReal | null>(null);
  const [comment, setComment] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);

  async function sendFeedback() {
    setIsSending(true);
    setSendFailed(false);
    const deviceType = window.matchMedia('(pointer: coarse)').matches ? 'mobile' : 'desktop';
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ garmentId, rating, lookedReal, comment, deviceType, avgFps }),
      });
      if (response.ok) setStep('thanks');
      else setSendFailed(true);
    } catch {
      setSendFailed(true);
    } finally {
      setIsSending(false);
    }
  }

  function startOver() {
    setRating(0);
    setLookedReal(null);
    setComment('');
    setSendFailed(false);
    setStep('trying');
  }

  if (step === 'trying') {
    return (
      <button type="button" lang="mn" onClick={() => setStep('answering')} className="mx-auto w-full max-w-md rounded-full bg-foreground px-6 py-3 text-lg font-semibold text-background">
        Үргэлжлүүлэх
      </button>
    );
  }
  const isAnswered = rating > 0 && lookedReal !== null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="feedback-title" lang="mn" className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
      <div className="flex w-full max-w-md flex-col gap-4 rounded-2xl bg-background p-5 shadow-xl">
        {step === 'thanks' ? (
          <>
            <h3 id="feedback-title" className="text-center text-lg font-semibold">Санал өгсөнд баярлалаа!</h3>
            <button type="button" onClick={startOver} className="rounded-lg bg-foreground px-4 py-2 font-medium text-background">
              Дахин эхлэх
            </button>
          </>
        ) : (
          <>
            <h3 id="feedback-title" className="text-lg font-semibold">Танд ямар санагдсан бэ?</h3>
            <StarRating value={rating} onChange={setRating} />
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Хувцас жинхэнэ мэт харагдсан уу?</span>
              <div className="flex gap-2">
                {LOOKED_REAL.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={lookedReal === option.value}
                    onClick={() => setLookedReal(option.value)}
                    className={`flex-1 rounded-lg border px-3 py-2 text-sm ${lookedReal === option.value ? 'border-foreground bg-foreground text-background' : 'border-zinc-300 dark:border-zinc-700'}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Нэмэлт санал (заавал биш)</span>
              <textarea value={comment} onChange={(event) => setComment(event.target.value)} maxLength={500} rows={3} className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" />
            </label>
            {!isAnswered && <p className="text-sm text-zinc-500">Илгээхийн тулд од сонгоод, асуултад хариулна уу.</p>}
            {sendFailed && <p className="text-sm text-red-600">Илгээж чадсангүй. Дахин оролдоно уу.</p>}
            <button type="button" disabled={!isAnswered || isSending} onClick={sendFeedback} className="rounded-lg bg-foreground px-4 py-2 font-medium text-background disabled:opacity-40">
              {isSending ? 'Илгээж байна…' : 'Илгээх'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
