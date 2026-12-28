import { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Flame, Layers, MapPin } from 'lucide-react';
import { INJECT_CARDS, SCENARIOS } from '../data/drillData';
import type { DrillRoom } from '../types/drill';

interface TacticalMapProps {
  room: DrillRoom;
  participantCount: number;
  injectResolvedByUnit?: boolean;
  onClearInjects?: () => void;
}

type LayerKey = 'oil' | 'nuannuan' | 'cga' | 'zones' | 'boom' | 'sampling';

const LAYER_DEFS: { key: LayerKey; label: string }[] = [
  { key: 'oil', label: '棄置油桶／油污源' },
  { key: 'nuannuan', label: '暖暖器材車路線' },
  { key: 'cga', label: '岸巡黃色警戒線' },
  { key: 'zones', label: '指揮帳篷／冷暖熱區' },
  { key: 'boom', label: '雙船拉索攔油索' },
  { key: 'sampling', label: '除污／採樣／暫置區' },
];

const LAYER_ICON_SVG: Record<LayerKey, string> = {
  oil: `<svg width="14" height="14" viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="18" rx="2.5" fill="#B91C1C" stroke="#7F1D1D" stroke-width="1.5"/><line x1="6" y1="9" x2="18" y2="9" stroke="#FEF08A" stroke-width="1.6"/><line x1="6" y1="15" x2="18" y2="15" stroke="#FEF08A" stroke-width="1.6"/></svg>`,
  nuannuan: `<svg width="16" height="14" viewBox="0 0 28 20"><rect x="2" y="3" width="15" height="11" rx="2" fill="#005BAC" stroke="#0F2942" stroke-width="1.4"/><rect x="4.5" y="5.5" width="10" height="3.5" rx="0.8" fill="#FFFFFF"/><path d="M17 6 L23 6 L26 11 L26 14 L17 14 Z" fill="#0284C7" stroke="#0F2942" stroke-width="1.4"/><rect x="18.5" y="7.5" width="4.5" height="3" rx="0.6" fill="#E0F2FE"/><circle cx="7.5" cy="15.5" r="2.6" fill="#1E293B" stroke="#FFFFFF" stroke-width="1"/><circle cx="21.5" cy="15.5" r="2.6" fill="#1E293B" stroke="#FFFFFF" stroke-width="1"/></svg>`,
  cga: `<svg width="14" height="14" viewBox="0 0 20 20"><polygon points="10,2 3,17 17,17" fill="#F97316" stroke="#7C2D12" stroke-width="1.3"/><line x1="6.5" y1="10.5" x2="13.5" y2="10.5" stroke="#FFFFFF" stroke-width="2.2"/><rect x="2" y="16.5" width="16" height="2" rx="1" fill="#EA580C"/></svg>`,
  zones: `<svg width="15" height="14" viewBox="0 0 24 20"><polygon points="12,2 2,12 22,12" fill="#0F766E" stroke="#115E59" stroke-width="1.3"/><rect x="4.5" y="12" width="15" height="6.5" fill="#F0FDFA" stroke="#0F766E" stroke-width="1.4"/><path d="M10 18.5 L12 13 L14 18.5 Z" fill="#0F766E"/></svg>`,
  boom: `<svg width="20" height="14" viewBox="0 0 32 18"><path d="M8 11 Q16 17 24 11" fill="none" stroke="#F97316" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="4 2"/><path d="M1 9 L9 9 L7.5 13 L2.5 13 Z" fill="#005BAC" stroke="#0F2942" stroke-width="0.9"/><rect x="3" y="6.2" width="4" height="2.8" rx="0.6" fill="#FFFFFF" stroke="#005BAC" stroke-width="0.8"/><path d="M23 9 L31 9 L29.5 13 L24.5 13 Z" fill="#0369A1" stroke="#0F2942" stroke-width="0.9"/><rect x="25" y="6.2" width="4" height="2.8" rx="0.6" fill="#FFFFFF" stroke="#0369A1" stroke-width="0.8"/></svg>`,
  sampling: `<svg width="14" height="14" viewBox="0 0 22 22"><circle cx="11" cy="11" r="9.5" fill="#0284C7" stroke="#0369A1" stroke-width="1.2"/><text x="11" y="14.8" text-anchor="middle" font-size="10.5" font-weight="900" fill="#FFFFFF">採</text></svg>`,
};

const SVG_HOTSPOTS = [
  { x: 555, y: 165, count: 9 },
  { x: 395, y: 265, count: 8 },
  { x: 305, y: 302, count: 7 },
];

