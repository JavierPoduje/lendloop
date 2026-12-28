import { dayCount, formatDate } from "@/lib/formatDate";
import Icon from "@/components/ui/Icon";

// "Mon 4 Jan → Fri 8 Jan · 5 days". Screen readers hear "to" in place of the arrow.
export default function DateRange({ start, end, today, showDays = false }: { start: string; end: string; today: string; showDays?: boolean }) {
  const days = dayCount(start, end);
  return (
    <span className="whitespace-nowrap">
      <span className="inline-flex items-center gap-1.5">
        <time dateTime={start}>{formatDate(start, today)}</time>
        <Icon name="arrow" className="size-3.5 text-ink-muted" />
        <span className="sr-only"> to </span>
        <time dateTime={end}>{formatDate(end, today)}</time>
      </span>
      {showDays && ` · ${days} ${days === 1 ? "day" : "days"}`}
    </span>
  );
}
