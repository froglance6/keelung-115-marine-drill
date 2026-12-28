import { supabase } from '../lib/supabase';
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
import {
  cloneBundle,
  getOrCreateLocalBundle,
  localClearInjects,
  localJoinParticipant,
  localResetRoom,
  localResolveDrill,
  localSetStageAndRound,
  localSubmitResponse,
  localTriggerInject,
} from './localFallbackStore';

let usingLocalMode = false;

export function isLocalPreviewSyncMode(): boolean {
  return usingLocalMode;
}

export function sanitizeRoomCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  return cleaned.length >= 2 ? cleaned.slice(0, 24) : 'KL115';
}

function withTimeout<T>(promise: PromiseLike<T>, ms = 4000): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<never>((_, reject) =>
      window.setTimeout(() => reject(new Error('SUPABASE_TIMEOUT')), ms)
    ),
  ]);
}

export async function ensureRoom(rawRoomCode: string): Promise<DrillRoom> {
  const roomCode = sanitizeRoomCode(rawRoomCode);

  if (usingLocalMode) {
    return getOrCreateLocalBundle(roomCode, '115').room;
  }

  try {
    const { data: existing, error: fetchErr } = await withTimeout(
      supabase.from('kl_drill_rooms').select('*').eq('room_code', roomCode).maybeSingle()
    );

    if (fetchErr) throw fetchErr;
    if (existing) {
      // Force legacy rooms to 115 scenario cleanly
      if (existing.scenario_id !== '115') {
        const { data: updated } = await withTimeout(
          supabase
            .from('kl_drill_rooms')
            .update({ scenario_id: '115' })
            .eq('room_code', roomCode)
            .select()
            .single()
        );
        if (updated) return updated as DrillRoom;
      }
      return existing as DrillRoom;
    }

    const { data: created, error: insertErr } = await withTimeout(
      supabase
        .from('kl_drill_rooms')
        .insert({
          room_code: roomCode,
          scenario_id: '115',
          current_stage: 0,
          current_round: 1,
          pushed_roles: STAGES[0].defaultTargetRoles115,
          active_injects: [],
          oil_spread_level: 1.0,
          eta_shore_minutes: 45,
          status: 'lobby',
        })
        .select()
        .single()
    );

    if (insertErr) {
      const { data: retry } = await withTimeout(
        supabase.from('kl_drill_rooms').select('*').eq('room_code', roomCode).single()
      );
      if (retry) return retry as DrillRoom;
      throw insertErr;
    }

    await logEvent({
      room_code: roomCode,
      event_type: 'room_created',
      actor_role: 'epa_cmd',
      actor_name: '指揮官',
      stage: 0,
      title: `兵棋推演大廳開啟（房間 ${roomCode}｜演練前報到待機中）`,
      detail: '大武崙外海監測正常，請各單位掃描 QR Code 報到就位，待指揮官按下「開始演練」啟動第一階段。',
    });

    return created as DrillRoom;
  } catch {
    usingLocalMode = true;
    return getOrCreateLocalBundle(roomCode, '115').room;
  }
}

export async function fetchRoomSnapshot(roomCode: string): Promise<{
  room: DrillRoom;
  participants: DrillParticipant[];
  responses: DrillResponse[];
  events: DrillEvent[];
  mode: 'supabase' | 'local';
}> {
  const code = sanitizeRoomCode(roomCode);
  const room = await ensureRoom(code);

  if (usingLocalMode) {
    return { ...cloneBundle(code), mode: 'local' };
  }

  try {
    const [pRes, rRes, eRes] = await withTimeout(
      Promise.all([
        supabase
          .from('kl_drill_participants')
          .select('*')
          .eq('room_code', code)
          .order('joined_at', { ascending: true }),
        supabase
          .from('kl_drill_responses')
          .select('*')
          .eq('room_code', code)
          .order('submitted_at', { ascending: false })
          .limit(200),
        supabase
          .from('kl_drill_events')
          .select('*')
          .eq('room_code', code)
          .order('created_at', { ascending: false })
          .limit(250),
      ])
    );

    return {
      room,
      participants: (pRes.data as DrillParticipant[]) || [],
      responses: (rRes.data as DrillResponse[]) || [],
      events: (eRes.data as DrillEvent[]) || [],
      mode: 'supabase',
    };
  } catch {
    usingLocalMode = true;
    return { ...cloneBundle(code), mode: 'local' };
  }
}