export function TacticalMap({
  room,
  participantCount,
  injectResolvedByUnit,
  onClearInjects,
}: TacticalMapProps) {
  const [mapTheme, setMapTheme] = useState<'satellite' | 'osm'>('satellite');
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [showHotspots, setShowHotspots] = useState(false);
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    oil: true,
    nuannuan: true,
    cga: true,
    zones: true,
    boom: true,
    sampling: true,
  });

  const scenario = SCENARIOS['115'];
  const stage = room.current_stage;
  const resolved = room.status === 'resolved';
  const activeInjects = Array.isArray(room.active_injects) ? room.active_injects : [];
  const hasInj = activeInjects.length > 0 && !resolved && stage > 0;
  const latestInj = hasInj
    ? INJECT_CARDS.find((c) => c.id === activeInjects[activeInjects.length - 1].id)
    : null;

  const isSat = mapTheme === 'satellite';
  const allLayersOn = Object.values(layers).every(Boolean);

  const toggleAllLayers = () => {
    const next = !allLayersOn;
    setLayers({
      oil: next,
      nuannuan: next,
      cga: next,
      zones: next,
      boom: next,
      sampling: next,
    });
  };

  // Zoom & Pan viewBox calculation (identical to approved preview)
  const vw = 800 / mapZoom;
  const vh = 410 / mapZoom;
  const vx = Math.max(0, Math.min(800 - vw, (800 - vw) / 2 - mapPan.x));
  const vy = Math.max(0, Math.min(410 - vh, (410 - vh) / 2 - mapPan.y));

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (mapZoom <= 1) return;
    dragRef.current = { x: e.clientX, y: e.clientY, px: mapPan.x, py: mapPan.y };
  };
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const dx = (e.clientX - dragRef.current.x) / mapZoom;
    const dy = (e.clientY - dragRef.current.y) / mapZoom;
    setMapPan({
      x: Math.max(-320, Math.min(320, dragRef.current.px + dx)),
      y: Math.max(-180, Math.min(180, dragRef.current.py + dy)),
    });
  };
  const handleMouseUp = () => {
    dragRef.current = null;
  };

  // Oil spread & ETA progression across 10:00–11:25
  const stageSpreadFactor =
    ({ 1: 1.0, 2: 1.22, 3: 1.44, 4: 1.38, 5: 0.72, 6: 0.35 } as Record<number, number>)[stage] || 1.0;
  const stageEtaBase =
    ({ 1: 45, 2: 35, 3: 20, 4: 10, 5: 0, 6: 0 } as Record<number, number>)[stage] ?? 45;
  const displayEta = hasInj ? Math.min(stageEtaBase || 15, room.eta_shore_minutes) : stageEtaBase;
  const spreadLevel = Number(room.oil_spread_level || 1);
  const mult = resolved ? 0.32 : stageSpreadFactor * spreadLevel;

  const seaFill = isSat ? '#0B3553' : '#C8E6FA';
  const seaDeep = isSat ? '#06243A' : '#B2DAF6';
  const landFill = isSat ? '#314A38' : '#F3F4F1';
  const landStroke = isSat ? '#64748B' : '#94A3B8';
  const pierFill = isSat ? '#64748B' : '#CBD5E1';

  const ox = 548;
  const oy = 136;
  const driftShift =
    stage === 1 ? 0.3 : stage === 2 ? 0.78 : stage === 3 ? 1.25 : stage === 4 ? 1.32 : 0.65;
  const driftX = ox - 26 * driftShift * Math.min(1.5, spreadLevel);
  const driftY = oy + 22 * driftShift * Math.min(1.5, spreadLevel);
  const coreR = Math.round(24 * Math.min(1.9, mult));
  const outerR = Math.round(42 * Math.min(2.1, mult));

  // Stage 4 & 5 boom geometry locked to outer shoreward boundary of oil spread
  const boomR = outerR + 8;
  const boomLx = Math.round(driftX - boomR * 0.94);
  const boomLy = Math.round(driftY + boomR * 0.28);
  const boomRx = Math.round(driftX + boomR * 0.56);
  const boomRy = Math.round(driftY + boomR * 0.82);
  const boomCtrlX = Math.round(driftX - boomR * 0.42);
  const boomCtrlY = Math.round(driftY + boomR * 1.15);

  const truckX = stage === 2 ? 96 : 162;
  const truckY = stage === 2 ? 364 : 338;
  const zcx = 235;
  const zcy = 310;

  const oilStatusTitle = hasInj
    ? '⚠ 油污急劇擴散警報'
    : stage === 4
    ? '擴散邊界圍堵中（少量逼岸）'
    : stage === 5
    ? '海面已控管・岸際除污中'
    : '棄置油桶漏油源頭';
  const oilStatusSub =
    stage >= 5 && !hasInj
      ? '主油膜已回收，沙灘殘油清除中'
      : `預估觸岸倒數：${displayEta} 分鐘（擴散 ${mult.toFixed(1)}×）`;

  const renderBoat = (
    x: number,
    y: number,
    badge: string,
    title: string,
    sub: string,
    isSprayer: boolean,
    hideLabel: boolean
  ) => {
    const col = isSprayer ? '#0369A1' : '#005BAC';
    return (
      <g transform={`translate(${x},${y})`}>
        <g className={stage >= 1 && stage <= 5 ? 'svg-boat-bob' : ''}>
          <g transform="translate(-26,-32) scale(0.78)">
            <ellipse cx="33" cy="34" rx="25" ry="4" fill="rgba(255,255,255,0.45)" />
            <path d="M10 34 Q20 37 32 34 T56 34" stroke="#93C5FD" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <line x1="30" y1="7" x2="30" y2="17" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
            <path d="M30 8 L41 11 L30 14 Z" fill={isSprayer ? '#38BDF8' : '#F97316'} />
            <rect x="21" y="14" width="21" height="11" rx="3" fill="#FFFFFF" stroke={col} strokeWidth="2" />
            <rect x="24" y="17" width="5" height="4.5" rx="1" fill="#38BDF8" />
            <rect x="31" y="17" width="8" height="4.5" rx="1" fill="#0284C7" />
            <path d="M8 24 L56 24 L51 31 Q33 34 13 31 Z" fill="#FFFFFF" stroke={col} strokeWidth="2" />
            <path d="M11 27.5 L53.5 27.5 L51 31 Q33 34 13 31 Z" fill={col} />
            <circle cx="43" cy="25.5" r="2.6" fill="#FFFFFF" stroke="#EF4444" strokeWidth="1.4" />
            {isSprayer ? (
              <path d="M52 21 Q60 15 64 11 M52 23 Q61 20 66 19" stroke="#38BDF8" strokeWidth="2" strokeDasharray="2 2" fill="none" />
            ) : (
              <circle cx="15" cy="27" r="3.4" fill="#F97316" stroke="#FFF" strokeWidth="1.3" />
            )}
          </g>
          {!hideLabel && (
            <>
              <rect x="-56" y="0" width="112" height="31" rx="6" fill="rgba(255,255,255,0.96)" stroke={col} strokeWidth="1.5" />
              <text y="12" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={col}>
                [{badge}] {title}
              </text>
              <text y="24" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#334155">
                {sub}
              </text>
            </>
          )}
        </g>
      </g>
    );
  };

  const renderBoomEndBoat = (cx: number, cy: number, hullCol: string) => (
    <g transform={`translate(${cx - 14},${cy - 15}) scale(2.35)`}>
      <path d="M1 7 L11 7 L9.2 11.5 L2.8 11.5 Z" fill={hullCol} stroke="#FFFFFF" strokeWidth="0.9" />
      <rect x="3.5" y="3.8" width="5" height="3.2" rx="0.7" fill="#FFFFFF" stroke={hullCol} strokeWidth="0.75" />
    </g>
  );

  return (
    <div className="tactical-map-card">
      {/* Top Map Toolbar (Clean 115 location + coordinates, no redundant year badge!) */}
      <div className="map-toolbar">
        <div className="map-toolbar-left">
          <span className="map-location-text">{scenario.location}</span>
          <span className="map-coord-chip">{scenario.coordinateText}</span>
        </div>
        <div className="map-toolbar-actions">
          <button
            type="button"
            className={`btn-map-control ${showLandmarks ? 'active' : ''}`}
            onClick={() => setShowLandmarks((v) => !v)}
          >
            <MapPin size={14} />
            {showLandmarks ? '隱藏地名標示' : '顯示地名標示'}
          </button>
          <button
            type="button"
            className={`btn-map-control ${showHotspots ? 'active' : ''}`}
            onClick={() => setShowHotspots((v) => !v)}
          >
            <Flame size={14} />
            {showHotspots ? '隱藏歷史熱區' : '歷史熱區圖層'}
          </button>
          <button
            type="button"
            className="btn-map-control"
            onClick={() => setMapTheme((t) => (t === 'satellite' ? 'osm' : 'satellite'))}
          >
            <Layers size={14} />
            {isSat ? '切換街道道路圖' : '切換衛星海域圖'}
          </button>
        </div>
      </div>

      {/* Flashing Red Inject Alert Banner */}
      {hasInj && latestInj && (
        <div className="map-inject-banner" role="alert">
          <AlertTriangle size={18} className="shrink-0" />
          <div className="map-inject-text" style={{ flex: 1 }}>
            <strong>
              【突發狀況流程觸發 {latestInj.code}】{latestInj.title}
            </strong>
            <span>
              手機端已切換為突發備援任務卡｜預估觸岸倒數：<b>{room.eta_shore_minutes} 分鐘</b>
              {injectResolvedByUnit && (
                <span
                  style={{
                    marginLeft: 8,
                    background: '#16A34A',
                    color: '#FFFFFF',
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontWeight: 800,
                    fontSize: 11,
                  }}
                >
                  ✓ 單位已回報備援方案，可解除警報
                </span>
              )}
            </span>
          </div>
          {onClearInjects && (
            <button
              type="button"
              onClick={onClearInjects}
              style={{
                background: 'rgba(255,255,255,0.22)',
                color: '#FFFFFF',
                border: '1px solid rgba(255,255,255,0.4)',
                borderRadius: 8,
                padding: '4px 10px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              解除突發警報
            </button>
          )}
        </div>
      )}

      {resolved && (
        <div className="map-resolved-banner">
          <CheckCircle2 size={17} />
          <span>狀況已宣布解除：全海域巡檢無新增油污，警戒線撤除並通知漁船復航。</span>
        </div>
      )}

      {/* Approved Preview-Matched Interactive SVG Tactical Map Canvas */}
      <div style={{ position: 'relative', overflow: 'hidden', background: seaFill }}>
        {/* Zoom Controls */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            zIndex: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            background: 'rgba(255,255,255,0.95)',
            border: '1px solid #BFD1E6',
            borderRadius: 9,
            padding: 4,
            boxShadow: '0 2px 8px rgba(15,41,66,0.16)',
          }}
        >
          <button
            type="button"
            title="放大地圖"
            onClick={() => setMapZoom((z) => Math.min(2.2, Number((z + 0.3).toFixed(2))))}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: '1px solid #D9E4F0',
              background: '#FFFFFF',
              color: '#005BAC',
              fontWeight: 900,
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            ＋
          </button>
          <button
            type="button"
            title="縮小地圖"
            onClick={() =>
              setMapZoom((z) => {
                const next = Math.max(1, Number((z - 0.3).toFixed(2)));
                if (next === 1) setMapPan({ x: 0, y: 0 });
                return next;
              })
            }
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: '1px solid #D9E4F0',
              background: '#FFFFFF',
              color: '#005BAC',
              fontWeight: 900,
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            －
          </button>
          <button
            type="button"
            title="重置視野"
            onClick={() => {
              setMapZoom(1);
              setMapPan({ x: 0, y: 0 });
            }}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: '1px solid #D9E4F0',
              background: '#FFFFFF',
              color: '#005BAC',
              fontWeight: 800,
              fontSize: 10,
              cursor: 'pointer',
            }}
          >
            重置
          </button>
        </div>

        {/* Zoom & Map Theme Pill */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            zIndex: 10,
            background: 'rgba(15,41,66,0.82)',
            color: '#FFFFFF',
            fontSize: 11,
            fontWeight: 700,
            padding: '4px 10px',
            borderRadius: 999,
          }}
        >
          倍率 {Math.round(mapZoom * 100)}% {mapZoom > 1 ? '（可拖曳平移）' : ''} ｜{' '}
          {isSat ? '衛星海域地形示意圖' : '街道道路圖（OSM 風格）'}
        </div>

        <svg
          viewBox={`${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            userSelect: 'none',
            cursor: mapZoom > 1 ? 'grab' : 'default',
            background: seaFill,
          }}
        >
          <defs>
            <radialGradient id="prodSeaGrad" cx="50%" cy="30%" r="75%">
              <stop offset="0%" stopColor={seaFill} />
              <stop offset="100%" stopColor={seaDeep} />
            </radialGradient>
          </defs>

          {/* Sea & Contour Waves */}
          <rect width="800" height="410" fill="url(#prodSeaGrad)" />
          <path d="M 0 105 Q 250 80 500 110 T 800 90" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" strokeDasharray="4 6" />
          <path d="M 0 185 Q 280 155 540 190 T 800 175" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" strokeDasharray="4 6" />

          {/* Coastline Landmass */}
          <path
            d="M 0 410 L 0 315 L 145 322 L 245 316 L 335 292 L 410 268 L 490 282 L 620 318 L 800 358 L 800 410 Z"
            fill={landFill}
            stroke={landStroke}
            strokeWidth="2"
          />

          {/* Satellite Terrain vs OSM Road Detail */}
          {isSat ? (
            <>
              <path d="M 0 365 Q 180 345 350 355 T 800 375 L 800 410 L 0 410 Z" fill="#253C2D" opacity="0.65" />
              <path d="M 480 315 Q 610 300 760 355" fill="none" stroke="#4D6E55" strokeWidth="18" opacity="0.4" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M 0 370 Q 130 355 245 332 L 420 296 L 610 330 L 800 368" fill="none" stroke="#FFFFFF" strokeWidth="9" />
              <path d="M 0 370 Q 130 355 245 332 L 420 296 L 610 330 L 800 368" fill="none" stroke="#F59E0B" strokeWidth="4.5" />
              <path d="M 85 410 L 165 348 L 210 326" fill="none" stroke="#FFFFFF" strokeWidth="7" />
              <path d="M 85 410 L 165 348 L 210 326" fill="none" stroke="#CBD5E1" strokeWidth="3.5" />
              {showLandmarks && (
                <g fontSize="9.5" fontWeight="800" fill="#78350F">
                  <rect x="65" y="346" width="52" height="15" rx="3" fill="#FEF3C7" stroke="#F59E0B" />
                  <text x="91" y="357" textAnchor="middle">基金一路</text>
                  <rect x="278" y="332" width="44" height="15" rx="3" fill="#FEF3C7" stroke="#F59E0B" />
                  <text x="300" y="343" textAnchor="middle">湖海路</text>
                  <rect x="520" y="318" width="76" height="15" rx="3" fill="#FEF3C7" stroke="#F59E0B" />
                  <text x="558" y="329" textAnchor="middle">外木山濱海大道</text>
                </g>
              )}
            </>
          )}

          {/* Crescent Dawulun White Sand Beach */}
          <path
            d="M 222 317 Q 258 296 298 290 Q 332 284 354 289 Q 345 304 316 312 Q 274 322 228 326 Z"
            fill="#FDE68A"
            stroke="#D9B96A"
            strokeWidth="1.2"
            opacity={isSat ? 0.92 : 0.96}
          />
          <path d="M 226 314 Q 260 295 298 289 Q 328 284 348 288" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="6 4" opacity="0.72" />

          {/* Dawulun Fishing Harbor Breakwater Pier */}
          <path d="M 380 278 L 395 236 L 430 240" fill="none" stroke={pierFill} strokeWidth="9" strokeLinecap="round" />

          {/* Landmarks */}
          {showLandmarks && (
            <g fontSize="10.5" fontWeight="700" fill="#FFFFFF">
              <rect x="92" y="362" width="88" height="19" rx="5" fill="#0F2942" opacity="0.9" />
              <text x="136" y="375" textAnchor="middle">湖海灣補給站</text>
              <rect x="242" y="318" width="84" height="19" rx="5" fill="#0F2942" opacity="0.9" />
              <text x="284" y="331" textAnchor="middle">大武崙白沙灘</text>
              <rect x="366" y="280" width="96" height="19" rx="5" fill="#0F2942" opacity="0.9" />
              <text x="414" y="293" textAnchor="middle">大武崙澳底漁港</text>
              <rect x="488" y="292" width="132" height="19" rx="5" fill="#0F2942" opacity="0.9" />
              <text x="554" y="305" textAnchor="middle">喵喵咖啡／外木山大道</text>
              <rect x="652" y="330" width="64" height="19" rx="5" fill="#0F2942" opacity="0.9" />
              <text x="684" y="343" textAnchor="middle">獅子公園</text>
            </g>
          )}

          {/* Historical Hotspots Layer */}
          {showHotspots &&
            SVG_HOTSPOTS.map((h, i) => (
              <g key={i}>
                <circle cx={h.x} cy={h.y} r={32 + h.count * 2} fill="#A855F7" fillOpacity="0.22" stroke="#9333EA" strokeWidth="2" strokeDasharray="4 4" />
                <rect x={h.x - 48} y={h.y - 10} width="96" height="20" rx="10" fill="#7E22CE" stroke="#FFF" strokeWidth="1.4" />
                <text x={h.x} y={h.y + 3.5} textAnchor="middle" fontSize="9.8" fontWeight="800" fill="#FFF">
                  歷史熱區 {h.count} 件
                </text>
              </g>
            ))}

          {/* Stage 2A: Nuannuan Equipment Truck Route */}
          {stage >= 2 && layers.nuannuan && (
            <g>
              <path d="M 22 398 Q 92 372 162 342" fill="none" stroke="#FFFFFF" strokeWidth="7" opacity="0.8" />
              <path d="M 22 398 Q 92 372 162 342" fill="none" stroke="#005BAC" strokeWidth="4.5" strokeDasharray="9 5" />
              <g transform={`translate(${truckX - 16},${truckY - 14}) scale(1.25)`}>
                <rect x="2" y="3" width="15" height="11" rx="2" fill="#005BAC" stroke="#FFFFFF" strokeWidth="1.3" />
                <rect x="4.5" y="5.5" width="10" height="3.5" rx="0.8" fill="#FFFFFF" />
                <path d="M17 6 L23 6 L26 11 L26 14 L17 14 Z" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.2" />
                <rect x="18.5" y="7.5" width="4.5" height="3" rx="0.6" fill="#E0F2FE" />
                <circle cx="7.5" cy="15.5" r="2.6" fill="#1E293B" stroke="#FFFFFF" strokeWidth="1.1" />
                <circle cx="21.5" cy="15.5" r="2.6" fill="#1E293B" stroke="#FFFFFF" strokeWidth="1.1" />
              </g>
              {stage === 2 && (
                <g transform="translate(12,378)">
                  <rect width="194" height="21" rx="10" fill="#005BAC" stroke="#FFFFFF" strokeWidth="1.4" />
                  <text x="97" y="14" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#FFFFFF">
                    暖暖貨櫃屋器材車（載運1/2/4號櫃資材）
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Stage 2B: CGA Yellow Cordon + 3 Identical Triangular Traffic Cones */}
          {stage >= 2 && layers.cga && (
            <g>
              <path d="M 218 310 Q 305 288 392 266" fill="none" stroke="#0F172A" strokeWidth="7.5" opacity="0.78" />
              <path d="M 218 310 Q 305 288 392 266" fill="none" stroke="#FACC15" strokeWidth="4.2" strokeDasharray="10 5" />
              {[
                [236, 305],
                [304, 288],
                [372, 271],
              ].map(([cx, cy], idx) => (
                <g key={idx} transform={`translate(${cx - 9},${cy - 17}) scale(0.95)`}>
                  <polygon points="10,2 3,17 17,17" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.3" />
                  <line x1="6.5" y1="10.5" x2="13.5" y2="10.5" stroke="#FFFFFF" strokeWidth="2.2" />
                  <rect x="2" y="16.5" width="16" height="2" rx="1" fill="#EA580C" />
                </g>
              ))}
              {stage === 2 && (
                <g transform="translate(212,244)">
                  <rect width="180" height="21" rx="10" fill="#FACC15" stroke="#1E293B" strokeWidth="1.5" />
                  <text x="90" y="14" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0F172A">
                    岸巡黃色警戒線（第二岸巡隊管制）
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Stage 3: Command Post Tent & Cold/Warm/Hot Zones (Deep Teal #0F766E) */}
          {stage >= 3 && layers.zones && (
            <g>
              <circle cx={zcx} cy={zcy} r="50" fill="#14B8A6" fillOpacity="0.20" stroke="#0F766E" strokeWidth="2.2" strokeDasharray="5 4" />
              <circle cx={zcx + 24} cy={zcy - 8} r="33" fill="#F59E0B" fillOpacity="0.22" stroke="#D97706" strokeWidth="2" strokeDasharray="4 3" />
              <circle cx={zcx + 42} cy={zcy - 13} r="19" fill="#EF4444" fillOpacity="0.28" stroke="#DC2626" strokeWidth="2" />
              <path d={`M ${zcx} ${zcy} L ${zcx + 42} ${zcy - 13}`} stroke="#FFFFFF" strokeWidth="5.5" />
              <path d={`M ${zcx} ${zcy} L ${zcx + 42} ${zcy - 13}`} stroke="#0F766E" strokeWidth="3" strokeDasharray="5 3" />
              <g transform={`translate(${zcx - 34},${zcy - 20}) scale(1.22)`}>
                <polygon points="12,2 2,12 22,12" fill="#0F766E" stroke="#FFFFFF" strokeWidth="1.3" />
                <rect x="4.5" y="12" width="15" height="6.5" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.4" />
                <path d="M10 18.5 L12 13 L14 18.5 Z" fill="#0F766E" />
              </g>
              {stage === 3 && (
                <g transform={`translate(${zcx - 94},${zcy - 52})`}>
                  <rect width="202" height="21" rx="10" fill="#0F766E" stroke="#FFFFFF" strokeWidth="1.4" />
                  <text x="101" y="14" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#FFFFFF">
                    前進指揮所（環保局冷區＋冷暖熱三區）
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Stage 0 Standby Banner OR Oil Spill Origin & Progressive Spread */}
          {stage === 0 ? (
            <g transform="translate(400, 148)">
              <rect x="-166" y="-22" width="332" height="44" rx="22" fill="rgba(255,255,255,0.95)" stroke="#005BAC" strokeWidth="2" />
              <text y="-3" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#005BAC">
                演練前待機｜目前大武崙外海監測正常
              </text>
              <text y="12.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#475569">
                請各單位掃描 QR Code 報到（已報到 {participantCount} 人）後按「開始演練」
              </text>
            </g>
          ) : layers.oil ? (
            resolved ? (
              <g>
                <circle cx={ox} cy={oy} r="34" fill="#22C55E" fillOpacity="0.24" stroke="#16A34A" strokeWidth="2.5" strokeDasharray="6 4" />
                <rect x={ox - 78} y={oy - 12} width="156" height="24" rx="12" fill="#16A34A" stroke="#FFF" strokeWidth="2" />
                <text x={ox} y={oy + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFF">
                  ✓ 海域巡檢清零・狀況解除
                </text>
              </g>
            ) : (
              <g>
                <circle
                  cx={driftX}
                  cy={driftY}
                  r={outerR}
                  fill={hasInj ? '#EF4444' : '#F97316'}
                  fillOpacity={hasInj ? 0.28 : 0.18}
                  stroke={hasInj ? '#DC2626' : '#EA580C'}
                  strokeWidth={hasInj ? 3 : 2}
                  strokeDasharray="8 5"
                  className={hasInj ? 'oil-pulse-ring' : ''}
                />
                <circle
                  cx={ox}
                  cy={oy}
                  r={coreR}
                  fill={hasInj ? '#B91C1C' : '#52220B'}
                  fillOpacity="0.58"
                  stroke={hasInj ? '#FCA5A5' : '#EA580C'}
                  strokeWidth="2"
                />
                {stage >= 2 && stage <= 4 && (
                  <line x1={ox} y1={oy} x2={driftX} y2={driftY} stroke={hasInj ? '#DC2626' : '#EA580C'} strokeWidth="2.5" strokeDasharray="5 4" />
                )}
                {stage >= 1 && stage <= 4 && (
                  <>
                    <g transform={`translate(${ox - 10},${oy - 7}) rotate(-18)`}>
                      <rect width="11" height="15" rx="2" fill="#B91C1C" stroke="#FEF08A" strokeWidth="1.2" />
                      <line x1="0" y1="5" x2="11" y2="5" stroke="#FEF08A" strokeWidth="1" />
                      <line x1="0" y1="10" x2="11" y2="10" stroke="#FEF08A" strokeWidth="1" />
                    </g>
                    <g transform={`translate(${ox + 6},${oy - 10}) rotate(24)`}>
                      <rect width="10" height="14" rx="2" fill="#991B1B" stroke="#FEF08A" strokeWidth="1.2" />
                      <line x1="0" y1="5" x2="10" y2="5" stroke="#FEF08A" strokeWidth="1" />
                    </g>
                  </>
                )}
                <g transform={`translate(${ox},${oy - 54})`}>
                  <rect
                    x="-88"
                    y="0"
                    width="176"
                    height="32"
                    rx="8"
                    fill={hasInj ? '#DC2626' : 'rgba(255,255,255,0.96)'}
                    stroke={hasInj ? '#FFFFFF' : '#EA580C'}
                    strokeWidth="1.8"
                  />
                  <text y="13" textAnchor="middle" fontSize="10" fontWeight="800" fill={hasInj ? '#FFFFFF' : '#0F2942'}>
                    {oilStatusTitle}
                  </text>
                  <text y="25.5" textAnchor="middle" fontSize="9" fontWeight="700" fill={hasInj ? '#FEF08A' : '#475569'}>
                    {oilStatusSub}
                  </text>
                </g>
              </g>
            )
          ) : null}

          {/* Stage 4 & 5: Outer-Boundary Containment Boom with Matching Boat Icons on Both Ends */}
          {(stage === 4 || stage === 5) && !resolved && layers.boom && (
            <g>
              <path d={`M ${boomLx} ${boomLy} Q ${boomCtrlX} ${boomCtrlY} ${boomRx} ${boomRy}`} fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" opacity="0.86" />
              <path d={`M ${boomLx} ${boomLy} Q ${boomCtrlX} ${boomCtrlY} ${boomRx} ${boomRy}`} fill="none" stroke="#F97316" strokeWidth="5.2" strokeDasharray="9 4" strokeLinecap="round" />
              {renderBoomEndBoat(boomLx, boomLy, '#005BAC')}
              {renderBoomEndBoat(boomRx, boomRy, '#0369A1')}
              {stage === 4 && (
                <g transform={`translate(${Math.round(boomCtrlX - 82)},${Math.round(boomCtrlY + 12)})`}>
                  <rect width="164" height="20" rx="10" fill="#EA580C" stroke="#FFF" strokeWidth="1.3" />
                  <text x="82" y="13.5" textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#FFF">
                    擴散邊界雙船拖曳攔油索 80m
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Stage 5+: Sampling Points + Pressure Washer + Waste Staging Area */}
          {stage >= 5 && layers.sampling && (
            <g>
              {[
                { id: 'S1', x: 535, y: 156 },
                { id: 'S2', x: 322, y: 272 },
                { id: 'S3', x: 432, y: 218 },
              ].map((p) => (
                <g key={p.id} transform={`translate(${p.x},${p.y})`}>
                  <circle r="13.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2.2" />
                  <text y="2" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFF">採</text>
                  <text y="10" textAnchor="middle" fontSize="7" fontWeight="700" fill="#E0F2FE">{p.id}</text>
                </g>
              ))}
              <g transform="translate(296,296)">
                <rect x="-11" y="-8" width="22" height="13" rx="3" fill="#FACC15" stroke="#1E293B" strokeWidth="1.4" />
                <circle cx="-5.5" cy="6.5" r="2.8" fill="#1E293B" />
                <circle cx="5.5" cy="6.5" r="2.8" fill="#1E293B" />
                <path d="M11 -4 L21 -11" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="2 2" />
              </g>
              <g transform="translate(202,324)">
                <rect x="-10" y="-9" width="9" height="13" rx="1.5" fill="#15803D" stroke="#FFFFFF" strokeWidth="1.2" />
                <rect x="1" y="-9" width="9" height="13" rx="1.5" fill="#EA580C" stroke="#FFFFFF" strokeWidth="1.2" />
              </g>
              {stage === 5 && (
                <>
                  <g transform="translate(114,336)">
                    <rect width="166" height="20" rx="10" fill="#15803D" stroke="#FFF" strokeWidth="1.4" />
                    <text x="83" y="13.5" textAnchor="middle" fontSize="9.4" fontWeight="800" fill="#FFF">
                      密封暫置區（緊鄰除污與車道）
                    </text>
                  </g>
                  <g transform="translate(264,242)">
                    <rect width="136" height="20" rx="10" fill="#0284C7" stroke="#FFF" strokeWidth="1.3" />
                    <text x="68" y="13.5" textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#FFF">
                      高壓沖洗除污＆水質採樣
                    </text>
                  </g>
                </>
              )}
            </g>
          )}

          {/* Fleet Boats across Stages 1–6 (EXACT approved positions!) */}
          {stage === 1 && (
            <>
              {renderBoat(348, 208, '攔截組', '艦隊第 1 組', '接獲通報出港勘查', false, false)}
              {renderBoat(474, 226, '噴灑組', '艦隊第 2 組', '港外集結跟進中', true, false)}
            </>
          )}
          {(stage === 2 || stage === 3) && (
            <>
              {renderBoat(348, 208, '攔截組', '艦隊第 1 組', '', false, true)}
              {renderBoat(474, 226, '噴灑組', '艦隊第 2 組', '', true, true)}
            </>
          )}
          {stage === 4 && (
            layers.boom && !resolved ? (
              <>
                <g transform={`translate(${Math.max(85, boomLx - 24)},${Math.min(228, boomLy + 12)})`}>
                  <rect x="-54" y="0" width="108" height="29" rx="6" fill="rgba(255,255,255,0.96)" stroke="#005BAC" strokeWidth="1.5" />
                  <text y="11.5" textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#005BAC">[攔截組] 艦隊第 1 組</text>
                  <text y="23" textAnchor="middle" fontSize="8.2" fontWeight="600" fill="#334155">左端拖曳攔油索</text>
                </g>
                <g transform={`translate(${Math.min(725, boomRx + 36)},${Math.min(234, boomRy + 10)})`}>
                  <rect x="-54" y="0" width="108" height="29" rx="6" fill="rgba(255,255,255,0.96)" stroke="#0369A1" strokeWidth="1.5" />
                  <text y="11.5" textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#0369A1">[噴灑組] 艦隊第 2 組</text>
                  <text y="23" textAnchor="middle" fontSize="8.2" fontWeight="600" fill="#334155">右端拉索＆噴灑待命</text>
                </g>
              </>
            ) : (
              <>
                {renderBoat(395, 190, '攔截組', '艦隊第 1 組', '左端拖曳攔油索', false, false)}
                {renderBoat(585, 224, '噴灑組', '艦隊第 2 組', '右端拉索＆噴灑待命', true, false)}
              </>
            )
          )}
          {/* Stage 5: NO extra 2 boats on the ocean per user instruction! */}
          {stage === 6 && (
            <>
              {renderBoat(332, 186, '攔截組', '艦隊第 1 組', '裝備清洗返港歸建', false, false)}
              {renderBoat(474, 166, '噴灑組', '艦隊第 2 組', '任務完成安全返泊', true, false)}
            </>
          )}
        </svg>
      </div>

      {/* 戰情圖資開關 Bar with Single Rounded-Pill All-On/Off Button + Unified SVG Icons */}
      <div
        className="map-legend-bar"
        style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, padding: '8px 14px' }}
      >
        <span style={{ fontWeight: 800, color: '#0F2942', fontSize: 12, marginRight: 2 }}>
          戰情圖資開關：
        </span>
        <button
          type="button"
          onClick={toggleAllLayers}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '4px 12px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 800,
            cursor: 'pointer',
            border: `1px solid ${allLayersOn ? '#0F2942' : '#005BAC'}`,
            background: allLayersOn ? '#0F2942' : '#005BAC',
            color: '#FFFFFF',
          }}
        >
          {allLayersOn ? '一鍵全關' : '一鍵全開'}
        </button>
        {LAYER_DEFS.map((ld) => {
          const on = layers[ld.key];
          return (
            <button
              key={ld.key}
              type="button"
              onClick={() => setLayers((prev) => ({ ...prev, [ld.key]: !prev[ld.key] }))}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                border: `1px solid ${on ? '#93C5FD' : '#E2E8F0'}`,
                background: on ? '#EAF3FC' : '#FFFFFF',
                color: on ? '#005BAC' : '#94A3B8',
                opacity: on ? 1 : 0.6,
                textDecoration: on ? 'none' : 'line-through',
              }}
            >
              <span
                style={{ display: 'inline-flex', alignItems: 'center' }}
                dangerouslySetInnerHTML={{ __html: LAYER_ICON_SVG[ld.key] }}
              />
              <span>{ld.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
