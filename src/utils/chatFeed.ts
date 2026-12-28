import { ROLE_MAP } from '../data/drillData';
import type { DrillEvent, DrillResponse, RoleId } from '../types/drill';

export type ChatEntryTone =
  | 'broadcast'
  | 'question'
  | 'followup'
  | 'reply'
  | 'order'
  | 'confirm'
  | 'inject';

export interface ChatFeedEntry {
  id: string;
  timestamp: string;
  scriptTime?: string;
  stage: number;
  tone: ChatEntryTone;
  typeLabel: string;
  speakerName: string;
  speakerRole?: RoleId;
  targetName?: string;
  content: string;
  remarks: string[];
  warning?: string | null;
}

export function buildChatFeed(events: DrillEvent[], responses: DrillResponse[]): ChatFeedEntry[] {
  const entries: ChatFeedEntry[] = [];

  for (const ev of events) {
    if (
      ev.event_type === 'response_submitted' ||
      ev.event_type === 'warning_triggered' ||
      ev.event_type === 'participant_joined' ||
      ev.event_type === 'room_created' ||
      ev.event_type === 'drill_reset'
    ) {
      continue;
    }

    const meta = (ev.metadata || {}) as Record<string, unknown>;
    const kind = typeof meta.kind === 'string' ? meta.kind : '';
    const isCustom = Boolean(meta.isCustomFollowUp);
    const scriptTime = typeof meta.scriptTime === 'string' ? meta.scriptTime : undefined;
    const typeLabel =
      typeof meta.messageTypeLabel === 'string' && meta.messageTypeLabel
        ? meta.messageTypeLabel
        : ev.event_type === 'inject_triggered'
        ? '突發狀況'
        : ev.event_type === 'drill_resolved'
        ? '推演結束'
        : '狀況更新';
    const targetName =
      typeof meta.targetDisplayName === 'string' && meta.targetDisplayName
        ? meta.targetDisplayName
        : undefined;

    let tone: ChatEntryTone = 'broadcast';
    if (ev.event_type === 'inject_triggered' || kind === 'inject') {
      tone = 'inject';
    } else if (isCustom) {
      tone = 'followup';
    } else if (kind === 'qa') {
      tone = 'question';
    } else if (kind === 'multi_confirm') {
      tone = 'order';
    } else if (kind === 'confirm' || ev.event_type === 'drill_resolved' || ev.event_type === 'inject_cleared') {
      tone = 'confirm';
    }

    const remarks: string[] = [];
    if (typeof meta.photoHint === 'string' && meta.photoHint) {
      remarks.push(`🗺 附圖參考：${meta.photoHint}`);
    }

    // Skip "returned to standby" noise unless helpful
    if (ev.stage === 0 && ev.event_type === 'stage_changed') continue;

    entries.push({
      id: `ev-${ev.id}`,
      timestamp: ev.created_at,
      scriptTime,
      stage: ev.stage,
      tone,
      typeLabel,
      speakerName: ev.actor_name || '環保局（總指揮）',
      speakerRole: 'epa_cmd',
      targetName,
      content: ev.detail || ev.title,
      remarks,
    });
  }

  for (const res of responses) {
    const role = ROLE_MAP[res.role_id];
    const remarks: string[] = [];
    if (res.payload.platformReported) {
      remarks.push(
        `🌐 已模擬上傳海保署「海洋環境管理平台」通報單（${res.payload.platformCaseName || '測試通報'}）`
      );
    }
    if (res.payload.checkedInventoryIds) {
      remarks.push(`📋 暖暖貨櫃屋資材點檢：已勾選 ${res.payload.checkedInventoryIds.length} / 9 項`);
    }
    if (res.payload.photoUploaded) {
      remarks.push(`📷 附現場回報照片（${res.payload.photoCaption || '現場回報'}）`);
    }

    const typeLabel = res.payload.isInjectResponse
      ? '突發回覆'
      : res.payload.isCustomFollowUp
      ? '追問回覆'
      : res.payload.isProactiveReport
      ? '主動補充'
      : '回覆';

    entries.push({
      id: `res-${res.id}`,
      timestamp: res.submitted_at,
      scriptTime: res.payload.scriptTime,
      stage: res.stage,
      tone: 'reply',
      typeLabel,
      speakerName: `${role?.shortName || res.role_id}（${res.participant_name}）`,
      speakerRole: res.role_id,
      content:
        res.payload.replyText ||
        res.payload.selectedOptionLabels?.join('；') ||
        res.task_title,
      remarks,
      warning: res.warning_message,
    });
  }

  // Chronological order (oldest -> newest, just like LINE / script table!)
  entries.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  return entries;
}

export function getToneColors(tone: ChatEntryTone): {
  bg: string;
  border: string;
  badgeBg: string;
  badgeText: string;
} {
  switch (tone) {
    case 'broadcast':
      return { bg: '#EFF6FF', border: '#93C5FD', badgeBg: '#005BAC', badgeText: '#FFFFFF' };
    case 'question':
      return { bg: '#FFFBEB', border: '#FCD34D', badgeBg: '#D97706', badgeText: '#FFFFFF' };
    case 'followup':
      return { bg: '#FFF7ED', border: '#FDBA74', badgeBg: '#EA580C', badgeText: '#FFFFFF' };
    case 'reply':
      return { bg: '#F0FDF4', border: '#86EFAC', badgeBg: '#15803D', badgeText: '#FFFFFF' };
    case 'order':
      return { bg: '#F0F9FF', border: '#38BDF8', badgeBg: '#0369A1', badgeText: '#FFFFFF' };
    case 'confirm':
      return { bg: '#F1F5F9', border: '#CBD5E1', badgeBg: '#334155', badgeText: '#FFFFFF' };
    case 'inject':
      return { bg: '#FEF2F2', border: '#FCA5A5', badgeBg: '#DC2626', badgeText: '#FFFFFF' };
  }
}
