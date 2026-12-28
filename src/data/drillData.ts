import type {
  HistoricalHotspot,
  InjectCard,
  InventoryItem,
  RoleDefinition,
  RoleId,
  ScenarioId,
  ScenarioMapConfig,
  ScriptStep,
  StageDefinition,
} from '../types/drill';

export const PROJECT_META = {
  planName: '基隆市 115 年海洋污染應變兵棋推演（海上廢棄油桶油污外洩事件）',
  systemTitle: '基隆市 115 年海洋污染緊急應變兵棋推演互動平台',
  subtitle: '大武崙漁港外海棄置油桶油污外洩事件',
  organizer: '基隆市環境保護局',
  executor: '長慧環境科技有限公司',
  defaultRoom: 'KL115',
};

export const CN_STAGE_NUMS = ['一', '二', '三', '四', '五', '六'] as const;

export const ROLES: RoleDefinition[] = [
  {
    id: 'epa_cmd',
    shortName: '環保局（總指揮）',
    name: '環保局（群組管理員／總指揮）',
    unit: '基隆市環境保護局',
    responsibilities:
      '發布狀況與階段更新、逐一點名各單位提問、下達任務分工、確認各單位匯報並宣布狀況解除。',
    badgeColor: '#005BAC',
    accentBg: '#EBF4FF',
    iconName: 'shield',
  },
  {
    id: 'epa_team',
    shortName: '環保局應變小組',
    name: '環保局應變小組（岸際除污＋水質監測）',
    unit: '基隆市環境保護局',
    responsibilities:
      '事故確認分級、上傳海保署海洋環境管理平台、暖暖貨櫃屋資材整備、冷暖熱區與防污走道、岸際除污與水質油樣採集。',
    badgeColor: '#0284C7',
    accentBg: '#E0F2FE',
    iconName: 'hard-hat',
  },
  {
    id: 'industry',
    shortName: '產業發展處',
    name: '基隆市政府產業發展處',
    unit: '基隆市政府產業發展處',
    responsibilities:
      '掌握漁港船舶動態、通知漁船避讓、預留港邊作業空間、提供港區圖資、復航與保育區生態追蹤。',
    badgeColor: '#0F766E',
    accentBg: '#CCFBF1',
    iconName: 'anchor',
  },
  {
    id: 'cga',
    shortName: '岸巡單位',
    name: '岸巡單位（第二岸巡隊／大武崙安檢所）',
    unit: '海洋委員會海巡署北部分署第二岸巡隊',
    responsibilities:
      '拉設岸際黃色警戒線、人車進出管制、維持應變車輛通道暢通、岸壁及消波塊巡查。',
    badgeColor: '#B45309',
    accentBg: '#FEF3C7',
    iconName: 'radio',
  },
  {
    id: 'fleet',
    shortName: '環保艦隊',
    name: '環保艦隊（第 1 組攔截／第 2 組噴灑）',
    unit: '基隆市環保艦隊',
    responsibilities:
      '海域勘查、廢棄油桶攔截固定與打撈、海面攔油索布設、除油劑噴灑設備（清水模擬）待命及油桶防滲漏移置。',
    badgeColor: '#1D4ED8',
    accentBg: '#DBEAFE',
    iconName: 'ship',
  },
  {
    id: 'clean',
    shortName: '環保局清潔隊',
    name: '環保局清潔隊／合格清運業者',
    unit: '基隆市環境保護局清潔隊',
    responsibilities:
      '回收油品與使用後吸油棉分類、打包、標示、專用區防滲漏暫置與後續清運。',
    badgeColor: '#15803D',
    accentBg: '#DCFCE7',
    iconName: 'truck',
  },
];

export const ROLE_MAP: Record<RoleId, RoleDefinition> = ROLES.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<RoleId, RoleDefinition>
);

export function getRolesForScenario(_scenarioId?: ScenarioId): RoleDefinition[] {
  return ROLES;
}

export const STAGE_0_STANDBY = {
  stage: 0,
  timeRange: '09:50–10:00',
  shortTitle: '演練前待機',
  title: '演練前整備｜各單位掃碼報到大廳',
  broadcast115:
    '目前大武崙漁港外海監測正常，尚未發生棄置油桶外洩通報。請開啟右上角「邀請 QR Code」供各單位代表掃碼報到，待全員進入大廳後點擊「開始演練・發布 10:00 狀況」啟動第一階段！',
  confirm115:
    '【操作提示】本次兵推採「總指揮發布狀況 → 逐一點名單位匯報 → 總指揮往下提問與階段確認」一問一答即時推播模式。',
};

