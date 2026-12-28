import { INJECT_CARDS, ROLE_MAP, STAGES } from '../data/drillData';
import type {
  ActiveInjectRecord,
  DrillEvent,
  DrillParticipant,
  DrillResponse,
  DrillRoom,
  ResponsePayload,
  RoleId,
  ScenarioId,
  ScriptStep,
} from '../types/drill';

export interface LocalRoomBundle {
  room: DrillRoom;
  participants: DrillParticipant[];
  responses: DrillResponse[];
  events: DrillEvent[];
}

const store = new Map<string, LocalRoomBundle>();
const listeners = new Set<() => void>();
let nextEventId = 1;

function emitChange() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeLocalStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getOrCreateLocalBundle(
  roomCode: string,
  _defaultScenario: ScenarioId = '115'
): LocalRoomBundle {
  const existing = store.get(roomCode);
  if (existing) return existing;

  const now = new Date().toISOString();
  const room: DrillRoom = {
    room_code: roomCode,
    scenario_id: '115',
    current_stage: 0,
    current_round: 1,
    pushed_roles: [],
    active_injects: [],
    oil_spread_level: 1.0,
    eta_shore_minutes: 45,
    status: 'lobby',
    commander_note: '',
    created_at: now,
    updated_at: now,
  };

  const bundle: LocalRoomBundle = {
    room,
    participants: [],
    responses: [],
    events: [
      {
        id: nextEventId++,
        room_code: roomCode,
        event_type: 'room_created',
        actor_role: 'epa_cmd',
        actor_name: '環保局（總指揮）',
        stage: 0,
        title: `兵棋推演大廳開啟（房間 ${roomCode}｜演練前報到待機中）`,
        detail: '大武崙外海監測正常，請各單位掃描 QR Code 報到就位，待總指揮點擊「開始演練・發布 10:00 狀況」。',
        metadata: {},
        created_at: now,
      },
    ],
  };

  store.set(roomCode, bundle);
  return bundle;
}

export function cloneBundle(roomCode: string): LocalRoomBundle {
  const b = getOrCreateLocalBundle(roomCode);
  return {
    room: {
      ...b.room,
      pushed_roles: [...b.room.pushed_roles],
      active_injects: [...b.room.active_injects],
    },
    participants: [...b.participants],
    responses: [...b.responses],
    events: [...b.events],
  };
}

export function localDispatchScriptStep(
  roomCode: string,
  step: ScriptStep,
  customText?: string
) {
  const b = getOrCreateLocalBundle(roomCode);
  const now = new Date().toISOString();
  const finalText = (customText ?? step.commanderText).trim() || step.commanderText;
  const isEdited = finalText !== step.commanderText;
  const isFinalEnd = step.id === 's6-7';

  b.room = {
    ...b.room,
    current_stage: step.stage,
    current_round: step.stepNum,
    pushed_roles: [...step.targetRoles],
    status: isFinalEnd ? 'resolved' : 'active',
    commander_note: isEdited ? `STEP::${finalText}` : '',
    active_injects: isFinalEnd ? [] : b.room.active_injects,
    oil_spread_level: isFinalEnd ? 0.35 : b.room.oil_spread_level,
    eta_shore_minutes: isFinalEnd ? 0 : b.room.eta_shore_minutes,
    updated_at: now,
  };

  const stageTitle = STAGES[step.stage - 1]?.title || `第 ${step.stage} 階段`;
  b.events.unshift({
    id: nextEventId++,
    room_code: roomCode,
    event_type:
      isFinalEnd
        ? 'drill_resolved'
        : step.kind === 'broadcast'
        ? 'stage_changed'
        : 'question_pushed',
    actor_role: 'epa_cmd',
    actor_name: step.speakerLabel,
    stage: step.stage,
    title: step.targetDisplayName
      ? `【${step.messageTypeLabel} ${step.scriptTime}】→ ${step.targetDisplayName}`
      : `【${step.messageTypeLabel} ${step.scriptTime}】${stageTitle}`,
    detail: finalText,
    metadata: {
      stepId: step.id,
      stepNum: step.stepNum,
      kind: step.kind,
      scriptTime: step.scriptTime,
      messageTypeLabel: step.messageTypeLabel,
      targetRoles: step.targetRoles,
      targetDisplayName: step.targetDisplayName || '',
      photoHint: step.photoHint || '',
    },
    created_at: now,
  });
  emitChange();
}

