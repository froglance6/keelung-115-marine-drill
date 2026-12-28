import { useCallback, useEffect, useState } from 'react';
import { CommanderView } from './components/CommanderView';
import { HomeView } from './components/HomeView';
import { ParticipantView } from './components/ParticipantView';
import { sanitizeRoomCode } from './services/drillService';

type ViewMode = 'home' | 'commander' | 'participant' | 'split';

interface RouteState {
  mode: ViewMode;
  room: string;
}

function parseUrlRoute(): RouteState {
  try {
    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get('mode');
    const roomParam = params.get('room');

    if (modeParam === 'commander') {
      return {
        mode: 'commander',
        room: sanitizeRoomCode(roomParam || 'KL115'),
      };
    }
    if (modeParam === 'split') {
      return {
        mode: 'split',
        room: sanitizeRoomCode(roomParam || 'KL115'),
      };
    }
    if (roomParam && roomParam.trim().length >= 2) {
      return {
        mode: 'participant',
        room: sanitizeRoomCode(roomParam),
      };
    }
  } catch {
    // ignore URL parsing errors
  }

  return { mode: 'home', room: 'KL115' };
}

export function App() {
  const [route, setRoute] = useState<RouteState>(parseUrlRoute);

  useEffect(() => {
    const onPopState = () => setRoute(parseUrlRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((next: RouteState) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('mode');
      url.searchParams.delete('room');
      if (next.mode === 'commander' || next.mode === 'split') {
        url.searchParams.set('mode', next.mode);
        url.searchParams.set('room', next.room);
      } else if (next.mode === 'participant') {
        url.searchParams.set('room', next.room);
      }
      window.history.pushState({}, '', url.toString());
    } catch {
      // ignore pushState errors
    }
    setRoute(next);
  }, []);

  return (
    <div className="app-root">
      {/* Production Commander War Room starts directly from 基隆市 115 年海洋污染... with NO preview switcher bar! */}
      {route.mode === 'commander' && (
        <CommanderView
          roomCode={route.room}
          onGoHome={() => navigate({ mode: 'home', room: route.room })}
        />
      )}

      {route.mode === 'participant' && <ParticipantView roomCode={route.room} />}

      {route.mode === 'split' && (
        <div className="split-demo-grid">
          <div className="split-demo-left">
            <CommanderView
              roomCode={route.room}
              onGoHome={() => navigate({ mode: 'home', room: route.room })}
            />
          </div>
          <div className="split-demo-right">
            <div className="phone-frame-header">📱 參演單位手機實測視窗（與左側即時同步）</div>
            <ParticipantView roomCode={route.room} />
          </div>
        </div>
      )}

      {route.mode === 'home' && (
        <HomeView
          onEnterRoom={(roomCode, mode) =>
            navigate({
              mode,
              room: sanitizeRoomCode(roomCode),
            })
          }
        />
      )}
    </div>
  );
}

export default App;
