import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, ExternalLink, QrCode, Users, X, Smartphone } from 'lucide-react';
import { getRolesForScenario, ROLE_MAP } from '../data/drillData';
import type { DrillParticipant, ScenarioId } from '../types/drill';

interface QrInviteModalProps {
  roomCode: string;
  scenarioId: ScenarioId;
  participants: DrillParticipant[];
  onClose: () => void;
}

export function QrInviteModal({ roomCode, scenarioId, participants, onClose }: QrInviteModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const activeRoles = getRolesForScenario(scenarioId);

  const participantUrl = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(
    roomCode
  )}`;

  useEffect(() => {
    QRCode.toDataURL(participantUrl, {
      width: 280,
      margin: 2,
      color: {
        dark: '#003B73',
        light: '#FFFFFF',
      },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [participantUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(participantUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback select
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-qr" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <QrCode size={20} color="#005BAC" />
            <h3>各單位掃碼加入兵棋推演｜房間 {roomCode}</h3>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label="關閉">
            <X size={18} />
          </button>
        </div>

        <div className="qr-modal-grid">
          <div className="qr-left">
            <div className="qr-frame">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt={`加入房間 ${roomCode} 的 QR Code`} className="qr-image" />
              ) : (
                <div className="qr-loading">產生 QR Code 中...</div>
              )}
            </div>
            <p className="qr-hint">請各參演單位使用手機相機掃描，選擇單位角色並輸入姓名即可鎖定權限進入。</p>

            <div className="url-copy-box">
              <input type="text" readOnly value={participantUrl} className="url-input" />
              <button type="button" className="btn-primary-sm" onClick={handleCopy}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? '已複製' : '複製網址'}
              </button>
            </div>

            <div className="qr-demo-actions">
              <a
                href={participantUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-sm"
              >
                <Smartphone size={14} />
                另開新分頁模擬手機端
                <ExternalLink size={13} />
              </a>
            </div>
          </div>

          <div className="qr-right">
            <div className="lobby-header">
              <Users size={16} color="#005BAC" />
              <span>即時大廳報到狀況</span>
              <strong className="lobby-count-pill">{participants.length} 人已報到</strong>
            </div>

            <div className="role-checkin-summary">
              {activeRoles.map((role) => {
                const count = participants.filter((p) => p.role_id === role.id).length;
                return (
                  <div key={role.id} className={`role-checkin-chip ${count > 0 ? 'has-member' : ''}`}>
                    <span className="role-dot" style={{ background: role.badgeColor }} />
                    <span className="role-chip-name">{role.shortName}</span>
                    <span className="role-chip-count">{count}</span>
                  </div>
                );
              })}
            </div>

            <div className="lobby-list">
              {participants.length === 0 ? (
                <div className="lobby-empty">尚無參演人員掃碼報到，等待手機連線中...</div>
              ) : (
                participants.map((p) => {
                  const role = ROLE_MAP[p.role_id];
                  return (
                    <div key={p.id} className="lobby-person">
                      <span
                        className="person-role-badge"
                        style={{ background: role.accentBg, color: role.badgeColor }}
                      >
                        {role.shortName}
                      </span>
                      <span className="person-name">{p.participant_name}</span>
                      <span className="person-time">
                        {new Date(p.joined_at).toLocaleTimeString('zh-TW', {
                          hour12: false,
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