export async function logEvent(params: {
  room_code: string;
  event_type: DrillEvent['event_type'];
  actor_role: string;
  actor_name: string;
  stage: number;
  title: string;
  detail?: string;
  metadata?: Record<string, unknown>;
}) {
  if (usingLocalMode) return;
  try {
    await supabase.from('kl_drill_events').insert({
      room_code: sanitizeRoomCode(params.room_code),
      event_type: params.event_type,
      actor_role: params.actor_role,
      actor_name: params.actor_name,
      stage: params.stage,
      title: params.title,
      detail: params.detail || '',
      metadata: params.metadata || {},
    });
  } catch {
    // ignore in fallback mode
  }
}

export async function setStageAndRound(
  roomCode: string,
  stage: number,
  round: number,
  pushedRoles: RoleId[],
  wasLobby = false
) {
  const code = sanitizeRoomCode(roomCode);
  if (usingLocalMode) {
    localSetStageAndRound(code, stage, round, pushedRoles);
    return;
  }

  try {
    const status = stage === 0 ? 'lobby' : 'active';
    const patch: Record<string, unknown> = {
      current_stage: stage,
      current_round: round,
      pushed_roles: pushedRoles,
      status,
    };
    if (stage === 0) {
      patch.active_injects = [];
      patch.oil_spread_level = 1.0;
      patch.eta_shore_minutes = 45;
    }

    const { error } = await withTimeout(
      supabase.from('kl_drill_rooms').update(patch).eq('room_code', code)
    );
    if (error) throw error;

    const stageDef = stage >= 1 ? STAGES[stage - 1] : null;
    const roleNames = pushedRoles.map((r) => ROLE_MAP[r]?.shortName || r).join('、');
    await logEvent({
      room_code: code,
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
          ? '海面清空，等待指揮官重新點擊「開始演練」。'
          : `推播對象：${roleNames || '全體單位'}`,
      metadata: { stage, round, pushedRoles },
    });
  } catch {
    usingLocalMode = true;
    localSetStageAndRound(code, stage, round, pushedRoles);
  }
}

export async function pushQuestionToRoles(
  roomCode: string,
  stage: number,
  round: number,
  targetRoles: RoleId[],
  note?: string
) {
  const code = sanitizeRoomCode(roomCode);
  if (usingLocalMode) {
    localSetStageAndRound(code, stage, round, targetRoles, note ?? '');
    return;
  }

  try {
    const { error } = await withTimeout(
      supabase
        .from('kl_drill_rooms')
        .update({
          current_stage: stage,
          current_round: round,
          pushed_roles: targetRoles,
          commander_note: note ?? '',
        })
        .eq('room_code', code)
    );
    if (error) throw error;
    const roleNames = targetRoles.map((r) => ROLE_MAP[r]?.shortName || r).join('、');
    const stageLabel = stage === 0 ? '待機' : `階段${CN_STAGE_NUMS[stage - 1]}`;
    await logEvent({
      room_code: code,
      event_type: 'question_pushed',
      actor_role: 'epa_cmd',
      actor_name: '指揮官',
      stage,
      title: `推播專屬任務卡（${stageLabel} 第 ${round} 回合）`,
      detail: `指定單位：${roleNames}${note ? `｜指揮官廣播：${note}` : ''}`,
      metadata: { stage, round, targetRoles },
    });
  } catch {
    usingLocalMode = true;
    localSetStageAndRound(code, stage, round, targetRoles, note ?? '');
  }
}

