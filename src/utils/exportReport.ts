import { CN_STAGE_NUMS, PROJECT_META, ROLE_MAP, SCENARIOS } from '../data/drillData';
import type { DrillEvent, DrillParticipant, DrillResponse, DrillRoom } from '../types/drill';

function formatTaipeiTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('zh-TW', {
      timeZone: 'Asia/Taipei',
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

function stageLabel(stage: number): string {
  if (stage <= 0) return '演練前待機';
  return `第${CN_STAGE_NUMS[Math.min(5, stage - 1)]}階段`;
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob(['\uFEFF' + content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface UnifiedLogRow {
  timestamp: string;
  stage: number;
  speaker: string;
  msgType: string;
  content: string;
  remark: string;
}

function buildUnifiedDialogueLog(events: DrillEvent[], responses: DrillResponse[]): UnifiedLogRow[] {
  const rows: UnifiedLogRow[] = [];

  for (const ev of events) {
    if (ev.event_type === 'response_submitted' || ev.event_type === 'warning_triggered') {
      continue; // Rendered from responses for richer remarks
    }
    const meta = (ev.metadata || {}) as Record<string, unknown>;
    const msgType =
      typeof meta.messageTypeLabel === 'string' && meta.messageTypeLabel
        ? meta.messageTypeLabel
        : ev.event_type === 'participant_joined'
        ? '掃碼報到'
        : ev.event_type === 'drill_resolved'
        ? '推演結束'
        : ev.event_type === 'inject_triggered'
        ? '突發狀況'
        : '系統事件';
    const remarkParts: string[] = [];
    if (typeof meta.targetDisplayName === 'string' && meta.targetDisplayName) {
      remarkParts.push(`對象：${meta.targetDisplayName}`);
    }
    if (typeof meta.photoHint === 'string' && meta.photoHint) {
      remarkParts.push(`附圖：${meta.photoHint}`);
    }
    rows.push({
      timestamp: ev.created_at,
      stage: ev.stage,
      speaker: ev.actor_name,
      msgType,
      content: ev.detail || ev.title,
      remark: remarkParts.join('｜'),
    });
  }

  for (const res of responses) {
    const roleLabel = ROLE_MAP[res.role_id]?.shortName || res.role_id;
    const remarks: string[] = [];
    if (res.payload.platformReported) {
      remarks.push(`已上傳海保署海洋環境管理平台（${res.payload.platformCaseName || '測試通報'}）`);
    }
    if (res.payload.checkedInventoryIds) {
      remarks.push(`暖暖貨櫃屋已點檢 ${res.payload.checkedInventoryIds.length} 項`);
    }
    if (res.payload.photoUploaded) {
      remarks.push(`附現場照片：${res.payload.photoCaption || '現場回報'}`);
    }
    if (res.warning_message) {
      remarks.push(`⚠ ${res.warning_message}`);
    }
    const content =
      res.payload.replyText ||
      res.payload.selectedOptionLabels?.join('；') ||
      res.task_title;
    rows.push({
      timestamp: res.submitted_at,
      stage: res.stage,
      speaker: `${roleLabel}（${res.participant_name}）`,
      msgType: res.payload.isInjectResponse
        ? '突發回覆'
        : res.payload.isCustomFollowUp
        ? '追問回覆'
        : res.payload.isProactiveReport
        ? '補充回報'
        : '回覆',
      content,
      remark: remarks.join('｜'),
    });
  }

  rows.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  return rows;
}

export function exportDrillCsv(
  room: DrillRoom,
  participants: DrillParticipant[],
  responses: DrillResponse[],
  events: DrillEvent[]
) {
  const unified = buildUnifiedDialogueLog(events, responses);
  const rows: string[][] = [
    ['時間（台北時間）', '階段', '發言單位／人員', '訊息類型', '訊息內容', '備註（照片／通報／點檢）'],
  ];

  for (const item of unified) {
    rows.push([
      formatTaipeiTime(item.timestamp),
      stageLabel(item.stage),
      item.speaker,
      item.msgType,
      item.content,
      item.remark,
    ]);
  }

  const csvBody = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `基隆115海污兵棋推演問答紀錄_${room.room_code}_${stamp}_共${participants.length}人.csv`,
    csvBody,
    'text/csv'
  );
}

export function exportDrillTxt(
  room: DrillRoom,
  participants: DrillParticipant[],
  responses: DrillResponse[],
  events: DrillEvent[]
) {
  const scenario = SCENARIOS['115'];
  const unified = buildUnifiedDialogueLog(events, responses);
  const lines: string[] = [];

  lines.push('====================================================================');
  lines.push(`  ${PROJECT_META.systemTitle} — 一問一答推演完整檢討紀錄`);
  lines.push('====================================================================');
  lines.push(`計畫案名：${PROJECT_META.planName}`);
  lines.push(`主辦單位：${PROJECT_META.organizer}    執行單位：${PROJECT_META.executor}`);
  lines.push(`房間代碼：${room.room_code}`);
  lines.push(`演練情境：${scenario.title}`);
  lines.push(`演練地點：${scenario.location}（${scenario.coordinateText}）`);
  lines.push(`匯出時間：${formatTaipeiTime(new Date().toISOString())}`);
  lines.push('');

  lines.push(`一、參演單位報到名單（共 ${participants.length} 人）`);
  lines.push('--------------------------------------------------------------------');
  if (participants.length === 0) {
    lines.push('  （尚無參演者報到）');
  } else {
    participants.forEach((p, idx) => {
      const roleName = ROLE_MAP[p.role_id]?.name || p.role_id;
      lines.push(`  ${idx + 1}. [${roleName}] ${p.participant_name}（報到：${formatTaipeiTime(p.joined_at)}）`);
    });
  }
  lines.push('');

  lines.push(`二、總指揮 ⇄ 各單位一問一答完整紀錄（共 ${unified.length} 筆）`);
  lines.push('--------------------------------------------------------------------');
  for (const item of unified) {
    lines.push(`[${formatTaipeiTime(item.timestamp)}] (${stageLabel(item.stage)}) 【${item.msgType}】${item.speaker}`);
    lines.push(`    ${item.content}`);
    if (item.remark) {
      lines.push(`    備註：${item.remark}`);
    }
  }

  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `基隆115海污兵棋推演問答檢討報告_${room.room_code}_${stamp}.txt`,
    lines.join('\r\n'),
    'text/plain'
  );
}
