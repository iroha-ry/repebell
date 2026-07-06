import type { DoseCalendarDayView } from '../hooks/useDoseCalendar';

type DoseCalendarDayProps = {
  day: DoseCalendarDayView;
  onSelectDate: (dateKey: string) => void;
};

export function DoseCalendarDay({ day, onSelectDate }: DoseCalendarDayProps) {
  if (day.status === 'empty') {
    return <div className="calendar-day calendar-day--empty" aria-hidden="true" />;
  }

  return (
    <button
      className={`calendar-day calendar-day--${day.status}`}
      type="button"
      aria-label={`${day.day}日 ${day.label}`}
      onClick={() => {
        if (day.dateKey) {
          onSelectDate(day.dateKey);
        }
      }}
    >
      <span className="calendar-day__number">{day.day}</span>
      <span className="calendar-day__stamp">{day.stamp}</span>
    </button>
  );
}
