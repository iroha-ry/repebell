import { useState } from 'react';
import { useAuthUser } from './features/reminder/hooks/useAuthUser';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { RecordDetailPage } from './pages/RecordDetailPage';
import { SettingsPage } from './pages/SettingsPage';

type AppView =
  | { name: 'home' }
  | { name: 'settings' }
  | { name: 'record-detail'; dateKey: string };

export function App() {
  const [view, setView] = useState<AppView>({ name: 'home' });
  const auth = useAuthUser();
  const isHomeActive = view.name === 'home' || view.name === 'record-detail';

  if (auth.userState.status !== 'signed-in') {
    return <AuthPage auth={auth} />;
  }

  return (
    <>
      <nav className="app-nav" aria-label="画面切替">
        <button
          className={`nav-button ${isHomeActive ? 'nav-button--active' : ''}`}
          type="button"
          onClick={() => setView({ name: 'home' })}
        >
          ホーム
        </button>
        <button
          className={`nav-button ${view.name === 'settings' ? 'nav-button--active' : ''}`}
          type="button"
          onClick={() => setView({ name: 'settings' })}
        >
          設定
        </button>
      </nav>

      {view.name === 'home' ? (
        <HomePage
          authUser={auth.userState}
          onSelectDate={(dateKey) => setView({ name: 'record-detail', dateKey })}
        />
      ) : null}

      {view.name === 'settings' ? (
        <SettingsPage auth={auth} />
      ) : null}

      {view.name === 'record-detail' ? (
        <RecordDetailPage
          authUser={auth.userState}
          dateKey={view.dateKey}
          onBack={() => setView({ name: 'home' })}
        />
      ) : null}
    </>
  );
}