export async function triggerInject(room: DrillRoom, injectId: string) {
  const card = INJECT_CARDS.find((c) => c.id === injectId);
  if (!card) return;
  if (usingLocalMode) {
    localTriggerInject(room.room_code, injectId);
    return;
  }

  try {
    const existing = Array.isArray(room.active_injects) ? room.active_injects : [];
    const nextInjects: ActiveInjectRecord[] = [
      ...existing.filter((i) => i.id !== injectId),
      { id: injectId, triggeredAt: new Date().toISOString() },
    ];
    const maxSpread = nextInjects.reduce((max, rec) => {
      const found = INJECT_CARDS.find((c) => c.id === rec.id);
      return found ? Math.max(max, found.spreadMultiplier) : max;
    }, 1.0);
    const minEta = nextInjects.reduce((min, rec) => {
      const found = INJECT_CARDS.find((c) => c.id === rec.id);
      return found ? Math.min(min, found.etaMinutes) : min;
    }, 45);

    const { error } = await withTimeout(
      supabase
        .from('kl_drill_rooms')
        .update({
          active_injects: nextInjects,
          oil_spread_level: maxSpread,
          eta_shore_minutes: minEta,
        })
        .eq('room_code', room.room_code)
    );
    if (error) throw error;

    await logEvent({
      room_code: room.room_code,
      event_type: 'inject_triggered',
      actor_role: 'epa_cmd',
      actor_name: '指揮官',
      stage: room.current_stage,
      title: `【突發狀況注入 ${card.code}】${card.title}`,
      detail: `手機端已切換至緊急備援處置流程｜${card.description115}（擴散 ${maxSpread}x｜預估觸岸 ${minEta} 分鐘）`,
      metadata: { injectId, maxSpread, minEta },
    });
  } catch {
    usingLocalMode = true;
    localTriggerInject(room.room_code, injectId);
  }
}

export async function clearInjects(room: DrillRoom) {
  if (usingLocalMode) {
    localClearInjects(room.room_code);
    return;
  }

  try {
    const { error } = await withTimeout(
      supabase
        .from('kl_drill_rooms')
        .update({
          active_injects: [],
          oil_spread_level: 1.0,
          eta_shore_minutes: 45,
        })
        .eq('room_code', room.room_code)
    );
    if (error) throw error;
    await logEvent({
      room_code: room.room_code,
      event_type: 'inject_cleared',
      actor_role: 'epa_cmd',
      actor_name: '指揮官',
      stage: room.current_stage,
      title: '突發狀況警報解除，油膜控制回歸正常監控',
      detail: '指揮官確認各單位備援處置到位，手機端恢復標準階段任務卡。',
    });
  } catch {
    usingLocalMode = true;
    localClearInjects(room.room_code);
  }
}

export async function resolveDrill(room: DrillRoom) {
  if (usingLocalMode) {
    localResolveDrill(room.room_code);
    return;
  }

  try {
    const { error } = await withTimeout(
      supabase
        .from('kl_drill_rooms')
        .update({
          current_stage: 6,
          status: 'resolved',
          active_injects: [],
          oil_spread_level: 0.35,
          eta_shore_minutes: 0,
        })
        .eq('room_code', room.room_code)
    );
    if (error) throw error;
    await logEvent({
      room_code: room.room_code,
      event_type: 'drill_resolved',
      actor_role: 'epa_cmd',
      actor_name: '指揮官',
      stage: 6,
      title: '正式宣布海洋油污染狀況解除、演練結案',
      detail: '各單位完成最終巡查無新增油污，解除警戒並通知漁船復航，器材歸建暖暖貨櫃屋。',
    });
  } catch {
    usingLocalMode = true;
    localResolveDrill(room.room_code);
  }
}