export function localSendCustomFollowUp(
  roomCode: string,
  targetRole: RoleId,
  questionText: string
) {
  const b = getOrCreateLocalBundle(roomCode);
  const now = new Date().toISOString();
  const clean = questionText.trim();
  if (!clean) return;
  const roleName = ROLE_MAP[targetRole]?.shortName || targetRole;

  b.room = {
    ...b.room,
    pushed_roles: [targetRole],
    commander_note: `CUSTOM::${clean}`,
    updated_at: now,
  };

  b.events.unshift({
    id: nextEventId++,
    room_code: roomCode,
    event_type: 'question_pushed',
    actor_role: 'epa_cmd',
    actor_name: '環保局（總指揮）',
    stage: b.room.current_stage,
    title: `【進一步提問】→ ${roleName}`,
    detail: clean,
    metadata: {
      isCustomFollowUp: true,
      kind: 'qa',
      messageTypeLabel: '進一步提問',
      targetRoles: [targetRole],
      targetDisplayName: roleName,
    },
    created_at: now,
  });
  emitChange();
}

export function localReturnToStandby(roomCode: string) {
  const b = getOrCreateLocalBundle(roomCode);
  const now = new Date().toISOString();
  b.room = {
    ...b.room,
    current_stage: 0,
    current_round: 1,
    pushed_roles: [],
    active_injects: [],
    oil_spread_level: 1.0,
    eta_shore_minutes: 45,
    status: 'lobby',
    commander_note: '',
    updated_at: now,
  };
  b.events.unshift({
    id: nextEventId++,
    room_code: roomCode,
    event_type: 'stage_changed',
    actor_role: 'epa_cmd',
    actor_name: '環保局（總指揮）',
    stage: 0,
    title: '返回演練前報到待機大廳',
    detail: '海面清空，等待總指揮重新點擊「開始演練・發布 10:00 狀況」。',
    metadata: {},
    created_at: now,
  });
  emitChange();
}

export function localTriggerInject(roomCode: string, injectId: string) {
  const b = getOrCreateLocalBundle(roomCode);
  const card = INJECT_CARDS.find((c) => c.id === injectId);
  if (!card) return;
  const now = new Date().toISOString();
  const nextInjects: ActiveInjectRecord[] = [
    ...b.room.active_injects.filter((i) => i.id !== injectId),
    { id: injectId, triggeredAt: now },
  ];
  const maxSpread = nextInjects.reduce((max, rec) => {
    const found = INJECT_CARDS.find((c) => c.id === rec.id);
    return found ? Math.max(max, found.spreadMultiplier) : max;
  }, 1.0);
  const minEta = nextInjects.reduce((min, rec) => {
    const found = INJECT_CARDS.find((c) => c.id === rec.id);
    return found ? Math.min(min, found.etaMinutes) : min;
  }, 45);

  b.room = {
    ...b.room,
    active_injects: nextInjects,
    oil_spread_level: maxSpread,
    eta_shore_minutes: minEta,
    updated_at: now,
  };
  b.events.unshift({
    id: nextEventId++,
    room_code: roomCode,
    event_type: 'inject_triggered',
    actor_role: 'epa_cmd',
    actor_name: '環保局（總指揮）',
    stage: b.room.current_stage,
    title: `【突發狀況通報 ${card.code}】${card.title}`,
    detail: card.commanderPrompt,
    metadata: {
      injectId,
      kind: 'inject',
      messageTypeLabel: '突發狀況',
      targetRoles: card.impactedRoles,
    },
    created_at: now,
  });
  emitChange();
}

export function localClearInjects(roomCode: string) {
  const b = getOrCreateLocalBundle(roomCode);
  const now = new Date().toISOString();
  b.room = {
    ...b.room,
    active_injects: [],
    oil_spread_level: 1.0,
    eta_shore_minutes: 45,
    updated_at: now,
  };
  b.events.unshift({
    id: nextEventId++,
    room_code: roomCode,
    event_type: 'inject_cleared',
    actor_role: 'epa_cmd',
    actor_name: '環保局（總指揮）',
    stage: b.room.current_stage,
    title: '突發狀況警報解除，回歸正常演練節奏',
    detail: '總指揮確認各單位突發應變處置到位，解除紅色警報。',
    metadata: { kind: 'confirm', messageTypeLabel: '警報解除' },
    created_at: now,
  });
  emitChange();
}

