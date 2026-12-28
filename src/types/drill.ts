export type ScenarioId = '115';

export type RoleId =
  | 'epa_cmd'
  | 'epa_team'
  | 'industry'
  | 'cga'
  | 'fleet'
  | 'clean';

export interface RoleDefinition {
  id: RoleId;
  shortName: string;
  name: string;
  unit: string;
  responsibilities: string;
  badgeColor: string;
  accentBg: string;
  iconName: 'shield' | 'hard-hat' | 'anchor' | 'radio' | 'ship' | 'truck';
}

export interface StageDefinition {
  stage: number;
  timeRange: string;
  title: string;
  shortTitle: string;
  broadcast115: string;
  confirm115: string;
  defaultTargetRoles115: RoleId[];
}

export interface InventoryItem {
  id: string;
  container: '1 號櫃' | '2 號櫃' | '4 號櫃' | '局內辦公室';
  name: string;
  spec: string;
  critical: boolean;
}

export interface FieldInputSpec {
  id: string;
  label: string;
  placeholder: string;
  unit?: string;
  defaultValue?: string;
}

export interface TaskOption {
  id: string;
  label: string;
  detail: string;
  isCorrect: boolean;
}

export interface UnitTask {
  id: string;
  stage: number;
  round: number;
  roleId: RoleId;
  scriptTime?: string;
  isInjectTask?: boolean;
  title: string;
  prompt115: string;
  inputType: 'single' | 'checklist';
  options?: TaskOption[];
  fields?: FieldInputSpec[];
  enablePhotoUpload?: boolean;
  photoHint?: string;
  enablePlatformReport?: boolean;
  sopHint: string;
}

export interface InjectCard {
  id: string;
  code: string;
  title: string;
  severity: 'high' | 'critical';
  description115: string;
  impactedRoles: RoleId[];
  requiredAction: string;
  spreadMultiplier: number;
  etaMinutes: number;
}

export interface MapLandmark {
  coords: [number, number];
  label: string;
}

export interface HistoricalHotspot {
  id: string;
  coords: [number, number];
  name: string;
  count: number;
  note: string;
}

export interface ScenarioMapConfig {
  id: ScenarioId;
  yearLabel: string;
  badge: string;
  title: string;
  location: string;
  coordinateText: string;
  cause: string;
  threshold: string;
  weatherBrief: string;
  platformCase: string;
  platformType: string;
  center: [number, number];
  defaultZoom: number;
  bounds: [[number, number], [number, number]];
  spillOrigin: [number, number];
  spillRadiusMeters: number;
  driftVector: [number, number];
  landmarks: MapLandmark[];
  commandPost: { coords: [number, number]; label: string };
  fleet1Stage1: [number, number];
  fleet2Stage1: [number, number];
  fleet1Stage6: [number, number];
  fleet2Stage6: [number, number];
  fleet1Label: string;
  fleet2Label: string;
  nuannuanRoute: [number, number][];
  nuannuanTruckCoords: [number, number];
  cgaPerimeter: [number, number][];
  cgaCones: [number, number][];
  zones: {
    hot: { coords: [number, number]; radius: number; label: string };
    warm: { coords: [number, number]; radius: number; label: string };
    cold: { coords: [number, number]; radius: number; label: string };
    deconCorridor: [number, number][];
  };
  samplingPoints: { id: string; coords: [number, number]; label: string }[];
  washerCoords: [number, number];
  wasteStagingArea: { coords: [number, number]; label: string };
}

export interface ActiveInjectRecord {
  id: string;
  triggeredAt: string;
}

export interface DrillRoom {
  room_code: string;
  scenario_id: ScenarioId;
  current_stage: number;
  current_round: number;
  pushed_roles: RoleId[];
  active_injects: ActiveInjectRecord[];
  oil_spread_level: number;
  eta_shore_minutes: number;
  status: 'lobby' | 'active' | 'resolved';
  commander_note: string;
  created_at: string;
  updated_at: string;
}

export interface DrillParticipant {
  id: string;
  room_code: string;
  role_id: RoleId;
  participant_name: string;
  unit_label: string;
  joined_at: string;
  last_seen_at: string;
}

export interface ResponsePayload {
  selectedOptionIds?: string[];
  selectedOptionLabels?: string[];
  isCorrectDecision?: boolean;
  isInjectResponse?: boolean;
  checkedInventoryIds?: string[];
  missingCriticalNames?: string[];
  fields?: Record<string, string>;
  note?: string;
  photoUploaded?: boolean;
  photoCaption?: string;
  photoTimestamp?: string;
  platformReported?: boolean;
  platformCaseName?: string;
}

export interface DrillResponse {
  id: string;
  room_code: string;
  participant_id: string | null;
  role_id: RoleId;
  participant_name: string;
  scenario_id: ScenarioId;
  stage: number;
  round_num: number;
  task_id: string;
  task_title: string;
  payload: ResponsePayload;
  warning_message: string | null;
  submitted_at: string;
}

export interface DrillEvent {
  id: number;
  room_code: string;
  event_type:
    | 'room_created'
    | 'scenario_changed'
    | 'stage_changed'
    | 'question_pushed'
    | 'inject_triggered'
    | 'inject_cleared'
    | 'participant_joined'
    | 'response_submitted'
    | 'warning_triggered'
    | 'drill_resolved'
    | 'drill_reset';
  actor_role: string;
  actor_name: string;
  stage: number;
  title: string;
  detail: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
