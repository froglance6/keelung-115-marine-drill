import { useState } from 'react';
import { ArrowRight, Map, Monitor, QrCode, Shield, Smartphone, Waves } from 'lucide-react';
import { PROJECT_META, SCENARIOS } from '../data/drillData';
import { ensureRoom, sanitizeRoomCode } from '../services/drillService';
import { ShipEmblem } from './ShipEmblem';

interface HomeViewProps {
  onEnterRoom: (roomCode: string, mode: 'commander' | 'participant') => void;
}

export function HomeView({ onEnterRoom }: HomeViewProps) {
  const [roomInput, setRoomInput] = useState(PROJECT_META.defaultRoom);
  const [busy, setBusy] = useState(false);
  const scenario = SCENARIOS['115'];

  const handleLaunch = async (mode: 'commander' | 'participant') => {
    setBusy(true);
    try {
      const code = sanitizeRoomCode(roomInput);
      await ensureRoom(code);
      onEnterRoom(code, mode);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="home-shell">
      <header className="epb-header">
        <div className="epb-topbar-accent" />
        <div className="epb-header-inner">
          <div className="epb-brand">
            <ShipEmblem />
            <div>
              <h1 className="epb-title">{PROJECT_META.systemTitle}</h1>
              <div className="epb-subtitle">
                <span>{PROJECT_META.subtitle}</span>
                <span className="sep">｜</span>
                <span>主辦：{PROJECT_META.organizer}</span>
                <span className="sep">｜</span>
                <span>執行：{PROJECT_META.executor}</span>
              </div>
            </div>
          </div>
          <span className="civic-pill">
            <Waves size={14} />
            雲端多裝置即時同步版
          </span>
        </div>
      </header>

      <main className="home-main">
        <section className="home-hero-card">
          <div className="home-hero-left">
            <span className="hero-kicker">視覺化互動兵棋推演系統</span>
            <h2>大螢幕戰情室指揮 × 手機掃碼即時聯防</h2>
            <p className="hero-desc">
              專為 115 年大武崙漁港外海棄置油桶外洩情境打造。開場先於乾淨海域等待 6 大應變單位掃描 QR Code 報到就位，再由指揮官按下「開始演練」推進六大階段、注入突發狀況並即時驗收各單位應變決策。
            </p>

            <div className="home-feature-row">
              <div className="feature-chip">
                <Map size={15} color="#005BAC" />
                Esri 真實衛星航照＋藍白小漁船與雙船拉索圖層
              </div>
              <div className="feature-chip">
                <QrCode size={15} color="#005BAC" />
                掃碼權限隔離＋隨機選項評析＋暖暖貨櫃屋點檢
              </div>
              <div className="feature-chip">
                <Shield size={15} color="#005BAC" />
                推進防呆確認＋一鍵匯出檢討紀錄 CSV / TXT
              </div>
            </div>
          </div>

          <div className="home-launch-box">
            <h3>建立或進入 115 年推演房間</h3>
            <div className="form-group">
              <label htmlFor="home-room-code" className="form-label">
                房間代碼（Room ID）
              </label>
              <input
                id="home-room-code"
                type="text"
                className="text-input input-lg"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                placeholder="例：KL115"
              />
            </div>

            <div
              style={{
                background: '#F0F7FF',
                border: '1px solid #BFD9F2',
                borderRadius: 10,
                padding: 12,
                fontSize: 12.5,
                marginBottom: 14,
              }}
            >
              <div style={{ fontWeight: 800, color: '#005BAC', marginBottom: 4 }}>
                演練情境：{scenario.title}
              </div>
              <div style={{ color: '#475569', fontSize: 12 }}>{scenario.location}</div>
              <div style={{ color: '#64748B', fontSize: 11.5, marginTop: 2 }}>
                {scenario.coordinateText}
              </div>
            </div>

            <div className="launch-actions">
              <button
                type="button"
                className="btn-primary btn-lg btn-block"
                onClick={() => handleLaunch('commander')}
                disabled={busy}
              >
                <Monitor size={18} />
                進入指揮官大螢幕戰情室
                <ArrowRight size={16} />
              </button>

              <button
                type="button"
                className="btn-outline btn-lg btn-block"
                onClick={() => handleLaunch('participant')}
                disabled={busy}
              >
                <Smartphone size={18} />
                以參演單位手機介面進入
              </button>
            </div>

            <p className="launch-url-preview">
              指揮官網址：<code>?mode=commander&amp;room={sanitizeRoomCode(roomInput)}</code>
              <br />
              參演者網址：<code>?room={sanitizeRoomCode(roomInput)}</code>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
