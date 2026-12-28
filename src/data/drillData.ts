import type {
  HistoricalHotspot,
  InjectCard,
  InventoryItem,
  RoleDefinition,
  RoleId,
  ScenarioId,
  ScenarioMapConfig,
  StageDefinition,
  TaskOption,
  UnitTask,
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
    shortName: '環保局指揮官',
    name: '環保局（指揮官／管理員）',
    unit: '基隆市環境保護局',
    responsibilities:
      '發布狀況與階段更新、核定應變中心成立、下達任務分工、確認各單位回報並宣布狀況解除。',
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
    shortName: '產發處',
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
    shortName: '清潔隊／清運業者',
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
    '目前大武崙漁港外海監測正常，尚未發生棄置油桶外洩通報。請開啟右上角「邀請 QR Code」供各單位代表掃碼報到，待全員進入大廳後點擊「開始演練」正式啟動第一階段！',
  confirm115:
    '【操作提示】按下「開始演練」後，海面將立即出現棄置油桶滲漏情境與環保艦隊，並同步推播第一階段專屬任務卡至所有手機端。',
};

export const STAGES: StageDefinition[] = [
  {
    stage: 1,
    timeRange: '10:00–10:05',
    shortTitle: '事故通報',
    title: '第一階段｜事故發生與通報',
    broadcast115:
      '【狀況發布 10:00】115年9月10日上午10時00分，民眾於大武崙漁港外海發現多個遭棄置油桶，其中部分油桶破損並持續滲漏油品，海面已出現明顯油膜。油桶及油污受風向、潮汐及海流影響，正逐漸向鄰近港區與岸際漂移。請各相關單位依權責展開通報及應變作業。',
    confirm115:
      '【階段確認 10:05】收到。事故通報及應變聯繫機制已完成啟動，各相關單位均已投入應變，第一階段結束。',
    defaultTargetRoles115: ['epa_cmd', 'epa_team', 'industry', 'cga', 'fleet', 'clean'],
  },
  {
    stage: 2,
    timeRange: '10:05–10:15',
    shortTitle: '初期應變',
    title: '第二階段｜初期應變及現場勘查',
    broadcast115:
      '【狀況更新 10:05】各相關單位已投入應變，現正執行岸際警戒、海域勘查、船舶避讓及應變資材調度等作業。',
    confirm115:
      '【階段確認 10:15】收到。各單位已完成初期警戒、船舶避讓及事故海域初步勘查，第二階段結束。',
    defaultTargetRoles115: ['cga', 'fleet', 'industry', 'epa_team', 'clean', 'epa_cmd'],
  },
  {
    stage: 3,
    timeRange: '10:15–10:30',
    shortTitle: '災情研判',
    title: '第三階段｜成立應變中心及災情研判',
    broadcast115:
      '【狀況更新 10:15】環保局現成立應變中心，彙整各單位回報及現場資訊，進行污染情勢研判，並確認應變人力、資材及各單位任務分工。',
    confirm115:
      '【階段確認 10:30】各單位已完成災情研判、資源確認及任務分工，第三階段結束。',
    defaultTargetRoles115: ['epa_team', 'fleet', 'industry', 'cga', 'epa_cmd', 'clean'],
  },
  {
    stage: 4,
    timeRange: '10:30–10:55',
    shortTitle: '油桶圍堵',
    title: '第四階段｜廢棄油桶攔截、油污圍堵及回收',
    broadcast115:
      '【狀況更新 10:30】應變作業進入海面污染處置階段。環保艦隊執行廢棄油桶攔截、固定、打撈及攔油索布設；環保局同步執行海面油污回收及水質採樣。',
    confirm115:
      '【階段確認 10:55】目前廢棄油桶已完成攔截與打撈，海面油污亦已進行圍堵及回收；惟仍有部分油污接近或附著岸際，接續進入岸際除污及污染廢棄物處理階段，第四階段結束。',
    defaultTargetRoles115: ['fleet', 'epa_team', 'cga', 'industry', 'clean', 'epa_cmd'],
  },
  {
    stage: 5,
    timeRange: '10:55–11:15',
    shortTitle: '岸際除污',
    title: '第五階段｜岸際除污、採樣監測及廢棄物回收',
    broadcast115:
      '【狀況更新 10:55】海面油污已完成圍堵及回收，但部分油污已接近岸際，現進入岸際除污、採樣監測及污染廢棄物回收階段。',
    confirm115:
      '【階段確認 11:15】岸際油污已完成清除，水樣及油樣均已完成採集，廢棄油桶及污染廢棄物亦已完成分類與暫置；接續進入狀況解除及災後復原階段，第五階段結束。',
    defaultTargetRoles115: ['epa_team', 'fleet', 'clean', 'cga', 'industry', 'epa_cmd'],
  },
  {
    stage: 6,
    timeRange: '11:15–11:25',
    shortTitle: '狀況解除',
    title: '第六階段｜狀況解除、災後復原',
    broadcast115:
      '【狀況更新 11:15】經各單位持續處置，海面及岸際污染已獲控制，現進入狀況解除及災後復原階段。',
    confirm115:
      '【推演結束 11:25】污染狀況已解除，請各單位依分工辦理後續復原作業，相關應變處置及檢討事項將另行彙整。本次兵棋推演順利結束，感謝各參演單位的配合與協助。',
    defaultTargetRoles115: ['epa_team', 'fleet', 'cga', 'industry', 'clean', 'epa_cmd'],
  },
];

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
    impactedRoles: ['epa_team', 'fleet', 'cga', 'epa_cmd'],
    requiredAction: '岸際組立即改採 4 號櫃「拋繩槍」牽引攔油索或協調艦隊 1 組調整固定點。',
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
    impactedRoles: ['epa_cmd', 'fleet', 'epa_team', 'industry', 'clean'],
    requiredAction: '加派第二道近海型攔油索圍堵，指揮官啟動二級應變（區域聯防）升級評估。',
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
    impactedRoles: ['epa_team', 'clean', 'cga', 'epa_cmd'],
    requiredAction: '立即於沖洗區下游增設片狀／捲狀吸油棉雙層攔截帶與臨時圍堰，嚴防回流。',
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

// Per-session randomized option order cache so options never jump during clicks, yet never hardcode correct option first
const optionOrderCache: Record<string, string[]> = {};