export function localResetRoom(roomCode: string) {
  const b = getOrCreateLocalBundle(roomCode);
  const now = new Date().toISOString();
  b.responses = [];
  b.room = {
    ...b.room,
    scenario_id: '115',
    current_stage: 0,
    current_round: 1,
    pushed_roles: [],
    active_injects: [],
    oil_spread_level: 1.0,
    eta_shore_minutes: 45,
    status: 'lobby',
    commander_note: '',
    updated_at: now,
  };
  b.events = [
    {
      id: nextEventId++,
      room_code: roomCode,
      event_type: 'drill_reset',
      actor_role: 'epa_cmd',
      actor_name: '環保局（總指揮）',
      stage: 0,
      title: '重置演練房間狀態與對話紀錄',
      detail: '已返回演練前報到待機大廳，等待總指揮點擊「開始演練・發布 10:00 狀況」。',
      metadata: {},
      created_at: now,
    },
  ];
  emitChange();
}

export function localJoinParticipant(
  roomCode: string,
  roleId: RoleId,
  participantName: string
): DrillParticipant {
  const b = getOrCreateLocalBundle(roomCode);
  const role = ROLE_MAP[roleId];
  const now = new Date().toISOString();
  const cleanName = participantName.trim().slice(0, 40) || '現場代表';
  const participant: DrillParticipant = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    room_code: roomCode,
    role_id: roleId,
    participant_name: cleanName,
    unit_label: role.shortName,
    joined_at: now,
    last_seen_at: now,
  };
  b.participants.push(participant);
  b.events.unshift({
    id: nextEventId++,
    room_code: roomCode,
    event_type: 'participant_joined',
    actor_role: roleId,
    actor_name: cleanName,
    stage: b.room.current_stage,
    title: `${role.shortName}－${cleanName} 已掃碼報到`,
    detail: `已加入演練群組（身分：${role.name}）`,
    metadata: {},
    created_at: now,
  });
  emitChange();
  return participant;
}

export function localSubmitResponse(params: {
  roomCode: string;
  participantId: string | null;
  roleId: RoleId;
  participantName: string;
  scenarioId: ScenarioId;
  stage: number;
  roundNum: number;
  taskId: string;
  taskTitle: string;
  payload: ResponsePayload;
  warningMessage?: string | null;
}): DrillResponse {
  const b = getOrCreateLocalBundle(params.roomCode);
  const role = ROLE_MAP[params.roleId];
  const now = new Date().toISOString();
  const res: DrillResponse = {
    id: `resp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    room_code: params.roomCode,
    participant_id: params.participantId,
    role_id: params.roleId,
    participant_name: params.participantName,
    scenario_id: '115',
    stage: params.stage,
    round_num: params.roundNum,
    task_id: params.taskId,
    task_title: params.taskTitle,
    payload: params.payload,
    warning_message: params.warningMessage || null,
    submitted_at: now,
  };
  b.responses.unshift(res);
  b.events.unshift({
    id: nextEventId++,
    room_code: params.roomCode,
    event_type: params.warningMessage ? 'warning_triggered' : 'response_submitted',
    actor_role: params.roleId,
    actor_name: params.participantName,
    stage: params.stage,
    title: params.warningMessage
      ? `【資材缺漏提醒】${role.shortName}（${params.participantName}）回報`
      : params.payload.isInjectResponse
      ? `【突發應變回覆】${role.shortName}（${params.participantName}）`
      : params.payload.isCustomFollowUp
      ? `【追問回覆】${role.shortName}（${params.participantName}）`
      : `【單位回覆】${role.shortName}（${params.participantName}）`,
    detail: params.payload.replyText || params.taskTitle,
    metadata: {
      taskId: params.taskId,
      stepId: params.payload.stepId,
      round: params.roundNum,
      warning: params.warningMessage || null,
    },
    created_at: now,
  });
  emitChange();
  return res;
}
