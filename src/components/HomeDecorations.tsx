/** Brand decorations: the festoon of flags used on in-game surfaces + Home foliage */

/* ── Festoon ──────────────────────────────────────────────────────── */

/** Flag colours of the brand festoon, also used for celebration particles. */
export const BUNTING_COLORS = ['#4ade80', '#fbbf24', '#a78bfa', '#22d3ee', '#f472b6']

/** Small festoon along the top edge of a brand surface (role card, outcome banner, dialogs). */
export function MiniBunting({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 w-full ${className}`}
      viewBox="0 0 400 72"
      preserveAspectRatio="none"
    >
      <path d="M-20 0 Q200 82 420 0" fill="none" stroke="#a7f3d0" strokeWidth="1.5" />
      <path d="M34 15l18 5-12 22z" fill={BUNTING_COLORS[0]} />
      <path d="M105 32l18 3-11 23z" fill={BUNTING_COLORS[1]} />
      <path d="M183 39l18 0-9 24z" fill={BUNTING_COLORS[2]} />
      <path d="M270 30l19-4-4 25z" fill={BUNTING_COLORS[3]} />
      <path d="M350 13l19-6-2 25z" fill={BUNTING_COLORS[4]} />
    </svg>
  )
}

/* ── Tropical foliage ─────────────────────────────────────────────── */

function LeftFoliage() {
  return (
    <svg
      className="absolute bottom-0 left-0 pointer-events-none"
      style={{ width: 160, height: 260 }}
      viewBox="0 0 180 300"
    >
      {/* ── Large palm frond (teal) ── */}
      <g opacity="0.55">
        {/* Main stem */}
        <path d="M20,300 Q28,220 40,140 Q45,110 55,80" fill="none" stroke="rgba(13,148,136,0.8)" strokeWidth="2.5" />
        {/* Left leaflets */}
        <path d="M40,260 Q10,240 -5,210 Q20,230 38,245" fill="rgba(20,184,166,0.6)" />
        <path d="M38,230 Q5,205 -10,170 Q18,195 36,218" fill="rgba(20,184,166,0.55)" />
        <path d="M40,200 Q12,170 0,135 Q20,165 38,190" fill="rgba(20,184,166,0.5)" />
        <path d="M42,170 Q18,140 10,105 Q25,135 42,160" fill="rgba(20,184,166,0.45)" />
        <path d="M45,140 Q28,110 22,78 Q33,108 46,132" fill="rgba(20,184,166,0.4)" />
        {/* Right leaflets */}
        <path d="M42,255 Q68,238 85,215 Q65,235 44,248" fill="rgba(20,184,166,0.55)" />
        <path d="M40,225 Q70,200 88,175 Q65,200 42,218" fill="rgba(20,184,166,0.5)" />
        <path d="M42,195 Q72,168 90,140 Q68,168 43,188" fill="rgba(20,184,166,0.45)" />
        <path d="M44,165 Q70,138 85,110 Q66,138 45,158" fill="rgba(20,184,166,0.4)" />
        <path d="M48,135 Q68,112 80,88 Q64,112 49,128" fill="rgba(20,184,166,0.35)" />
      </g>

      {/* ── Monstera-style leaf (violet/purple) ── */}
      <g opacity="0.45" transform="translate(50,60)">
        <path
          d="M30,240 Q25,200 20,160 Q10,130 15,100 Q20,70 40,50
             Q55,65 65,95 Q72,130 60,165 Q55,200 45,240 Z"
          fill="rgba(109,60,196,0.6)"
        />
        {/* Leaf holes / fenestrations */}
        <path d="M35,180 Q30,165 35,150 Q42,162 38,178Z" fill="rgba(15,10,30,0.5)" />
        <path d="M40,130 Q36,118 42,108 Q48,116 44,128Z" fill="rgba(15,10,30,0.5)" />
        {/* Central vein */}
        <path d="M38,235 Q32,170 28,120 Q30,85 40,55" fill="none" stroke="rgba(80,40,150,0.5)" strokeWidth="1.5" />
      </g>

      {/* ── Smaller teal leaf behind ── */}
      <g opacity="0.35" transform="translate(80,110)">
        <path
          d="M15,190 Q10,150 8,110 Q5,75 18,45
             Q30,70 35,105 Q38,145 28,190 Z"
          fill="rgba(45,212,191,0.6)"
        />
        <path d="M20,185 Q14,130 14,75 Q18,50 18,48" fill="none" stroke="rgba(20,184,166,0.5)" strokeWidth="1" />
      </g>

      {/* ── Tiny accent leaf ── */}
      <g opacity="0.3" transform="translate(0,180)">
        <path d="M5,120 Q0,90 8,60 Q15,85 12,120Z" fill="rgba(139,92,246,0.5)" />
      </g>
    </svg>
  )
}

function RightFoliage() {
  return (
    <svg
      className="absolute bottom-0 right-0 pointer-events-none"
      style={{ width: 160, height: 260, transform: 'scaleX(-1)' }}
      viewBox="0 0 180 300"
    >
      {/* Reuse same shapes, mirrored via scaleX(-1) on the container */}
      <g opacity="0.55">
        <path d="M20,300 Q28,220 40,140 Q45,110 55,80" fill="none" stroke="rgba(13,148,136,0.8)" strokeWidth="2.5" />
        <path d="M40,260 Q10,240 -5,210 Q20,230 38,245" fill="rgba(20,184,166,0.6)" />
        <path d="M38,230 Q5,205 -10,170 Q18,195 36,218" fill="rgba(20,184,166,0.55)" />
        <path d="M40,200 Q12,170 0,135 Q20,165 38,190" fill="rgba(20,184,166,0.5)" />
        <path d="M42,170 Q18,140 10,105 Q25,135 42,160" fill="rgba(20,184,166,0.45)" />
        <path d="M45,140 Q28,110 22,78 Q33,108 46,132" fill="rgba(20,184,166,0.4)" />
        <path d="M42,255 Q68,238 85,215 Q65,235 44,248" fill="rgba(20,184,166,0.55)" />
        <path d="M40,225 Q70,200 88,175 Q65,200 42,218" fill="rgba(20,184,166,0.5)" />
        <path d="M42,195 Q72,168 90,140 Q68,168 43,188" fill="rgba(20,184,166,0.45)" />
        <path d="M44,165 Q70,138 85,110 Q66,138 45,158" fill="rgba(20,184,166,0.4)" />
        <path d="M48,135 Q68,112 80,88 Q64,112 49,128" fill="rgba(20,184,166,0.35)" />
      </g>

      <g opacity="0.5" transform="translate(50,60)">
        <path
          d="M30,240 Q25,200 20,160 Q10,130 15,100 Q20,70 40,50
             Q55,65 65,95 Q72,130 60,165 Q55,200 45,240 Z"
          fill="rgba(139,92,246,0.55)"
        />
        <path d="M35,180 Q30,165 35,150 Q42,162 38,178Z" fill="rgba(15,10,30,0.5)" />
        <path d="M40,130 Q36,118 42,108 Q48,116 44,128Z" fill="rgba(15,10,30,0.5)" />
        <path d="M38,235 Q32,170 28,120 Q30,85 40,55" fill="none" stroke="rgba(100,50,180,0.5)" strokeWidth="1.5" />
      </g>

      <g opacity="0.35" transform="translate(80,110)">
        <path
          d="M15,190 Q10,150 8,110 Q5,75 18,45
             Q30,70 35,105 Q38,145 28,190 Z"
          fill="rgba(45,212,191,0.6)"
        />
        <path d="M20,185 Q14,130 14,75 Q18,50 18,48" fill="none" stroke="rgba(20,184,166,0.5)" strokeWidth="1" />
      </g>

      <g opacity="0.3" transform="translate(0,180)">
        <path d="M5,120 Q0,90 8,60 Q15,85 12,120Z" fill="rgba(139,92,246,0.5)" />
      </g>
    </svg>
  )
}

export function TropicalFoliage() {
  return (
    <>
      <LeftFoliage />
      <RightFoliage />
    </>
  )
}
