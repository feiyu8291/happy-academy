import type { CraftSvgKind } from "../../data/craftTutorials";

interface Props {
  kind: CraftSvgKind;
}

export function CraftStepSvg({ kind }: Props) {
  return (
    <svg viewBox="0 0 280 180" className="w-52 sm:w-76 h-auto drop-shadow-xs">
      <rect x="6" y="6" width="268" height="168" rx="22" fill="#fffbeb" stroke="#fde68a" strokeWidth="3" />

      {kind === "triangle_fold" && (
        <>
          <polygon points="65,145 215,145 215,35" fill="#fde047" stroke="#eab308" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="65,145 65,35 215,35" fill="#fef08a" stroke="#eab308" strokeWidth="2.5" strokeDasharray="6 5" opacity="0.65" />
          <path d="M 85 55 Q 125 90 155 110" fill="none" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" markerEnd="url(#arrowRed)" />
          <defs>
            <marker id="arrowRed" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,1 L7,4 L0,7 Z" fill="#ef4444" />
            </marker>
          </defs>
        </>
      )}

      {kind === "boat_hull" && (
        <>
          <polygon points="55,125 225,125 140,38" fill="#fef08a" stroke="#eab308" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="55,125 225,125 205,152 75,152" fill="#facc15" stroke="#ca8a04" strokeWidth="3" strokeLinejoin="round" />
          <line x1="65" y1="125" x2="215" y2="125" stroke="#ef4444" strokeWidth="2.5" strokeDasharray="6 4" />
          <path d="M 140 156 L 140 132" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="140,127 134,136 146,136" fill="#ef4444" />
        </>
      )}

      {kind === "boat_done" && (
        <>
          <path d="M 35 146 Q 75 136 115 146 T 195 146 T 245 146" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <polygon points="140,36 140,115 88,115" fill="#fde047" stroke="#ca8a04" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="146,48 146,115 190,115" fill="#fef08a" stroke="#ca8a04" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="70,115 210,115 190,144 90,144" fill="#f97316" stroke="#c2410c" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="120" cy="129" r="5" fill="#ffffff" />
          <circle cx="145" cy="129" r="5" fill="#ffffff" />
          <circle cx="170" cy="129" r="5" fill="#ffffff" />
        </>
      )}

      {kind === "square_half_fold" && (
        <>
          <rect x="70" y="28" width="140" height="124" rx="8" fill="#e0f2fe" stroke="#0284c7" strokeWidth="3" />
          <line x1="140" y1="28" x2="140" y2="152" stroke="#ef4444" strokeWidth="3" strokeDasharray="6 5" />
          <path d="M 88 90 C 110 70, 170 70, 192 90" fill="none" stroke="#0284c7" strokeWidth="3" strokeDasharray="4 4" />
        </>
      )}

      {kind === "plane_crease" && (
        <>
          <polygon points="140,28 75,85 75,152 205,152 205,85" fill="#e0f2fe" stroke="#0284c7" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="140,28 75,85 140,85" fill="#bae6fd" stroke="#0284c7" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="140,28 205,85 140,85" fill="#bae6fd" stroke="#0284c7" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="140" y1="28" x2="140" y2="152" stroke="#ef4444" strokeWidth="2.5" strokeDasharray="5 4" />
        </>
      )}

      {kind === "plane_wings" && (
        <>
          <polygon points="50,110 230,72 195,126 70,126" fill="#bae6fd" stroke="#0284c7" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="70,126 195,126 165,146" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 145 78 L 145 106" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
          <polygon points="145,112 139,103 151,103" fill="#ef4444" />
        </>
      )}

      {kind === "plane_done" && (
        <>
          <path d="M 35 135 Q 90 120 120 98" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="6 5" />
          <polygon points="235,62 95,95 145,112" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="235,62 145,112 132,136" fill="#0284c7" stroke="#0369a1" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="235,62 145,112 195,126" fill="#bae6fd" stroke="#0284c7" strokeWidth="3" strokeLinejoin="round" />
          <text x="165" y="102" fontSize="16">⭐</text>
        </>
      )}

      {kind === "tulip_cup" && (
        <>
          <polygon points="90,130 190,130 140,78" fill="#fda4af" stroke="#e11d48" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="90,130 72,58 122,95" fill="#fb7185" stroke="#e11d48" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="190,130 208,58 158,95" fill="#fb7185" stroke="#e11d48" strokeWidth="3" strokeLinejoin="round" />
        </>
      )}

      {kind === "tulip_stem" && (
        <>
          <rect x="132" y="38" width="16" height="114" rx="6" fill="#4ade80" stroke="#16a34a" strokeWidth="3" />
          <path d="M 132 136 Q 82 115 92 85 Q 120 96 132 122" fill="#22c55e" stroke="#16a34a" strokeWidth="3" />
          <path d="M 148 136 Q 198 115 188 85 Q 160 96 148 122" fill="#22c55e" stroke="#16a34a" strokeWidth="3" />
        </>
      )}

      {kind === "tulip_done" && (
        <>
          <rect x="134" y="88" width="12" height="68" rx="5" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <path d="M 134 142 Q 92 122 100 98 Q 124 108 134 130" fill="#4ade80" stroke="#15803d" strokeWidth="2.5" />
          <polygon points="104,88 176,88 140,46" fill="#fda4af" stroke="#e11d48" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="104,88 94,36 128,62" fill="#f43f5e" stroke="#e11d48" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="176,88 186,36 152,62" fill="#f43f5e" stroke="#e11d48" strokeWidth="3" strokeLinejoin="round" />
        </>
      )}

      {kind === "fortune_corners" && (
        <>
          <rect x="75" y="25" width="130" height="130" rx="6" fill="#dbeafe" stroke="#2563eb" strokeWidth="3" />
          <polygon points="75,25 140,25 75,90" fill="#93c5fd" stroke="#2563eb" strokeWidth="2.5" />
          <polygon points="205,25 140,25 205,90" fill="#93c5fd" stroke="#2563eb" strokeWidth="2.5" />
          <polygon points="75,155 140,155 75,90" fill="#93c5fd" stroke="#2563eb" strokeWidth="2.5" />
          <polygon points="205,155 140,155 205,90" fill="#93c5fd" stroke="#2563eb" strokeWidth="2.5" />
          <circle cx="140" cy="90" r="5" fill="#ef4444" />
        </>
      )}

      {kind === "fortune_flip" && (
        <>
          <rect x="92" y="42" width="96" height="96" rx="6" fill="#bfdbfe" stroke="#2563eb" strokeWidth="3" />
          <line x1="92" y1="90" x2="188" y2="90" stroke="#2563eb" strokeWidth="2.5" />
          <line x1="140" y1="42" x2="140" y2="138" stroke="#2563eb" strokeWidth="2.5" />
          <circle cx="140" cy="90" r="5" fill="#ef4444" />
        </>
      )}

      {kind === "fortune_done" && (
        <>
          <polygon points="140,40 85,82 115,135 165,135 195,82" fill="#93c5fd" stroke="#1d4ed8" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="140,40 112,86 140,104 168,86" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="140" y1="40" x2="140" y2="135" stroke="#1d4ed8" strokeWidth="2" />
          <line x1="85" y1="82" x2="195" y2="82" stroke="#1d4ed8" strokeWidth="2" />
        </>
      )}

      {kind === "tear_strips" && (
        <>
          <path d="M 65 40 L 95 40 L 98 140 L 62 140 Z" fill="#a16207" stroke="#713f12" strokeWidth="2.5" />
          <path d="M 135 48 Q 155 38 175 50 Q 186 72 162 84 Q 130 82 135 48 Z" fill="#4ade80" stroke="#16a34a" strokeWidth="2.5" />
          <path d="M 185 95 Q 212 88 220 112 Q 204 134 180 120 Q 174 102 185 95 Z" fill="#22c55e" stroke="#16a34a" strokeWidth="2.5" />
          <path d="M 125 102 Q 150 96 160 116 Q 145 136 122 124 Z" fill="#86efac" stroke="#16a34a" strokeWidth="2.5" />
        </>
      )}

      {kind === "tear_paste_tree" && (
        <>
          <rect x="45" y="25" width="190" height="130" rx="12" fill="#e0f2fe" stroke="#bae6fd" strokeWidth="2.5" />
          <rect x="128" y="88" width="24" height="62" rx="4" fill="#92400e" />
          <circle cx="122" cy="76" r="24" fill="#4ade80" />
          <circle cx="158" cy="76" r="24" fill="#22c55e" />
          <circle cx="140" cy="54" r="26" fill="#4ade80" />
          <ellipse cx="78" cy="48" rx="18" ry="10" fill="#ffffff" />
          <ellipse cx="204" cy="44" rx="16" ry="9" fill="#ffffff" />
        </>
      )}

      {kind === "tear_done" && (
        <>
          <rect x="45" y="25" width="190" height="130" rx="12" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="3" />
          <rect x="45" y="132" width="190" height="23" rx="6" fill="#86efac" />
          <rect x="128" y="86" width="24" height="54" rx="4" fill="#92400e" />
          <circle cx="122" cy="74" r="24" fill="#22c55e" />
          <circle cx="158" cy="74" r="24" fill="#16a34a" />
          <circle cx="140" cy="52" r="26" fill="#4ade80" />
          <ellipse cx="80" cy="46" rx="18" ry="10" fill="#ffffff" />
          <circle cx="208" cy="46" r="12" fill="#fde047" />
          <circle cx="88" cy="136" r="5" fill="#fb7185" />
          <circle cx="188" cy="136" r="5" fill="#facc15" />
        </>
      )}

      {kind === "cut_waves" && (
        <>
          <path d="M 45 65 Q 75 45 105 65 T 165 65 T 235 65" fill="none" stroke="#0284c7" strokeWidth="3.5" strokeDasharray="7 5" />
          <ellipse cx="135" cy="118" rx="34" ry="22" fill="#fb923c" stroke="#ea580c" strokeWidth="3" strokeDasharray="6 4" />
          <polygon points="168,118 198,98 198,138" fill="#fdba74" stroke="#ea580c" strokeWidth="3" strokeDasharray="6 4" />
          <text x="206" y="75" fontSize="22">✂️</text>
        </>
      )}

      {kind === "cut_fish_paste" && (
        <>
          <rect x="45" y="25" width="190" height="130" rx="12" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="2.5" />
          <path d="M 45 118 Q 85 106 125 118 T 205 118 L 235 118 L 235 155 L 45 155 Z" fill="#38bdf8" opacity="0.6" />
          <ellipse cx="132" cy="82" rx="30" ry="20" fill="#fb923c" stroke="#ea580c" strokeWidth="2.5" />
          <polygon points="160,82 186,66 186,98" fill="#f97316" stroke="#ea580c" strokeWidth="2.5" />
        </>
      )}

      {kind === "cut_fish_done" && (
        <>
          <rect x="45" y="25" width="190" height="130" rx="12" fill="#bae6fd" stroke="#38bdf8" strokeWidth="3" />
          <path d="M 45 120 Q 85 108 125 120 T 235 120 L 235 155 L 45 155 Z" fill="#0284c7" opacity="0.45" />
          <ellipse cx="132" cy="82" rx="30" ry="20" fill="#fb923c" stroke="#c2410c" strokeWidth="3" />
          <polygon points="160,82 186,66 186,98" fill="#f97316" stroke="#c2410c" strokeWidth="3" />
          <circle cx="116" cy="78" r="5" fill="#ffffff" />
          <circle cx="115" cy="78" r="2.5" fill="#0f172a" />
          <circle cx="88" cy="64" r="5" fill="#ffffff" opacity="0.85" />
          <circle cx="80" cy="48" r="7" fill="#ffffff" opacity="0.85" />
        </>
      )}

      {kind === "fold_six" && (
        <>
          <polygon points="140,145 92,42 188,42" fill="#f1f5f9" stroke="#64748b" strokeWidth="3" strokeLinejoin="round" />
          <line x1="140" y1="145" x2="118" y2="42" stroke="#3b82f6" strokeWidth="2.5" strokeDasharray="5 4" />
          <line x1="140" y1="145" x2="162" y2="42" stroke="#3b82f6" strokeWidth="2.5" strokeDasharray="5 4" />
        </>
      )}

      {kind === "cut_snowflake" && (
        <>
          <polygon points="140,145 114,42 166,42" fill="#e2e8f0" stroke="#475569" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="122,74 134,82 125,90" fill="#fffbeb" stroke="#ef4444" strokeWidth="2" />
          <polygon points="158,64 146,74 155,82" fill="#fffbeb" stroke="#ef4444" strokeWidth="2" />
          <circle cx="140" cy="42" r="8" fill="#fffbeb" stroke="#ef4444" strokeWidth="2" />
        </>
      )}

      {kind === "snowflake_open" && (
        <>
          <circle cx="140" cy="90" r="56" fill="#eff6ff" stroke="#93c5fd" strokeWidth="3" />
          <text x="140" y="108" textAnchor="middle" fontSize="64">❄️</text>
        </>
      )}

      {kind === "plate_paint" && (
        <>
          <circle cx="140" cy="92" r="56" fill="#86efac" stroke="#16a34a" strokeWidth="4" />
          <circle cx="140" cy="92" r="40" fill="#4ade80" stroke="#16a34a" strokeWidth="2" strokeDasharray="8 6" />
          <circle cx="122" cy="80" r="7" fill="#fde047" />
          <circle cx="158" cy="80" r="7" fill="#fde047" />
          <circle cx="140" cy="108" r="8" fill="#fde047" />
        </>
      )}

      {kind === "plate_turtle_legs" && (
        <>
          <ellipse cx="140" cy="34" rx="16" ry="18" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <ellipse cx="92" cy="64" rx="14" ry="10" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <ellipse cx="188" cy="64" rx="14" ry="10" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <ellipse cx="96" cy="126" rx="14" ry="10" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <ellipse cx="184" cy="126" rx="14" ry="10" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <polygon points="140,158 132,140 148,140" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <circle cx="140" cy="95" r="48" fill="#86efac" stroke="#16a34a" strokeWidth="3.5" />
        </>
      )}

      {kind === "plate_turtle_done" && (
        <>
          <ellipse cx="140" cy="34" rx="16" ry="18" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <circle cx="134" cy="29" r="3" fill="#0f172a" />
          <circle cx="146" cy="29" r="3" fill="#0f172a" />
          <ellipse cx="92" cy="64" rx="14" ry="10" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <ellipse cx="188" cy="64" rx="14" ry="10" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <ellipse cx="96" cy="126" rx="14" ry="10" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <ellipse cx="184" cy="126" rx="14" ry="10" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
          <circle cx="140" cy="95" r="48" fill="#4ade80" stroke="#15803d" strokeWidth="3.5" />
          <circle cx="126" cy="84" r="6" fill="#fde047" />
          <circle cx="154" cy="84" r="6" fill="#fde047" />
          <circle cx="140" cy="108" r="7" fill="#fde047" />
        </>
      )}

      {kind === "plate_sunflower_petals" && (
        <>
          <circle cx="105" cy="90" r="36" fill="#92400e" stroke="#78350f" strokeWidth="3" />
          <ellipse cx="195" cy="68" rx="22" ry="12" fill="#facc15" stroke="#ca8a04" strokeWidth="2.5" />
          <ellipse cx="195" cy="108" rx="22" ry="12" fill="#facc15" stroke="#ca8a04" strokeWidth="2.5" />
        </>
      )}

      {kind === "plate_sunflower_done" && (
        <>
          {Array.from({ length: 10 }).map((_, idx) => {
            const deg = idx * 36;
            return (
              <ellipse
                key={idx}
                cx="140"
                cy="42"
                rx="13"
                ry="24"
                fill="#facc15"
                stroke="#ca8a04"
                strokeWidth="2.5"
                transform={`rotate(${deg} 140 90)`}
              />
            );
          })}
          <circle cx="140" cy="90" r="32" fill="#92400e" stroke="#78350f" strokeWidth="3" />
          <circle cx="130" cy="84" r="3" fill="#fde68a" />
          <circle cx="150" cy="84" r="3" fill="#fde68a" />
          <circle cx="140" cy="100" r="3" fill="#fde68a" />
        </>
      )}

      {kind === "roll_wrap" && (
        <>
          <rect x="115" y="42" width="50" height="106" rx="10" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
          <ellipse cx="140" cy="42" rx="25" ry="7" fill="#bae6fd" stroke="#0284c7" strokeWidth="2.5" />
          <circle cx="140" cy="88" r="14" fill="#ffffff" stroke="#0284c7" strokeWidth="3" />
        </>
      )}

      {kind === "rocket_cone_fins" && (
        <>
          <polygon points="140,22 110,60 170,60" fill="#ef4444" stroke="#b91c1c" strokeWidth="3" strokeLinejoin="round" />
          <rect x="115" y="60" width="50" height="82" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
          <polygon points="115,108 88,142 115,142" fill="#ef4444" stroke="#b91c1c" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="165,108 192,142 165,142" fill="#ef4444" stroke="#b91c1c" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="140" cy="92" r="12" fill="#ffffff" stroke="#0284c7" strokeWidth="3" />
        </>
      )}

      {kind === "rocket_done" && (
        <>
          <polygon points="140,18 112,56 168,56" fill="#ef4444" stroke="#b91c1c" strokeWidth="3" strokeLinejoin="round" />
          <rect x="115" y="56" width="50" height="78" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
          <polygon points="115,100 88,134 115,134" fill="#ef4444" stroke="#b91c1c" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="165,100 192,134 165,134" fill="#ef4444" stroke="#b91c1c" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="140" cy="86" r="12" fill="#ffffff" stroke="#0284c7" strokeWidth="3" />
          <polygon points="124,134 134,162 140,146 146,162 156,134" fill="#f97316" stroke="#ea580c" strokeWidth="2" />
        </>
      )}

      {kind === "clay_roll_snake" && (
        <>
          <rect x="55" y="48" width="170" height="18" rx="9" fill="#fb7185" stroke="#e11d48" strokeWidth="2.5" />
          <rect x="55" y="82" width="170" height="18" rx="9" fill="#facc15" stroke="#ca8a04" strokeWidth="2.5" />
          <rect x="55" y="116" width="170" height="18" rx="9" fill="#38bdf8" stroke="#0284c7" strokeWidth="2.5" />
        </>
      )}

      {kind === "clay_coil_lollipop" && (
        <>
          <circle cx="140" cy="90" r="46" fill="#fb7185" stroke="#e11d48" strokeWidth="3" />
          <circle cx="140" cy="90" r="32" fill="#facc15" stroke="#ca8a04" strokeWidth="3" />
          <circle cx="140" cy="90" r="18" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
        </>
      )}

      {kind === "clay_lollipop_done" && (
        <>
          <rect x="135" y="110" width="10" height="54" rx="5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="140" cy="72" r="44" fill="#fb7185" stroke="#e11d48" strokeWidth="3" />
          <circle cx="140" cy="72" r="30" fill="#facc15" stroke="#ca8a04" strokeWidth="3" />
          <circle cx="140" cy="72" r="16" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
        </>
      )}

      {kind === "clay_watermelon_layers" && (
        <>
          <path d="M 65 70 A 75 75 0 0 0 215 70 Z" fill="#22c55e" stroke="#15803d" strokeWidth="3" />
          <path d="M 76 70 A 64 64 0 0 0 204 70 Z" fill="#ffffff" />
          <path d="M 86 70 A 54 54 0 0 0 194 70 Z" fill="#f43f5e" />
        </>
      )}

      {kind === "clay_watermelon_done" && (
        <>
          <path d="M 65 66 A 75 75 0 0 0 215 66 Z" fill="#22c55e" stroke="#15803d" strokeWidth="3" />
          <path d="M 76 66 A 64 64 0 0 0 204 66 Z" fill="#ffffff" />
          <path d="M 86 66 A 54 54 0 0 0 194 66 Z" fill="#f43f5e" />
          <circle cx="115" cy="84" r="3.5" fill="#0f172a" />
          <circle cx="140" cy="94" r="3.5" fill="#0f172a" />
          <circle cx="165" cy="84" r="3.5" fill="#0f172a" />
          <circle cx="128" cy="106" r="3.5" fill="#0f172a" />
          <circle cx="152" cy="106" r="3.5" fill="#0f172a" />
        </>
      )}

      {kind === "clay_dino_body" && (
        <>
          <ellipse cx="130" cy="112" rx="44" ry="26" fill="#4ade80" stroke="#16a34a" strokeWidth="3" />
          <path d="M 164 106 Q 186 76 176 52 Q 198 48 202 64 Q 186 76 176 112 Z" fill="#4ade80" stroke="#16a34a" strokeWidth="3" />
        </>
      )}

      {kind === "clay_dino_spikes" && (
        <>
          <polygon points="104,88 112,72 120,88" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <polygon points="124,84 132,68 140,84" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <polygon points="144,88 152,72 160,88" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <ellipse cx="130" cy="110" rx="42" ry="24" fill="#4ade80" stroke="#16a34a" strokeWidth="3" />
          <rect x="102" y="128" width="14" height="22" rx="6" fill="#22c55e" stroke="#16a34a" strokeWidth="2.5" />
          <rect x="142" y="128" width="14" height="22" rx="6" fill="#22c55e" stroke="#16a34a" strokeWidth="2.5" />
        </>
      )}

      {kind === "clay_dino_done" && (
        <>
          <polygon points="100,88 108,72 116,88" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <polygon points="120,84 128,68 136,84" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <polygon points="140,88 148,72 156,88" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <ellipse cx="128" cy="110" rx="42" ry="24" fill="#4ade80" stroke="#16a34a" strokeWidth="3" />
          <circle cx="176" cy="58" r="16" fill="#4ade80" stroke="#16a34a" strokeWidth="3" />
          <rect x="158" y="68" width="16" height="38" rx="8" fill="#4ade80" stroke="#16a34a" strokeWidth="3" />
          <circle cx="180" cy="55" r="4" fill="#ffffff" />
          <circle cx="181" cy="55" r="2" fill="#0f172a" />
          <rect x="100" y="128" width="14" height="22" rx="6" fill="#22c55e" stroke="#16a34a" strokeWidth="2.5" />
          <rect x="140" y="128" width="14" height="22" rx="6" fill="#22c55e" stroke="#16a34a" strokeWidth="2.5" />
        </>
      )}
    </svg>
  );
}
