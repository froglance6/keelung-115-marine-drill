import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Flame,
  MessageSquare,
  Play,
  QrCode,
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
  getCurrentScriptStep,
  getNextScriptStep,
  getStageSteps,
} from '../data/drillData';
import { useDrillRoom } from '../hooks/useDrillRoom';
import {
  clearInjects,
  dispatchScriptStep,
  resetRoom,
  returnToStandby,
  sendCustomFollowUp,
  triggerInject,
} from '../services/drillService';
import type { RoleId, ScriptStep } from '../types/drill';
import { buildChatFeed, getToneColors } from '../utils/chatFeed';
import { exportDrillCsv, exportDrillTxt } from '../utils/exportReport';
import { QrInviteModal } from './QrInviteModal';
import { ShipEmblem } from './ShipEmblem';
import { TacticalMap } from './TacticalMap';

interface CommanderViewProps {
  roomCode: string;
  onGoHome?: () => void;
}

interface PendingStepAdvance {
  targetStep: ScriptStep;
  customText?: string;
  missingUnits: string[];
}

const FIELD_ROLES = ROLES.filter((r) => r.id !== 'epa_cmd');

export function CommanderView({ roomCode }: CommanderViewProps) {
  const { room, participants, responses, events, loading, error, connected, syncMode, refresh } =
    useDrillRoom(roomCode);

  const [showQrModal, setShowQrModal] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'qa' | 'timeline' | 'lobby'>('qa');
  const [toast, setToast] = useState<string | null>(null);
  const [pendingAdvance, setPendingAdvance] = useState<PendingStepAdvance | null>(null);

  // Editable draft for the NEXT script step to dispatch
  const [nextDraftText, setNextDraftText] = useState('');

  // Ad-hoc Commander follow-up question state
  const [followUpRole, setFollowUpRole] = useState<RoleId>('epa_team');
  const [followUpText, setFollowUpText] = useState('');

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const scenario = SCENARIOS['115'];
  const currentStage = room?.current_stage ?? 0;
  const currentStepNum = room?.current_round ?? 1;
  const currentStageDef =
    currentStage === 0 ? STAGE_0_STANDBY : STAGES[currentStage - 1] || STAGES[0];
  const stageSteps = useMemo(
    () => (currentStage >= 1 ? getStageSteps(currentStage) : []),
    [currentStage]
  );
  const currentStep = useMemo(
    () => getCurrentScriptStep(currentStage, currentStepNum),
    [currentStage, currentStepNum]
  );
  const nextStep = useMemo(
    () => getNextScriptStep(currentStage, currentStepNum),
    [currentStage, currentStepNum]
  );

  // Sync editable draft whenever nextStep changes
  useEffect(() => {
    setNextDraftText(nextStep ? nextStep.commanderText : '');
  }, [nextStep?.id]);

  // Default ad-hoc follow-up target to the most recently asked field role
  useEffect(() => {
    if (currentStep && currentStep.targetRoles.length > 0) {
      const firstField = currentStep.targetRoles.find((r) => r !== 'epa_cmd');
      if (firstField) setFollowUpRole(firstField);
    }
  }, [currentStep?.id]);

  const activeInjectIds = useMemo(
    () => (Array.isArray(room?.active_injects) ? room!.active_injects.map((i) => i.id) : []),
    [room?.active_injects]
  );

  const chatFeed = useMemo(() => buildChatFeed(events, responses), [events, responses]);

  // Auto-scroll Q&A feed when new messages arrive
  useEffect(() => {
    if (activeTab === 'qa' && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [chatFeed.length, activeTab]);

  // Map stepId -> set of roles that have submitted a reply for that step
  const stepReplyMap = useMemo(() => {
    const map = new Map<string, Set<RoleId>>();
    for (const r of responses) {
      const sid = r.payload?.stepId || r.task_id;
      if (!sid) continue;
      if (!map.has(sid)) map.set(sid, new Set<RoleId>());
      map.get(sid)!.add(r.role_id);
    }
    return map;
  }, [responses]);

  // Roles still awaiting reply on the CURRENT step
  const missingOnCurrentStep = useMemo(() => {
    if (!currentStep || currentStep.targetRoles.length === 0) return [];
    const replied = stepReplyMap.get(currentStep.id) || new Set<RoleId>();
    return currentStep.targetRoles.filter((roleId) => !replied.has(roleId));
  }, [currentStep, stepReplyMap]);

  // Check if a field unit replied to the latest active inject
  const injectResolvedByUnit = useMemo(() => {
    if (!room || activeInjectIds.length === 0) return false;
    const latestRec = room.active_injects[room.active_injects.length - 1];
    if (!latestRec) return false;
    const triggeredMs = new Date(latestRec.triggeredAt).getTime();
    return responses.some(
      (r) =>
        r.payload?.isInjectResponse &&
        new Date(r.submitted_at).getTime() >= triggeredMs - 2000
    );
  }, [room, activeInjectIds, responses]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-card">
          <div className="spinner" />
          <h2>正在連線基隆市 115 年海污兵棋推演戰情室...</h2>
          <p>房間代碼：{roomCode}｜同步 Supabase 即時戰情與一問一答對話流</p>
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

  const executeDispatchStep = async (step: ScriptStep, customText?: string) => {
    setBusyAction(`step-${step.id}`);
    try {
      await dispatchScriptStep(room.room_code, step, customText);
      showToast(
        step.targetDisplayName
          ? `已發送【${step.messageTypeLabel} ${step.scriptTime}】→ ${step.targetDisplayName}`
          : `已發布【${step.messageTypeLabel} ${step.scriptTime}】`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleRequestDispatchStep = async (step: ScriptStep, customText?: string) => {
    // Foolproof guard: warn if current step expects a unit reply and they haven't replied yet
    if (
      currentStage >= 1 &&
      currentStep &&
      missingOnCurrentStep.length > 0 &&
      (step.stage > currentStep.stage || step.stepNum > currentStep.stepNum)
    ) {
      setPendingAdvance({
        targetStep: step,
        customText,
        missingUnits: missingOnCurrentStep.map((id) => ROLE_MAP[id]?.shortName || id),
      });
      return;
    }
    await executeDispatchStep(step, customText);
  };

  const handleJumpStage = async (targetStage: number) => {
    if (targetStage === 0) {
      setBusyAction('standby');
      try {
        await returnToStandby(room.room_code);
        showToast('已返回演練前報到待機畫面');
      } finally {
        setBusyAction(null);
      }
      return;
    }
    const firstStep = getCurrentScriptStep(targetStage, 1);
    if (!firstStep) return;
    await handleRequestDispatchStep(firstStep);
  };

  const handleSendFollowUp = async () => {
    const clean = followUpText.trim();
    if (!clean || currentStage === 0) return;
    setBusyAction('followup');
    try {
      await sendCustomFollowUp(room.room_code, currentStage, followUpRole, clean);
      setFollowUpText('');
      showToast(`已發送進一步提問 → ${ROLE_MAP[followUpRole].shortName}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleTriggerInject = async (injectId: string) => {
    if (room.current_stage === 0) {
      showToast('請先點擊「開始演練・發布 10:00 狀況」後再注入突發狀況');
      return;
    }
    setBusyAction(`inj-${injectId}`);
    try {
      await triggerInject(room, injectId);
      const card = INJECT_CARDS.find((c) => c.id === injectId);
      showToast(`已發布突發狀況提問：${card?.title || injectId}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleRandomInject = async () => {
    if (room.current_stage === 0) {
      showToast('請先點擊「開始演練・發布 10:00 狀況」後再抽卡觸發');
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
      showToast('已解除突發狀況警報，回歸原腳本一問一答節奏');
    } finally {
      setBusyAction(null);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('確定要重置房間回演練前待機狀態並清除所有一問一答紀錄嗎？')) return;
    setBusyAction('reset');
    try {
      await resetRoom(room.room_code);
      setFollowUpText('');
      showToast('已重置演練房間，返回演練前待機大廳');
    } finally {
      setBusyAction(null);
    }
  };

  const isCustomFollowUpActive = room.commander_note?.startsWith('CUSTOM::');
  const activeCustomFollowUpText = isCustomFollowUpActive
    ? room.commander_note.slice('CUSTOM::'.length)
    : '';

  return (
    <div className="warroom-shell">
      {/* Official Keelung EPB White Header */}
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

      {/* Foolproof Advance Confirmation Modal */}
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
              maxWidth: 460,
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
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                color: '#9A3412',
                fontSize: 15,
                fontWeight: 800,
              }}
            >
              <AlertTriangle size={18} color="#EA580C" />
              <span>尚未收到本題單位回覆，確認要繼續往下發送嗎？</span>
            </div>

            <div
              style={{
                background: '#FFF7ED',
                border: '1px solid #FED7AA',
                borderRadius: 10,
                padding: 10,
                color: '#9A3412',
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 4 }}>目前尚未回覆的被點名單位：</div>
              <div style={{ fontWeight: 900, fontSize: 14 }}>
                {pendingAdvance.missingUnits.join('、')}
              </div>
            </div>

            <div style={{ color: '#475569' }}>
              下一步將發送：
              <b>
                【{pendingAdvance.targetStep.messageTypeLabel} {pendingAdvance.targetStep.scriptTime}】
                {pendingAdvance.targetStep.targetDisplayName
                  ? `→ ${pendingAdvance.targetStep.targetDisplayName}`
                  : STAGES[pendingAdvance.targetStep.stage - 1]?.shortTitle}
              </b>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="btn-outline-sm"
                onClick={() => setPendingAdvance(null)}
              >
                返回等待回覆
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
                  const { targetStep, customText } = pendingAdvance;
                  setPendingAdvance(null);
                  await executeDispatchStep(targetStep, customText);
                }}
              >
                直接發送下一步
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main War Room Grid */}
      <main className="warroom-main">
        {/* Left Column: Brief + Map + Sequential Commander Q&A Master Console */}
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

          {/* Sequential Commander Q&A Console */}
          <div className="civic-card stage-control-card">
            <div className="card-header-row">
              <div className="card-title-group">
                <Clock size={18} color="#005BAC" />
                <div>
                  <h2 style={{ margin: 0 }}>
                    總指揮一問一答推播控制台（10:00–11:25）
                  </h2>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                    {currentStage === 0 ? (
                      <>
                        演練前待機中｜已掃碼報到：<b style={{ color: '#005BAC' }}>{participants.length} 人</b>
                        （全員就位後點擊右側「開始演練・發布 10:00 狀況」）
                      </>
                    ) : (
                      <>
                        目前進度：<b style={{ color: '#005BAC' }}>{currentStageDef.title}</b>
                        {currentStep && (
                          <>
                            {' '}
                            ｜ 節點 <b>{currentStep.stepNum} / {stageSteps.length}</b>（
                            {currentStep.scriptTime} {currentStep.messageTypeLabel}
                            {currentStep.targetDisplayName ? ` → ${currentStep.targetDisplayName}` : ''}）
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="stage-header-actions" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {currentStage > 0 && (
                  <button
                    type="button"
                    className="btn-outline-sm"
                    onClick={() => handleJumpStage(0)}
                    disabled={busyAction !== null}
                  >
                    回到待機
                  </button>
                )}

                {currentStage === 0 && nextStep ? (
                  <button
                    type="button"
                    className="btn-success-sm"
                    onClick={() => handleRequestDispatchStep(nextStep, nextDraftText)}
                    disabled={busyAction !== null}
                    style={{ padding: '8px 16px', fontSize: 13, fontWeight: 800 }}
                  >
                    <Play size={14} />
                    開始演練・發布 10:00 狀況
                  </button>
                ) : nextStep ? (
                  <button
                    type="button"
                    className="btn-primary-sm"
                    onClick={() => handleRequestDispatchStep(nextStep, nextDraftText)}
                    disabled={busyAction !== null}
                    style={{ padding: '8px 14px', fontSize: 13, fontWeight: 800 }}
                  >
                    <span>
                      發送下一步：{nextStep.scriptTime}{' '}
                      {nextStep.targetDisplayName
                        ? `問 ${nextStep.targetDisplayName.split('、')[0]}`
                        : nextStep.messageTypeLabel}
                    </span>
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      background: '#DCFCE7',
                      color: '#166534',
                      border: '1px solid #86EFAC',
                      borderRadius: 999,
                      padding: '6px 12px',
                      fontSize: 12.5,
                      fontWeight: 800,
                    }}
                  >
                    <CheckCircle2 size={14} />
                    本次兵棋推演已圓滿結束
                  </span>
                )}
              </div>
            </div>

            {/* 6-Stage Quick Stepper: 一 二 三 四 五 六 */}
            <div className="stage-stepper">
              {STAGES.map((st) => {
                const isCurrent = currentStage === st.stage;
                const isDone = currentStage > st.stage || room.status === 'resolved';
                return (
                  <button
                    key={st.stage}
                    type="button"
                    className={`stage-step-btn ${isCurrent ? 'current' : ''} ${isDone ? 'done' : ''}`}
                    onClick={() => handleJumpStage(st.stage)}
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

            {/* Per-Stage Sequential Q&A Step Chips */}
            {currentStage >= 1 && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 6,
                  padding: '8px 10px',
                  background: '#F8FAFC',
                  border: '1px solid #DCE6F2',
                  borderRadius: 10,
                }}
              >
                {stageSteps.map((st) => {
                  const isActive = currentStep?.id === st.id;
                  const repliedSet = stepReplyMap.get(st.id) || new Set<RoleId>();
                  const allReplied =
                    st.targetRoles.length > 0 &&
                    st.targetRoles.every((r) => repliedSet.has(r));
                  const isPassed = currentStep ? st.stepNum < currentStep.stepNum : false;

                  let chipBg = '#FFFFFF';
                  let chipBorder = '#CBD5E1';
                  let chipColor = '#334155';
                  if (isActive) {
                    chipBg = '#005BAC';
                    chipBorder = '#005BAC';
                    chipColor = '#FFFFFF';
                  } else if (allReplied || isPassed) {
                    chipBg = '#F0FDF4';
                    chipBorder = '#86EFAC';
                    chipColor = '#166534';
                  }

                  const shortLabel =
                    st.kind === 'broadcast'
                      ? `${st.scriptTime} 情境發布`
                      : st.kind === 'confirm'
                      ? `${st.scriptTime} ${st.messageTypeLabel}`
                      : st.kind === 'multi_confirm'
                      ? `${st.scriptTime} ${st.messageTypeLabel}`
                      : `${st.scriptTime} 問：${st.targetDisplayName}`;

                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleRequestDispatchStep(st)}
                      disabled={busyAction !== null}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '5px 10px',
                        borderRadius: 999,
                        border: `1.5px solid ${chipBorder}`,
                        background: chipBg,
                        color: chipColor,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <span>{shortLabel}</span>
                      {allReplied && (
                        <CheckCircle2
                          size={13}
                          color={isActive ? '#BBF7D0' : '#16A34A'}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Current Active Turn Status Banner */}
            {currentStage >= 1 && currentStep && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: `1.5px solid ${
                    isCustomFollowUpActive
                      ? '#FDBA74'
                      : missingOnCurrentStep.length > 0
                      ? '#FCD34D'
                      : '#86EFAC'
                  }`,
                  background: isCustomFollowUpActive
                    ? '#FFF7ED'
                    : missingOnCurrentStep.length > 0
                    ? '#FFFBEB'
                    : '#F0FDF4',
                  fontSize: 12.5,
                  lineHeight: 1.55,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginBottom: 4,
                  }}
                >
                  <strong style={{ color: '#0F2942' }}>
                    {isCustomFollowUpActive
                      ? `目前進度：總指揮臨時進一步提問 → ${room.pushed_roles.map((r) => ROLE_MAP[r]?.shortName).join('、')}`
                      : `目前畫面推播：【${currentStep.messageTypeLabel} ${currentStep.scriptTime}】${
                          currentStep.targetDisplayName ? `→ ${currentStep.targetDisplayName}` : ''
                        }`}
                  </strong>
                  {currentStep.targetRoles.length > 0 && !isCustomFollowUpActive && (
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 800,
                        background: missingOnCurrentStep.length > 0 ? '#FEF3C7' : '#DCFCE7',
                        color: missingOnCurrentStep.length > 0 ? '#B45309' : '#166534',
                      }}
                    >
                      {missingOnCurrentStep.length > 0
                        ? `等待回覆：${missingOnCurrentStep.map((id) => ROLE_MAP[id]?.shortName).join('、')}`
                        : '✓ 被點名單位已完成回覆，可發送下一步'}
                    </span>
                  )}
                </div>
                <div style={{ color: '#1E293B' }}>
                  {isCustomFollowUpActive
                    ? activeCustomFollowUpText
                    : room.commander_note?.startsWith('STEP::')
                    ? room.commander_note.slice('STEP::'.length)
                    : currentStep.commanderText}
                </div>
              </div>
            )}

            {/* Next Step Editable Dispatch Preview */}
            {nextStep && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#F0F7FF',
                  border: '1px solid #BFDBFE',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#005BAC' }}>
                    下一則預定發送（可現場微調文字）：【{nextStep.messageTypeLabel} {nextStep.scriptTime}】
                    {nextStep.targetDisplayName ? `→ ${nextStep.targetDisplayName}` : ''}
                  </span>
                  {nextDraftText !== nextStep.commanderText && (
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => setNextDraftText(nextStep.commanderText)}
                    >
                      還原腳本原文
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={nextDraftText}
                  onChange={(e) => setNextDraftText(e.target.value)}
                  style={{
                    width: '100%',
                    borderRadius: 8,
                    border: '1px solid #93C5FD',
                    padding: '8px 10px',
                    fontSize: 12.5,
                    fontFamily: 'inherit',
                    lineHeight: 1.5,
                    resize: 'vertical',
                    background: '#FFFFFF',
                    color: '#1E293B',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            )}

            {/* Ad-hoc Commander Follow-up Question Bar */}
            {currentStage >= 1 && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#FFF7ED',
                  border: '1px solid #FED7AA',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 800, color: '#9A3412' }}>
                  總指揮臨時進一步提問（聽完單位匯報後，可隨時指定單位追問）
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    value={followUpRole}
                    onChange={(e) => setFollowUpRole(e.target.value as RoleId)}
                    style={{
                      padding: '7px 10px',
                      borderRadius: 8,
                      border: '1px solid #FDBA74',
                      background: '#FFFFFF',
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: '#0F2942',
                    }}
                  >
                    {FIELD_ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        問：{r.shortName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    className="text-input"
                    value={followUpText}
                    onChange={(e) => setFollowUpText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendFollowUp();
                    }}
                    placeholder="輸入進一步提問內容，例如：請補充現場風向與油膜擴散寬度..."
                    style={{ flex: 1, minWidth: 200 }}
                  />
                  <button
                    type="button"
                    className="btn-primary-sm"
                    onClick={handleSendFollowUp}
                    disabled={!followUpText.trim() || busyAction === 'followup'}
                    style={{ background: '#EA580C', borderColor: '#EA580C' }}
                  >
                    <Send size={13} />
                    發送進一步提問
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Live Commander <-> Units Q&A Dialogue Table/Stream + Injects */}
        <aside className="warroom-right">
          {/* Primary Right Card: Live Q&A Dialogue Stream (LINE Script Style!) */}
          <div className="civic-card feed-card" style={{ minHeight: 460 }}>
            <div className="feed-tabs">
              <button
                type="button"
                className={`feed-tab ${activeTab === 'qa' ? 'active' : ''}`}
                onClick={() => setActiveTab('qa')}
              >
                <MessageSquare size={13} />
                即時問答對話 ({chatFeed.length})
              </button>
              <button
                type="button"
                className={`feed-tab ${activeTab === 'timeline' ? 'active' : ''}`}
                onClick={() => setActiveTab('timeline')}
              >
                完整日誌 ({events.length})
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

            <div className="feed-body" style={{ maxHeight: 540 }}>
              {activeTab === 'qa' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {chatFeed.length === 0 ? (
                    <div className="empty-feed">
                      演練尚未開始。請讓各單位掃描「邀請 QR Code」報到後，點擊左下角「開始演練・發布 10:00 狀況」，此處將即時呈現「總指揮 ⇄ 各單位」一問一答對話紀錄！
                    </div>
                  ) : (
                    chatFeed.map((item) => {
                      const colors = getToneColors(item.tone);
                      const timeStr = new Date(item.timestamp).toLocaleTimeString('zh-TW', {
                        hour12: false,
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      });
                      return (
                        <div
                          key={item.id}
                          style={{
                            background: colors.bg,
                            border: `1.5px solid ${colors.border}`,
                            borderRadius: 10,
                            padding: '9px 11px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 5,
                            fontSize: 12.5,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 6,
                              flexWrap: 'wrap',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  background: colors.badgeBg,
                                  color: colors.badgeText,
                                  fontSize: 11,
                                  fontWeight: 800,
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                }}
                              >
                                {item.typeLabel}
                              </span>
                              <strong style={{ color: '#0F2942', fontSize: 12.5 }}>
                                {item.speakerName}
                              </strong>
                              {item.targetName && (
                                <span style={{ color: '#92400E', fontWeight: 700, fontSize: 12 }}>
                                  → {item.targetName}
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: 11, color: '#64748B', fontFamily: 'monospace' }}>
                              {item.scriptTime ? `腳本 ${item.scriptTime}｜` : ''}
                              {timeStr}
                            </span>
                          </div>

                          <div style={{ color: '#1E293B', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                            {item.content}
                          </div>

                          {item.remarks.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                              {item.remarks.map((rmk, idx) => (
                                <div
                                  key={idx}
                                  style={{
                                    fontSize: 11.5,
                                    color: '#0369A1',
                                    background: 'rgba(255,255,255,0.75)',
                                    border: '1px solid #BAE6FD',
                                    borderRadius: 6,
                                    padding: '3px 7px',
                                  }}
                                >
                                  {rmk}
                                </div>
                              ))}
                            </div>
                          )}

                          {item.warning && (
                            <div className="resp-warning-box" style={{ marginTop: 2 }}>
                              <ShieldAlert size={14} />
                              <span>{item.warning}</span>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>
              )}

              {activeTab === 'timeline' && (
                <div className="timeline-list">
                  {events.map((ev) => (
                    <div key={ev.id} className={`timeline-item type-${ev.event_type}`}>
                      <div className="timeline-meta">
                        <span className="timeline-time">
                          {new Date(ev.created_at).toLocaleTimeString('zh-TW', {
                            hour12: false,
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </span>
                        <span className="timeline-stage">
                          {ev.stage === 0
                            ? '待機'
                            : `階段${CN_STAGE_NUMS[Math.max(0, Math.min(5, ev.stage - 1))]}`}
                        </span>
                        <span className="timeline-actor">{ev.actor_name}</span>
                      </div>
                      <div className="timeline-title">{ev.title}</div>
                      {ev.detail && <div className="timeline-detail">{ev.detail}</div>}
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'lobby' && (
                <div className="lobby-list">
                  <div className="lobby-summary">
                    {ROLES.map((r) => {
                      const count = participants.filter((p) => p.role_id === r.id).length;
                      return (
                        <div key={r.id} className="lobby-role-box">
                          <span className="role-dot" style={{ background: r.badgeColor }} />
                          <span className="lobby-role-name">{r.shortName}</span>
                          <strong className={count > 0 ? 'has-count' : ''}>{count} 人</strong>
                        </div>
                      );
                    })}
                  </div>
                  {participants.length === 0 ? (
                    <div className="empty-feed">
                      目前尚無人報到，請點擊右上角「邀請 QR Code」供各單位掃碼進入。
                    </div>
                  ) : (
                    participants.map((p) => {
                      const role = ROLE_MAP[p.role_id];
                      return (
                        <div key={p.id} className="participant-row">
                          <span
                            className="role-pill"
                            style={{ background: role.accentBg, color: role.badgeColor }}
                          >
                            {role.shortName}
                          </span>
                          <strong>{p.participant_name}</strong>
                          <span className="resp-time">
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

          {/* Secondary Right Card: Injects */}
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
                  隨機抽卡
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
                        {isActive ? '警報中' : '注入提問'}
                      </button>
                    </div>
                    <p className="inject-desc">{card.description115}</p>
                  </div>
                );
              })}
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
