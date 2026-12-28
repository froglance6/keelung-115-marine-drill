import { supabase } from '../lib/supabase';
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
import {
  cloneBundle,
  getOrCreateLocalBundle,
  localClearInjects,
  localDispatchScriptStep,
  localJoinParticipant,
  localResetRoom,
  localReturnToStandby,
  localSendCustomFollowUp,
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
          pushed_roles: [],
          active_injects: [],
          oil_spread_level: 1.0,
          eta_shore_minutes: 45,
          status: 'lobby',
          commander_note: '',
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
      actor_name: '環保局（總指揮）',
      stage: 0,
      title: `兵棋推演大廳開啟（房間 ${roomCode}｜演練前報到待機中）`,
      detail: '大武崙外海監測正常，請各單位掃描 QR Code 報到就位，待總指揮點擊「開始演練・發布 10:00 狀況」。',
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
          .limit(300),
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

/**
 * 總指揮推播單一腳本對話節點（情境發布 / 點名單位提問 / 任務下達 / 階段確認）
 */
export async function dispatchScriptStep(
  roomCode: string,
  step: ScriptStep,
  customText?: string
) {
  const code = sanitizeRoomCode(roomCode);
  if (usingLocalMode) {
    localDispatchScriptStep(code, step, customText);
    return;
  }

  const finalText = (customText ?? step.commanderText).trim() || step.commanderText;
  const isEdited = finalText !== step.commanderText;
  const isFinalEnd = step.id === 's6-7';

  try {
    const patch: Record<string, unknown> = {
      current_stage: step.stage,
      current_round: step.stepNum,
      pushed_roles: step.targetRoles,
      status: isFinalEnd ? 'resolved' : 'active',
      commander_note: isEdited ? `STEP::${finalText}` : '',
    };
    if (isFinalEnd) {
      patch.active_injects = [];
      patch.oil_spread_level = 0.35;
      patch.eta_shore_minutes = 0;
    }

    const { error } = await withTimeout(
      supabase.from('kl_drill_rooms').update(patch).eq('room_code', code)
    );
    if (error) throw error;

    const stageTitle = STAGES[step.stage - 1]?.title || `第 ${step.stage} 階段`;
    await logEvent({
      room_code: code,
      event_type: isFinalEnd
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
    });
  } catch {
    usingLocalMode = true;
    localDispatchScriptStep(code, step, customText);
  }
}

/**
 * 總指揮於演練中途針對特定單位發送「進一步追問」
 */
export async function sendCustomFollowUp(
  roomCode: string,
  currentStage: number,
  targetRole: RoleId,
  questionText: string
) {
  const code = sanitizeRoomCode(roomCode);
  const clean = questionText.trim();
  if (!clean) return;
  if (usingLocalMode) {
    localSendCustomFollowUp(code, targetRole, clean);
    return;
  }

  try {
    const { error } = await withTimeout(
      supabase
        .from('kl_drill_rooms')
        .update({
          pushed_roles: [targetRole],
          commander_note: `CUSTOM::${clean}`,
        })
        .eq('room_code', code)
    );
    if (error) throw error;

    const roleName = ROLE_MAP[targetRole]?.shortName || targetRole;
    await logEvent({
      room_code: code,
      event_type: 'question_pushed',
      actor_role: 'epa_cmd',
      actor_name: '環保局（總指揮）',
      stage: currentStage,
      title: `【進一步提問】→ ${roleName}`,
      detail: clean,
      metadata: {
        isCustomFollowUp: true,
        kind: 'qa',
        messageTypeLabel: '進一步提問',
        targetRoles: [targetRole],
        targetDisplayName: roleName,
      },
    });
  } catch {
    usingLocalMode = true;
    localSendCustomFollowUp(code, targetRole, clean);
  }
}

export async function returnToStandby(roomCode: string) {
  const code = sanitizeRoomCode(roomCode);
  if (usingLocalMode) {
    localReturnToStandby(code);
    return;
  }
  try {
    const { error } = await withTimeout(
      supabase
        .from('kl_drill_rooms')
        .update({
          current_stage: 0,
          current_round: 1,
          pushed_roles: [],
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
      event_type: 'stage_changed',
      actor_role: 'epa_cmd',
      actor_name: '環保局（總指揮）',
      stage: 0,
      title: '返回演練前報到待機大廳',
      detail: '海面清空，等待總指揮重新點擊「開始演練・發布 10:00 狀況」。',
    });
  } catch {
    usingLocalMode = true;
    localReturnToStandby(code);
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
      actor_name: '環保局（總指揮）',
      stage: room.current_stage,
      title: `【突發狀況通報 ${card.code}】${card.title}`,
      detail: card.commanderPrompt,
      metadata: {
        injectId,
        kind: 'inject',
        messageTypeLabel: '突發狀況',
        targetRoles: card.impactedRoles,
        maxSpread,
        minEta,
      },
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
      actor_name: '環保局（總指揮）',
      stage: room.current_stage,
      title: '突發狀況警報解除，回歸正常演練節奏',
      detail: '總指揮確認各單位突發應變處置到位，解除紅色警報。',
      metadata: { kind: 'confirm', messageTypeLabel: '警報解除' },
    });
  } catch {
    usingLocalMode = true;
    localClearInjects(room.room_code);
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
          pushed_roles: [],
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
      actor_name: '環保局（總指揮）',
      stage: 0,
      title: '重置演練房間狀態與對話紀錄',
      detail: '已返回演練前報到待機大廳，等待總指揮點擊「開始演練・發布 10:00 狀況」。',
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
      detail: `已加入演練群組（身分：${role.name}）`,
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

    await logEvent({
      room_code: code,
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
    });
    return data as DrillResponse;
  } catch {
    usingLocalMode = true;
    return localSubmitResponse(params);
  }
}
