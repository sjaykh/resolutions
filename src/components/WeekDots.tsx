/** Seven squares, Monday to Sunday. Filled when checked in; today is outlined in the accent colour. */
export function WeekDots({ week, days, today, size = 12 }: { week: string[]; days: Set<string>; today: string; size?: number }) {
  return (
    <span className="flex gap-1" role="img" aria-label={`${week.filter((d) => days.has(d)).length} check-ins this week`}>
      {week.map((d) => (
        <i
          key={d}
          style={{
            width: size, height: size, borderRadius: size / 4,
            background: days.has(d) ? (d === today ? "var(--color-accent)" : "var(--color-ink)") : "transparent",
            boxShadow: days.has(d) ? "none" : `inset 0 0 0 1px ${d === today ? "var(--color-accent)" : "#4A4B54"}`,
          }}
        />
      ))}
    </span>
  );
}
