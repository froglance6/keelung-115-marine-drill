import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Flame,
  Play,
  QrCode,
  Radio,
  RotateCcw,
  Send,
  ShieldAlert,
  Shuffle,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  CN_STAGE_NUMS,
  INJECT_CARDS,
  PROJECT_META,
  ROLE_MAP,
  ROLES,
  SCENARIOS,
  STAGE_0_STANDBY,
  STAGES,
} from '../data/drillData';
import { useDrillRoom } from '../hooks/useDrillRoom';
import {
  clearInjects,
  pushQuestionToRoles,
  resetRoom,
  resolveDrill,
  setStageAndRound,
  triggerInject,
} from '../services/drillService';
import type { RoleId } from '../types/drill';
import { exportDrillCsv, exportDrillTxt } from '../utils/exportReport';
import { QrInviteModal } from './QrInviteModal';
import { ShipEmblem } from './ShipEmblem';
import { TacticalMap } from './TacticalMap';

interface CommanderViewProps {
  roomCode: string;
  onGoHome?: () => void;
}

interface PendingAdvanceState {
  targetStage: number;
  missing: string[];
  warnings: string[];
}

export function CommanderView({ roomCode }: CommanderViewProps) {
  const { room, participants, responses, events, loading, error, connected, syncMode, refresh } =
    useDrillRoom(roomCode);

  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedTargets, setSelectedTargets] = useState<RoleId[]>(ROLES.map((r) => r.id));
  const [commanderNote, setCommanderNote] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'responses' | 'timeline' | 'lobby'>('responses');
  const [toast, setToast] = useState<string | null>(null);
  const [pendingAdvance, setPendingAdvance] = useState<PendingAdvanceState | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const scenario = SCENARIOS['115'];
  const currentStage = room?.current_stage ?? 0;
  const currentStageDef = currentStage === 0 ? STAGE_0_STANDBY : STAGES[currentStage - 1] || STAGES[0];
  const activeInjectIds = useMemo(
    () => (Array.isArray(room?.active_injects) ? room!.active_injects.map((i) => i.id) : []),
    [room?.active_injects]
  );

  // Latest response per role in current stage & round
  const currentStageResponses = useMemo(() => {
    if (!room || room.current_stage === 0) return [];
    return responses.filter(
      (r) => r.stage === room.current_stage && r.round_num === room.current_round
    );
  }, [responses, room]);

  const respondedRoleSet = useMemo(
    () => new Set(currentStageResponses.map((r) => r.role_id)),
    [currentStageResponses]
  );

  // Check if any field unit submitted a correct response after latest inject triggered
  const injectResolvedByUnit = useMemo(() => {
    if (!room || activeInjectIds.length === 0) return false;
    const latestRec = room.active_injects[room.active_injects.length - 1];
    if (!latestRec) return false;
    const triggeredMs = new Date(latestRec.triggeredAt).getTime();
    return responses.some(
      (r) =>
        r.payload?.isInjectResponse &&
        !r.warning_message &&
        new Date(r.submitted_at).getTime() >= triggeredMs - 2000
    );
  }, [room, activeInjectIds, responses]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-card">
          <div className="spinner" />
          <h2>正在連線基隆市 115 年海污兵棋推演戰情室...</h2>
          <p>房間代碼：{roomCode}｜同步 Supabase 即時戰情與衛星圖資</p>
        </div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="loading-screen">
        <div className="loading-card error">
          <AlertTriangle size={36} color="#DC2626" />
          <h2>連線失敗</h2>
          <p>{error || '無法載入推演房間資料'}</p>
          <button type="button" className="btn-primary" onClick={refresh}>
            重新連線
          </button>
        </div>
      </div>
    );
  }

  const executeStageChange = async (targetStage: number) => {
    setBusyAction(`stage-${targetStage}`);
    try {
      const wasLobby = room.current_stage === 0;
      const defaultTargets =
        targetStage >= 1 ? STAGES[targetStage - 1].defaultTargetRoles115 : ROLES.map((r) => r.id);
      setSelectedTargets(defaultTargets);
      await setStageAndRound(room.room_code, targetStage, 1, defaultTargets, wasLobby);
      showToast(
        targetStage === 0
          ? '已返回演練前報到待機畫面'
          : wasLobby
          ? `演練正式開始！進入 ${STAGES[targetStage - 1].title}`
          : `已推進至 ${STAGES[targetStage - 1].title}`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleRequestStageChange = async (targetStage: number) => {
    // Only apply foolproof missing/error check when moving forward from active stage >= 1
    if (room.current_stage >= 1 && targetStage > room.current_stage) {
      const missing: string[] = [];
      const warnings: string[] = [];
      ROLES.filter((r) => r.id !== 'epa_cmd').forEach((r) => {
        const latest = currentStageResponses.find((resp) => resp.role_id === r.id);
        if (!latest) {
          missing.push(r.shortName);
        } else if (latest.warning_message) {
          warnings.push(`${r.shortName}：${latest.warning_message}`);
        }
      });
      if (missing.length > 0 || warnings.length > 0) {
        setPendingAdvance({ targetStage, missing, warnings });
        return;
      }
    }
    await executeStageChange(targetStage);
  };

  const handlePushRound = async (nextRound: number) => {
    if (room.current_stage === 0) return;
    setBusyAction('push-round');
    try {
      const targets = selectedTargets.length > 0 ? selectedTargets : ROLES.map((r) => r.id);
      await pushQuestionToRoles(room.room_code, room.current_stage, nextRound, targets, commanderNote);
      showToast(`已推播階段${CN_STAGE_NUMS[room.current_stage - 1]} 第 ${nextRound} 回合任務卡！`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleTriggerInject = async (injectId: string) => {
    if (room.current_stage === 0) {
      showToast('請先點擊「開始演練」進入階段一後再注入突發狀況');
      return;
    }
    setBusyAction(`inj-${injectId}`);
    try {
      await triggerInject(room, injectId);
      const card = INJECT_CARDS.find((c) => c.id === injectId);
      showToast(`已注入突發狀況：${card?.title || injectId}（手機端已切換應變分支）`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleRandomInject = async () => {
    if (room.current_stage === 0) {
      showToast('請先點擊「開始演練」進入階段一後再抽卡觸發');
      return;
    }
    const available = INJECT_CARDS.filter((c) => !activeInjectIds.includes(c.id));
    const pool = available.length > 0 ? available : INJECT_CARDS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    await handleTriggerInject(pick.id);
  };

  const handleClearInjects = async () => {
    setBusyAction('clear-inj');
    try {
      await clearInjects(room);
      showToast('已解除突發狀況警報，手機端恢復標準任務卡');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResolve = async () => {
    setBusyAction('resolve');
    try {
      await resolveDrill(room);
      showToast('已正式宣布海洋油污染狀況解除！');
    } finally {
      setBusyAction(null);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('確定要重置房間回演練前待機狀態並清除現有回報與時間軸紀錄嗎？')) return;
    setBusyAction('reset');
    try {
      await resetRoom(room.room_code);
      setCommanderNote('');
      showToast('已重置演練房間，返回演練前待機大廳');
    } finally {
      setBusyAction(null);
    }
  };

  const toggleTargetRole = (roleId: RoleId) => {
    setSelectedTargets((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]
    );
  };

  return (
    <div className="warroom-shell">
      {/* Official Keelung EPB White Header — Starts directly from 基隆市 115 年海洋污染... */}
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

          <div className="epb-header-actions">
            <span className={`sync-pill ${connected ? 'online' : 'offline'}`}>
              {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
              {syncMode === 'local' ? '雙屏即時連動' : connected ? '雲端即時同步中' : '重新連線中'}
            </span>

            <span className="room-code-pill">房間 {room.room_code}</span>

            <button type="button" className="btn-primary-sm" onClick={() => setShowQrModal(true)}>
              <QrCode size={15} />
              邀請 QR Code
              <span className="count-bubble">{participants.length}</span>
            </button>

            <button
              type="button"
              className="btn-outline-sm"
              onClick={() => exportDrillCsv(room, participants, responses, events)}
            >
              <Download size={14} />
              匯出 CSV
            </button>

            <button
              type="button"
              className="btn-outline-sm"
              onClick={() => exportDrillTxt(room, participants, responses, events)}
            >
              <FileText size={14} />
              匯出 TXT
            </button>

            <button
              type="button"
              className="btn-ghost-sm"
              onClick={handleReset}
              disabled={busyAction === 'reset'}
              title="重置演練房間"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="toast-banner" role="status">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* Foolproof Stage-Advance Confirmation Modal */}
      {pendingAdvance && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setPendingAdvance(null)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 16,
              maxWidth: 480,
              width: '100%',
              padding: 20,
              border: '2px solid #EA580C',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              fontSize: 13,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#9A3412', fontSize: 15, fontWeight: 800 }}>
              <AlertTriangle size={18} color="#EA580C" />
              <span>推進階段前防呆確認（目標：階段{CN_STAGE_NUMS[pendingAdvance.targetStage - 1]}）</span>
            </div>

            {pendingAdvance.missing.length > 0 && (
              <div style={{ background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: 10, padding: 10, color: '#9A3412' }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  以下 {pendingAdvance.missing.length} 個應變單位尚未完成本階段回報：
                </div>
                <div style={{ fontWeight: 800 }}>{pendingAdvance.missing.join('、')}</div>
              </div>
            )}

            {pendingAdvance.warnings.length > 0 && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 10, padding: 10, color: '#991B1B' }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  本階段尚有 {pendingAdvance.warnings.length} 筆回報異常／決策偏誤警告：
                </div>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {pendingAdvance.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div style={{ color: '#475569' }}>
              是否仍要直接推進至「<b>{STAGES[pendingAdvance.targetStage - 1].title}</b>」？
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="btn-outline-sm"
                onClick={() => setPendingAdvance(null)}
              >
                返回等待各單位修正
              </button>
              <button
                type="button"
                style={{
                  background: '#EA580C',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 14px',
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
                onClick={async () => {
                  const target = pendingAdvance.targetStage;
                  setPendingAdvance(null);
                  await executeStageChange(target);
                }}
              >
                確認強制推進下一階段
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main War Room Grid */}
      <main className="warroom-main">
        {/* Left Column: Brief + Map + Stage Master Control */}
        <section className="warroom-left">
          <div className="scenario-brief-strip">
            <div className="brief-item">
              <span className="brief-label">災害起因</span>
              <span className="brief-text">{scenario.cause}</span>
            </div>
            <div className="brief-item">
              <span className="brief-label">啟動門檻</span>
              <span className="brief-text">{scenario.threshold}</span>
            </div>
            <div className="brief-item">
              <span className="brief-label">海氣象研判</span>
              <span className="brief-text">{scenario.weatherBrief}</span>
            </div>
          </div>

          <TacticalMap
            room={room}
            participantCount={participants.length}
            injectResolvedByUnit={injectResolvedByUnit}
            onClearInjects={handleClearInjects}
          />

          {/* 6-Stage Master Control Card */}
          <div className="civic-card stage-control-card">
            <div className="card-header-row">
              <div className="card-title-group">
                <Clock size={18} color="#005BAC" />
                <div>
                  <h2 style={{ margin: 0 }}>基隆市環保局指揮官總控｜階段推進（10:00–11:25）</h2>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                    {room.current_stage === 0 ? (
                      <>
                        演練前報到待機中｜目前大廳已報到：<b style={{ color: '#005BAC' }}>{participants.length} 人</b>（全員掃碼就位後點擊右側開始演練）
                      </>
                    ) : (
                      <>
                        本階段已確認回覆：<b style={{ color: '#005BAC' }}>{respondedRoleSet.size} / {ROLES.length} 單位</b>（未回報或有錯誤時推進將跳出防呆警告）
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="stage-header-actions" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {room.current_stage > 0 && (
                  <button
                    type="button"
                    className="btn-outline-sm"
                    onClick={() => handleRequestStageChange(0)}
                    disabled={busyAction !== null}
                  >
                    回到待機
                  </button>
                )}

                {room.current_stage === 0 ? (
                  <button
                    type="button"
                    className="btn-success-sm"
                    onClick={() => handleRequestStageChange(1)}
                    disabled={busyAction !== null}
                    style={{ padding: '8px 16px', fontSize: 13, fontWeight: 800 }}
                  >
                    <Play size={14} />
                    開始演練
                  </button>
                ) : room.current_stage < 6 ? (
                  <button
                    type="button"
                    className="btn-primary-sm"
                    onClick={() => handleRequestStageChange(room.current_stage + 1)}
                    disabled={busyAction !== null}
                  >
                    確認無誤・推進下一階段 →
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-success-sm"
                    onClick={handleResolve}
                    disabled={busyAction !== null || room.status === 'resolved'}
                  >
                    <CheckCircle2 size={14} />
                    {room.status === 'resolved' ? '已宣布狀況解除' : '正式宣布狀況解除'}
                  </button>
                )}
              </div>
            </div>

            {/* Clean Chinese Numeral Stepper: 一 二 三 四 五 六 */}
            <div className="stage-stepper">
              {STAGES.map((st) => {
                const isCurrent = room.current_stage === st.stage;
                const isDone = room.current_stage > st.stage || room.status === 'resolved';
                return (
                  <button
                    key={st.stage}
                    type="button"
                    className={`stage-step-btn ${isCurrent ? 'current' : ''} ${isDone ? 'done' : ''}`}
                    onClick={() => handleRequestStageChange(st.stage)}
                    disabled={busyAction !== null}
                  >
                    <div className="stage-step-top">
                      <span className="stage-num" style={{ fontSize: 13, fontWeight: 900 }}>
                        {CN_STAGE_NUMS[st.stage - 1]}
                      </span>
                      <span className="stage-time">{st.timeRange.split('–')[0]}</span>
                    </div>
                    <div className="stage-short">{st.shortTitle}</div>
                  </button>
                );
              })}
            </div>

            <div className="stage-broadcast-box">
              <div className="broadcast-meta">
                <strong>
                  {currentStageDef.title}（{currentStageDef.timeRange}）
                </strong>
                {room.current_stage === 0 ? (
                  <span
                    className="round-pill"
                    style={{ background: '#F0FDF4', color: '#166534', borderColor: '#BBF7D0' }}
                  >
                    掃碼報到中
                  </span>
                ) : (
                  <span className="round-pill">第 {room.current_round} 回合推播</span>
                )}
              </div>
              <p className="broadcast-text">{currentStageDef.broadcast115}</p>
              <p className="confirm-text">{currentStageDef.confirm115}</p>
            </div>

            {/* Multi-round Targeted Push Bar */}
            {room.current_stage >= 1 && (
              <div className="push-control-box">
                <div className="push-row-header">
                  <span className="push-label">
                    <Radio size={15} color="#005BAC" />
                    指定推播對象（6 大聯防單位）：
                  </span>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setSelectedTargets(ROLES.map((r) => r.id))}
                  >
                    全選 6 單位
                  </button>
                </div>

                <div className="target-role-chips">
                  {ROLES.map((role) => {
                    const selected = selectedTargets.includes(role.id);
                    const answered = respondedRoleSet.has(role.id);
                    return (
                      <button
                        key={role.id}
                        type="button"
                        className={`target-chip ${selected ? 'selected' : ''}`}
                        onClick={() => toggleTargetRole(role.id)}
                      >
                        <span className="role-dot" style={{ background: role.badgeColor }} />
                        <span>{role.shortName}</span>
                        {answered && <CheckCircle2 size={13} color="#16A34A" />}
                      </button>
                    );
                  })}
                </div>

                <div className="push-action-bar">
                  <input
                    type="text"
                    className="text-input"
                    value={commanderNote}
                    onChange={(e) => setCommanderNote(e.target.value)}
                    placeholder="選填：指揮官廣播補充指令（將同步顯示於各單位手機端）"
                  />
                  <button
                    type="button"
                    className="btn-outline-sm"
                    onClick={() => handlePushRound(room.current_round)}
                    disabled={busyAction === 'push-round'}
                  >
                    <Send size={14} />
                    推播本回合
                  </button>
                  <button
                    type="button"
                    className="btn-primary-sm"
                    onClick={() => handlePushRound(Math.min(5, room.current_round + 1))}
                    disabled={busyAction === 'push-round' || room.current_round >= 5}
                  >
                    <Send size={14} />
                    {room.current_stage === 3 && room.current_round === 1
                      ? '推播 10:29 任務確認'
                      : room.current_stage === 6 && room.current_round === 1
                      ? '推播 11:23 歸建確認'
                      : `推播第 ${Math.min(5, room.current_round + 1)} 回合追問`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Injects + Live Feed */}
        <aside className="warroom-right">
          <div className="civic-card inject-card">
            <div className="card-header-row">
              <div className="card-title-group">
                <Flame size={18} color="#DC2626" />
                <h2>突發狀況注入（Injects）</h2>
              </div>
              <div className="inject-header-btns">
                <button
                  type="button"
                  className="btn-danger-sm"
                  onClick={handleRandomInject}
                  disabled={busyAction !== null}
                >
                  <Shuffle size={14} />
                  隨機抽卡觸發
                </button>
                {activeInjectIds.length > 0 && (
                  <button
                    type="button"
                    className="btn-outline-sm"
                    onClick={handleClearInjects}
                    disabled={busyAction !== null}
                  >
                    解除警報
                  </button>
                )}
              </div>
            </div>

            <div className="inject-list">
              {INJECT_CARDS.map((card) => {
                const isActive = activeInjectIds.includes(card.id);
                return (
                  <div key={card.id} className={`inject-item ${isActive ? 'active' : ''}`}>
                    <div className="inject-item-top">
                      <div className="inject-title-wrap">
                        <span className={`inject-code ${card.severity}`}>{card.code}</span>
                        <strong>{card.title}</strong>
                      </div>
                      <button
                        type="button"
                        className={isActive ? 'btn-danger-xs active' : 'btn-danger-outline-xs'}
                        onClick={() => handleTriggerInject(card.id)}
                        disabled={busyAction !== null}
                      >
                        {isActive ? '警報作用中' : '注入狀況'}
                      </button>
                    </div>
                    <p className="inject-desc">{card.description115}</p>
                    <div className="inject-meta">
                      <span>擴散 ×{card.spreadMultiplier}</span>
                      <span>・</span>
                      <span>觸岸預估 {card.etaMinutes} 分鐘</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="civic-card feed-card">
            <div className="feed-tabs">
              <button
                type="button"
                className={`feed-tab ${activeTab === 'responses' ? 'active' : ''}`}
                onClick={() => setActiveTab('responses')}
              >
                各單位回報 ({responses.length})
              </button>
              <button
                type="button"
                className={`feed-tab ${activeTab === 'timeline' ? 'active' : ''}`}
                onClick={() => setActiveTab('timeline')}
              >
                完整時間軸 ({events.length})
              </button>
              <button
                type="button"
                className={`feed-tab ${activeTab === 'lobby' ? 'active' : ''}`}
                onClick={() => setActiveTab('lobby')}
              >
                <Users size={13} />
                報到 ({participants.length})
              </button>
            </div>

            <div className="feed-body">
              {activeTab === 'responses' && (
                <div className="response-feed-list">
                  {responses.length === 0 ? (
                    <div className="empty-feed">
                      尚無單位回報。請開啟「邀請 QR Code」讓各單位掃碼進入，點擊「開始演練」後即可即時顯示各單位決策！
                    </div>
                  ) : (
                    responses.map((res) => {
                      const role = ROLE_MAP[res.role_id];
                      return (
                        <div
                          key={res.id}
                          className={`response-item ${res.warning_message ? 'has-warning' : ''}`}
                        >
                          <div className="response-item-head">
                            <span
                              className="role-pill"
                              style={{ background: role.accentBg, color: role.badgeColor }}
                            >
                              {role.shortName}
                            </span>
                            <strong className="resp-name">{res.participant_name}</strong>
                            <span className="resp-stage-tag">
                              第{CN_STAGE_NUMS[Math.max(0, Math.min(5, res.stage - 1))]}階段・第
                              {res.round_num}回合
                            </span>
                            <span className="resp-time">
                              {new Date(res.submitted_at).toLocaleTimeString('zh-TW', {
                                hour12: false,
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })}
                            </span>
                          </div>
                          <div className="resp-task-title">{res.task_title}</div>

                          {res.payload.platformReported && (
                            <div className="resp-platform-badge">
                              🌐 已模擬上傳海保署「海洋環境管理平台」通報單（
                              {res.payload.platformCaseName || scenario.platformCase}）
                            </div>
                          )}

                          {res.warning_message && (
                            <div className="resp-warning-box">
                              <ShieldAlert size={15} />
                              <span>{res.warning_message}</span>
                            </div>
                          )}

                          {res.payload.selectedOptionLabels &&
                            res.payload.selectedOptionLabels.length > 0 && (
                              <div className="resp-choices">
                                {res.payload.selectedOptionLabels.map((lbl, idx) => (
                                  <div key={idx} className="resp-choice-line">
                                    • {lbl}
                                  </div>
                                ))}
                              </div>
                            )}

                          {res.payload.checkedInventoryIds && (
                            <div className="resp-inv-summary">
                              暖暖貨櫃屋點檢：已勾選 {res.payload.checkedInventoryIds.length} / 9 項
                            </div>
                          )}

                          {res.payload.fields && Object.keys(res.payload.fields).length > 0 && (
                            <div className="resp-fields">
                              {Object.entries(res.payload.fields)
                                .filter(([, val]) => val && val.trim())
                                .map(([k, val]) => (
                                  <span key={k} className="resp-field-chip">
                                    {val}
                                  </span>
                                ))}
                            </div>
                          )}

                          {res.payload.photoUploaded && (
                            <div className="resp-photo-tag">
                              📷 已上傳現場回報照片（{res.payload.photoCaption || '模擬現場照'}）
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {activeTab === 'timeline' && (
                <div className="timeline-list">
                  {events.map((ev) => (
                    <div key={ev.id} className={`timeline-item type-${ev.event_type}`}>
                      <div className="timeline-time">
                        {new Date(ev.created_at).toLocaleTimeString('zh-TW', {
                          hour12: false,
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </div>
                      <div className="timeline-content">
                        <div className="timeline-title">
                          <span className="timeline-stage">
                            {ev.stage === 0 ? '待機' : `階段${CN_STAGE_NUMS[Math.min(5, ev.stage - 1)]}`}
                          </span>
                          {ev.title}
                        </div>
                        {ev.detail && <div className="timeline-detail">{ev.detail}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'lobby' && (
                <div className="lobby-feed-list">
                  {participants.length === 0 ? (
                    <div className="empty-feed">
                      尚無人員掃碼報到。請點選右上角「邀請 QR Code」投影供各單位掃碼進入。
                    </div>
                  ) : (
                    participants.map((p) => {
                      const role = ROLE_MAP[p.role_id];
                      return (
                        <div key={p.id} className="lobby-person">
                          <span
                            className="person-role-badge"
                            style={{ background: role.accentBg, color: role.badgeColor }}
                          >
                            {role.shortName}
                          </span>
                          <span className="person-name">{p.participant_name}</span>
                          <span className="person-time">
                            {new Date(p.joined_at).toLocaleTimeString('zh-TW', {
                              hour12: false,
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>
      </main>

      {showQrModal && (
        <QrInviteModal
          roomCode={room.room_code}
          scenarioId="115"
          participants={participants}
          onClose={() => setShowQrModal(false)}
        />
      )}
    </div>
  );
}