export const STAGES: StageDefinition[] = [
  {
    stage: 1,
    timeRange: '10:00–10:05',
    shortTitle: '事故通報',
    title: '第一階段：事故發生與通報',
    broadcast115:
      '【狀況發布】115年9月10日上午10時00分，民眾於大武崙漁港外海發現多個遭棄置油桶，其中部分油桶破損並持續滲漏油品，海面已出現明顯油膜。油桶及油污受風向、潮汐及海流影響，正逐漸向鄰近港區與岸際漂移。請各相關單位依權責展開通報及應變作業。',
    confirm115:
      '收到。事故通報及應變聯繫機制已完成啟動，各相關單位均已投入應變，第一階段結束。',
    defaultTargetRoles115: [],
  },
  {
    stage: 2,
    timeRange: '10:05–10:15',
    shortTitle: '初期應變',
    title: '第二階段：初期應變及現場勘查',
    broadcast115:
      '【狀況更新】各相關單位已投入應變，現正執行岸際警戒、海域勘查、船舶避讓及應變資材調度等作業。',
    confirm115:
      '收到。各單位已完成初期警戒、船舶避讓及事故海域初步勘查，第二階段結束。',
    defaultTargetRoles115: [],
  },
  {
    stage: 3,
    timeRange: '10:15–10:30',
    shortTitle: '災情研判',
    title: '第三階段：成立應變中心及災情研判',
    broadcast115:
      '【狀況更新】環保局現成立應變中心，彙整各單位回報及現場資訊，進行污染情勢研判，並確認應變人力、資材及各單位任務分工。',
    confirm115:
      '各單位已完成災情研判、資源確認及任務分工，第三階段結束。',
    defaultTargetRoles115: [],
  },
  {
    stage: 4,
    timeRange: '10:30–10:55',
    shortTitle: '油桶圍堵',
    title: '第四階段：廢棄油桶攔截、油污圍堵及回收',
    broadcast115:
      '【狀況更新】應變作業進入海面污染處置階段。環保艦隊執行廢棄油桶攔截、固定、打撈及攔油索布設；環保局同步執行海面油污回收及水質採樣。',
    confirm115:
      '目前廢棄油桶已完成攔截與打撈，海面油污亦已進行圍堵及回收；惟仍有部分油污接近或附著岸際，接續進入岸際除污及污染廢棄物處理階段，第四階段結束。',
    defaultTargetRoles115: [],
  },
  {
    stage: 5,
    timeRange: '10:55–11:15',
    shortTitle: '岸際除污',
    title: '第五階段：岸際除污、採樣監測及廢棄物回收',
    broadcast115:
      '【狀況更新】海面油污已完成圍堵及回收，但部分油污已接近岸際，現進入岸際除污、採樣監測及污染廢棄物回收階段。',
    confirm115:
      '岸際油污已完成清除，水樣及油樣均已完成採集，廢棄油桶及污染廢棄物亦已完成分類與暫置；接續進入狀況解除及災後復原階段，第五階段結束。',
    defaultTargetRoles115: [],
  },
  {
    stage: 6,
    timeRange: '11:15–11:25',
    shortTitle: '狀況解除',
    title: '第六階段：狀況解除、災後復原',
    broadcast115:
      '【狀況更新】經各單位持續處置，海面及岸際污染已獲控制，現進入狀況解除及災後復原階段。',
    confirm115:
      '污染狀況已解除，請各單位依分工辦理後續復原作業，相關應變處置及檢討事項將另行彙整。本次兵棋推演順利結束，感謝各參演單位的配合與協助。',
    defaultTargetRoles115: [],
  },
];

/**
 * 115 年兵棋推演 LINE 群組問答版腳本（完整逐字一問一答節點）
 * 嚴格對齊：情境發布 → 總指揮逐一點名提問 → 單位正式回覆 → 任務下達／階段確認
 */
