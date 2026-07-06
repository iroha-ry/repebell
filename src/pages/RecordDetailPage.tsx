import type { AuthUserState } from '../features/reminder/hooks/useAuthUser';
import { useDoseRecordDetail } from '../features/reminder/hooks/useDoseRecordDetail';

type RecordDetailPageProps = {
  authUser: Extract<AuthUserState, { status: 'signed-in' }>;
  dateKey: string;
  onBack: () => void;
};

export function RecordDetailPage({ authUser, dateKey, onBack }: RecordDetailPageProps) {
  const uid = authUser.user.uid;
  const detail = useDoseRecordDetail(uid, dateKey);

  return (
    <main className="app-shell app-shell--single">
      <section className="record-detail-section" aria-labelledby="record-detail-title">
        <div className="section-heading">
          <div>
            <p>服用記録</p>
            <h1 id="record-detail-title">{detail.data.dateLabel}</h1>
          </div>
          <button className="text-button" type="button" onClick={onBack}>
            戻る
          </button>
        </div>

        <div className="record-detail-status">
          <span className={`today-status__label today-status__label--${detail.data.status}`}>
            {detail.data.statusLabel}
          </span>
          {detail.status === 'loading' ? <span className="today-status__loading">読込中</span> : null}
        </div>

        {detail.errorMessage ? (
          <p className="form-message" role="alert">
            {detail.errorMessage}
          </p>
        ) : null}

        <dl className="record-detail-list">
          <div>
            <dt>予定時刻</dt>
            <dd>{detail.data.scheduledTime}</dd>
          </div>
          <div>
            <dt>服用時刻</dt>
            <dd>{detail.data.takenTime}</dd>
          </div>
          <div>
            <dt>通知回数</dt>
            <dd>{detail.data.notificationCount}</dd>
          </div>
          <div>
            <dt>メモ</dt>
            <dd>{detail.data.memo}</dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