export async function resetRoom(roomCode: string) {
  const code = sanitizeRoomCode(roomCode);
  if (usingLocalMode) {
    localResetRoom(code);
    return;
  }

  try {
    await withTimeout(
      Promise.all([
        supabase.from('kl_drill_responses').delete().eq('room_code', code),
        supabase.from('kl_drill_events').delete().eq('room_code', code),
      ])
    );

    const { error } = await withTimeout(
      supabase
        .from('kl_drill_rooms')
        .update({
          scenario_id: '115',
          current_stage: 0,
          current_round: 1,
          pushed_roles: STAGES[0].defaultTargetRoles115,
          active_injects: [],
          oil_spread_level: 1.0,
          eta_shore_minutes: 45,
          status: 'lobby',
          commander_note: '',
        })
        .eq('room_code', code)
    );
    if (error) throw error;
    await logEvent({
      room_code: code,
      event_type: 'drill_reset',
      actor_role: 'epa_cmd',
      actor_name: '指揮官',
      stage: 0,
      title: '重置演練房間狀態與回報紀錄',
      detail: '已返回演練前報到待機大廳，等待指揮官按下「開始演練」。',
    });
  } catch {
    usingLocalMode = true;
    localResetRoom(code);
  }
}

export async function joinRoomAsParticipant(params: {
  roomCode: string;
  roleId: RoleId;
  participantName: string;
}): Promise<DrillParticipant> {
  const code = sanitizeRoomCode(params.roomCode);
  if (usingLocalMode) {
    return localJoinParticipant(code, params.roleId, params.participantName);
  }

  try {
    const room = await ensureRoom(code);
    if (usingLocalMode) {
      return localJoinParticipant(code, params.roleId, params.participantName);
    }

    const role = ROLE_MAP[params.roleId];
    const cleanName = params.participantName.trim().slice(0, 40) || '現場代表';

    const { data, error } = await withTimeout(
      supabase
        .from('kl_drill_participants')
        .insert({
          room_code: code,
          role_id: params.roleId,
          participant_name: cleanName,
          unit_label: role.shortName,
        })
        .select()
        .single()
    );
    if (error) throw error;

    await logEvent({
      room_code: code,
      event_type: 'participant_joined',
      actor_role: params.roleId,
      actor_name: cleanName,
      stage: room.current_stage,
      title: `${role.shortName}－${cleanName} 已掃碼報到`,
      detail: `鎖定權限角色：${role.name}`,
    });
    return data as DrillParticipant;
  } catch {
    usingLocalMode = true;
    return localJoinParticipant(code, params.roleId, params.participantName);
  }
}

export async function submitUnitResponse(params: {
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
}): Promise<DrillResponse> {
  const code = sanitizeRoomCode(params.roomCode);
  if (usingLocalMode) {
    return localSubmitResponse(params);
  }

  try {
    const role = ROLE_MAP[params.roleId];
    const { data, error } = await withTimeout(
      supabase
        .from('kl_drill_responses')
        .insert({
          room_code: code,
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
        })
        .select()
        .single()
    );
    if (error) throw error;

    const summaryParts: string[] = [];
    if (params.payload.platformReported) {
      summaryParts.push(
        `已模擬上傳海保署「海洋環境管理平台」通報單（${params.payload.platformCaseName || '海洋油污染測試通報'}）`
      );
    }
    if (params.payload.selectedOptionLabels?.length) {
      summaryParts.push(`決策：${params.payload.selectedOptionLabels.join('；')}`);
    }
    if (params.payload.checkedInventoryIds) {
      summaryParts.push(`暖暖貨櫃屋點檢已勾選 ${params.payload.checkedInventoryIds.length} 項`);
    }
    if (params.payload.fields) {
      const fieldStr = Object.entries(params.payload.fields)
        .filter(([, v]) => v && v.trim())
        .map(([, v]) => v)
        .join('、');
      if (fieldStr) summaryParts.push(`填報：${fieldStr}`);
    }
    if (params.payload.photoUploaded) {
      summaryParts.push('已附現場回報照片');
    }

    const stageCn = CN_STAGE_NUMS[Math.max(0, Math.min(5, params.stage - 1))];
    await logEvent({
      room_code: code,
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
      detail: params.warningMessage || summaryParts.join('｜') || params.taskTitle,
      metadata: {
        taskId: params.taskId,
        round: params.roundNum,
        warning: params.warningMessage || null,
      },
    });
    return data as DrillResponse;
  } catch {
    usingLocalMode = true;
    return localSubmitResponse(params);
  }
}