export const SCRIPT_STEPS: ScriptStep[] = [
  // ==================== 第一階段：事故發生與通報（10:00～10:05） ====================
  {
    id: 's1-1',
    stage: 1,
    stepNum: 1,
    kind: 'broadcast',
    scriptTime: '10:00',
    messageTypeLabel: '情境發布',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '【狀況發布】115年9月10日上午10時00分，民眾於大武崙漁港外海發現多個遭棄置油桶，其中部分油桶破損並持續滲漏油品，海面已出現明顯油膜。油桶及油污受風向、潮汐及海流影響，正逐漸向鄰近港區與岸際漂移。請各相關單位依權責展開通報及應變作業。',
    targetRoles: [],
    photoHint: '大武崙外海紅點定位地圖（東經 121°42\'52"、北緯 25°10\'07"）',
    mapNote: '大螢幕同步標示大武崙外海棄置油桶紅點定位與油膜擴散範圍',
  },
  {
    id: 's1-2',
    stage: 1,
    stepNum: 2,
    kind: 'qa',
    scriptTime: '10:01',
    replyTime: '10:02',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '請環保局應變小組回報目前事故確認、事件分級、通報及資材整備情形。',
    targetRoles: ['epa_team'],
    targetDisplayName: '環保局應變小組',
    replyTemplates: {
      epa_team:
        '已確認事故地點座標為東經121度42分52秒、北緯25度10分7秒，初步研判屬第一級海洋油污染事件，已立即啟動應變機制，並將案件資料上傳海保署「海洋環境管理平台」。目前已派員前往事故現場，並通知岸巡單位、產業發展處及環保艦隊投入應變；海污應變小組亦已完成集結及相關資材整備。',
    },
    enablePlatformReport: true,
    photoHint: '海保署「海洋環境管理平台」污染事件通報畫面',
  },
  {
    id: 's1-3',
    stage: 1,
    stepNum: 3,
    kind: 'qa',
    scriptTime: '10:02',
    replyTime: '10:03',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請產業發展處回報港區船舶管制及避讓情形。',
    targetRoles: ['industry'],
    targetDisplayName: '產業發展處',
    replyTemplates: {
      industry:
        '已掌握大武崙漁港狀況，並通知附近漁船及作業船舶避開污染海域；港區動態將持續同步回報。',
    },
  },
  {
    id: 's1-4',
    stage: 1,
    stepNum: 4,
    kind: 'qa',
    scriptTime: '10:03',
    replyTime: '10:04',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請岸巡單位回報岸際警戒及人車管制準備情形。',
    targetRoles: ['cga'],
    targetDisplayName: '岸巡單位',
    replyTemplates: {
      cga: '已派員趕往現場，準備執行岸際警戒及人車管制。',
    },
  },
  {
    id: 's1-5',
    stage: 1,
    stepNum: 5,
    kind: 'qa',
    scriptTime: '10:04',
    replyTime: '10:05',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保艦隊回報海域勘查情形。',
    targetRoles: ['fleet'],
    targetDisplayName: '環保艦隊',
    replyTemplates: {
      fleet:
        '船艇已出發前往事故海域，抵達後將立即確認油桶數量、漏油情形及漂移方向。',
    },
  },
  {
    id: 's1-6',
    stage: 1,
    stepNum: 6,
    kind: 'confirm',
    scriptTime: '10:05',
    messageTypeLabel: '階段確認',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '收到。事故通報及應變聯繫機制已完成啟動，各相關單位均已投入應變，第一階段結束。',
    targetRoles: [],
  },

  // ==================== 第二階段：初期應變及現場勘查（10:05～10:15） ====================
  {
    id: 's2-1',
    stage: 2,
    stepNum: 1,
    kind: 'broadcast',
    scriptTime: '10:05',
    messageTypeLabel: '情境發布',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '【狀況更新】各相關單位已投入應變，現正執行岸際警戒、海域勘查、船舶避讓及應變資材調度等作業。',
    targetRoles: [],
    mapNote: '大螢幕同步亮起岸際黃色警戒線與暖暖貨櫃屋器材車出勤路線',
  },
  {
    id: 's2-2',
    stage: 2,
    stepNum: 2,
    kind: 'qa',
    scriptTime: '10:07',
    replyTime: '10:08',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請岸巡單位回報現場警戒、人車管制及岸壁巡查情形。',
    targetRoles: ['cga'],
    targetDisplayName: '岸巡單位',
    replyTemplates: {
      cga: '已於岸際拉設警戒線並管制非相關人員進入，現場應變車輛通道維持暢通；後續將持續巡查岸壁是否有油污附著。',
    },
    photoHint: '海巡人員岸際瞭望警戒與黃色警戒線現況',
  },
  {
    id: 's2-3',
    stage: 2,
    stepNum: 3,
    kind: 'qa',
    scriptTime: '10:09',
    replyTime: '10:10',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保艦隊回報油桶數量、漏油、漂移及油污範圍勘查結果。',
    targetRoles: ['fleet'],
    targetDisplayName: '環保艦隊',
    replyTemplates: {
      fleet:
        '船艇已抵達事故海域，發現多個油桶隨海流漂移，其中部分油桶有漏油情形。已完成油污範圍及現場狀況紀錄，建議優先於油污擴散方向進行攔截。',
    },
    photoHint: '海面橘色攔油索與漂浮油桶現況',
  },
  {
    id: 's2-4',
    stage: 2,
    stepNum: 4,
    kind: 'qa',
    scriptTime: '10:11',
    replyTime: '10:12',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請產業發展處回報港區作業協調及應變空間整備情形。',
    targetRoles: ['industry'],
    targetDisplayName: '產業發展處',
    replyTemplates: {
      industry:
        '港區作業已完成協調，周邊漁船均已避開污染海域，並已預留港邊空間供應變車輛及船艇使用。',
    },
  },
  {
    id: 's2-5',
    stage: 2,
    stepNum: 5,
    kind: 'qa',
    scriptTime: '10:14',
    replyTime: '10:15',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保局應變小組回報人員、資材到場及污染情勢研判進度。',
    targetRoles: ['epa_team'],
    targetDisplayName: '環保局應變小組',
    replyTemplates: {
      epa_team:
        '應變小組及資材均已抵達現場，目前正彙整各單位回報資訊並進行污染情勢研判。',
    },
    enableInventoryChecklist: true,
    photoHint: '應變小組貨車卸載攔油索與資材（含暖暖貨櫃屋資材整備點檢）',
  },
  {
    id: 's2-6',
    stage: 2,
    stepNum: 6,
    kind: 'confirm',
    scriptTime: '10:15',
    messageTypeLabel: '階段確認',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '收到。各單位已完成初期警戒、船舶避讓及事故海域初步勘查，第二階段結束。',
    targetRoles: [],
  },

  // ==================== 第三階段：成立應變中心及災情研判（10:15～10:30） ====================
  {
    id: 's3-1',
    stage: 3,
    stepNum: 1,
    kind: 'broadcast',
    scriptTime: '10:15',
    messageTypeLabel: '情境發布',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '【狀況更新】環保局現成立應變中心，彙整各單位回報及現場資訊，進行污染情勢研判，並確認應變人力、資材及各單位任務分工。',
    targetRoles: [],
    mapNote: '大螢幕同步展開前進指揮所與冷／暖／熱區及防污走道',
  },
  {
    id: 's3-2',
    stage: 3,
    stepNum: 2,
    kind: 'qa',
    scriptTime: '10:15',
    replyTime: '10:16',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保局應變小組回報現場分區、風向潮汐研判及資源到位情形。',
    targetRoles: ['epa_team'],
    targetDisplayName: '環保局應變小組',
    replyTemplates: {
      epa_team:
        '現場已完成冷區、暖區、熱區及警戒線劃設。經評估風向及潮汐，研判油污有向岸際擴散趨勢，目前應變人力及資材均已到位。',
    },
    photoHint: '黃色 C 級防護衣人員與紅色「熱區」立牌',
  },
  {
    id: 's3-3',
    stage: 3,
    stepNum: 3,
    kind: 'qa',
    scriptTime: '10:19',
    replyTime: '10:20',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '請環保艦隊確認執行油桶固定、打撈及海面圍堵所需裝備是否完成整備。',
    targetRoles: ['fleet'],
    targetDisplayName: '環保艦隊',
    replyTemplates: {
      fleet:
        '船艇、打撈網、繩索及攔油索均已整備完畢，隨時可執行油桶固定打撈與布索圍堵作業。',
    },
  },
  {
    id: 's3-4',
    stage: 3,
    stepNum: 4,
    kind: 'qa',
    scriptTime: '10:21',
    replyTime: '10:22',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請產業發展處回報港區圖資及船舶進出管理情形。',
    targetRoles: ['industry'],
    targetDisplayName: '產業發展處',
    replyTemplates: {
      industry: '港區圖資已提供，並將持續配合管理港區船隻進出。',
    },
  },
  {
    id: 's3-5',
    stage: 3,
    stepNum: 5,
    kind: 'qa',
    scriptTime: '10:23',
    replyTime: '10:24',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請岸巡單位回報岸際警戒及油污漂移巡查情形。',
    targetRoles: ['cga'],
    targetDisplayName: '岸巡單位',
    replyTemplates: {
      cga: '目前岸際警戒及人員進出管制作業正常，將持續巡查岸壁及消波塊，掌握油污是否向岸際漂移。',
    },
  },
  {
    id: 's3-6',
    stage: 3,
    stepNum: 6,
    kind: 'multi_confirm',
    scriptTime: '10:28',
    replyTime: '10:29',
    messageTypeLabel: '任務下達',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '依各單位回報及災情研判結果，下達後續任務：一、環保艦隊優先執行廢棄油桶攔截、打撈及海面攔油索布設；二、環保局同步辦理油污回收、採樣及岸際防護；三、岸巡單位持續執行岸際警戒；四、產業發展處持續辦理港區船舶管制。請各單位確認。',
    targetRoles: ['fleet', 'cga', 'industry'],
    targetDisplayName: '環保艦隊、岸巡單位、產業發展處（同步確認）',
    replyTemplates: {
      fleet: '收到，依指示執行油桶攔截、打撈及海面攔油索布設。',
      cga: '收到，持續執行岸際警戒及人員進出管制。',
      industry: '收到，持續辦理港區船舶進出管制。',
    },
  },
  {
    id: 's3-7',
    stage: 3,
    stepNum: 7,
    kind: 'confirm',
    scriptTime: '10:30',
    messageTypeLabel: '階段確認',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '各單位已完成災情研判、資源確認及任務分工，第三階段結束。',
    targetRoles: [],
  },

  // ==================== 第四階段：廢棄油桶攔截、油污圍堵及回收（10:30～10:55） ====================
  {
    id: 's4-1',
    stage: 4,
    stepNum: 1,
    kind: 'broadcast',
    scriptTime: '10:30',
    messageTypeLabel: '情境發布',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '【狀況更新】應變作業進入海面污染處置階段。環保艦隊執行廢棄油桶攔截、固定、打撈及攔油索布設；環保局同步執行海面油污回收及水質採樣。',
    targetRoles: [],
    mapNote: '大螢幕同步繪製油污外圍雙船拉索近海型攔油索圍堵弧線',
  },
  {
    id: 's4-2',
    stage: 4,
    stepNum: 2,
    kind: 'qa',
    scriptTime: '10:34',
    replyTime: '10:35',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保艦隊第一組回報油桶固定、打撈及攔油索布設情形。',
    targetRoles: ['fleet'],
    targetDisplayName: '環保艦隊第一組',
    replyTemplates: {
      fleet:
        '已使用打撈網與繩索固定漂流油桶，避免發生二次漏油；破損油桶正陸續打撈上船，並已於油污擴散方向布設攔油索。',
    },
    photoHint: '海面橘色充氣式攔油索布設現況',
  },
  {
    id: 's4-3',
    stage: 4,
    stepNum: 3,
    kind: 'qa',
    scriptTime: '10:39',
    replyTime: '10:40',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保艦隊第二組回報除油劑噴灑設備整備情形。',
    targetRoles: ['fleet'],
    targetDisplayName: '環保艦隊第二組',
    replyTemplates: {
      fleet: '除油劑噴灑設備已完成整備並待命，可依現場指示投入作業。',
    },
    photoHint: '環保艦隊作業漁船架設噴灑設備（清水模擬待命）',
  },
  {
    id: 's4-4',
    stage: 4,
    stepNum: 4,
    kind: 'qa',
    scriptTime: '10:42',
    replyTime: '10:43',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保局應變小組回報海面油污攔截、採樣及岸際防護準備情形。',
    targetRoles: ['epa_team'],
    targetDisplayName: '環保局應變小組',
    replyTemplates: {
      epa_team:
        '已布放攔油索及吸油棉攔截海面油污，並完成水質採樣；岸際防護組已備妥吸油棉、撈油杓及高壓沖洗機。',
    },
    photoHint: '黃衣人員於礁岩操作高壓沖洗機、岸際水質採樣',
  },
  {
    id: 's4-5',
    stage: 4,
    stepNum: 5,
    kind: 'confirm',
    scriptTime: '10:55',
    messageTypeLabel: '階段確認',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '目前廢棄油桶已完成攔截與打撈，海面油污亦已進行圍堵及回收；惟仍有部分油污接近或附著岸際，接續進入岸際除污及污染廢棄物處理階段，第四階段結束。',
    targetRoles: [],
  },

  // ==================== 第五階段：岸際除污、採樣監測及廢棄物回收（10:55～11:15） ====================
  {
    id: 's5-1',
    stage: 5,
    stepNum: 1,
    kind: 'broadcast',
    scriptTime: '10:55',
    messageTypeLabel: '情境發布',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '【狀況更新】海面油污已完成圍堵及回收，但部分油污已接近岸際，現進入岸際除污、採樣監測及污染廢棄物回收階段。',
    targetRoles: [],
    mapNote: '大螢幕同步標示「採」字水質採樣點、防污走道與防滲漏暫置區',
  },
  {
    id: 's5-2',
    stage: 5,
    stepNum: 2,
    kind: 'qa',
    scriptTime: '10:59',
    replyTime: '11:00',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保局應變小組回報岸際分區、殘油清除、含油廢水回收及採樣情形。',
    targetRoles: ['epa_team'],
    targetDisplayName: '環保局應變小組',
    replyTemplates: {
      epa_team:
        '已架設防污走道並完成污染區劃分，同步進行岸邊殘油清除與含油廢水回收；周邊水質採樣亦已完成。',
    },
    photoHint: '沙灘鋪設白色捲狀吸油棉／防污走道與水質採樣作業',
  },
  {
    id: 's5-3',
    stage: 5,
    stepNum: 3,
    kind: 'qa',
    scriptTime: '11:06',
    replyTime: '11:07',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保艦隊回報打撈油桶的移置及防滲漏處理情形。',
    targetRoles: ['fleet'],
    targetDisplayName: '環保艦隊',
    replyTemplates: {
      fleet: '打撈上岸的廢棄油桶已移至暫置區，並完成密封及防滲漏措施。',
    },
  },
  {
    id: 's5-4',
    stage: 5,
    stepNum: 4,
    kind: 'qa',
    scriptTime: '11:09',
    replyTime: '11:10',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保局清潔隊回報回收油品及污染廢棄物分類、包裝與暫置情形。',
    targetRoles: ['clean'],
    targetDisplayName: '環保局清潔隊',
    replyTemplates: {
      clean:
        '回收油品及使用後的吸油棉已完成分類、打包及標示，並暫置於專用區，等待後續清運。',
    },
  },
  {
    id: 's5-5',
    stage: 5,
    stepNum: 5,
    kind: 'confirm',
    scriptTime: '11:15',
    messageTypeLabel: '階段確認',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '岸際油污已完成清除，水樣及油樣均已完成採集，廢棄油桶及污染廢棄物亦已完成分類與暫置；接續進入狀況解除及災後復原階段，第五階段結束。',
    targetRoles: [],
  },

  // ==================== 第六階段：狀況解除、災後復原（11:15～11:25） ====================
  {
    id: 's6-1',
    stage: 6,
    stepNum: 1,
    kind: 'broadcast',
    scriptTime: '11:15',
    messageTypeLabel: '情境發布',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '【狀況更新】經各單位持續處置，海面及岸際污染已獲控制，現進入狀況解除及災後復原階段。',
    targetRoles: [],
    mapNote: '大螢幕油污消散，環保艦隊完成作業準備回航',
  },
  {
    id: 's6-2',
    stage: 6,
    stepNum: 2,
    kind: 'qa',
    scriptTime: '11:15',
    replyTime: '11:16',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保局應變小組回報整體清理、廢棄物暫置、採樣及巡查完成情形。',
    targetRoles: ['epa_team'],
    targetDisplayName: '環保局應變小組',
    replyTemplates: {
      epa_team:
        '海面及岸際油污已完成清理，污染廢棄物均已密封暫置，現場採樣及巡查作業均已完成。',
    },
  },
  {
    id: 's6-3',
    stage: 6,
    stepNum: 3,
    kind: 'qa',
    scriptTime: '11:16',
    replyTime: '11:17',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請環保艦隊回報漂流油桶、海面油污及裝備清點情形。',
    targetRoles: ['fleet'],
    targetDisplayName: '環保艦隊',
    replyTemplates: {
      fleet:
        '事故海域漂流油桶已全數完成打撈，海面油污亦已清除，目前正進行船艇裝備及應變資材清點整理。',
    },
  },
  {
    id: 's6-4',
    stage: 6,
    stepNum: 4,
    kind: 'qa',
    scriptTime: '11:18',
    replyTime: '11:19',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText: '請岸巡單位回報岸際最終巡查結果。',
    targetRoles: ['cga'],
    targetDisplayName: '岸巡單位',
    replyTemplates: {
      cga: '經岸際巡查，未再發現油污，受污染區域已完成清理。',
    },
  },
  {
    id: 's6-5',
    stage: 6,
    stepNum: 5,
    kind: 'qa',
    scriptTime: '11:19',
    replyTime: '11:20',
    messageTypeLabel: '提問',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '請產業發展處回報港區狀況、船舶恢復作業安排，以及保育區後續生態調查規劃。',
    targetRoles: ['industry'],
    targetDisplayName: '產業發展處',
    replyTemplates: {
      industry:
        '目前港區狀況穩定，後續將通知漁船恢復正常作業；另於保育區定期生態調查中，增設油污影響區域周邊調查樣點，持續追蹤油污對生態環境的影響情形。',
    },
  },
  {
    id: 's6-6',
    stage: 6,
    stepNum: 6,
    kind: 'multi_confirm',
    scriptTime: '11:22',
    replyTime: '11:23',
    messageTypeLabel: '狀況解除',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '經確認，事故海域及岸際污染均已獲控制。請各單位完成應變資材清點、保養及歸建，污染廢棄物依規定辦理清運。',
    targetRoles: ['fleet', 'cga', 'industry'],
    targetDisplayName: '環保艦隊、岸巡單位、產業發展處（歸建確認）',
    replyTemplates: {
      fleet: '收到，將完成船艇裝備及應變資材清點、保養與歸建。',
      cga: '收到，將解除岸際警戒並完成現場復原。',
      industry:
        '收到，將通知港區船舶恢復正常作業，並於保育區定期生態調查中增設油污影響區域周邊調查樣點，持續追蹤生態環境變化。',
    },
  },
  {
    id: 's6-7',
    stage: 6,
    stepNum: 7,
    kind: 'confirm',
    scriptTime: '11:25',
    messageTypeLabel: '推演結束',
    speakerLabel: '環保局（群組管理員）',
    commanderText:
      '污染狀況已解除，請各單位依分工辦理後續復原作業，相關應變處置及檢討事項將另行彙整。本次兵棋推演順利結束，感謝各參演單位的配合與協助。',
    targetRoles: [],
  },
];

