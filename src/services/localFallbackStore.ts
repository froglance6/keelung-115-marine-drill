import { CN_STAGE_NUMS, INJECT_CARDS, ROLE_MAP, STAGES } from '../data/drillData';
import type {
  ActiveInjectRecord,
  DrillEvent,
  DrillParticipant,
  DrillResponse,
  DrillRoom,
  ResponsePayload,
  RoleId,
  ScenarioId,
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
    pushed_roles: STAGES[0].defaultTargetRoles115,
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
        actor_name: '指揮官',
        stage: 0,
        title: `兵棋推演大廳開啟（房間 ${roomCode}｜演練前報到待機中）`,
        detail: '大武崙外海監測正常，請各單位掃描 QR Code 報到就位，待指揮官按下「開始演練」啟動第一階段。',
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
    room: { ...b.room, pushed_roles: [...b.room.pushed_roles], active_injects: [...b.room.active_injects] },
    participants: [...b.participants],
    responses: [...b.responses],
    events: [...b.events],
  };
}

export function localSetStageAndRound(
  roomCode: string,
  stage: number,
  round: number,
  pushedRoles: RoleId[],
  note?: string
) {
  const b = getOrCreateLocalBundle(roomCode);
  const wasLobby = b.room.current_stage === 0;
  const now = new Date().toISOString();

  b.room = {
    ...b.room,
    current_stage: stage,
    current_round: round,
    pushed_roles: pushedRoles,
    status: stage === 0 ? 'lobby' : 'active',
    active_injects: stage === 0 ? [] : b.room.active_injects,
    commander_note: note !== undefined ? note : b.room.commander_note,
    updated_at: now,
  };

  const roleNames = pushedRoles.map((r) => ROLE_MAP[r]?.shortName || r).join('、');
  const stageDef = stage >= 1 ? STAGES[stage - 1] : null;
  b.events.unshift({
    id: nextEventId++,
    room_code: roomCode,
    event_type: round === 1 ? 'stage_changed' : 'question_pushed',
    actor_role: 'epa_cmd',
    actor_name: '指揮官',
    stage,
    title:
      stage === 0
        ? '返回演練前待機大廳'
        : wasLobby
        ? `【正式開始演練】進入 ${stageDef!.title}`
        : round === 1
        ? `推進至 ${stageDef!.title}（${stageDef!.timeRange}）`
        : `推播階段${CN_STAGE_NUMS[stage - 1]} 第 ${round} 回合專屬任務卡`,
    detail:
      stage === 0
        ? '海面已清空，等待指揮官重新點擊「開始演練」。'
        : `推播對象：${roleNames || '全體單位'}${note ? `｜指揮官廣播：${note}` : ''}`,
    metadata: { stage, round },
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
    actor_name: '指揮官',
    stage: b.room.current_stage,
    title: `【突發狀況注入 ${card.code}】${card.title}`,
    detail: `手機端已切換至緊急備援處置流程｜${card.description115}（擴散 ${maxSpread}x｜預估觸岸 ${minEta} 分鐘）`,
    metadata: { injectId },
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
    actor_name: '指揮官',
    stage: b.room.current_stage,
    title: '突發狀況警報解除，油膜控制回歸正常監控',
    detail: '手機端已恢復標準階段任務卡。',
    metadata: {},
    created_at: now,
  });
  emitChange();
}

export function localResolveDrill(roomCode: string) {
  const b = getOrCreateLocalBundle(roomCode);
  const now = new Date().toISOString();
  b.room = {
    ...b.room,
    current_stage: 6,
    status: 'resolved',
    active_injects: [],
    oil_spread_level: 0.35,
    eta_shore_minutes: 0,
    updated_at: now,
  };
  b.events.unshift({
    id: nextEventId++,
    room_code: roomCode,
    event_type: 'drill_resolved',
    actor_role: 'epa_cmd',
    actor_name: '指揮官',
    stage: 6,
    title: '正式宣布海洋油污染狀況解除、演練結案',
    detail: '各單位完成最終巡查無新增油污，解除警戒並通知漁船復航，器材歸建暖暖貨櫃屋。',
    metadata: {},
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
    pushed_roles: STAGES[0].defaultTargetRoles115,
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
      actor_name: '指揮官',
      stage: 0,
      title: '重置演練房間狀態與回報紀錄',
      detail: '已返回演練前報到待機畫面，等待指揮官按下「開始演練」。',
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
    detail: `鎖定權限角色：${role.name}`,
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
  const stageCn = CN_STAGE_NUMS[Math.max(0, Math.min(5, params.stage - 1))];
  b.events.unshift({
    id: nextEventId++,
    room_code: params.roomCode,
    event_type: params.warningMessage ? 'warning_triggered' : 'response_submitted',
    actor_role: params.roleId,
    actor_name: params.participantName,
    stage: params.stage,
    title: params.warningMessage
      ? params.payload.checkedInventoryIds
        ? `【延誤警告】${role.shortName}（${params.participantName}）點檢缺漏關鍵器材`
        : `【決策偏誤警告】${role.shortName}（${params.participantName}）選擇了高風險／延誤選項`
      : params.payload.isInjectResponse
      ? `【突發備援完成】${role.shortName}（${params.participantName}）已回報正確備援方案`
      : `${role.shortName}（${params.participantName}）完成階段${stageCn}正確回報`,
    detail:
      params.warningMessage ||
      params.payload.selectedOptionLabels?.join('；') ||
      params.taskTitle,
    metadata: { taskId: params.taskId, round: params.roundNum },
    created_at: now,
  });
  emitChange();
  return res;
}