function shuffleTaskOptions(cacheKey: string, rawOptions: TaskOption[]): TaskOption[] {
  if (!rawOptions || rawOptions.length <= 1) return rawOptions;
  if (!optionOrderCache[cacheKey]) {
    const ids = rawOptions.map((o) => o.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    optionOrderCache[cacheKey] = ids;
  }
  const order = optionOrderCache[cacheKey];
  return order.map((id) => rawOptions.find((o) => o.id === id)).filter((x): x is TaskOption => Boolean(x));
}

interface RawTaskSpec {
  scriptTime: string;
  title: string;
  prompt115: string;
  options: TaskOption[];
  fieldLabel: string;
  fieldDefault: string;
  sopHint: string;
  enablePlatformReport?: boolean;
}

const INJECT_TASK_SPECS: Record<string, RawTaskSpec> = {
  inj_wind: {
    scriptTime: '突發 INJ-01',
    title: '【突發流程插單 INJ-01】陣風增強無人機停飛・改採拋繩槍備援',
    prompt115:
      '陣風驟增至 7 級導致無人機無法起飛引線，油膜正加速逼近大武崙白沙灘！請立即回報現場備援處置方案：',
    options: [
      { id: 'a', isCorrect: true, label: '立即中止無人機起飛，改啟用 4 號貨櫃「拋繩槍（2 支）」牽引攔油索並協調艦隊第 1 組調整海上錨定點', detail: '符合特殊岸際應變作業指引，確保安全並守住圍堵時效' },
      { id: 'b', isCorrect: false, label: '先請無人機飛手降低飛行高度硬闖 7 級陣風嘗試拋繩，避免延誤進度', detail: '強風墜機將危及現場人員安全並錯失攔截黃金時間' },
      { id: 'c', isCorrect: false, label: '因無人機無法作業即暫停攔油索牽引，等待 2 小時後風勢減弱再重新布索', detail: '油膜將直接衝擊大武崙白沙灘造成嚴重岸際污染' },
      { id: 'd', isCorrect: false, label: '請岸際人員不著救生裝備直接徒手涉水入海拉引攔油索頭', detail: '強風湧浪下徒手涉水極易發生落海工安意外' },
    ],
    fieldLabel: '改採拋繩槍支數與錨定點回報',
    fieldDefault: '啟用 4 號櫃拋繩槍 2 支，已重新固定索頭',
    sopHint: '突發流程：強風停飛無人機 → 立即切換 4 號櫃拋繩槍 → 回報指揮所後即可解除 INJ-01 警報。',
  },
  inj_sec: {
    scriptTime: '突發 INJ-02',
    title: '【突發流程插單 INJ-02】油桶二次翻覆面積加倍・加派攔油索與升級評估',
    prompt115:
      '外海湧浪致另 2 只油桶翻覆破裂，油污面積瞬間加倍！請立即回報增援與防線補強處置：',
    options: [
      { id: 'a', isCorrect: true, label: '立即加派第二道近海型攔油索擴大外圍圍堵，並通報海保署啟動區域聯防／二級應變升級評估', detail: '即時擴大圍堵半徑並爭取中央與鄰近縣市資材支援' },
      { id: 'b', isCorrect: false, label: '維持原單道攔油索不加派資材，先觀察半小時看油膜是否自然消散', detail: '單道攔油索無法承載倍增油量，將造成破口大面積外洩' },
      { id: 'c', isCorrect: false, label: '未經指揮官核准直接於近岸大量噴灑化學除油劑加速乳化', detail: '違反除油劑施用管制規範並造成近岸生態二次毒害' },
      { id: 'd', isCorrect: false, label: '放棄外海圍堵並將艦隊先行撤回港內，改等油污全數上岸後再撿拾', detail: '岸際礁岩與沙灘除污難度與成本遠高於海面圍堵' },
    ],
    fieldLabel: '增援攔油索與升級通報回報',
    fieldDefault: '加派第二道攔油索並已通報海保署啟動二級評估',
    sopHint: '突發流程：油污面積加倍 → 加派第二道攔油索＋啟動二級評估 → 回報指揮所後解除警報。',
  },
  inj_runoff: {
    scriptTime: '突發 INJ-03',
    title: '【突發流程插單 INJ-03】礁岩含油廢水回流海域風險・緊急防回流圍堰',
    prompt115:
      '大武崙礁岩區高壓沖洗產生含油逕流，漲潮湧浪恐將廢水帶回海域！請立即回報防回流處置：',
    options: [
      { id: 'a', isCorrect: true, label: '立即調降或暫停高壓沖洗，於沖洗區下游增設雙層片狀／捲狀吸油棉攔截帶與臨時圍堰，並抽吸回收含油廢水', detail: '徹底攔截含油逕流、杜絕清洗廢水回流海域' },
      { id: 'b', isCorrect: false, label: '加大高壓水槍水壓把礁岩含油廢水直接沖散進大海稀釋', detail: '嚴重造成二次海洋污染，違反岸際除污準則' },
      { id: 'c', isCorrect: false, label: '繼續沖洗並放任含油廢水自然滲入沙灘底層，不另鋪吸油棉攔截', detail: '油污滲入沙層將導致長期殘留與後續潮汐再釋出' },
      { id: 'd', isCorrect: false, label: '直接挖開沙溝將含油廢水引流至鄰近雨水排水溝排走', detail: '將污染導入港區與公共排水系統，擴大污染範圍' },
    ],
    fieldLabel: '下游防回流攔截與集液量回報',
    fieldDefault: '下游已完成雙層吸油棉圍堰，含油廢水零回流',
    sopHint: '突發流程：含油廢水回流風險 → 立即下游雙層吸油棉攔截＋集液抽吸 → 回報後解除警報。',
  },
};

const STAGE_TASK_BANK: Record<number, Partial<Record<RoleId, RawTaskSpec>>> = {
  1: {
    epa_cmd: {
      scriptTime: '10:00',
      title: '狀況發布、事件分級督導與聯防啟動',
      prompt115: '10:00 民眾通報大武崙外海發現多個遭棄置油桶滲漏，請發布狀況並督導第一階段通報與分級啟動。',
      options: [
        { id: 'a', isCorrect: true, label: '立即發布狀況並依第一級海洋油污染事件啟動應變，督導登錄海保署「海洋環境管理平台」及通知各聯防單位出勤', detail: '符合海污應變黃金時效與法定通報程序' },
        { id: 'b', isCorrect: false, label: '先等待 2 小時確認油污是否自行被海流帶離外海，再決定是否通報海保署', detail: '錯失初期黃金攔截時機，將導致油膜直撲白沙灘' },
        { id: 'c', isCorrect: false, label: '僅由環保局內部自行處理，暫不通知岸巡單位、產發處與環保艦隊', detail: '單一機關缺乏海上船艇與岸際交管能量，無法有效圍堵' },
        { id: 'd', isCorrect: false, label: '直接口頭宣布啟動最高層級全國動員並封閉整個基隆商港', detail: '未依事件分級比例原則處置，造成港務癱瘓與資源錯置' },
      ],
      fieldLabel: '核定層級與確認時間',
      fieldDefault: '第一級海洋油污染事件（10:05 確認）',
      sopHint: '確認座標、分級判定、登錄平台並通知聯防單位。',
    },
    epa_team: {
      scriptTime: '10:01',
      title: '事故確認、分級判定與海保署平台通報',
      enablePlatformReport: true,
      prompt115: '【10:01 群組提問】請環保局應變小組回報目前事故確認、事件分級、通報及資材整備情形。',
      options: [
        { id: 'a', isCorrect: true, label: '已確認事故地點座標為東經121度42分52秒、北緯25度10分7秒，初判屬第一級海洋油污染事件，已上傳海保署「海洋環境管理平台」並通知岸巡、產發處及環保艦隊，海污小組完成集結整備', detail: '精準核對座標、完成法定平台上傳並同步啟動聯防' },
        { id: 'b', isCorrect: false, label: '僅記錄民眾口述「大武崙外海」未核對精確經緯度，尚未登錄海保署平台即原地待命', detail: '缺乏精確座標會延誤艦隊搜尋定位，且漏報海保署平台' },
        { id: 'c', isCorrect: false, label: '初判僅為一般海漂垃圾不需通報海保署，僅派 1 人騎機車前往岸邊拍照', detail: '誤判污染等級將錯失海上油桶攔截時機' },
        { id: 'd', isCorrect: false, label: '尚未集結資材與通知聯防單位，打算等艦隊打撈完油桶後再補填通報單', detail: '違反即時通報原則且延誤暖暖貨櫃屋資材調度' },
      ],
      fieldLabel: '確認事故座標',
      fieldDefault: '東經121°42\'52"、北緯25°10\'07"',
      sopHint: '務必點擊下方「一鍵模擬上傳海保署通報單」！',
    },
    industry: {
      scriptTime: '10:02',
      title: '港區船舶管制及避讓回報',
      prompt115: '【10:02 群組提問】請產業發展處回報港區船舶管制及避讓情形。',
      options: [
        { id: 'a', isCorrect: true, label: '已掌握大武崙漁港狀況，並通知附近漁船及作業船舶避開污染海域；港區動態將持續同步回報', detail: '即時避讓可避免漁船螺旋槳攪動油膜並保留作業水域' },
        { id: 'b', isCorrect: false, label: '僅於漁會佈告欄張貼紙本公告，未透過無線電或漁會廣播聯繫海上漁船', detail: '海上作業漁船無法及時獲知訊息，恐誤闖污染區' },
        { id: 'c', isCorrect: false, label: '下令港內全部漁船立即全速出港駛過事故海域以避開油污', detail: '全速穿梭會攪散油膜加速乳化並釀成航道壅塞' },
        { id: 'd', isCorrect: false, label: '評估油桶仍在外海，暫不通知漁船避讓亦不回報港區船舶動態', detail: '缺乏船舶控管將影響環保艦隊出港與後續布索安全' },
      ],
      fieldLabel: '掌握港內船舶數',
      fieldDefault: '32 艘（已完成避讓通知）',
      sopHint: '即時掌握船況並通知漁船避開污染海域。',
    },
    cga: {
      scriptTime: '10:03',
      title: '岸際警戒及人車管制準備回報',
      prompt115: '【10:03 群組提問】請岸巡單位回報岸際警戒及人車管制準備情形。',
      options: [
        { id: 'a', isCorrect: true, label: '已派員趕往現場，備妥黃色警戒線與交管器材，準備執行岸際警戒及人車管制', detail: '搶先抵達現場控管秩序，確保應變車動線暢通' },
        { id: 'b', isCorrect: false, label: '暫留大武崙安檢所觀看監視器畫面，等確定油污觸岸再派員出門', detail: '圍觀遊客與車輛將迅速佔滿車道，阻礙器材車進場' },
        { id: 'c', isCorrect: false, label: '先全面封鎖湖海路雙向聯外道路，連環保局應變貨車亦暫緩放行', detail: '未保留救災專用通道，將嚴重拖延防污資材到位' },
        { id: 'd', isCorrect: false, label: '僅派員口頭驅離沙灘泳客，未攜帶實體警戒線與交通錐', detail: '缺乏實體警戒區隔無法有效防止非相關人員誤入熱區' },
      ],
      fieldLabel: '先遣出勤警力',
      fieldDefault: '6 員（海巡 118 聯防啟動）',
      sopHint: '第一時間趕赴現場預置人車管制。',
    },
    fleet: {
      scriptTime: '10:04',
      title: '環保艦隊出港海域勘查回報',
      prompt115: '【10:04 群組提問】請環保艦隊回報海域勘查情形。',
      options: [
        { id: 'a', isCorrect: true, label: '船艇已出發前往事故海域，抵達後將立即確認油桶數量、漏油情形及漂移方向', detail: '1 組先遣出海勘查回報情資、2 組同步整備待命' },
        { id: 'b', isCorrect: false, label: '未經指揮官許可即先行於港嘴自行大量噴灑化學除油劑', detail: '違反近岸除油劑管制規定並傷害港區生態' },
        { id: 'c', isCorrect: false, label: '暫不出港，僅由船長在碼頭以望遠鏡目測外海狀況回報', detail: '岸邊目測無法精準判定油桶破損數與油膜漂移趨勢' },
        { id: 'd', isCorrect: false, label: '未攜帶無線電與紀錄器材即單船高速駛向油污區中央', detail: '失聯風險高且高速航行將打散油膜不利圍堵' },
      ],
      fieldLabel: '出勤工作船數',
      fieldDefault: '2 艘（第1組攔截、第2組待命）',
      sopHint: '出港勘查並即刻回報油桶數與漂移方向。',
    },
    clean: {
      scriptTime: '10:04',
      title: '含油廢棄物清運整備待命',
      prompt115: '請環保局清潔隊／合格清運業者回報防滲漏密封桶、耐油太空包與不透水布整備情形。',
      options: [
        { id: 'a', isCorrect: true, label: '已備妥耐油太空包、防滲漏密封桶、雙層不透水布與分類標示卡，並通知合格清運車待命', detail: '預先整備防滲容器可確保後續回收油品零滴漏' },
        { id: 'b', isCorrect: false, label: '直接派遣一般家用垃圾壓縮車準備清運含油吸油棉與破損油桶', detail: '嚴禁混入一般壓縮車，有滲油污染路面與燃爆風險' },
        { id: 'c', isCorrect: false, label: '待演練結束隔日上班時間再聯繫合格清運業者與調度容器', detail: '將導致含油廢棄物滯留岸際造成二次滲漏' },
        { id: 'd', isCorrect: false, label: '僅準備一般薄型黑色塑膠袋裝填回收油品與油棉', detail: '一般塑膠袋遇油易破損滲漏，不符防滲貯存規範' },
      ],
      fieldLabel: '整備密封容器數',
      fieldDefault: '20 組（雙層不透水布就位）',
      sopHint: '含油廢棄物須與一般垃圾嚴格分離並備妥防滲容器。',
    },
  },
  2: {
    cga: {
      scriptTime: '10:07',
      title: '岸際黃色警戒線與岸壁巡查回報',
      prompt115: '【10:07 群組提問】請岸巡單位回報現場警戒、人車管制及岸壁巡查情形。',
      options: [
        { id: 'a', isCorrect: true, label: '已於岸際拉設黃色警戒線並管制非相關人員進入，現場應變車輛通道維持暢通；後續將持續巡查岸壁是否有油污附著', detail: '兼顧人員安全管制與應變車道暢通，並持續掌握岸壁狀況' },
        { id: 'b', isCorrect: false, label: '僅口頭勸導遊客不要靠近沙灘，未拉設實體黃色警戒線與交通錐', detail: '民眾仍易跨入作業區干擾除污或滑倒受傷' },
        { id: 'c', isCorrect: false, label: '將所有聯外入口完全封閉，致使暖暖貨櫃屋器材車卡在管制線外無法進場', detail: '未預留應變車輛專用通道將延誤器材裝卸' },
        { id: 'd', isCorrect: false, label: '拉設警戒線後全體退回安檢所吹冷氣，未留人值守與巡查岸壁', detail: '無人看守警戒線易遭跨越，且無法及時發現油污附著' },
      ],
      fieldLabel: '黃色警戒線長度',
      fieldDefault: '180 公尺（車道暢通）',
      sopHint: '警戒線須兼顧管制民眾與暢通救災車道。',
    },
    fleet: {
      scriptTime: '10:09',
      title: '油桶／油膜範圍與漂移方向勘查',
      prompt115: '【10:09 群組提問】請環保艦隊回報油桶數量、漏油、漂移及油污範圍勘查結果。',
      options: [
        { id: 'a', isCorrect: true, label: '船艇已抵達事故海域，發現多個油桶隨海流漂移且部分滲油，已完成油污範圍與現場紀錄，建議優先於油污擴散方向進行攔截', detail: '上風安全距離勘查並精準標定擴散前緣' },
        { id: 'b', isCorrect: false, label: '直接高速衝入濃油帶中央反覆繞圈，測試油膜厚度與黏稠度', detail: '船尾螺旋槳會將油膜打散加速乳化，大幅提高回收難度' },
        { id: 'c', isCorrect: false, label: '未作防漏固定即直接將破損滲油的油桶硬拖回漁港內泊位', detail: '拖行過程沿途滴漏將把外海污染帶入整個漁港港池' },
        { id: 'd', isCorrect: false, label: '僅清點油桶數量即返航，未紀錄海面油膜範圍與漂移方向', detail: '缺乏漂移趨勢情資將使指揮所無法規劃攔油索陣位' },
      ],
      fieldLabel: '油膜估算面積／漂移方向',
      fieldDefault: '約 2.2 公頃，向西南岸際漂移',
      sopHint: '上風側勘查並標定油膜擴散方向。',
    },
    industry: {
      scriptTime: '10:11',
      title: '港區作業協調及應變空間整備',
      prompt115: '【10:11 群組提問】請產業發展處回報港區作業協調及應變空間整備情形。',
      options: [
        { id: 'a', isCorrect: true, label: '港區作業已完成協調，周邊漁船均已避開污染海域，並已預留港邊空間供應變車輛及船艇使用', detail: '確保卸貨與艦隊裝載攔油索碼頭完全淨空' },
        { id: 'b', isCorrect: false, label: '僅通知漁船避開外海，但未淨空港邊空間，導致漁具與漁船卡住應變貨車動線', detail: '將延誤攔油索與大型機具下水部署時間' },
        { id: 'c', isCorrect: false, label: '開放釣客與卸魚貨車照常使用大武崙碼頭作業，僅請大家自行閃避應變人員', detail: '人車混雜具高度安全風險且阻礙資材集結' },
        { id: 'd', isCorrect: false, label: '要求所有漁船全部靠泊在應變碼頭同一側以方便統一管理', detail: '直接佔用應變船艇靠泊與吊掛空間' },
      ],
      fieldLabel: '預留作業泊位區',
      fieldDefault: '安檢所前碼頭 30 公尺淨空',
      sopHint: '預留應變車與艦隊裝卸專用空間。',
    },
    epa_cmd: {
      scriptTime: '10:15',
      title: '第二階段確認與前進指揮所選址',
      prompt115: '各單位已完成初期警戒、船舶避讓與海域勘查，請核定前進指揮所開設位置並結束第二階段。',
      options: [
        { id: 'a', isCorrect: true, label: '確認各單位完成初期應變，核定於上風側安全冷區（湖海灣補給站周邊）開設前進指揮所', detail: '上風冷區可遠離揮發油氣且鄰近車道便於調度' },
        { id: 'b', isCorrect: false, label: '將前進指揮所緊鄰下風側油污逼岸礁岩處開設，方便近距離觀看油膜', detail: '下風側油氣濃重且位於熱區，嚴重危害指揮人員安全' },
        { id: 'c', isCorrect: false, label: '不開設現場前進指揮所，全程僅靠市區辦公室電話遙控現場作業', detail: '缺乏現場統一指揮協調點，跨單位動線易混亂' },
        { id: 'd', isCorrect: false, label: '將指揮所設於低窪潮間帶沙灘上，未考量漲潮水位與供電通訊', detail: '漲潮淹水風險高且缺乏車道接駁與通聯穩定度' },
      ],
      fieldLabel: '核定指揮所地點',
      fieldDefault: '湖海灣補給站旁（上風冷區）',
      sopHint: '前進指揮所必設於上風側冷區。',
    },
    clean: {
      scriptTime: '10:14',
      title: '暫置區勘選與不透水布鋪設',
      prompt115: '請清潔隊回報含油廢棄物專用暫置區勘選與防滲漏準備情形。',
      options: [
        { id: 'a', isCorrect: true, label: '已擇定鄰近除污區與車道之平坦處，鋪設雙層不透水布與沙包防溢堤備用', detail: '兼顧搬運動線短、清運車好進出與地面零滲油' },
        { id: 'b', isCorrect: false, label: '直接將暫置區設在低窪沙灘潮間帶，方便就近丟棄沾油吸油棉', detail: '漲潮湧浪會將含油廢棄物沖回海裡造成二次污染' },
        { id: 'c', isCorrect: false, label: '將暫置區設於數公里外的市區停車場，要求人員徒步來回搬運', detail: '距離過遠大幅拖慢除污節奏且沿途易滴漏油污' },
        { id: 'd', isCorrect: false, label: '選擇柏油路旁空地直接堆放油桶，不鋪設不透水布與圍堤', detail: '破損油桶滲油將直接污染道路並流入雨水溝' },
      ],
      fieldLabel: '暫置區面積',
      fieldDefault: '25 平方公尺（雙層不透水布＋防溢堤）',
      sopHint: '暫置區必備不透水阻隔與防溢堤。',
    },
  },
  3: {
    epa_team: {
      scriptTime: '10:15',
      title: '冷／暖／熱區劃設與風向潮汐研判',
      prompt115: '【10:15 群組提問】請環保局應變小組回報現場分區、風向潮汐研判及資源到位情形。',
      options: [
        { id: 'a', isCorrect: true, label: '現場已完成冷區、暖區、熱區及防污走道劃設（著黃色 C 級防護衣）；經評估風向潮汐研判油污有向岸際擴散趨勢，應變人力及資材均已到位', detail: '完整建立三區隔離、洗消動線與情勢研判' },
        { id: 'b', isCorrect: false, label: '為節省時間未劃分冷暖熱區與洗消點，人員直接踩著沾油雨鞋進出前進指揮所', detail: '將污染帶入冷區造成嚴重交叉污染' },
        { id: 'c', isCorrect: false, label: '僅參考昨日天氣預報未核對當日潮汐與現場風向，研判油污會自行飄向外海', detail: '誤判漂移方向將導致岸際防護部署完全錯誤' },
        { id: 'd', isCorrect: false, label: '人員僅著一般短袖制服進入熱區作業，未穿戴 C 級防護衣與耐油手套', detail: '油品接觸與揮發氣體將危害第一線人員健康安全' },
      ],
      fieldLabel: '風向潮汐研判與無線電測試',
      fieldDefault: '油污向岸擴散，10 支無線電通聯清晰',
      sopHint: '冷暖熱三區隔離＋防污走道是安全除污核心。',
    },
    fleet: {
      scriptTime: '10:19',
      title: '打撈與海面圍堵裝備整備確認',
      prompt115: '【10:19 群組提問】請環保艦隊確認執行油桶固定、打撈及海面圍堵所需裝備是否完成整備。',
      options: [
        { id: 'a', isCorrect: true, label: '船艇、打撈網、繩索及近海型攔油索（4 條 80m）均已整備完畢並完成無線電對頻，隨時可執行固定打撈與布索圍堵', detail: '裝備與通聯雙重確認，確保階段四無縫展開圍堵' },
        { id: 'b', isCorrect: false, label: '充氣式攔油索尚未充氣檢查氣密，打算開到外海再臨時找打氣機', detail: '現場漏氣將導致階段四無法及時封口圍堵' },
        { id: 'c', isCorrect: false, label: '僅帶吸油棉未攜帶打撈網與固定繩索，打算靠船身直接頂推漂流油桶', detail: '船身撞擊易使腐蝕油桶破裂加劇漏油' },
        { id: 'd', isCorrect: false, label: '船艇無線電未與前進指揮所切換至同一頻道，改以手機簡訊聯絡', detail: '海上訊號不穩且簡訊延遲，無法配合雙船同步拉索' },
      ],
      fieldLabel: '整備攔油索長度',
      fieldDefault: '80 公尺（4 條 90cm×20m）',
      sopHint: '確認船艇、網具與攔油索均就位並完成對頻。',
    },
    industry: {
      scriptTime: '10:21',
      title: '港區圖資提供及船舶進出管理',
      prompt115: '【10:21 群組提問】請產業發展處回報港區圖資及船舶進出管理情形。',
      options: [
        { id: 'a', isCorrect: true, label: '港區泊位、水深與保育區敏感圖資已提供予應變中心，並將持續配合管理港區船隻進出', detail: '支援指揮所研判優先防護熱區並確保航道安全' },
        { id: 'b', isCorrect: false, label: '尚未彙整港區圖資，且認為外海油污離港還有距離，提前放行漁船自由進出', detail: '進出漁船易撞擊即將布設的攔油索造成破口' },
        { id: 'c', isCorrect: false, label: '僅提供多年前舊版港區簡圖，未標註鄰近生態保育區範圍', detail: '缺漏敏感區域圖資恐導致防護順序失準' },
        { id: 'd', isCorrect: false, label: '未與海巡安檢所同步管制名單，導致港區船隻進出資訊各自為政', detail: '跨機關資訊不同步易產生航管漏洞' },
      ],
      fieldLabel: '提供圖資項目',
      fieldDefault: '港區泊位圖與保育區敏感圖資',
      sopHint: '提供正確港區圖資並持續管制船舶進出。',
    },
    cga: {
      scriptTime: '10:23',
      title: '岸際警戒及消波塊漂移巡查',
      prompt115: '【10:23 群組提問】請岸巡單位回報岸際警戒及油污漂移巡查情形。',
      options: [
        { id: 'a', isCorrect: true, label: '目前岸際警戒及人員進出管制作業正常，將持續巡查岸壁及消波塊，掌握油污是否向岸際漂移', detail: '維持入口管制同時掌握下風側消波塊油污動態' },
        { id: 'b', isCorrect: false, label: '停止岸壁與消波塊巡查，只留 1 名人員站在停車場入口看守', detail: '恐錯失油污逼近消波塊的第一時間預警' },
        { id: 'c', isCorrect: false, label: '允許媒體記者與民眾進入黃色警戒線內拍攝消波塊與指揮所', detail: '非相關人員進入管制區具滑倒與干擾應變風險' },
        { id: 'd', isCorrect: false, label: '見海面暫時風平浪靜即先拆除一半黃色警戒線以利遊客通行', detail: '油污仍向岸漂移中，過早撤除警戒極為危險' },
      ],
      fieldLabel: '岸壁／消波塊巡查狀態',
      fieldDefault: '尚未觸岸，持續巡查中',
      sopHint: '同步維持入口管制與岸壁機動巡查。',
    },
    epa_cmd: {
      scriptTime: '10:28',
      title: '10:28 下達跨單位聯防總任務',
      prompt115: '【10:28 任務下達】依各單位回報及災情研判結果，請下達第四階段分工並可推播 10:29 任務確認。',
      options: [
        { id: 'a', isCorrect: true, label: '正式下達四大分工：一、環保艦隊優先油桶打撈及海面攔油索布設；二、環保局油污回收採樣及岸際防護；三、岸巡持續警戒；四、產發處船舶管制', detail: '明確分工並同步各單位任務確認，無縫進入階段四' },
        { id: 'b', isCorrect: false, label: '放棄海上油桶攔截與布索，改由所有單位在沙灘等油污全數上岸再清理', detail: '大幅增加岸際除污難度與海洋生態衝擊' },
        { id: 'c', isCorrect: false, label: '未明確區分各單位分工，僅指示大家「到海邊各自看情況幫忙」', detail: '權責不清將導致資源重疊與關鍵任務漏接' },
        { id: 'd', isCorrect: false, label: '指派無海上作業裝備的清潔隊與岸巡人員直接下海拖曳攔油索', detail: '違反各單位專業權責分工並危及人員安全' },
      ],
      fieldLabel: '統一救災頻道',
      fieldDefault: 'CH-01 主指揮／CH-02 海上作業',
      sopHint: '10:28 下達分工後進入階段四。',
    },
    clean: {
      scriptTime: '10:25',
      title: '專用暫置區就位與聯單預備',
      prompt115: '請清潔隊回報暫置區防滲漏布置與清運聯單預備情形。',
      options: [
        { id: 'a', isCorrect: true, label: '專用暫置區完成雙層不透水布、分類標示牌與防溢圍堤，清運聯單與合格清運車均已待命就緒', detail: '除污前完整就緒，確保階段四、五回收物即時納管' },
        { id: 'b', isCorrect: false, label: '尚未布置暫置區，打算等油桶全部打撈上岸後再臨時找空地堆放', detail: '破損油桶上岸後無處安全放置將釀成碼頭滲油' },
        { id: 'c', isCorrect: false, label: '未準備分類標示卡，計畫將回收廢油、吸油棉與一般垃圾全數裝同一大桶', detail: '混裝違反廢棄物分類貯存與後續合法清運規定' },
        { id: 'd', isCorrect: false, label: '未預備清運聯單，打算口頭點交給民營貨車運走處理', detail: '不符事業廢棄物追蹤聯單管理法規' },
      ],
      fieldLabel: '暫置承載量能',
      fieldDefault: '3,000 公斤／20 桶',
      sopHint: '除污展開前暫置區須先就位。',
    },
  },
  4: {
    fleet: {
      scriptTime: '10:34–10:39',
      title: '1 組油桶固定打撈布索 ＋ 2 組噴灑待命',
      prompt115: '【10:34／10:39 群組提問】請環保艦隊 1 組回報油桶固定打撈及攔油索布設，2 組回報除油劑噴灑設備（清水模擬）待命情形。',
      options: [
        { id: 'a', isCorrect: true, label: '【1 組】已用打撈網與繩索固定漂流油桶防二次漏油，破損油桶陸續打撈並於擴散邊界布設橘色攔油索；【2 組】噴灑設備（清水模擬）整備待命，依指示投入作業', detail: '確實雙船拉索圍堵擴散邊界，且 2 組遵守授權待命原則' },
        { id: 'b', isCorrect: false, label: '尚未布設攔油索即由 2 組自行於近岸淺水區大量噴灑化學除油劑', detail: '未經核准且近岸噴灑除油劑將嚴重毒害底棲生態' },
        { id: 'c', isCorrect: false, label: '僅用單船將攔油索直線拉在油桶後方，未沿油污朝岸擴散邊界圍堵', detail: '未封住向岸擴散前緣，油膜將從側翼繞過直撲沙灘' },
        { id: 'd', isCorrect: false, label: '強行用鐵鉤刺穿破損油桶以便拉上船甲板', detail: '刺穿油桶將引發桶內殘油瞬間大量湧出造成二次漏油' },
      ],
      fieldLabel: '布設攔油索與 2 組狀態',
      fieldDefault: '擴散邊界 80m 雙船圍堵完成；2 組清水模擬待命',
      sopHint: '2 組噴灑設備（清水模擬）須待指揮官授權啟用。',
    },
    epa_team: {
      scriptTime: '10:42',
      title: '海面攔截、無人機／拋繩槍引線與岸際整備',
      prompt115: '【10:42 群組提問】請環保局應變小組回報海面油污攔截、引線固定（強風切換拋繩槍）、採樣及岸際防護準備。',
      options: [
        { id: 'a', isCorrect: true, label: '已布放攔油索及吸油棉攔截海面油污（強風時改採 4 號櫃拋繩槍牽引），並完成水質採樣；岸際防護組已備妥吸油棉、撈油杓及高壓沖洗機', detail: '靈活運用無人機／拋繩槍並提前完成岸際除污整備' },
        { id: 'b', isCorrect: false, label: '遇強風無法飛無人機時堅持硬飛，亦未從 4 號櫃取出拋繩槍備援', detail: '無人機墜毀危及安全且錯失岸端攔油索固定時機' },
        { id: 'c', isCorrect: false, label: '只顧著搬運吸油棉，完全遺漏海面初期水質與油樣採集作業', detail: '缺少初期背景油樣將影響後續污染比對與追蹤' },
        { id: 'd', isCorrect: false, label: '將片狀吸油棉直接隨手丟入海面未加繫繩回收，任其隨波漂流', detail: '未回收的沾油吸油棉本身會變成新的海洋廢棄物' },
      ],
      fieldLabel: '岸端引線方式',
      fieldDefault: '依風速採無人機引繩／拋繩槍 2 支備援',
      sopHint: '陣風增強時 4 號櫃拋繩槍即為關鍵替代工具。',
    },
    epa_cmd: {
      scriptTime: '10:55',
      title: '海面圍堵管制與銜接岸際除污判定',
      prompt115: '請確認海面油桶打撈、攔油索圍堵成效，評估 2 組待命狀態並核定進入第五階段岸際除污。',
      options: [
        { id: 'a', isCorrect: true, label: '確認廢棄油桶完成打撈、海面油污已圍堵回收（2 組維持待命）；惟部分油污接近岸際，核定進入第五階段岸際除污與廢棄物處理', detail: '動態掌握海面與岸際情勢，無縫銜接下一階段' },
        { id: 'b', isCorrect: false, label: '見主油膜已圍堵即忽略逼近沙灘之殘油，直接宣布全體收隊結束演練', detail: '未清除岸際殘油將造成沙灘與礁岩長期污染' },
        { id: 'c', isCorrect: false, label: '未經評估直接核准於近岸沙灘礁岩區大面積噴灑化學除油劑', detail: '近岸淺水區施用除油劑易造成嚴重生態二次傷害' },
        { id: 'd', isCorrect: false, label: '要求環保艦隊立即收回所有攔油索，改把船艇全部停回港內休息', detail: '海面殘油未完全控制前提前撤索將致油污再度擴散' },
      ],
      fieldLabel: '研判海面圍堵率',
      fieldDefault: '88%（轉入階段五岸際除污）',
      sopHint: '遇二次漏油須即時增援第二道攔油索。',
    },
    cga: {
      scriptTime: '10:45',
      title: '拋繩槍射界淨空與碼頭安全戒護',
      prompt115: '攔油索牽引與油桶吊掛期間，請岸巡單位回報射界淨空與安全戒護情形。',
      options: [
        { id: 'a', isCorrect: true, label: '已全面淨空拋繩槍射界與油桶吊掛作業半徑，嚴禁無關人車與船隻靠近圍堵區', detail: '嚴守工安戒護半徑，確保拋繩與吊掛零意外' },
        { id: 'b', isCorrect: false, label: '開放圍觀民眾站於防波堤旁近距離拍攝拋繩槍發射畫面', detail: '拋繩彈具高速衝擊力，誤傷民眾風險極高' },
        { id: 'c', isCorrect: false, label: '未清場即允許作業區旁有慢跑遊客穿越防污走道', detail: '人員誤入作業區除滑倒外更會把油污帶出熱區' },
        { id: 'd', isCorrect: false, label: '將警戒範圍縮減至僅 2 公尺，讓無關車輛緊貼吊掛機具停放', detail: '安全距離嚴重不足，影響重機具迴轉與吊掛安全' },
      ],
      fieldLabel: '射界淨空確認',
      fieldDefault: '全區淨空完成，零無關人員進入',
      sopHint: '確保拋繩槍與吊掛作業區完全淨空。',
    },
    industry: {
      scriptTime: '10:46',
      title: '攔油索封口期間漁船改道協管',
      prompt115: '港嘴／外海布設攔油索期間，請產業發展處回報漁船暫避與泊位調整協調情形。',
      options: [
        { id: 'a', isCorrect: true, label: '已協調返航漁船暫避外錨地或鄰近泊位，確保無任何船隻壓過或撞擊攔油索', detail: '完整守護海面攔油索弧線不被破壞' },
        { id: 'b', isCorrect: false, label: '同意急著卸魚的漁船慢速壓過橘色攔油索直接進港', detail: '船底螺旋槳將直接絞斷撕裂攔油索致油膜全面外洩' },
        { id: 'c', isCorrect: false, label: '要求艦隊先解開攔油索讓漁船排隊進港，進完再重新拉起', detail: '解索瞬間油膜將順流灌入港池，前功盡棄' },
        { id: 'd', isCorrect: false, label: '未通知外海準備返航之漁船，任其自行接近攔油索外圍等候', detail: '多船聚集外圍易造成碰撞並捲動周邊油膜' },
      ],
      fieldLabel: '改道暫避漁船數',
      fieldDefault: '5 艘已協調改泊暫避',
      sopHint: '嚴禁任何船舶跨越攔油索。',
    },
    clean: {
      scriptTime: '10:48',
      title: '接駁打撈油桶防滲漏套桶收受',
      prompt115: '請清潔隊回報接駁打撈上岸之破損油桶與初期回收油污密封暫置情形。',
      options: [
        { id: 'a', isCorrect: true, label: '已於碼頭接駁點以防滲漏套桶密封破損油桶，並安全移入不透水暫置區登錄編號', detail: '上岸即套桶密封，徹底阻絕轉運沿途滴漏' },
        { id: 'b', isCorrect: false, label: '未加防漏套桶即直接將破損油桶橫放於貨車車斗上搬運', detail: '殘油沿車斗流淌將污染整個港區道路與排水溝' },
        { id: 'c', isCorrect: false, label: '將打撈上岸的油桶直接擺在碼頭邊日曬，等所有除污結束再一併處理', detail: '受熱膨脹與持續滲漏恐引發揮發與二次入海污染' },
        { id: 'd', isCorrect: false, label: '先將破損油桶內殘油倒進一般塑膠水桶再敞口搬運', detail: '敞口搬運極易傾倒潑灑且揮發油氣危及作業人員' },
      ],
      fieldLabel: '密封套桶數量',
      fieldDefault: '4 桶防滲套桶密封收受完成',
      sopHint: '破損油桶上岸須立即套桶密封。',
    },
  },
  5: {
    epa_team: {
      scriptTime: '10:59',
      title: '防污走道、高壓沖洗防回流與水質採樣',
      prompt115: '【10:59 群組提問】請環保局應變小組回報岸際分區、殘油清除、含油廢水回收及採樣情形。',
      options: [
        { id: 'a', isCorrect: true, label: '已架設防污走道並完成污染區劃分，同步以片狀吸油棉及高壓沖洗機（下游圍堵防回流）進行殘油清除與含油廢水回收；周邊 S1–S3 水質採樣均已完成封存', detail: '兼顧岸際徹底除污、含油廢水防回流與法定採樣存證' },
        { id: 'b', isCorrect: false, label: '使用高壓清洗機猛沖礁岩且未在下游圍堵，任由含油廢水直接流回海裡', detail: '造成二次海洋污染，違反岸際除污作業準則' },
        { id: 'c', isCorrect: false, label: '未鋪設防污走道即直接於沙灘來回踩踏搬運油污，且省略 S1–S3 水質採樣', detail: '擴大沙灘受污面積且缺少水質檢驗佐證數據' },
        { id: 'd', isCorrect: false, label: '將沙灘受污沙層直接以怪手推入海中，試圖以海浪自然稀釋', detail: '嚴重違反海洋污染防治規定，擴大海域底泥污染' },
      ],
      fieldLabel: '完成採樣點位與防回流確認',
      fieldDefault: 'S1–S3 共 6 瓶封存；下游雙層攔截無回流',
      sopHint: '高壓沖洗必做下游防回流攔截並完成水質採樣封存。',
    },
    fleet: {
      scriptTime: '11:06',
      title: '打撈油桶移置防滲漏與外圍巡查',
      prompt115: '【11:06 群組提問】請環保艦隊回報打撈油桶的移置及防滲漏處理情形。',
      options: [
        { id: 'a', isCorrect: true, label: '打撈上岸的廢棄油桶已全數移至專用暫置區，並完成密封及防滲漏措施；海面外圍巡查無殘油逸散', detail: '油桶防滲到位且持續把關海面無新增滲油' },
        { id: 'b', isCorrect: false, label: '將打撈油桶直接堆放在漁港路邊空地未密封，且海面圈內尚有殘油即提前解索', detail: '路邊滲油與海面殘油逸散將同時引發雙重二次污染' },
        { id: 'c', isCorrect: false, label: '認為打撈完成即可先行將殘油直接倒回深水區稀釋，只把空桶運上岸', detail: '蓄意傾倒廢油入海屬嚴重違法行為' },
        { id: 'd', isCorrect: false, label: '打撈上岸後未清點油桶數量即直接返航停泊，未回報移置進度', detail: '無法確認海域油桶是否全數回收清零' },
      ],
      fieldLabel: '移置密封情形',
      fieldDefault: '全數油桶密封移入專用暫置區',
      sopHint: '確認圈內殘油清零並完成油桶防滲移置。',
    },
    clean: {
      scriptTime: '11:09',
      title: '污染廢棄物分類、打包、標示與暫置',
      prompt115: '【11:09 群組提問】請環保局清潔隊回報回收油品及污染廢棄物分類、包裝與暫置情形。',
      options: [
        { id: 'a', isCorrect: true, label: '回收油品及使用後的吸油棉已完成分類、打包及標示，並暫置於不透水專用區，等待合格清運業者載運', detail: '落實分類、打包、標示、防滲暫置與合格清運五步驟' },
        { id: 'b', isCorrect: false, label: '將沾油吸油棉與現場便當盒、寶特瓶混裝後投入漁港一般垃圾子車', detail: '違反事業廢棄物貯存清運規範，恐污染垃圾焚化與清運系統' },
        { id: 'c', isCorrect: false, label: '把濕透的沾油吸油棉直接露天堆疊於沙灘上曝曬，未打包亦未貼標示卡', detail: '風吹雨淋將造成油污再度滲出且無法統計重量' },
        { id: 'd', isCorrect: false, label: '未確認廢棄物重量與聯單即請路過砂石車順道載走傾倒', detail: '交付無合格證照業者清運屬嚴重違法行為' },
      ],
      fieldLabel: '累計打包總重',
      fieldDefault: '680 公斤（已貼標示卡與開立聯單）',
      sopHint: '分類、打包、標示、防滲漏暫置、合格清運。',
    },
    cga: {
      scriptTime: '11:10',
      title: '清運車進出管制與岸壁複巡',
      prompt115: '請岸巡單位回報清運車進出管制及岸際複巡情形。',
      options: [
        { id: 'a', isCorrect: true, label: '引導清運車單向安全進出並避開防污走道，同步執行岸壁與沙灘複巡確認無新增油污附著', detail: '維持管制秩序並協助驗證岸際清理成效' },
        { id: 'b', isCorrect: false, label: '見清理接近尾聲即提前拆光警戒線，讓遊客車輛開入暫置區旁停車', detail: '妨礙清運車作業並危及遊客安全' },
        { id: 'c', isCorrect: false, label: '未引導清運車動線，任由大型清運車直接輾過防污走道與採樣設備', detail: '損毀防污設施並破壞水質採樣作業' },
        { id: 'd', isCorrect: false, label: '僅管制車輛進出，未執行岸壁與消波塊複巡即回報「應該乾淨了」', detail: '未實地複巡易遺漏消波塊死角殘油' },
      ],
      fieldLabel: '岸際複巡結果',
      fieldDefault: '岸壁與消波塊無新增油污附著',
      sopHint: '維持警戒線至正式宣布解除。',
    },
    industry: {
      scriptTime: '11:11',
      title: '保育區巡檢與復航前預告整備',
      prompt115: '請產業發展處回報保育區巡檢結果與漁船復航前預告準備。',
      options: [
        { id: 'a', isCorrect: true, label: '確認鄰近保育區未受波及，備妥漁船復航通知與定期生態調查增設樣點計畫，待指揮官宣布解除後發布', detail: '嚴守復航時序並超前規劃生態追蹤' },
        { id: 'b', isCorrect: false, label: '趁海面攔油索尚未收回前，先提前發簡訊通知漁船全面復航出港', detail: '漁船將絞斷攔油索並釀成海上航安意外' },
        { id: 'c', isCorrect: false, label: '認為油污已被清除即無需規劃後續保育區生態追蹤樣點', detail: '恐遺漏油污對潮間帶生態之延遲性影響' },
        { id: 'd', isCorrect: false, label: '未先與指揮官確認清零進度，即自行對外宣布漁港已完全恢復正常', detail: '違反統一指揮發言與狀況解除程序' },
      ],
      fieldLabel: '生態追蹤樣點規劃',
      fieldDefault: '增設油污影響區周邊 3 處調查樣點',
      sopHint: '復航須配合指揮官正式解除。',
    },
    epa_cmd: {
      scriptTime: '11:15',
      title: '階段五驗收確認（除污／採樣／暫置）',
      prompt115: '11:15 請確認岸際除污、水樣油樣採集及廢棄物暫置完成，宣布進入第六階段。',
      options: [
        { id: 'a', isCorrect: true, label: '確認岸際油污清除、水樣油樣採集及廢棄物分類暫置均已完成並更新海保署平台進度，核定進入第六階段狀況解除及災後復原', detail: '三項關鍵要件齊備後方進入解除復原程序' },
        { id: 'b', isCorrect: false, label: '未核對水質採樣與廢棄物暫置進度，僅口頭聽說大致清理好即直接宣布解散', detail: '遺漏結案佐證數據與廢棄物去向追蹤' },
        { id: 'c', isCorrect: false, label: '要求直接把尚未清運的含油廢棄物原地掩埋於沙灘下以加快結案', detail: '非法掩埋含油廢棄物將造成永久性環境污染' },
        { id: 'd', isCorrect: false, label: '忘記更新海保署「海洋環境管理平台」最新處置進度即關閉應變中心', detail: '違反中央與地方資訊同步回報規範' },
      ],
      fieldLabel: '海保署平台更新',
      fieldDefault: '第 3 次處置進度更新完成',
      sopHint: '三項要件齊備方可銜接狀況解除。',
    },
  },
  6: {
    epa_team: {
      scriptTime: '11:15',
      title: '整體清理驗收、器材歸建與結案提報',
      prompt115: '【11:15 群組提問】請環保局應變小組回報整體清理、廢棄物暫置、採樣及巡查完成情形。',
      options: [
        { id: 'a', isCorrect: true, label: '海面及岸際油污已完成清理，污染廢棄物均已密封暫置，現場採樣及最終巡查均已完成；應變器材清洗保養後歸建暖暖貨櫃屋並辦理結案提報', detail: '完整落實清理驗收、器材歸建與結案程序' },
        { id: 'b', isCorrect: false, label: '將沾滿油污的吸油器材與清洗機未經洗消直接塞回暖暖貨櫃屋鎖門離開', detail: '將腐蝕損壞裝備並污染貨櫃屋內其他乾淨資材' },
        { id: 'c', isCorrect: false, label: '完成清理後未將水質油樣送驗，直接將樣品瓶置於車廂遺忘', detail: '檢體變質將導致缺乏正式環境監測檢驗報告' },
        { id: 'd', isCorrect: false, label: '未辦理最終巡查確認即逕自撤除防污走道與所有立牌', detail: '缺乏清零確認恐遺留漏網殘油' },
      ],
      fieldLabel: '歸建與送驗期程',
      fieldDefault: '器材歸建暖暖貨櫃屋＋水樣送驗結案',
      sopHint: '確認清理、密封暫置、採樣巡查與歸建均完成。',
    },
    fleet: {
      scriptTime: '11:16',
      title: '海域清零與船艇裝備清點歸建',
      prompt115: '【11:16 群組提問】請環保艦隊回報漂流油桶、海面油污及裝備清點情形。',
      options: [
        { id: 'a', isCorrect: true, label: '事故海域漂流油桶已全數完成打撈，海面油污亦已清除，目前正進行船艇裝備與攔油索清洗、清點保養及歸建', detail: '確實完成清零確認與裝備保養歸建' },
        { id: 'b', isCorrect: false, label: '將沾油的橘色攔油索未清洗直接堆放在漁港碼頭空地就各自駕船返家', detail: '造成碼頭油污殘留且加速攔油索材質老化損毀' },
        { id: 'c', isCorrect: false, label: '未清點打撈網、繩索與攔油索件數，少收 1 條攔油索漂流在外海未察覺', detail: '遺落海上器材恐成為航道安全隱患' },
        { id: 'd', isCorrect: false, label: '直接在漁港泊位內用強力清潔劑沖洗船身油垢並排入港池', detail: '洗船含油廢水排入港池將導致港內再度浮油' },
      ],
      fieldLabel: '裝備清點狀態',
      fieldDefault: '4 條攔油索與船艇裝備清洗完好歸建',
      sopHint: '11:23 完成裝備清點保養歸建。',
    },
    cga: {
      scriptTime: '11:18',
      title: '岸際最終巡查與解除警戒線',
      prompt115: '【11:18 群組提問】請岸巡單位回報岸際最終巡查結果。',
      options: [
        { id: 'a', isCorrect: true, label: '經岸際最終巡查未再發現油污，受污染區域已完成清理；依指揮官指令解除岸際警戒並完成現場復原', detail: '完成清零複查後有序撤除警戒並恢復場地' },
        { id: 'b', isCorrect: false, label: '未實地做岸際最終巡查即先收隊，並把黃色警戒線與交通錐遺留在沙灘上', detail: '缺乏清零確認且遺留器材影響民眾通行與市容' },
        { id: 'c', isCorrect: false, label: '不等指揮官正式宣布解除狀況，即自行提前撤哨離開現場', detail: '違反統一解除管制程序，現場秩序失控' },
        { id: 'd', isCorrect: false, label: '巡查發現礁岩縫隙尚有少許油垢，但為了準時結束演練選擇隱匿不報', detail: '隱匿殘油將導致後續民眾陳情與生態持續受損' },
      ],
      fieldLabel: '最終巡查確認',
      fieldDefault: '未再發現油污，解除警戒復原',
      sopHint: '11:23 解除警戒並納入後續例行巡邏。',
    },
    industry: {
      scriptTime: '11:19',
      title: '漁船復航與保育區生態追蹤規劃',
      prompt115: '【11:19 群組提問】請產業發展處回報港區狀況、船舶恢復作業安排，以及保育區後續生態調查規劃。',
      options: [
        { id: 'a', isCorrect: true, label: '目前港區狀況穩定，後續將通知漁船恢復正常作業；另於保育區定期生態調查中增設油污影響區域周邊調查樣點，持續追蹤生態環境變化', detail: '兼顧漁民生計復航與中長期生態監測追蹤' },
        { id: 'b', isCorrect: false, label: '通知漁船復航後即徹底結案，不再於保育區辦理任何生態追蹤調查', detail: '恐遺漏油污對沿岸漁業資源之延遲性衝擊' },
        { id: 'c', isCorrect: false, label: '雖已宣布狀況解除，但仍持續無限期封港禁止漁船出港作業', detail: '過度管制嚴重影響在地漁民生計引發民怨' },
        { id: 'd', isCorrect: false, label: '未確認港嘴攔油索是否完全撤除，即口頭叫熟識船長先偷跑出港', detail: '仍存航道安全隱患且資訊通知不公' },
      ],
      fieldLabel: '復航與生態調查安排',
      fieldDefault: '11:24 通知復航＋增設保育區調查樣點',
      sopHint: '兼顧漁民復航與生態追蹤。',
    },
    epa_cmd: {
      scriptTime: '11:22–11:25',
      title: '正式宣布狀況解除與檢討紀錄彙整',
      prompt115: '【11:22 狀況解除／11:25 推演結束】請正式宣布狀況解除、督導各單位歸建復原，並匯出檢討會議紀錄。',
      options: [
        { id: 'a', isCorrect: true, label: '經確認事故海域及岸際污染均獲控制，正式宣布狀況解除！請各單位完成資材清點保養歸建與廢棄物清運，並匯出完整 CSV/TXT 紀錄召開檢討會', detail: '完成完整應變閉環與書面檢討留存' },
        { id: 'b', isCorrect: false, label: '未確認各單位最終巡查回報即直接口頭解散，亦未留存推演檢討紀錄', detail: '缺乏演練佐證紀錄與後續缺失精進依據' },
        { id: 'c', isCorrect: false, label: '宣布解除狀況後未要求環保艦隊與清潔隊辦理器材保養及廢棄物合法清運', detail: '遺漏災後復原收尾與廢棄物去向管制' },
        { id: 'd', isCorrect: false, label: '將本次演練缺失全數刪除不列入檢討報告，僅保留無誤紀錄', detail: '掩蓋缺失無法提升真實海污發生時的聯防韌性' },
      ],
      fieldLabel: '檢討會議核心重點',
      fieldDefault: '強化強風拋繩槍備援與跨單位即時同步回報',
      sopHint: '點擊右上角「匯出 CSV / TXT」保存檢討報告！',
    },
    clean: {
      scriptTime: '11:22',
      title: '廢棄物清運離場與暫置區復原',
      prompt115: '請清潔隊回報含油廢棄物全數清運與暫置區清潔復原確認。',
      options: [
        { id: 'a', isCorrect: true, label: '合格清運車已完成載運離場並留存清運聯單，撤除雙層不透水布與防溢堤，暫置區地面潔淨無殘油', detail: '確實完成合法去化與場地無痕復原' },
        { id: 'b', isCorrect: false, label: '留數袋沾油吸油棉在漁港角落，打算等隔週例行清運再順便帶走', detail: '違反事業廢棄物貯存規定且易遭野狗咬破外洩' },
        { id: 'c', isCorrect: false, label: '直接將沾油的不透水布丟棄在原暫置區草叢旁未一併打包清運', detail: '沾油不透水布仍屬含油廢棄物，隨意棄置將造成二次污染' },
        { id: 'd', isCorrect: false, label: '清運離場後未核對重量與簽收聯單，亦未回報應變中心結案', detail: '缺乏合法妥善處理佐證文件' },
      ],
      fieldLabel: '清運聯單編號',
      fieldDefault: 'KL-115-OIL-001',
      sopHint: '聯單編號納入結案檢討提報。',
    },
  },
};

export function getUnitTask(
  roleId: RoleId,
  stage: number,
  round: number,
  activeInjectIds: string[] = [],
  resolved = false
): UnitTask {
  const role = ROLE_MAP[roleId];

  // Active Inject overrides normal task with dedicated emergency workflow branch!
  if (activeInjectIds.length > 0 && !resolved) {
    const latestId = activeInjectIds[activeInjectIds.length - 1];
    const spec = INJECT_TASK_SPECS[latestId] || INJECT_TASK_SPECS.inj_wind;
    const tid = `inj_${latestId}_${roleId}`;
    return {
      id: tid,
      stage: Math.max(1, stage),
      round,
      roleId,
      scriptTime: spec.scriptTime,
      isInjectTask: true,
      title: spec.title,
      prompt115: spec.prompt115,
      inputType: 'single',
      options: shuffleTaskOptions(tid, spec.options),
      fields: [
        {
          id: 'report_value',
          label: spec.fieldLabel,
          placeholder: spec.fieldDefault,
          defaultValue: spec.fieldDefault,
        },
      ],
      enablePhotoUpload: true,
      sopHint: spec.sopHint,
    };
  }

  // Stage 2 EPA Team special Nuannuan inventory checklist
  if (stage === 2 && roleId === 'epa_team' && round === 1) {
    return {
      id: 's2_r1_epa_team',
      stage: 2,
      round: 1,
      roleId: 'epa_team',
      scriptTime: '10:14',
      title: '暖暖貨櫃屋資材整備點檢（必檢任務）',
      prompt115:
        '【10:14 群組提問】請環保局應變小組完成暖暖貨櫃屋分櫃資材點檢裝車，並回報人員、資材到場及情勢研判進度。※漏勾關鍵器材將觸發延誤警告。',
      inputType: 'checklist',
      fields: [
        {
          id: 'report_value',
          label: '裝載車次與抵達時間',
          placeholder: '應變 1、2 號車已到場卸載（10:15）',
          defaultValue: '應變 1、2 號車已到場卸載（10:15）',
        },
      ],
      enablePhotoUpload: true,
      sopHint: '請依暖暖貨櫃屋 1、2、4 號櫃及局內辦公室清冊逐項點檢裝車，確保無關鍵器材遺漏。',
    };
  }

  // Round >= 2 follow-up confirmation
  if (round >= 2) {
    const safeStage = Math.max(1, Math.min(6, stage));
    const tid = `s${safeStage}_r${round}_${roleId}`;
    const rawOpts: TaskOption[] = [
      { id: 'ok', isCorrect: true, label: `收到，${role.shortName}依指揮官最新分工指令確實執行，並持續透過無線電同步回報現場進度。`, detail: '符合跨單位聯防回報與指揮鏈規範' },
      { id: 'solo', isCorrect: false, label: '依本單位自行判斷變更作業區域，暫不回報前進指揮所。', detail: '未依統一指揮鏈作業易導致聯防缺口與碰撞風險' },
      { id: 'delay', isCorrect: false, label: '維持原計畫先行觀望，待下一個階段開始前再檢視是否調整。', detail: '延誤黃金應變時間，可能錯過最佳圍堵窗口' },
      { id: 'standdown', isCorrect: false, label: '因現場人力吃緊，先行收隊待增援人員抵達後再進場。', detail: '擅自撤離陣位將導致警戒或圍堵防線中斷' },
    ];
    return {
      id: tid,
      stage: safeStage,
      round,
      roleId,
      scriptTime: safeStage === 3 ? '10:29' : safeStage === 6 ? '11:23' : `第${round}回合`,
      title:
        safeStage === 3
          ? '10:29 聯防分工任務確認'
          : safeStage === 6
          ? '11:23 狀況解除暨歸建確認'
          : `第 ${round} 回合深化處置回報`,
      prompt115: `指揮官針對「${STAGES[safeStage - 1].title}」推播第 ${round} 回合確認，請「${role.shortName}」回覆執行狀態！`,
      inputType: 'single',
      options: shuffleTaskOptions(tid, rawOpts),
      fields: [
        {
          id: 'report_value',
          label: '本單位進度／補充數據',
          placeholder: '進度 95%，無線電通聯正常',
          defaultValue: '進度 95%，無線電通聯正常',
        },
      ],
      enablePhotoUpload: true,
      sopHint: '確認收受指揮官最新分工並保持無線電暢通。',
    };
  }

  const safeStage = Math.max(1, Math.min(6, stage));
  const spec = STAGE_TASK_BANK[safeStage]?.[roleId] || STAGE_TASK_BANK[1][roleId]!;
  const tid = `s${safeStage}_r1_${roleId}`;
  return {
    id: tid,
    stage: safeStage,
    round: 1,
    roleId,
    scriptTime: spec.scriptTime,
    title: spec.title,
    prompt115: spec.prompt115,
    inputType: 'single',
    options: shuffleTaskOptions(tid, spec.options),
    fields: [
      {
        id: 'report_value',
        label: spec.fieldLabel,
        placeholder: spec.fieldDefault,
        defaultValue: spec.fieldDefault,
      },
    ],
    enablePhotoUpload: true,
    enablePlatformReport: spec.enablePlatformReport,
    sopHint: spec.sopHint,
  };
}
