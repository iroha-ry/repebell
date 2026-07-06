import { DoseCalendarDay } from './DoseCalendarDay';
import type { DoseCalendarDayView } from '../hooks/useDoseCalendar';

type DoseCalendarProps = {
  yearMonthLabel: string;
  days: DoseCalendarDayView[];
  loading: boolean;
  errorMessage: string | null;
  onSelectDate: (dateKey: string) => void;
};

const weekLabels = ['日', '月', '火', '水', '木', '金', '土'];

export function DoseCalendar({
  yearMonthLabel,
  days,
  loading,
  errorMessage,
  onSelectDate,
}: DoseCalendarProps) {
  return (
    <section className="calendar-section" aria-labelledby="calendar-title">
      <div className="section-heading">
        <h2 id="calendar-title">{yearMonthLabel}</h2>
        <p>{loading ? '読込中' : errorMessage ?? '月間記録'}</p>
      </div>

      <div className="calendar-week-header" aria-hidden="true">
        {weekLabels.map((weekLabel) => (
          <span key={weekLabel}>{weekLabel}</span>
        ))}
      </div>

      <div className="calendar-grid" role="list" aria-label="服用記録カレンダー">
        {days.map((day) => (
          <DoseCalendarDay day={day} key={day.key} onSelectDate={onSelectDate} />
        ))}
      </div>
    </section>
  );
}