export function getStageSteps(stage: number): ScriptStep[] {
  return SCRIPT_STEPS.filter((s) => s.stage === stage).sort((a, b) => a.stepNum - b.stepNum);
}

export function getCurrentScriptStep(stage: number, stepNum: number): ScriptStep | null {
  if (stage <= 0) return null;
  const steps = getStageSteps(stage);
  return steps.find((s) => s.stepNum === stepNum) || steps[0] || null;
}

export function getNextScriptStep(stage: number, stepNum: number): ScriptStep | null {
  if (stage <= 0) {
    return getCurrentScriptStep(1, 1);
  }
  const idx = SCRIPT_STEPS.findIndex((s) => s.stage === stage && s.stepNum === stepNum);
  if (idx < 0 || idx >= SCRIPT_STEPS.length - 1) return null;
  return SCRIPT_STEPS[idx + 1];
}

export const NUANNUAN_INVENTORY: InventoryItem[] = [
  { id: 'c1_boom', container: '1 號櫃', name: '充氣式攔油索（近海型 90cm×20m）', spec: '4 條（合計 80m）', critical: true },
  { id: 'c1_spray', container: '1 號櫃', name: '油分散劑噴灑設備', spec: '1 台（清水模擬）', critical: true },
  { id: 'c1_pads', container: '1 號櫃', name: '片狀吸油棉', spec: '1 箱', critical: true },
  { id: 'c1_scoop', container: '1 號櫃', name: '撈油杓與網布', spec: '1 組', critical: false },
  { id: 'c2_wash', container: '2 號櫃', name: '高溫高壓噴槍清洗機', spec: '1 台（視地形調度吊車／鷹架）', critical: true },
  { id: 'c2_rolls', container: '2 號櫃', name: '捲狀吸油棉', spec: '6 捲', critical: true },
  { id: 'c4_gun', container: '4 號櫃', name: '拋繩槍', spec: '2 支（強風替代無人機引線）', critical: true },
  { id: 'c4_sign', container: '4 號櫃', name: '冷／暖／熱區立牌', spec: '3 塊（搭配現場分區劃設）', critical: true },
  { id: 'off_rad', container: '局內辦公室', name: '無線電對講機', spec: '10 支（另備長慧辦公室通訊支援）', critical: true },
];

