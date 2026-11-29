// Circular progress: landing now, dashboard + nutrition tracker later.
export default function MacroRing({ value = 0, max = 1, size = 180, children }) {
  const r = 42, c = 2 * Math.PI * r
  const safeMax = max > 0 ? max : 1
  const pct = max > 0 ? Math.min(Math.max(value / safeMax, 0), 1) : 0
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} className="-rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#2E3228" strokeWidth="8" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="#C6F432" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="ring-anim" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}
