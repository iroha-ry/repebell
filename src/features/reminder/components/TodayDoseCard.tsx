import type { TodayDoseView } from '../hooks/useTodayDose';

type TodayDoseCardProps = {
  todayDose: TodayDoseView;
  loading: boolean;
  errorMessage: string | null;
};

export function TodayDoseCard({ todayDose, loading, errorMessage }: TodayDoseCardProps) {
  return (
    <div className="today-status" aria-label="今日の服用状態">
      <div className="today-status__header">
        <span className={`today-status__label today-status__label--${todayDose.status}`}>
          {todayDose.statusLabel}
        </span>
        {loading ? <span className="today-status__loading">読込中</span> : null}
      </div>

      <p>{errorMessage ?? todayDose.description}</p>

      <dl>
        <div>
          <dt>通知予定</dt>
          <dd>{todayDose.scheduledTime}</dd>
        </div>
        <div>
          <dt>服用時刻</dt>
          <dd>{todayDose.takenTime ?? '-'}</dd>
        </div>
        <div>
          <dt>次回通知</dt>
          <dd>{todayDose.nextNotifyTime ?? '-'}</dd>
        </div>
        <div>
          <dt>通知回数</dt>
          <dd>{todayDose.retryCount === null ? '-' : `${todayDose.retryCount}回`}</dd>
        </div>
        <div>
          <dt>連続服用</dt>
          <dd>{todayDose.streakDays}日</dd>
        </div>
      </dl>
    </div>
  );
}
