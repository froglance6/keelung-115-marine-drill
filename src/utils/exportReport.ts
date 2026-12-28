import { CN_STAGE_NUMS, PROJECT_META, ROLE_MAP, SCENARIOS, STAGES } from '../data/drillData';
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

export function exportDrillCsv(
  room: DrillRoom,
  participants: DrillParticipant[],
  responses: DrillResponse[],
  events: DrillEvent[]
) {
  const rows: string[][] = [
    ['紀錄類型', '時間（台北時間）', '階段', '回合', '單位角色', '人員姓名', '標題／任務', '決策與回報內容', '延誤／異常警告'],
  ];

  const sortedEvents = [...events].reverse();
  for (const ev of sortedEvents) {
    const roleLabel =
      ev.actor_role in ROLE_MAP
        ? ROLE_MAP[ev.actor_role as keyof typeof ROLE_MAP].shortName
        : ev.actor_role;
    rows.push([
      '時間軸事件',
      formatTaipeiTime(ev.created_at),
      stageLabel(ev.stage),
      '-',
      roleLabel,
      ev.actor_name,
      ev.title,
      ev.detail,
      ev.event_type === 'warning_triggered' ? ev.detail : '',
    ]);
  }

  const sortedResponses = [...responses].reverse();
  for (const res of sortedResponses) {
    const roleLabel = ROLE_MAP[res.role_id]?.shortName || res.role_id;
    const parts: string[] = [];
    if (res.payload.platformReported) {
      parts.push(`海保署平台通報：已模擬上傳（${res.payload.platformCaseName || '海洋油污染測試'}）`);
    }
    if (res.payload.selectedOptionLabels?.length) {
      parts.push(`選項：${res.payload.selectedOptionLabels.join(' / ')}`);
    }
    if (res.payload.checkedInventoryIds) {
      parts.push(`暖暖貨櫃屋已點檢 ${res.payload.checkedInventoryIds.length} 項`);
    }
    if (res.payload.fields) {
      const f = Object.entries(res.payload.fields)
        .filter(([, v]) => v)
        .map(([, v]) => v)
        .join('; ');
      if (f) parts.push(`填報：${f}`);
    }
    if (res.payload.photoUploaded) {
      parts.push(`現場照片：已上傳（${res.payload.photoCaption || '現場回報'}）`);
    }

    rows.push([
      '單位決策回報',
      formatTaipeiTime(res.submitted_at),
      stageLabel(res.stage),
      `第 ${res.round_num} 回合`,
      roleLabel,
      res.participant_name,
      res.task_title,
      parts.join(' | '),
      res.warning_message || '',
    ]);
  }

  const csvBody = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `基隆115海污兵棋推演紀錄_${room.room_code}_${stamp}_共${participants.length}人.csv`,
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
  const lines: string[] = [];

  lines.push('====================================================================');
  lines.push(`  ${PROJECT_META.systemTitle} — 演練檢討完整紀錄報告`);
  lines.push('====================================================================');
  lines.push(`計畫案名：${PROJECT_META.planName}`);
  lines.push(`主辦單位：${PROJECT_META.organizer}    執行單位：${PROJECT_META.executor}`);
  lines.push(`房間代碼：${room.room_code}`);
  lines.push(`演練情境：${scenario.title}`);
  lines.push(`演練地點：${scenario.location}（${scenario.coordinateText}）`);
  lines.push(`匯出時間：${formatTaipeiTime(new Date().toISOString())}`);
  lines.push(
    `目前狀態：${
      room.status === 'resolved'
        ? '已宣布狀況解除'
        : room.current_stage === 0
        ? '演練前報到待機中'
        : `${stageLabel(room.current_stage)} 進行中`
    }`
  );
  lines.push('');

  lines.push('一、參演單位報到名單（共 ' + participants.length + ' 人）');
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

  lines.push('二、各階段單位決策與回報彙整（共 ' + responses.length + ' 筆）');
  lines.push('--------------------------------------------------------------------');
  const sortedResponses = [...responses].reverse();
  if (sortedResponses.length === 0) {
    lines.push('  （尚無回報紀錄）');
  } else {
    for (const stageDef of STAGES) {
      const stageRes = sortedResponses.filter((r) => r.stage === stageDef.stage);
      if (stageRes.length === 0) continue;
      lines.push(`\n【${stageDef.title}（${stageDef.timeRange}）】`);
      for (const res of stageRes) {
        const roleShort = ROLE_MAP[res.role_id]?.shortName || res.role_id;
        lines.push(
          `  • [${formatTaipeiTime(res.submitted_at)}] ${roleShort}（${res.participant_name}）— ${res.task_title}（第 ${res.round_num} 回合）`
        );
        if (res.payload.selectedOptionLabels?.length) {
          lines.push(`      決策選項：${res.payload.selectedOptionLabels.join('；')}`);
        }
        if (res.payload.checkedInventoryIds) {
          lines.push(`      暖暖貨櫃屋點檢：已勾選 ${res.payload.checkedInventoryIds.length} 項`);
        }
        if (res.payload.fields && Object.keys(res.payload.fields).length > 0) {
          const kv = Object.entries(res.payload.fields)
            .filter(([, v]) => v)
            .map(([, v]) => v)
            .join('、');
          if (kv) lines.push(`      填報數據：${kv}`);
        }
        if (res.payload.photoUploaded) {
          lines.push(`      現場照片：已上傳（${res.payload.photoCaption || '模擬現場回報'}）`);
        }
        if (res.warning_message) {
          lines.push(`      ⚠ 系統警告：${res.warning_message}`);
        }
      }
    }
  }
  lines.push('');

  lines.push('三、完整演練時間軸事件日誌（共 ' + events.length + ' 筆）');
  lines.push('--------------------------------------------------------------------');
  const sortedEvents = [...events].reverse();
  for (const ev of sortedEvents) {
    lines.push(`  [${formatTaipeiTime(ev.created_at)}] (${stageLabel(ev.stage)}) ${ev.title}`);
    if (ev.detail) {
      lines.push(`      ${ev.detail}`);
    }
  }

  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `基隆115海污兵棋推演檢討報告_${room.room_code}_${stamp}.txt`,
    lines.join('\r\n'),
    'text/plain'
  );
}
