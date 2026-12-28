import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Globe,
  Lock,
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
  getUnitTask,
} from '../data/drillData';
import { useDrillRoom } from '../hooks/useDrillRoom';
import {
  joinRoomAsParticipant,
  setStageAndRound,
  submitUnitResponse,
} from '../services/drillService';
import type { RoleId } from '../types/drill';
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
  const { room, participants, responses, loading, error, connected, refresh } =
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

  // Step 2: Unit Task Form
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [checkedInv, setCheckedInv] = useState<string[]>([]);
  const [fieldValue, setFieldValue] = useState<string>('');
  const [photoUploaded, setPhotoUploaded] = useState(false);
  const [platformReported, setPlatformReported] = useState(false);
  const [submittedThisTask, setSubmittedThisTask] = useState(false);
  const [wrongDecisionAlert, setWrongDecisionAlert] = useState<string | null>(null);
  const [pendingWarning, setPendingWarning] = useState<string[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);

  const scenario = SCENARIOS['115'];
  const activeInjectIds = useMemo(
    () => (Array.isArray(room?.active_injects) ? room!.active_injects.map((i) => i.id) : []),
    [room?.active_injects]
  );

  const task = useMemo(() => {
    if (!room || !identity || room.current_stage === 0) return null;
    return getUnitTask(
      identity.roleId,
      room.current_stage,
      room.current_round,
      activeInjectIds,
      room.status === 'resolved'
    );
  }, [room, identity, activeInjectIds]);

  const taskKey = task
    ? `${task.id}_${room?.current_stage}_${room?.current_round}_${activeInjectIds.join(',')}`
    : '';

  useEffect(() => {
    if (!task) return;
    setSelectedOption('');
    setCheckedInv([]);
    setFieldValue(task.fields?.[0]?.defaultValue || '');
    setPhotoUploaded(false);
    setPlatformReported(false);
    setSubmittedThisTask(false);
    setWrongDecisionAlert(null);
    setPendingWarning(null);
    setFeedback(null);
  }, [taskKey]);

  const myOwnHistory = useMemo(() => {
    if (!identity) return [];
    return responses.filter((r) => r.role_id === identity.roleId);
  }, [responses, identity]);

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

  const handleSubmit = async (forceSubmit = false) => {
    if (!identity || !task) return;

    let warningMessage: string | null = null;
    let isWrongDecision = false;
    let missingCriticalNames: string[] | undefined;

    if (task.inputType === 'checklist') {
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
    } else {
      if (!selectedOption) {
        setFeedback({ type: 'warn', text: '請先選擇一項應變決策再送出回報。' });
        return;
      }
      const chosenOpt = (task.options || []).find((o) => o.id === selectedOption);
      if (chosenOpt && !chosenOpt.isCorrect) {
        isWrongDecision = true;
        warningMessage = `決策偏誤警告：所選處置恐造成應變風險（${chosenOpt.detail}），建議立即修正！`;
      }
    }

    setSubmitting(true);
    try {
      const chosenOpt = (task.options || []).find((o) => o.id === selectedOption);
      await submitUnitResponse({
        roomCode: room.room_code,
        participantId: identity.participantId,
        roleId: identity.roleId,
        participantName: identity.name,
        scenarioId: '115',
        stage: room.current_stage,
        roundNum: room.current_round,
        taskId: task.id,
        taskTitle: task.title,
        payload: {
          selectedOptionIds: selectedOption ? [selectedOption] : undefined,
          selectedOptionLabels: chosenOpt ? [chosenOpt.label] : undefined,
          isCorrectDecision: task.inputType === 'single' ? !isWrongDecision : !warningMessage,
          isInjectResponse: Boolean(task.isInjectTask),
          checkedInventoryIds: task.inputType === 'checklist' ? checkedInv : undefined,
          missingCriticalNames,
          fields: fieldValue.trim() ? { report_value: fieldValue.trim() } : undefined,
          photoUploaded,
          photoCaption: photoUploaded ? `${ROLE_MAP[identity.roleId].shortName}現場回報照片` : undefined,
          photoTimestamp: photoUploaded ? new Date().toISOString() : undefined,
          platformReported: task.enablePlatformReport ? platformReported : undefined,
          platformCaseName: task.enablePlatformReport ? scenario.platformCase : undefined,
        },
        warningMessage,
      });

      setSubmittedThisTask(true);
      setWrongDecisionAlert(isWrongDecision ? warningMessage : null);
      setPendingWarning(null);

      if (isWrongDecision) {
        setFeedback({
          type: 'warn',
          text: '⚠ 所選決策有延誤／二次污染風險，已同步通報指揮官，請檢視上方選項評析並修正！',
        });
      } else if (warningMessage) {
        setFeedback({
          type: 'warn',
          text: '⚠ 已送出回報並同步觸發「延誤警告」至指揮官戰情室！',
        });
      } else if (task.isInjectTask) {
        setFeedback({
          type: 'ok',
          text: '✓ 突發狀況備援處置正確！已同步回報戰情室，指揮官可解除紅色警報並回歸原階段。',
        });
      } else {
        setFeedback({
          type: 'ok',
          text: '✓ 應變決策正確！已即時同步回報至指揮官戰情室，並揭露各選項評析。',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStage = async (targetStage: number) => {
    const wasLobby = room.current_stage === 0;
    const defaultTargets =
      targetStage >= 1 ? STAGES[targetStage - 1].defaultTargetRoles115 : ROLES.map((r) => r.id);
    await setStageAndRound(room.room_code, targetStage, 1, defaultTargets, wasLobby);
  };

  const stageDef =
    room.current_stage === 0 ? STAGE_0_STANDBY : STAGES[room.current_stage - 1] || STAGES[0];
  const hasInject = activeInjectIds.length > 0 && room.status !== 'resolved' && room.current_stage > 0;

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
            <div className="step-badge">步驟一｜掃碼選角並鎖定單位權限</div>
            <h2 style={{ margin: '8px 0 4px', fontSize: 17, fontWeight: 800, color: '#0F2942' }}>
              請選擇您本次代表之應變單位
            </h2>
            <p className="step-desc">
              送出後即鎖定該單位專屬介面，看不到指揮官控制台與其他單位內部指令。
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
          /* STEP 2: Locked Exclusive Unit Interface */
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

            {/* STAGE 0: Pre-Drill Standby Waiting Room */}
            {room.current_stage === 0 ? (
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
                  已完成掃碼報到，等待開始演練
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: '#475569', lineHeight: 1.65 }}>
                  您已以「
                  <b style={{ color: ROLE_MAP[identity.roleId].badgeColor }}>
                    {ROLE_MAP[identity.roleId].shortName}
                  </b>
                  」身分進入大廳（目前共有 <b>{participants.length}</b> 人完成報到）。
                  <br />
                  目前大武崙外海監測正常，待指揮官按下「<b>開始演練</b>」後，本畫面將自動切換並推播第一階段專屬任務卡。
                </p>
                {identity.roleId === 'epa_cmd' && (
                  <button
                    type="button"
                    className="btn-success-sm"
                    onClick={() => handleQuickStage(1)}
                    style={{ padding: '10px 20px', fontSize: 14, fontWeight: 800 }}
                  >
                    <Play size={15} />
                    指揮官立即「開始演練」
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Public Situation Summary */}
                <div className="civic-card summary-card">
                  <div className="summary-top">
                    <span className="summary-tag">公開災情摘要</span>
                    <span className="summary-year">{scenario.yearLabel}</span>
                  </div>
                  <div className="summary-title">{scenario.title}</div>
                  <p className="summary-desc">{stageDef.broadcast115}</p>

                  {hasInject && (
                    <div className="mobile-inject-alert" role="alert">
                      <div className="mobile-inject-head">
                        <AlertTriangle size={16} />
                        <strong>突發狀況警報！</strong>
                        <span className="eta-pill">觸岸 {room.eta_shore_minutes} 分鐘</span>
                      </div>
                      {activeInjectIds.map((id) => {
                        const card = INJECT_CARDS.find((c) => c.id === id);
                        if (!card) return null;
                        return (
                          <div key={id} className="mobile-inject-line">
                            <strong>
                              [{card.code}] {card.title}
                            </strong>
                            ：{card.description115}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {room.commander_note && (
                    <div className="commander-note-box">
                      <strong>指揮官廣播：</strong>
                      <span>{room.commander_note}</span>
                    </div>
                  )}
                </div>

                {/* Commander-only Quick Stage Switcher (Hidden for all other 5 roles; no orange round badge; title 快捷切換（...）) */}
                {identity.roleId === 'epa_cmd' && (
                  <div className="civic-card" style={{ padding: 12 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#0F2942', marginBottom: 8 }}>
                      快捷切換（{stageDef.title}）
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                      {STAGES.map((st) => {
                        const isCur = st.stage === room.current_stage;
                        const isDone = st.stage < room.current_stage || room.status === 'resolved';
                        return (
                          <button
                            key={st.stage}
                            type="button"
                            onClick={() => handleQuickStage(st.stage)}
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
                  </div>
                )}

                {/* Exclusive Unit Task Card (Switches to Urgent Red Card on Inject!) */}
                {task && (
                  <div
                    className="civic-card task-card"
                    style={
                      task.isInjectTask
                        ? { border: '2px solid #DC2626', background: '#FFFDFD' }
                        : undefined
                    }
                  >
                    <div className="task-card-head">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span
                          className="role-pill"
                          style={{
                            background: task.isInjectTask
                              ? '#FEE2E2'
                              : ROLE_MAP[identity.roleId].accentBg,
                            color: task.isInjectTask
                              ? '#B91C1C'
                              : ROLE_MAP[identity.roleId].badgeColor,
                          }}
                        >
                          {task.isInjectTask
                            ? '突發狀況緊急處置卡'
                            : `${ROLE_MAP[identity.roleId].shortName}專屬任務卡`}
                        </span>
                        {task.scriptTime && (
                          <span
                            style={{
                              background: task.isInjectTask ? '#DC2626' : '#E0F2FE',
                              color: task.isInjectTask ? '#FFFFFF' : '#0369A1',
                              fontSize: 11,
                              fontWeight: 800,
                              padding: '2px 8px',
                              borderRadius: 6,
                            }}
                          >
                            {task.isInjectTask ? task.scriptTime : `腳本 ${task.scriptTime}`}
                          </span>
                        )}
                      </div>
                      <span className="task-round-label">
                        第{CN_STAGE_NUMS[room.current_stage - 1]}階段・第{room.current_round}回合
                      </span>
                    </div>

                    <h3
                      className="task-title"
                      style={task.isInjectTask ? { color: '#991B1B' } : undefined}
                    >
                      {task.title}
                    </h3>
                    <p className="task-prompt">{task.prompt115}</p>

                    {/* Stage 1 EPA Team Platform Report */}
                    {task.enablePlatformReport && (
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          border: `2px solid ${platformReported ? '#16A34A' : '#93C5FD'}`,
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

                    {/* Stage 2 EPA Team Nuannuan Inventory Checklist */}
                    {task.inputType === 'checklist' ? (
                      <div className="inventory-checklist-box">
                        <div className="inventory-header">
                          <ClipboardCheck size={16} color="#005BAC" />
                          <strong>
                            暖暖貨櫃屋資材點檢（{checkedInv.length} / {NUANNUAN_INVENTORY.length}）
                          </strong>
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
                        </div>

                        {CONTAINERS.map((containerName) => {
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
                              <strong>暖暖貨櫃屋資材缺漏延誤警告！</strong>
                            </div>
                            <p>
                              您尚有 <b>{pendingWarning.length} 項關鍵器材</b>未勾選：
                              {pendingWarning.join('、')}
                            </p>
                            <div className="delay-warning-actions">
                              <button
                                type="button"
                                className="btn-outline-sm"
                                onClick={() => setPendingWarning(null)}
                              >
                                返回補勾器材
                              </button>
                              <button
                                type="button"
                                className="btn-danger-sm"
                                onClick={() => handleSubmit(true)}
                                disabled={submitting}
                              >
                                仍直接送出（觸發延誤警告）
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Randomized 4-Option Decision Selector (Details Hidden Until Submit!) */
                      <div className="decision-options-box">
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 8,
                            fontSize: 12.5,
                          }}
                        >
                          <strong style={{ color: '#0F2942' }}>請選擇本單位應變決策：</strong>
                          <span style={{ fontSize: 11, color: submittedThisTask ? '#005BAC' : '#64748B', fontWeight: 700 }}>
                            {submittedThisTask ? '已送出，顯示各選項評析' : '選項隨機排序，送出後顯示評析'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {(task.options || []).map((opt) => {
                            const isPicked = selectedOption === opt.id;
                            const isCorrectOpt = opt.isCorrect;
                            let borderColor = isPicked ? '#005BAC' : '#D9E4F0';
                            let bgColor = isPicked ? '#EAF3FC' : '#FFFFFF';
                            if (submittedThisTask && isPicked) {
                              borderColor = isCorrectOpt ? '#16A34A' : '#DC2626';
                              bgColor = isCorrectOpt ? '#F0FDF4' : '#FEF2F2';
                            }

                            const circleBg = isPicked
                              ? submittedThisTask && !isCorrectOpt
                                ? '#DC2626'
                                : submittedThisTask && isCorrectOpt
                                ? '#16A34A'
                                : '#005BAC'
                              : '#FFFFFF';

                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  setSelectedOption(opt.id);
                                  setWrongDecisionAlert(null);
                                }}
                                style={{
                                  width: '100%',
                                  textAlign: 'left',
                                  padding: 11,
                                  borderRadius: 12,
                                  border: `1.5px solid ${borderColor}`,
                                  background: bgColor,
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  gap: 10,
                                  cursor: 'pointer',
                                }}
                              >
                                <span
                                  style={{
                                    width: 18,
                                    height: 18,
                                    borderRadius: '50%',
                                    flexShrink: 0,
                                    marginTop: 2,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: 11,
                                    fontWeight: 900,
                                    border: `2px solid ${isPicked ? circleBg : '#CBD5E1'}`,
                                    background: circleBg,
                                    color: '#FFFFFF',
                                  }}
                                >
                                  {isPicked ? (submittedThisTask && !isCorrectOpt ? '!' : '✓') : ''}
                                </span>
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontWeight: 700, color: '#1E293B', fontSize: 13, lineHeight: 1.45 }}>
                                    {opt.label}
                                  </div>
                                  {submittedThisTask && (
                                    <div
                                      style={{
                                        marginTop: 5,
                                        fontSize: 11.5,
                                        fontWeight: 700,
                                        color: isCorrectOpt ? '#166534' : '#B91C1C',
                                      }}
                                    >
                                      {isCorrectOpt ? '✓ 正確應變：' : '⚠ 風險提醒：'}
                                      {opt.detail}
                                    </div>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Wrong Choice Warning Banner */}
                    {wrongDecisionAlert && (
                      <div
                        style={{
                          background: '#FEF2F2',
                          border: '2px solid #DC2626',
                          borderRadius: 12,
                          padding: 12,
                          color: '#991B1B',
                          fontSize: 12,
                        }}
                      >
                        <div style={{ fontWeight: 800, marginBottom: 4 }}>⚠ 應變決策偏誤警告！</div>
                        <div>{wrongDecisionAlert}</div>
                        <div style={{ marginTop: 4, fontSize: 11.5, color: '#7F1D1D' }}>
                          您可重新點選正確處置選項並再次送出修正回報。
                        </div>
                      </div>
                    )}

                    {/* Report Field */}
                    {task.fields && task.fields[0] && (
                      <div className="form-group">
                        <label className="form-label">{task.fields[0].label}</label>
                        <input
                          type="text"
                          className="text-input"
                          value={fieldValue}
                          onChange={(e) => setFieldValue(e.target.value)}
                          placeholder={task.fields[0].placeholder}
                        />
                      </div>
                    )}

                    {/* Simulated Field Photo Upload */}
                    <div className="photo-upload-box">
                      <span style={{ fontSize: 12.5, color: '#334155' }}>
                        {photoUploaded ? '📷 已附現場回報照片（模擬）' : '現場照片回報（模擬上傳）'}
                      </span>
                      <button
                        type="button"
                        className={`btn-photo ${photoUploaded ? 'uploaded' : ''}`}
                        onClick={() => setPhotoUploaded(true)}
                      >
                        <Camera size={14} />
                        {photoUploaded ? '已上傳 ✓' : '模擬上傳現場照'}
                      </button>
                    </div>

                    <div className="sop-hint-box">
                      <strong>SOP 檢核提示：</strong>
                      <span>{task.sopHint}</span>
                    </div>

                    {feedback && (
                      <div className={`mobile-feedback ${feedback.type}`}>
                        {feedback.type === 'ok' ? (
                          <CheckCircle2 size={16} />
                        ) : (
                          <AlertTriangle size={16} />
                        )}
                        <span>{feedback.text}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      className="btn-primary btn-lg btn-block"
                      onClick={() => handleSubmit(false)}
                      disabled={submitting}
                    >
                      <Send size={16} />
                      {submitting ? '同步回報戰情室中...' : '送出本單位決策回報'}
                    </button>
                  </div>
                )}

                {/* My Unit Own History Only — With Green ✓ / Red ! Status Indicators! */}
                <div className="civic-card my-history-card">
                  <div style={{ fontWeight: 800, color: '#0F2942', fontSize: 13, marginBottom: 8 }}>
                    本單位已送出回報（{myOwnHistory.length}）
                  </div>
                  {myOwnHistory.length === 0 ? (
                    <div style={{ fontSize: 12, color: '#64748B' }}>尚未送出回報。</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {myOwnHistory.slice(0, 6).map((h) => {
                        const isWarn = Boolean(h.warning_message);
                        return (
                          <div
                            key={h.id}
                            style={{
                              padding: '8px 10px',
                              borderRadius: 10,
                              border: `1px solid ${isWarn ? '#FECACA' : '#BBF7D0'}`,
                              background: isWarn ? '#FEF2F2' : '#F0FDF4',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              fontSize: 12,
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                              <span
                                style={{
                                  width: 18,
                                  height: 18,
                                  borderRadius: '50%',
                                  flexShrink: 0,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 11,
                                  fontWeight: 900,
                                  color: '#FFFFFF',
                                  background: isWarn ? '#DC2626' : '#16A34A',
                                }}
                              >
                                {isWarn ? '!' : '✓'}
                              </span>
                              <span
                                style={{
                                  fontWeight: 700,
                                  color: isWarn ? '#991B1B' : '#166534',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                第{CN_STAGE_NUMS[Math.max(0, Math.min(5, h.stage - 1))]}階段・
                                {h.task_title}
                              </span>
                            </div>
                            <span style={{ color: '#64748B', flexShrink: 0, fontSize: 11 }}>
                              {new Date(h.submitted_at).toLocaleTimeString('zh-TW', {
                                hour12: false,
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
