import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Globe,
  Lock,
  MessageSquare,
  Play,
  Send,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  CN_STAGE_NUMS,
  INJECT_CARDS,
  NUANNUAN_INVENTORY,
  PROJECT_META,
  ROLE_MAP,
  ROLES,
  SCENARIOS,
  STAGE_0_STANDBY,
  STAGES,
  getCurrentScriptStep,
  getNextScriptStep,
} from '../data/drillData';
import { useDrillRoom } from '../hooks/useDrillRoom';
import {
  dispatchScriptStep,
  joinRoomAsParticipant,
  submitUnitResponse,
} from '../services/drillService';
import type { RoleId } from '../types/drill';
import { buildChatFeed, getToneColors } from '../utils/chatFeed';
import { ShipEmblem } from './ShipEmblem';

interface ParticipantViewProps {
  roomCode: string;
}

interface StoredIdentity {
  participantId: string;
  roleId: RoleId;
  name: string;
}

const STORAGE_KEY_PREFIX = 'kl_drill_115_identity_';
const CONTAINERS = ['1 號櫃', '2 號櫃', '4 號櫃', '局內辦公室'] as const;

export function ParticipantView({ roomCode }: ParticipantViewProps) {
  const { room, participants, responses, events, loading, error, connected, refresh } =
    useDrillRoom(roomCode);

  const storageKey = `${STORAGE_KEY_PREFIX}${roomCode}`;
  const [identity, setIdentity] = useState<StoredIdentity | null>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredIdentity;
      if (parsed && parsed.roleId in ROLE_MAP && parsed.name) {
        return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  // Step 1: Role Selection
  const [pickedRole, setPickedRole] = useState<RoleId>('epa_team');
  const [nameInput, setNameInput] = useState('');
  const [joining, setJoining] = useState(false);

  // Step 2: Direct Q&A Reporting Form (NO Multiple Choice!)
  const [replyText, setReplyText] = useState('');
  const [checkedInv, setCheckedInv] = useState<string[]>([]);
  const [showInventory, setShowInventory] = useState(false);
  const [photoUploaded, setPhotoUploaded] = useState(false);
  const [platformReported, setPlatformReported] = useState(false);
  const [pendingWarning, setPendingWarning] = useState<string[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Proactive supplementary report drawer when not currently called
  const [showProactive, setShowProactive] = useState(false);
  const [proactiveText, setProactiveText] = useState('');

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const scenario = SCENARIOS['115'];
  const currentStage = room?.current_stage ?? 0;
  const currentStepNum = room?.current_round ?? 1;
  const currentStep = useMemo(
    () => getCurrentScriptStep(currentStage, currentStepNum),
    [currentStage, currentStepNum]
  );
  const nextStep = useMemo(
    () => getNextScriptStep(currentStage, currentStepNum),
    [currentStage, currentStepNum]
  );

  const activeInjectIds = useMemo(
    () => (Array.isArray(room?.active_injects) ? room!.active_injects.map((i) => i.id) : []),
    [room?.active_injects]
  );

  const activeInjectCard = useMemo(() => {
    if (activeInjectIds.length === 0 || !identity) return null;
    const latestId = activeInjectIds[activeInjectIds.length - 1];
    const card = INJECT_CARDS.find((c) => c.id === latestId) || null;
    if (card && card.impactedRoles.includes(identity.roleId)) {
      return card;
    }
    return null;
  }, [activeInjectIds, identity]);

  const isCustomFollowUp = Boolean(room?.commander_note?.startsWith('CUSTOM::'));
  const customFollowUpText = isCustomFollowUp
    ? room!.commander_note.slice('CUSTOM::'.length)
    : '';
  const isCustomForMe = Boolean(
    identity && isCustomFollowUp && room?.pushed_roles.includes(identity.roleId)
  );

  const isScriptTurnForMe = Boolean(
    identity &&
      currentStep &&
      !isCustomFollowUp &&
      currentStep.targetRoles.includes(identity.roleId)
  );

  // Determine the active prompt context for this unit
  const activeMode: 'inject' | 'followup' | 'script' | 'waiting' = activeInjectCard
    ? 'inject'
    : isCustomForMe
    ? 'followup'
    : isScriptTurnForMe
    ? 'script'
    : 'waiting';

  const promptKey = `${activeMode}_${currentStep?.id || '0'}_${activeInjectCard?.id || ''}_${
    isCustomForMe ? customFollowUpText : ''
  }_${identity?.roleId || ''}`;

  const defaultTemplateText = useMemo(() => {
    if (!identity) return '';
    if (activeMode === 'inject' && activeInjectCard) {
      return activeInjectCard.replyTemplate;
    }
    if (activeMode === 'script' && currentStep?.replyTemplates) {
      return currentStep.replyTemplates[identity.roleId] || '';
    }
    return '';
  }, [activeMode, activeInjectCard, currentStep, identity]);

  // Pre-fill verbatim 115 script reply template when a new turn targets this unit
  useEffect(() => {
    setReplyText(defaultTemplateText);
    setCheckedInv([]);
    setShowInventory(Boolean(activeMode === 'script' && currentStep?.enableInventoryChecklist));
    setPhotoUploaded(false);
    setPlatformReported(false);
    setPendingWarning(null);
    setFeedback(null);
  }, [promptKey]);

  const chatFeed = useMemo(() => buildChatFeed(events, responses), [events, responses]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [chatFeed.length]);

  // Check if this unit has ALREADY replied to the current script step
  const alreadyRepliedCurrentStep = useMemo(() => {
    if (!identity || !currentStep || activeMode !== 'script') return false;
    return responses.some(
      (r) => r.role_id === identity.roleId && (r.payload?.stepId === currentStep.id || r.task_id === currentStep.id)
    );
  }, [identity, currentStep, activeMode, responses]);

  if (loading) {
    return (
      <div className="loading-screen mobile">
        <div className="loading-card">
          <div className="spinner" />
          <h2>正在連線推演房間 {roomCode}...</h2>
          <p>基隆市環境保護局 115 年海污應變兵棋推演</p>
        </div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="loading-screen mobile">
        <div className="loading-card error">
          <AlertTriangle size={32} color="#DC2626" />
          <h2>無法連線至房間 {roomCode}</h2>
          <p>{error || '請確認網路狀態或重新掃描 QR Code'}</p>
          <button type="button" className="btn-primary" onClick={refresh}>
            重新連線
          </button>
        </div>
      </div>
    );
  }

  const handleJoin = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed) {
      window.alert('請輸入您的姓名或職稱再進入演練。');
      return;
    }
    setJoining(true);
    try {
      const p = await joinRoomAsParticipant({
        roomCode: room.room_code,
        roleId: pickedRole,
        participantName: trimmed,
      });
      const nextId: StoredIdentity = {
        participantId: p.id,
        roleId: pickedRole,
        name: p.participant_name,
      };
      setIdentity(nextId);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(nextId));
      } catch {
        // ignore storage errors
      }
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveRole = () => {
    setIdentity(null);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const toggleInventoryItem = (itemId: string) => {
    setPendingWarning(null);
    setCheckedInv((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const handleSubmitReply = async (forceSubmit = false) => {
    if (!identity) return;
    const cleanReply = replyText.trim();
    if (!cleanReply) {
      setFeedback('請輸入本單位回報內容再送出。');
      return;
    }

    let warningMessage: string | null = null;
    let missingCriticalNames: string[] | undefined;

    // Optional Nuannuan checklist critical-equipment warning on Stage 2 epa_team
    if (
      activeMode === 'script' &&
      currentStep?.enableInventoryChecklist &&
      checkedInv.length > 0
    ) {
      const missing = NUANNUAN_INVENTORY.filter(
        (item) => item.critical && !checkedInv.includes(item.id)
      ).map((item) => `${item.container}・${item.name}`);

      if (missing.length > 0 && !forceSubmit) {
        setPendingWarning(missing);
        return;
      }
      if (missing.length > 0) {
        missingCriticalNames = missing;
        warningMessage = `暖暖貨櫃屋漏檢關鍵器材（${missing.join('、')}），預估延誤 15–25 分鐘！`;
      }
    }

    setSubmitting(true);
    try {
      const taskId =
        activeMode === 'inject' && activeInjectCard
          ? `inject-${activeInjectCard.id}`
          : activeMode === 'followup'
          ? `followup-${Date.now()}`
          : currentStep?.id || `s${currentStage}-${currentStepNum}`;

      const taskTitle =
        activeMode === 'inject' && activeInjectCard
          ? `突發狀況回覆（${activeInjectCard.code}）`
          : activeMode === 'followup'
          ? '總指揮進一步提問回覆'
          : `${currentStep?.messageTypeLabel || '回報'}（${currentStep?.scriptTime || ''}）`;

      await submitUnitResponse({
        roomCode: room.room_code,
        participantId: identity.participantId,
        roleId: identity.roleId,
        participantName: identity.name,
        scenarioId: '115',
        stage: currentStage,
        roundNum: currentStepNum,
        taskId,
        taskTitle,
        payload: {
          replyText: cleanReply,
          stepId: activeMode === 'script' ? currentStep?.id : undefined,
          scriptTime: activeMode === 'script' ? currentStep?.replyTime : undefined,
          messageTypeLabel: '回覆',
          isInjectResponse: activeMode === 'inject',
          isCustomFollowUp: activeMode === 'followup',
          checkedInventoryIds:
            activeMode === 'script' && currentStep?.enableInventoryChecklist && checkedInv.length > 0
              ? checkedInv
              : undefined,
          missingCriticalNames,
          photoUploaded,
          photoCaption: photoUploaded
            ? currentStep?.photoHint || `${ROLE_MAP[identity.roleId].shortName}現場回報照片`
            : undefined,
          photoTimestamp: photoUploaded ? new Date().toISOString() : undefined,
          platformReported:
            activeMode === 'script' && currentStep?.enablePlatformReport
              ? platformReported
              : undefined,
          platformCaseName:
            activeMode === 'script' && currentStep?.enablePlatformReport
              ? scenario.platformCase
              : undefined,
        },
        warningMessage,
      });

      setPendingWarning(null);
      setFeedback(
        warningMessage
          ? '⚠ 已送出回報並同步觸發「資材缺漏提醒」至總指揮戰情室！'
          : '✓ 已即時送出正式回報至總指揮大螢幕！'
      );
      if (activeMode === 'followup') {
        setReplyText('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendProactive = async () => {
    if (!identity || !proactiveText.trim()) return;
    setSubmitting(true);
    try {
      await submitUnitResponse({
        roomCode: room.room_code,
        participantId: identity.participantId,
        roleId: identity.roleId,
        participantName: identity.name,
        scenarioId: '115',
        stage: currentStage,
        roundNum: currentStepNum,
        taskId: `proactive-${Date.now()}`,
        taskTitle: '主動補充回報',
        payload: {
          replyText: proactiveText.trim(),
          messageTypeLabel: '主動補充',
          isProactiveReport: true,
        },
      });
      setProactiveText('');
      setShowProactive(false);
      setFeedback('✓ 主動補充回報已同步顯示於總指揮大螢幕！');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCommanderNext = async () => {
    if (!nextStep) return;
    await dispatchScriptStep(room.room_code, nextStep);
  };

  const handleCommanderStage = async (targetStage: number) => {
    const first = getCurrentScriptStep(targetStage, 1);
    if (first) await dispatchScriptStep(room.room_code, first);
  };

  const stageDef =
    currentStage === 0 ? STAGE_0_STANDBY : STAGES[currentStage - 1] || STAGES[0];
  const activeCommanderQuestionText =
    activeMode === 'inject' && activeInjectCard
      ? activeInjectCard.commanderPrompt
      : activeMode === 'followup'
      ? customFollowUpText
      : room.commander_note?.startsWith('STEP::')
      ? room.commander_note.slice('STEP::'.length)
      : currentStep?.commanderText || '';

  return (
    <div className="mobile-shell">
      {/* Compact Civic Top Bar */}
      <header className="mobile-epb-header">
        <div className="epb-topbar-accent" />
        <div className="mobile-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShipEmblem />
            <div>
              <div className="mobile-title">基隆市 115 年海污兵棋推演</div>
              <div className="mobile-sub">
                房間 {room.room_code}｜{PROJECT_META.organizer}
              </div>
            </div>
          </div>
          <span className={`sync-dot-pill ${connected ? 'online' : 'offline'}`}>
            {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
            {connected ? '同步中' : '重連中'}
          </span>
        </div>
      </header>

      <main className="mobile-main">
        {/* STEP 1: Role Picker & Permission Lock */}
        {!identity ? (
          <div className="civic-card role-select-card">
            <div className="step-badge">步驟一｜掃碼選角並加入推演群組</div>
            <h2 style={{ margin: '8px 0 4px', fontSize: 17, fontWeight: 800, color: '#0F2942' }}>
              請選擇您本次代表之應變單位
            </h2>
            <p className="step-desc">
              進入後將同步接收總指揮發布的災情與點名提問，輪到本單位時即可即時文字匯報。
            </p>

            <div className="role-option-list">
              {ROLES.map((role) => {
                const active = pickedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    className={`role-select-btn ${active ? 'selected' : ''}`}
                    onClick={() => setPickedRole(role.id)}
                  >
                    <div className="role-select-head">
                      <span
                        className="role-pill"
                        style={{ background: role.accentBg, color: role.badgeColor }}
                      >
                        {role.shortName}
                      </span>
                      {active && <Check size={16} color="#005BAC" />}
                    </div>
                    <div className="role-select-name">{role.name}</div>
                    <div className="role-select-resp">{role.responsibilities}</div>
                  </button>
                );
              })}
            </div>

            <div className="form-group">
              <label htmlFor="participant-name" className="form-label">
                參演人員姓名／職稱 <span className="req">*</span>
              </label>
              <input
                id="participant-name"
                type="text"
                className="text-input input-lg"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="例：王小明 科員 / 林隊長"
              />
            </div>

            <button
              type="button"
              className="btn-primary btn-lg btn-block"
              onClick={handleJoin}
              disabled={joining}
            >
              {joining
                ? '報到鎖定中...'
                : `鎖定「${ROLE_MAP[pickedRole].shortName}」進入兵棋推演`}
            </button>
          </div>
        ) : (
          /* STEP 2: Locked Exclusive Unit Q&A Interface */
          <div className="mobile-workspace">
            {/* Identity Lock Bar */}
            <div className="identity-bar">
              <div className="identity-left">
                <Lock size={14} color="#005BAC" />
                <span
                  className="role-pill"
                  style={{
                    background: ROLE_MAP[identity.roleId].accentBg,
                    color: ROLE_MAP[identity.roleId].badgeColor,
                  }}
                >
                  {ROLE_MAP[identity.roleId].shortName}
                </span>
                <strong className="identity-name">{identity.name}</strong>
              </div>
              <button type="button" className="btn-link-muted" onClick={handleLeaveRole}>
                切換角色
              </button>
            </div>

            {/* STAGE 0: Pre-Drill Standby */}
            {currentStage === 0 ? (
              <div
                className="civic-card"
                style={{
                  padding: 24,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    background: '#F0FDF4',
                    border: '2px solid #16A34A',
                    color: '#16A34A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Check size={28} strokeWidth={3} />
                </div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0F2942' }}>
                  已完成掃碼報到，等待總指揮發布狀況
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: '#475569', lineHeight: 1.65 }}>
                  您已以「
                  <b style={{ color: ROLE_MAP[identity.roleId].badgeColor }}>
                    {ROLE_MAP[identity.roleId].shortName}
                  </b>
                  」身分進入大廳（目前共有 <b>{participants.length}</b> 人完成報到）。
                  <br />
                  待總指揮按下「<b>開始演練・發布 10:00 狀況</b>」後，系統將同步推送現場狀況，並依序點名各單位匯報。
                </p>
                {identity.roleId === 'epa_cmd' && nextStep && (
                  <button
                    type="button"
                    className="btn-success-sm"
                    onClick={handleCommanderNext}
                    style={{ padding: '10px 20px', fontSize: 14, fontWeight: 800 }}
                  >
                    <Play size={15} />
                    總指揮立即「開始演練・發布 10:00 狀況」
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Commander Mobile Quick Control (Only visible for epa_cmd) */}
                {identity.roleId === 'epa_cmd' && (
                  <div className="civic-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#0F2942' }}>
                      快捷切換（{stageDef.title}）
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                      {STAGES.map((st) => {
                        const isCur = st.stage === currentStage;
                        const isDone = st.stage < currentStage || room.status === 'resolved';
                        return (
                          <button
                            key={st.stage}
                            type="button"
                            onClick={() => handleCommanderStage(st.stage)}
                            style={{
                              padding: '7px 0',
                              borderRadius: 8,
                              fontSize: 13,
                              fontWeight: 800,
                              cursor: 'pointer',
                              border: `1px solid ${isCur ? '#005BAC' : isDone ? '#BBF7D0' : '#D9E4F0'}`,
                              background: isCur ? '#005BAC' : isDone ? '#F0FDF4' : '#F2F6FA',
                              color: isCur ? '#FFFFFF' : isDone ? '#166534' : '#64748B',
                            }}
                          >
                            {CN_STAGE_NUMS[st.stage - 1]}
                          </button>
                        );
                      })}
                    </div>
                    {nextStep && (
                      <button
                        type="button"
                        className="btn-primary btn-block"
                        onClick={handleCommanderNext}
                        style={{ padding: '10px 14px', fontSize: 13 }}
                      >
                        <span>
                          發送下一步：{nextStep.scriptTime}{' '}
                          {nextStep.targetDisplayName
                            ? `問 ${nextStep.targetDisplayName}`
                            : nextStep.messageTypeLabel}
                        </span>
                        <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                )}

                {/* SECTION 1: Active Turn / Direct Q&A Reporting Card */}
                {activeMode !== 'waiting' ? (
                  <div
                    className="civic-card task-card"
                    style={{
                      border: `2px solid ${
                        activeMode === 'inject'
                          ? '#DC2626'
                          : activeMode === 'followup'
                          ? '#EA580C'
                          : '#005BAC'
                      }`,
                      background:
                        activeMode === 'inject'
                          ? '#FFFDFD'
                          : activeMode === 'followup'
                          ? '#FFFBF5'
                          : '#FFFFFF',
                    }}
                  >
                    <div className="task-card-head">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 9px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 800,
                            background:
                              activeMode === 'inject'
                                ? '#DC2626'
                                : activeMode === 'followup'
                                ? '#EA580C'
                                : '#005BAC',
                            color: '#FFFFFF',
                          }}
                        >
                          <Bell size={12} />
                          {activeMode === 'inject'
                            ? `突發狀況緊急提問（${activeInjectCard?.code}）`
                            : activeMode === 'followup'
                            ? '總指揮進一步提問'
                            : currentStep?.kind === 'multi_confirm'
                            ? `總指揮${currentStep.messageTypeLabel}（請確認）`
                            : `輪到本單位匯報（腳本 ${currentStep?.scriptTime}）`}
                        </span>
                      </div>
                      {alreadyRepliedCurrentStep && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            background: '#DCFCE7',
                            color: '#166534',
                            fontSize: 11.5,
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: 999,
                          }}
                        >
                          <CheckCircle2 size={12} />
                          已回報
                        </span>
                      )}
                    </div>

                    {/* Exact Commander Prompt Box */}
                    <div
                      style={{
                        background:
                          activeMode === 'inject'
                            ? '#FEF2F2'
                            : activeMode === 'followup'
                            ? '#FFF7ED'
                            : '#FFFBEB',
                        border: `1px solid ${
                          activeMode === 'inject'
                            ? '#FECACA'
                            : activeMode === 'followup'
                            ? '#FDBA74'
                            : '#FCD34D'
                        }`,
                        borderRadius: 10,
                        padding: '10px 12px',
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: '#0F2942',
                        lineHeight: 1.6,
                      }}
                    >
                      <div style={{ fontSize: 11.5, color: '#92400E', marginBottom: 3 }}>
                        環保局（總指揮）提問：
                      </div>
                      {activeCommanderQuestionText}
                    </div>

                    {/* Optional Platform Report Button (Stage 1 epa_team) */}
                    {activeMode === 'script' && currentStep?.enablePlatformReport && (
                      <div
                        style={{
                          padding: 11,
                          borderRadius: 10,
                          border: `1.5px solid ${platformReported ? '#16A34A' : '#93C5FD'}`,
                          background: platformReported ? '#F0FDF4' : '#F0F7FF',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                          fontSize: 12,
                        }}
                      >
                        <div style={{ fontWeight: 800, color: '#0F2942', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Globe size={15} color="#005BAC" />
                          海保署「海洋環境管理平台」污染事件通報單
                        </div>
                        <div style={{ color: '#475569', lineHeight: 1.5 }}>
                          <div><b>事件名稱：</b>{scenario.platformCase}</div>
                          <div><b>事故類型：</b>{scenario.platformType}</div>
                          <div><b>通報機關：</b>地方單位\基隆市政府\環境保護局</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPlatformReported(true)}
                          style={{
                            alignSelf: 'flex-start',
                            background: platformReported ? '#16A34A' : '#005BAC',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: 8,
                            padding: '6px 12px',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {platformReported ? '✓ 已完成模擬上傳通報單' : '一鍵模擬上傳海保署通報單'}
                        </button>
                      </div>
                    )}

                    {/* Optional Nuannuan Inventory Checklist (Stage 2 epa_team) */}
                    {activeMode === 'script' && currentStep?.enableInventoryChecklist && (
                      <div className="inventory-checklist-box">
                        <div className="inventory-header">
                          <ClipboardCheck size={16} color="#005BAC" />
                          <strong>
                            暖暖貨櫃屋資材整備點檢（{checkedInv.length} / {NUANNUAN_INVENTORY.length}）
                          </strong>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              type="button"
                              className="btn-link"
                              onClick={() => {
                                setCheckedInv(NUANNUAN_INVENTORY.map((i) => i.id));
                                setPendingWarning(null);
                              }}
                            >
                              一鍵全選
                            </button>
                            <button
                              type="button"
                              className="btn-link"
                              onClick={() => setShowInventory((v) => !v)}
                            >
                              {showInventory ? '收合' : '展開點檢'}
                            </button>
                          </div>
                        </div>

                        {showInventory &&
                          CONTAINERS.map((containerName) => {
                            const items = NUANNUAN_INVENTORY.filter(
                              (i) => i.container === containerName
                            );
                            return (
                              <div key={containerName} className="container-group">
                                <div className="container-group-title">{containerName}</div>
                                {items.map((item) => {
                                  const checked = checkedInv.includes(item.id);
                                  return (
                                    <label
                                      key={item.id}
                                      className={`inventory-row ${checked ? 'checked' : ''}`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleInventoryItem(item.id)}
                                      />
                                      <div className="inventory-info">
                                        <div className="inventory-name">
                                          {item.name}
                                          {item.critical && (
                                            <span className="critical-tag">關鍵必檢</span>
                                          )}
                                        </div>
                                        <div className="inventory-spec">{item.spec}</div>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                            );
                          })}

                        {pendingWarning && (
                          <div className="delay-warning-modal" role="alert">
                            <div className="delay-warning-head">
                              <ShieldAlert size={18} />
                              <strong>暖暖貨櫃屋資材缺漏提醒！</strong>
                            </div>
                            <p>
                              尚有 <b>{pendingWarning.length} 項關鍵器材</b>未勾選：
                              {pendingWarning.join('、')}
                            </p>
                            <div className="delay-warning-actions">
                              <button
                                type="button"
                                className="btn-outline-sm"
                                onClick={() => setPendingWarning(null)}
                              >
                                返回補勾
                              </button>
                              <button
                                type="button"
                                className="btn-danger-sm"
                                onClick={() => handleSubmitReply(true)}
                                disabled={submitting}
                              >
                                仍直接送出回報
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Direct Unit Reply Textarea (Verbatim Script Template Pre-filled & Editable) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: 12.5,
                        }}
                      >
                        <strong style={{ color: '#0F2942' }}>
                          {ROLE_MAP[identity.roleId].shortName} 正式回報內容：
                        </strong>
                        <div style={{ display: 'flex', gap: 10 }}>
                          {defaultTemplateText && replyText !== defaultTemplateText && (
                            <button
                              type="button"
                              className="btn-link"
                              onClick={() => setReplyText(defaultTemplateText)}
                            >
                              帶入 115 腳本範本
                            </button>
                          )}
                          {replyText && (
                            <button
                              type="button"
                              className="btn-link"
                              style={{ color: '#64748B' }}
                              onClick={() => setReplyText('')}
                            >
                              清空自行撰寫
                            </button>
                          )}
                        </div>
                      </div>

                      <textarea
                        rows={4}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="請輸入向總指揮回報之現場處置與進度..."
                        style={{
                          width: '100%',
                          borderRadius: 10,
                          border: '1.5px solid #93C5FD',
                          padding: '10px 12px',
                          fontSize: 13.5,
                          fontFamily: 'inherit',
                          lineHeight: 1.6,
                          resize: 'vertical',
                          color: '#0F172A',
                          background: '#FFFFFF',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>

                    {/* Optional Simulated Photo Upload */}
                    {(currentStep?.photoHint || activeMode !== 'script') && (
                      <button
                        type="button"
                        className={`photo-upload-btn ${photoUploaded ? 'uploaded' : ''}`}
                        onClick={() => setPhotoUploaded((prev) => !prev)}
                      >
                        <Camera size={16} />
                        <span>
                          {photoUploaded
                            ? `✓ 已附加現場回報照片（${currentStep?.photoHint || '現場處置畫面'}）`
                            : `模擬附加現場回報照片（${currentStep?.photoHint || '選填'}）`}
                        </span>
                      </button>
                    )}

                    {feedback && (
                      <div
                        style={{
                          padding: '9px 12px',
                          borderRadius: 10,
                          fontSize: 12.5,
                          fontWeight: 700,
                          background: feedback.startsWith('✓') ? '#F0FDF4' : '#FFF7ED',
                          border: `1px solid ${feedback.startsWith('✓') ? '#86EFAC' : '#FDBA74'}`,
                          color: feedback.startsWith('✓') ? '#166534' : '#9A3412',
                        }}
                      >
                        {feedback}
                      </div>
                    )}

                    <button
                      type="button"
                      className="btn-primary btn-lg btn-block"
                      onClick={() => handleSubmitReply(false)}
                      disabled={submitting || !replyText.trim()}
                      style={
                        activeMode === 'inject'
                          ? { background: '#DC2626', borderColor: '#DC2626' }
                          : activeMode === 'followup'
                          ? { background: '#EA580C', borderColor: '#EA580C' }
                          : undefined
                      }
                    >
                      <Send size={16} />
                      {submitting
                        ? '回報傳送中...'
                        : alreadyRepliedCurrentStep
                        ? '再次補充送出回報給總指揮'
                        : '送出回報給總指揮'}
                    </button>
                  </div>
                ) : (
                  /* Waiting Status Card when it is another unit's turn or broadcast/confirm */
                  <div
                    className="civic-card"
                    style={{
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      borderLeft: '4px solid #005BAC',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontSize: 14, color: '#0F2942' }}>
                        {stageDef.title}
                      </strong>
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: '#EBF4FF',
                          color: '#005BAC',
                        }}
                      >
                        {currentStep?.scriptTime} {currentStep?.messageTypeLabel}
                      </span>
                    </div>

                    <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.6 }}>
                      {isCustomFollowUp ? (
                        <>
                          目前總指揮正針對「
                          <b style={{ color: '#EA580C' }}>
                            {room.pushed_roles.map((r) => ROLE_MAP[r]?.shortName).join('、')}
                          </b>
                          」進行進一步提問，請留意下方群組即時對話。
                        </>
                      ) : currentStep?.targetRoles && currentStep.targetRoles.length > 0 ? (
                        <>
                          目前正由「
                          <b style={{ color: '#005BAC' }}>{currentStep.targetDisplayName}</b>
                          」向總指揮匯報中。輪到「<b>{ROLE_MAP[identity.roleId].shortName}</b>
                          」時，此處將自動跳出提問與回報欄！
                        </>
                      ) : (
                        <>
                          {currentStep?.commanderText}
                        </>
                      )}
                    </div>

                    {feedback && (
                      <div
                        style={{
                          padding: '8px 10px',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 700,
                          background: '#F0FDF4',
                          border: '1px solid #86EFAC',
                          color: '#166534',
                        }}
                      >
                        {feedback}
                      </div>
                    )}

                    {identity.roleId !== 'epa_cmd' && (
                      <div>
                        <button
                          type="button"
                          className="btn-link"
                          onClick={() => setShowProactive((v) => !v)}
                        >
                          {showProactive ? '收合主動回報' : '＋ 需要主動向總指揮補充回報？'}
                        </button>
                        {showProactive && (
                          <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <textarea
                              rows={2}
                              value={proactiveText}
                              onChange={(e) => setProactiveText(e.target.value)}
                              placeholder="輸入想主動向總指揮補充的現場狀況..."
                              style={{
                                width: '100%',
                                borderRadius: 8,
                                border: '1px solid #CBD5E1',
                                padding: '8px 10px',
                                fontSize: 13,
                                fontFamily: 'inherit',
                                boxSizing: 'border-box',
                              }}
                            />
                            <button
                              type="button"
                              className="btn-outline-sm"
                              onClick={handleSendProactive}
                              disabled={!proactiveText.trim() || submitting}
                              style={{ alignSelf: 'flex-end' }}
                            >
                              <Send size={13} />
                              送出補充回報
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* SECTION 2: Live Shared War-Room Q&A Dialogue Stream (LINE Style!) */}
                <div className="civic-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderBottom: '1px solid #E2E8F0',
                      paddingBottom: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 13.5, color: '#0F2942' }}>
                      <MessageSquare size={15} color="#005BAC" />
                      <span>即時推演問答群組（同步大螢幕）</span>
                    </div>
                    <span style={{ fontSize: 11.5, color: '#64748B', fontWeight: 700 }}>
                      共 {chatFeed.length} 則
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      maxHeight: 360,
                      overflowY: 'auto',
                      paddingRight: 2,
                    }}
                  >
                    {chatFeed.length === 0 ? (
                      <div style={{ fontSize: 12.5, color: '#64748B', textAlign: 'center', padding: 14 }}>
                        等待總指揮發布第一則情境訊息...
                      </div>
                    ) : (
                      chatFeed.map((item) => {
                        const colors = getToneColors(item.tone);
                        const isMine = item.speakerRole === identity.roleId;
                        return (
                          <div
                            key={item.id}
                            style={{
                              background: colors.bg,
                              border: `1.5px solid ${isMine ? ROLE_MAP[identity.roleId].badgeColor : colors.border}`,
                              borderRadius: 10,
                              padding: '8px 10px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 4,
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
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    background: colors.badgeBg,
                                    color: colors.badgeText,
                                    fontSize: 10.5,
                                    fontWeight: 800,
                                    padding: '1.5px 6px',
                                    borderRadius: 5,
                                  }}
                                >
                                  {item.typeLabel}
                                </span>
                                <strong style={{ color: '#0F2942', fontSize: 12 }}>
                                  {item.speakerName}
                                </strong>
                                {item.targetName && (
                                  <span style={{ color: '#92400E', fontWeight: 700, fontSize: 11.5 }}>
                                    → {item.targetName}
                                  </span>
                                )}
                              </div>
                              <span style={{ fontSize: 10.5, color: '#64748B', fontFamily: 'monospace' }}>
                                {item.scriptTime ||
                                  new Date(item.timestamp).toLocaleTimeString('zh-TW', {
                                    hour12: false,
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                              </span>
                            </div>

                            <div style={{ color: '#1E293B', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                              {item.content}
                            </div>

                            {item.remarks.length > 0 && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                {item.remarks.map((rmk, idx) => (
                                  <div
                                    key={idx}
                                    style={{
                                      fontSize: 11,
                                      color: '#0369A1',
                                      background: 'rgba(255,255,255,0.75)',
                                      borderRadius: 5,
                                      padding: '2px 6px',
                                    }}
                                  >
                                    {rmk}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