export const INJECT_CARDS: InjectCard[] = [
  {
    id: 'inj_wind',
    code: 'INJ-01',
    title: '陣風增強（6–7 級），無人機無法起飛',
    severity: 'high',
    description115:
      '外木山沿岸陣風驟增，無人機無法安全起降，油膜加速逼近大武崙白沙灘礁岩區！',
    commanderPrompt:
      '【突發狀況提問 INJ-01】現場陣風增強至 6–7 級，無人機無法起飛引繩，請受影響單位立即回報改採何種備援牽引及防護處置方式？',
    replyTemplate:
      '收到突發狀況通報。因現場陣風過大無人機無法安全起飛，岸際組立即改採 4 號櫃「拋繩槍」進行攔油索岸端牽引固定，並同步協調環保艦隊第 1 組配合調整海面錨定點，嚴防油膜觸岸。',
    impactedRoles: ['epa_team', 'fleet', 'cga'],
    requiredAction: '改採 4 號櫃「拋繩槍」牽引攔油索或協調艦隊調整固定點。',
    spreadMultiplier: 1.48,
    etaMinutes: 22,
  },
  {
    id: 'inj_sec',
    code: 'INJ-02',
    title: '漂流油桶二次翻覆破裂，油污面積加倍',
    severity: 'critical',
    description115:
      '湧浪拍擊致另 2 只棄置油桶翻覆破裂，重油大量湧出，油污面積加倍逼近港嘴！',
    commanderPrompt:
      '【突發狀況提問 INJ-02】外海另有 2 只油桶翻覆破裂導致油污面積加倍，請受影響單位回報加派攔油索圍堵及二級應變升級評估處置！',
    replyTemplate:
      '收到突發狀況通報。已立即加派第二道近海型充氣式攔油索實施雙重圍堵，並同步盤點港嘴防護缺口、啟動二級區域聯防跨單位支援評估，嚴防重油擴散進入大武崙漁港港池。',
    impactedRoles: ['fleet', 'epa_team', 'industry', 'clean'],
    requiredAction: '加派第二道近海型攔油索圍堵並評估啟動二級聯防。',
    spreadMultiplier: 2.0,
    etaMinutes: 12,
  },
  {
    id: 'inj_runoff',
    code: 'INJ-03',
    title: '礁岩含油廢水有回流海域風險',
    severity: 'high',
    description115:
      '大武崙礁岩高壓沖洗產生含油逕流，漲潮湧浪恐將含油廢水帶回近岸海域！',
    commanderPrompt:
      '【突發狀況提問 INJ-03】礁岩高壓沖洗產生含油廢水，漲潮恐回流近岸海域，請應變小組與清潔隊立即回報攔截圍堵與廢水回收處置！',
    replyTemplate:
      '收到突發狀況通報。已立即暫停高壓沖洗作業，於沖洗區下游增設片狀與捲狀吸油棉雙層攔截帶及臨時圍堰，並同步抽吸回收含油廢水裝桶密封，確認無回流風險後再行恢復清理。',
    impactedRoles: ['epa_team', 'clean', 'cga'],
    requiredAction: '於下游增設雙層吸油棉攔截帶與臨時圍堰，回收含油廢水。',
    spreadMultiplier: 1.62,
    etaMinutes: 15,
  },
];

