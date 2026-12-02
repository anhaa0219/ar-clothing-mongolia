type SectionHeadingProps = { step: number; title: string };

export function SectionHeading({ step, title }: SectionHeadingProps) {
  return (
    <h2 className="flex items-center gap-3 text-xl font-semibold">
      <span className="flex size-8 items-center justify-center rounded-full bg-foreground text-sm text-background">
        {step}
      </span>
      {title}
    </h2>
  );
}
