export function ShipEmblem() {
  return (
    <div
      style={{
        width: 44,
        height: 44,
        borderRadius: 12,
        background: '#005BAC',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 2px 6px rgba(0, 91, 172, 0.28)',
        flexShrink: 0,
      }}
      title="基隆市海洋污染緊急應變"
    >
      <svg
        width="34"
        height="34"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="大船正面圖示"
      >
        <line x1="24" y1="4" x2="24" y2="11" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="18" y1="7.5" x2="30" y2="7.5" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
        <rect x="15" y="11" width="18" height="7" rx="2" fill="#FFFFFF" />
        <rect x="17.5" y="13" width="4" height="3" rx="0.8" fill="#005BAC" />
        <rect x="22.5" y="13" width="3" height="3" rx="0.8" fill="#0284C7" />
        <rect x="26.5" y="13" width="4" height="3" rx="0.8" fill="#005BAC" />
        <rect x="11.5" y="18" width="25" height="6" rx="1.8" fill="#E0F2FE" />
        <circle cx="16" cy="21" r="1.4" fill="#005BAC" />
        <circle cx="24" cy="21" r="1.4" fill="#005BAC" />
        <circle cx="32" cy="21" r="1.4" fill="#005BAC" />
        <path d="M8 24.5 L40 24.5 L35.5 36.5 L24 40 L12.5 36.5 Z" fill="#FFFFFF" />
        <line x1="24" y1="24.5" x2="24" y2="39.5" stroke="#CBD5E1" strokeWidth="1.6" />
        <path d="M10.5 31.5 L37.5 31.5 L35.5 36.5 L24 40 L12.5 36.5 Z" fill="#38BDF8" />
        <path d="M5 42.5 Q11 39.5 17 42.5 T29 42.5 T43 42.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}
