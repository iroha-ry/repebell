import { DoseCalendar } from '../features/reminder/components/DoseCalendar';
import { TodayDoseCard } from '../features/reminder/components/TodayDoseCard';
import type { AuthUserState } from '../features/reminder/hooks/useAuthUser';
import { useDoseCalendar } from '../features/reminder/hooks/useDoseCalendar';
import { useStreak } from '../features/reminder/hooks/useStreak';
import { useTodayDose } from '../features/reminder/hooks/useTodayDose';

type HomePageProps = {
  authUser: Extract<AuthUserState, { status: 'signed-in' }>;
  onSelectDate: (dateKey: string) => void;
};

export function HomePage({ authUser, onSelectDate }: HomePageProps) {
  const uid = authUser.user.uid;
  const todayDose = useTodayDose(uid);
  const doseCalendar = useDoseCalendar(uid);
  const streak = useStreak(uid);

  return (
    <main className="app-shell">
      <section className="hero-section" aria-labelledby="today-title">
        <div className="app-title">
          <span className="app-title__label">ピル服用リマインダー</span>
          <h1 id="today-title">飲み忘れ防止⚠️</h1>
        </div>

        <TodayDoseCard
          errorMessage={todayDose.errorMessage}
          loading={todayDose.status === 'loading'}
          todayDose={{ ...todayDose.data, streakDays: streak.streakDays }}
        />

        <div className="primary-actions" aria-label="服用操作">
          <button
            className="button button--primary"
            disabled={todayDose.actionStatus === 'saving'}
            type="button"
            onClick={() => {
              void todayDose.markTaken();
            }}
          >
            {todayDose.actionStatus === 'saving' ? '記録中' : '飲んだ'}
          </button>
          <button
            className="button button--secondary"
            disabled={
              todayDose.actionStatus === 'saving' ||
              todayDose.data.status !== 'notifying'
            }
            type="button"
            onClick={() => {
              void todayDose.snooze();
            }}
          >
            {todayDose.actionStatus === 'saving' ? '更新中' : 'あとで通知'}
          </button>
        </div>

        <p className="action-message" role="status">
          {todayDose.actionMessage ?? '飲んだら記録できます'}
        </p>

        <div className="connection-status" aria-live="polite">
          <span className="connection-status__dot connection-status__dot--signed-in" />
          <div>
            <p className="connection-status__label">ログイン済み</p>
            <p className="connection-status__detail">{authUser.user.email ?? authUser.user.uid}</p>
          </div>
        </div>
      </section>

      <DoseCalendar
        days={doseCalendar.days}
        errorMessage={doseCalendar.errorMessage}
        loading={doseCalendar.status === 'loading'}
        onSelectDate={onSelectDate}
        yearMonthLabel={doseCalendar.yearMonthLabel}
      />
    </main>
  );
}