export const HISTORICAL_HOTSPOTS: Record<ScenarioId, HistoricalHotspot[]> = {
  '115': [
    {
      id: 'hs1',
      coords: [25.1678, 121.7138],
      name: '外木山外海海漂油污熱區',
      count: 9,
      note: '101–115 年累計 9 件近岸海漂油膜與廢油桶通報事件。',
    },
    {
      id: 'hs2',
      coords: [25.1652, 121.7098],
      name: '大武崙澳底漁港港池熱區',
      count: 8,
      note: '漁船作業與港嘴潮流匯聚區，須優先攔截防油入港。',
    },
    {
      id: 'hs3',
      coords: [25.1640, 121.7068],
      name: '大武崙白沙灘敏感岸際',
      count: 7,
      note: '高敏感觀光沙灘與礁岩岸際，油污觸岸清理難度高。',
    },
  ],
};

export const SCENARIOS: Record<ScenarioId, ScenarioMapConfig> = {
  '115': {
    id: '115',
    yearLabel: '115 年大武崙外海演練',
    badge: '115 棄置油桶外洩',
    title: '大武崙漁港外海棄置油桶破損滲漏油污事件',
    location: '大武崙澳底漁港／大武崙白沙灘／外木山外海／湖海灣補給站',
    coordinateText: '東經 121°42\'52"、北緯 25°10\'07"（25.1686°N, 121.7144°E）',
    cause:
      '115年9月10日上午10時00分，民眾於大武崙漁港外海發現多個遭棄置油桶，其中部分油桶破損並持續滲漏油品，海面出現明顯油膜。',
    threshold:
      '第一級海洋油污染事件（非海難／海洋棄置；立即通報海保署「海洋環境管理平台」）',
    weatherBrief:
      '受風向、潮汐及海流影響，漂流油桶及油污正逐漸向鄰近大武崙港區與白沙灘岸際漂移。',
    platformCase: '大武崙外海發現多個遭棄置的油桶「測試」',
    platformType: '非海難／海洋棄置',
    center: [25.1658, 121.7105],
    defaultZoom: 15,
    bounds: [
      [25.1560, 121.6960],
      [25.1765, 121.7260],
    ],
    spillOrigin: [25.1686, 121.7144],
    spillRadiusMeters: 110,
    driftVector: [-0.0014, -0.0017],
    landmarks: [
      { coords: [25.1628, 121.7026], label: '湖海灣補給站' },
      { coords: [25.1636, 121.7068], label: '大武崙白沙灘' },
      { coords: [25.1645, 121.7098], label: '大武崙澳底漁港' },
      { coords: [25.1633, 121.7146], label: '喵喵咖啡／外木山大道' },
      { coords: [25.1616, 121.7186], label: '獅子公園' },
    ],
    commandPost: { coords: [25.1635, 121.7048], label: '前進指揮所（環保局冷區＋冷暖熱三區）' },
    fleet1Stage1: [25.1665, 121.7082],
    fleet2Stage1: [25.1658, 121.7120],
    fleet1Stage6: [25.1670, 121.7076],
    fleet2Stage6: [25.1674, 121.7118],
    fleet1Label: '環保艦隊第 1 組',
    fleet2Label: '環保艦隊第 2 組',
    nuannuanRoute: [
      [25.1605, 121.6986],
      [25.1620, 121.7012],
      [25.1631, 121.7034],
    ],
    nuannuanTruckCoords: [25.1618, 121.7008],
    cgaPerimeter: [
      [25.1634, 121.7042],
      [25.1641, 121.7069],
      [25.1648, 121.7094],
    ],
    cgaCones: [
      [25.1636, 121.7049],
      [25.1641, 121.7069],
      [25.1646, 121.7088],
    ],
    zones: {
      cold: { coords: [25.1635, 121.7048], radius: 135, label: '冷區｜前進指揮所與資材集結' },
      warm: { coords: [25.1638, 121.7058], radius: 85, label: '暖區｜除污洗消緩衝區' },
      hot: { coords: [25.1641, 121.7066], radius: 48, label: '熱區｜岸際除污作業區' },
      deconCorridor: [
        [25.1635, 121.7048],
        [25.1641, 121.7066],
      ],
    },
    samplingPoints: [
      { id: 'S1', coords: [25.1680, 121.7138], label: 'S1 外海源頭對照點' },
      { id: 'S2', coords: [25.1644, 121.7074], label: 'S2 大武崙白沙灘岸際點' },
      { id: 'S3', coords: [25.1660, 121.7106], label: 'S3 大武崙港嘴過渡帶點' },
    ],
    washerCoords: [25.1638, 121.7066],
    wasteStagingArea: { coords: [25.1631, 121.7038], label: '密封暫置區（緊鄰除污與車道）' },
  },
};
