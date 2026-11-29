export default function Bar({ label, value=0, max=1 }){
  const safeMax = max > 0 ? max : 1
  const pct = max > 0 ? Math.min(Math.max((value / safeMax) * 100, 0), 100) : 0
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm"><span className="text-mist">{label}</span><span className="tabular-nums">{Math.round(value)}/{Math.round(max || 0)}g</span></div>
      <div className="h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-lime" style={{width:`${pct}%`}}/></div>
    </div>
  )
}
