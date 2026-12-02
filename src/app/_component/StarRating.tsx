type StarRatingProps = { value: number; onChange: (rating: number) => void };

export function StarRating({ value, onChange }: StarRatingProps) {
  return (
    <div role="radiogroup" aria-label="Үнэлгээ" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} од`}
          onClick={() => onChange(star)}
          className={`text-3xl leading-none ${star <= value ? 'text-amber-400' : 'text-zinc-300 dark:text-zinc-700'}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
