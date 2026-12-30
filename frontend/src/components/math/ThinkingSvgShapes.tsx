interface ShapeProps {
  shape: string;
  color?: string;
  showAxis?: boolean;
  size?: number;
}

export function ThinkingSvgShape({ shape, color = "#38bdf8", showAxis = false, size = 96 }: ShapeProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="overflow-visible select-none">
      {/* 3D 立体图形 */}
      {shape === "cylinder" && (
        <g>
          <path d="M26 24 L26 76 A24 10 0 0 0 74 76 L74 24 Z" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <ellipse cx="50" cy="24" rx="24" ry="10" fill="#ffffff55" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "cylinder_wide" && (
        <g>
          <path d="M14 34 L14 70 A36 11 0 0 0 86 70 L86 34 Z" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <ellipse cx="50" cy="34" rx="36" ry="11" fill="#ffffff55" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "cylinder_thin" && (
        <g>
          <path d="M37 16 L37 82 A13 6 0 0 0 63 82 L63 16 Z" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <ellipse cx="50" cy="16" rx="13" ry="6" fill="#ffffff55" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "cylinder_short" && (
        <g>
          <path d="M20 44 L20 68 A30 9 0 0 0 80 68 L80 44 Z" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <ellipse cx="50" cy="44" rx="30" ry="9" fill="#ffffff55" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "cylinder_tilt" && (
        <g transform="rotate(-35 50 50)">
          <path d="M28 20 L28 78 A22 9 0 0 0 72 78 L72 20 Z" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <ellipse cx="50" cy="20" rx="22" ry="9" fill="#ffffff55" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "cube" && (
        <g>
          <polygon points="22,32 62,32 62,78 22,78" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="22,32 38,18 78,18 62,32" fill="#ffffff55" stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="62,32 78,18 78,64 62,78" fill="#00000022" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "cone" && (
        <g>
          <path d="M50 14 L22 76 A28 10 0 0 0 78 76 Z" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <ellipse cx="50" cy="76" rx="28" ry="10" fill="#00000018" stroke="#1e293b" strokeWidth="2" strokeDasharray="4 3" />
        </g>
      )}
      {shape === "frustum" && (
        <g>
          <path d="M33 24 L20 76 A30 10 0 0 0 80 76 L67 24 Z" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <ellipse cx="50" cy="24" rx="17" ry="7" fill="#ffffff55" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "pyramid" && (
        <g>
          <polygon points="50,15 18,74 58,82" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="50,15 58,82 84,66" fill="#00000022" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "prism_tri" && (
        <g>
          <polygon points="24,78 50,24 76,78" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="50,24 72,14 90,64 76,78" fill="#00000022" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "prism_rect" && (
        <g>
          <rect x="18" y="34" width="48" height="46" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="18,34 34,20 82,20 66,34" fill="#ffffff55" stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="66,34 82,20 82,66 66,80" fill="#00000022" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "prism_pent" && (
        <g>
          <polygon points="50,16 74,30 66,52 34,52 26,30" fill="#ffffff55" stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="26,30 34,52 34,82 26,62" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="34,52 66,52 66,82 34,82" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="66,52 74,30 74,62 66,82" fill="#00000022" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "prism_hex" && (
        <g>
          <polygon points="36,16 64,16 76,32 64,46 36,46 24,32" fill="#ffffff55" stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="24,32 36,46 36,80 24,66" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="36,46 64,46 64,80 36,80" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="64,46 76,32 76,66 64,80" fill="#00000022" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}

      {/* 2D 拼图与基础图形 */}
      {shape === "triangle" && <polygon points="50,16 16,80 84,80" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "triangle_down" && <polygon points="16,20 84,20 50,84" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "circle" && <circle cx="50" cy="50" r="32" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "oval" && <ellipse cx="50" cy="50" rx="38" ry="24" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "semicircle" && <path d="M16 64 A34 34 0 0 1 84 64 Z" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "square" && <rect x="20" y="20" width="60" height="60" rx="4" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "rectangle" && <rect x="14" y="30" width="72" height="40" rx="4" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "rect_tall" && <rect x="34" y="16" width="32" height="68" rx="4" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "trapezoid" && <polygon points="28,24 72,24 88,76 12,76" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "diamond" && <polygon points="50,14 82,50 50,86 18,50" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "pentagon" && <polygon points="50,14 84,40 71,82 29,82 16,40" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "hexagon" && <polygon points="50,14 81,32 81,68 50,86 19,68 19,32" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "star" && (
        <polygon
          points="50,14 61,38 87,41 68,59 73,85 50,72 27,85 32,59 13,41 39,38"
          fill={color}
          stroke="#1e293b"
          strokeWidth="2.5"
        />
      )}

      {/* 轴对称 & 非对称图形 */}
      {shape === "heart" && (
        <path
          d="M50 82 C20 62 12 42 24 26 C34 14 48 22 50 32 C52 22 66 14 76 26 C88 42 80 62 50 82 Z"
          fill={color}
          stroke="#1e293b"
          strokeWidth="2.5"
        />
      )}
      {shape === "butterfly" && (
        <g>
          <path d="M50 48 C25 14 10 34 24 52 C14 68 30 82 50 62 C70 82 86 68 76 52 C90 34 75 14 50 48 Z" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="50" y1="28" x2="50" y2="74" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {shape === "isosceles" && <polygon points="50,16 20,82 80,82" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "square_sym" && <rect x="22" y="22" width="56" height="56" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "diamond_sym" && <polygon points="50,14 80,50 50,86 20,50" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "star_sym" && (
        <polygon points="50,14 61,38 87,41 68,59 73,85 50,72 27,85 32,59 13,41 39,38" fill={color} stroke="#1e293b" strokeWidth="2.5" />
      )}
      {shape === "pentagon_sym" && <polygon points="50,14 84,40 71,82 29,82 16,40" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "hexagon_sym" && <polygon points="50,14 81,32 81,68 50,86 19,68 19,32" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "arrow_up" && <polygon points="50,14 80,44 62,44 62,84 38,84 38,44 20,44" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "cross_sym" && <polygon points="38,16 62,16 62,38 84,38 84,62 62,62 62,84 38,84 38,62 16,62 16,38 38,38" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "house_sym" && <polygon points="50,14 82,44 72,44 72,82 28,82 28,44 18,44" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "circle_sym" && <circle cx="50" cy="50" r="32" fill={color} stroke="#1e293b" strokeWidth="2.5" />}

      {shape === "flag_asym" && (
        <g>
          <rect x="24" y="18" width="6" height="68" fill="#475569" />
          <polygon points="30,20 82,34 30,50" fill={color} stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "lightning" && <polygon points="58,14 26,52 48,52 38,86 74,44 52,44" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "l_shape" && <polygon points="24,18 46,18 46,60 80,60 80,82 24,82" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "scalene" && <polygon points="24,22 20,82 84,74" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "parallelogram" && <polygon points="34,26 84,26 66,74 16,74" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "hook_asym" && <polygon points="26,20 74,20 74,42 46,42 46,66 64,66 64,84 26,84" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "stair_asym" && <polygon points="20,80 20,56 42,56 42,36 64,36 64,18 82,18 82,80" fill={color} stroke="#1e293b" strokeWidth="2.5" />}
      {shape === "boot_asym" && <polygon points="30,18 56,18 56,58 82,66 82,82 30,82" fill={color} stroke="#1e293b" strokeWidth="2.5" />}

      {/* 图形等分与不等分 */}
      {shape === "eq_half" && (
        <g>
          <circle cx="50" cy="50" r="34" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="50" y1="16" x2="50" y2="84" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "eq_half_rect" && (
        <g>
          <rect x="16" y="26" width="68" height="48" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="16" y1="50" x2="84" y2="50" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "eq_half_tri" && (
        <g>
          <polygon points="50,16 16,80 84,80" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="50" y1="16" x2="50" y2="80" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "eq_half_diag" && (
        <g>
          <rect x="20" y="20" width="60" height="60" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="20" y1="20" x2="80" y2="80" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "eq_third_circle" && (
        <g>
          <circle cx="50" cy="50" r="34" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="50" y1="50" x2="50" y2="16" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="50" y1="50" x2="79" y2="67" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="50" y1="50" x2="21" y2="67" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "eq_third_rect" && (
        <g>
          <rect x="14" y="28" width="72" height="44" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="38" y1="28" x2="38" y2="72" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="62" y1="28" x2="62" y2="72" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "eq_quarter" && (
        <g>
          <rect x="18" y="18" width="64" height="64" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="50" y1="18" x2="50" y2="82" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="18" y1="50" x2="82" y2="50" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "eq_quarter_circle" && (
        <g>
          <circle cx="50" cy="50" r="34" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="50" y1="16" x2="50" y2="84" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="16" y1="50" x2="84" y2="50" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "eq_quarter_strip" && (
        <g>
          <rect x="14" y="30" width="72" height="40" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="32" y1="30" x2="32" y2="70" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="50" y1="30" x2="50" y2="70" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="68" y1="30" x2="68" y2="70" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "eq_cube_cross" && (
        <g>
          <polygon points="20,34 36,20 80,20 64,34" fill="#fef3c7" stroke="#1e293b" strokeWidth="2" />
          <rect x="20" y="34" width="44" height="44" fill={color} stroke="#1e293b" strokeWidth="2.2" />
          <polygon points="64,34 80,20 80,64 64,78" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
          <line x1="42" y1="34" x2="42" y2="78" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="42" y1="34" x2="58" y2="20" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="20" y1="56" x2="64" y2="56" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="64" y1="56" x2="80" y2="42" stroke="#dc2626" strokeWidth="2.2" />
        </g>
      )}
      {shape === "eq_cube_parallel" && (
        <g>
          <polygon points="20,34 36,20 80,20 64,34" fill="#fef3c7" stroke="#1e293b" strokeWidth="2" />
          <rect x="20" y="34" width="44" height="44" fill={color} stroke="#1e293b" strokeWidth="2.2" />
          <polygon points="64,34 80,20 80,64 64,78" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
          {[31, 42, 53].map((x) => (
            <g key={x}>
              <line x1={x} y1="34" x2={x} y2="78" stroke="#dc2626" strokeWidth="2" />
              <line x1={x} y1="34" x2={x + 16} y2="20" stroke="#dc2626" strokeWidth="2" />
            </g>
          ))}
        </g>
      )}
      {shape === "uneq_half_1" && (
        <g>
          <circle cx="50" cy="50" r="34" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="34" y1="20" x2="34" y2="80" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "uneq_half_2" && (
        <g>
          <rect x="18" y="22" width="64" height="56" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="18" y1="38" x2="82" y2="38" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "uneq_half_3" && (
        <g>
          <polygon points="50,16 18,80 82,80" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="34" y1="48" x2="66" y2="48" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "uneq_third_1" && (
        <g>
          <rect x="14" y="28" width="72" height="44" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="28" y1="28" x2="28" y2="72" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="46" y1="28" x2="46" y2="72" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "uneq_q_1" && (
        <g>
          <rect x="18" y="18" width="64" height="64" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="34" y1="18" x2="34" y2="82" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="18" y1="36" x2="82" y2="36" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "uneq_q_2" && (
        <g>
          <circle cx="50" cy="50" r="34" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="30" y1="22" x2="30" y2="78" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="18" y1="60" x2="82" y2="60" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "uneq_q_3" && (
        <g>
          <rect x="18" y="18" width="64" height="64" fill={color} stroke="#1e293b" strokeWidth="2.5" />
          <line x1="50" y1="18" x2="50" y2="82" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="18" y1="30" x2="82" y2="68" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {shape === "uneq_cube_1" && (
        <g>
          <polygon points="20,34 36,20 80,20 64,34" fill="#fef3c7" stroke="#1e293b" strokeWidth="2" />
          <rect x="20" y="34" width="44" height="44" fill={color} stroke="#1e293b" strokeWidth="2.2" />
          <polygon points="64,34 80,20 80,64 64,78" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
          <line x1="28" y1="34" x2="36" y2="78" stroke="#dc2626" strokeWidth="2" />
          <line x1="20" y1="45" x2="64" y2="67" stroke="#dc2626" strokeWidth="2" />
        </g>
      )}

      {showAxis && (
        <line x1="50" y1="8" x2="50" y2="92" stroke="#ef4444" strokeWidth="2.5" strokeDasharray="5 4" />
      )}
    </svg>
  );
}

export function PuzzleTargetPreview({ target, completed = false }: { target: string; completed?: boolean }) {
  const dash = { fill: "#e2e8f0", stroke: "#64748b", strokeWidth: 2.5, strokeDasharray: "5 3" };
  const fillOf = (solidColor: string) =>
    completed
      ? { fill: solidColor, stroke: "#1e293b", strokeWidth: 2.5 }
      : dash;
  return (
    <svg
      viewBox="0 0 100 100"
      className={`w-44 h-44 sm:w-48 sm:h-48 md:w-56 md:h-56 mx-auto mb-2 transition-transform duration-500 ${completed ? "scale-110" : ""}`}
    >
      {target === "house_top" && (
        <g>
          <polygon points="50,12 18,46 82,46" {...fillOf("#fb7185")} />
          <rect x="26" y="46" width="48" height="40" fill="#38bdf8" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {target === "house_bot" && (
        <g>
          <polygon points="50,12 18,46 82,46" fill="#fb7185" stroke="#1e293b" strokeWidth="2.5" />
          <rect x="26" y="46" width="48" height="40" {...fillOf("#38bdf8")} />
        </g>
      )}
      {target === "icecream_top" && (
        <g>
          <circle cx="50" cy="34" r="22" {...fillOf("#fb7185")} />
          <polygon points="28,46 72,46 50,90" fill="#fbbf24" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {target === "icecream_bot" && (
        <g>
          <circle cx="50" cy="34" r="22" fill="#fb7185" stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="28,46 72,46 50,90" {...fillOf("#fbbf24")} />
        </g>
      )}
      {target === "tree_bot" && (
        <g>
          <polygon points="50,12 20,56 80,56" fill="#34d399" stroke="#1e293b" strokeWidth="2.5" />
          <rect x="40" y="56" width="20" height="32" {...fillOf("#a16207")} />
        </g>
      )}
      {target === "tree_top" && (
        <g>
          <polygon points="50,12 20,56 80,56" {...fillOf("#34d399")} />
          <rect x="40" y="56" width="20" height="32" fill="#a16207" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {target === "rocket_top" && (
        <g>
          <polygon points="50,10 34,36 66,36" {...fillOf("#fb7185")} />
          <rect x="34" y="36" width="32" height="48" fill="#38bdf8" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {target === "rocket_body" && (
        <g>
          <polygon points="50,10 34,36 66,36" fill="#fb7185" stroke="#1e293b" strokeWidth="2.5" />
          <rect x="34" y="36" width="32" height="48" {...fillOf("#38bdf8")} />
        </g>
      )}
      {target === "sailboat_top" && (
        <g>
          <polygon points="50,14 26,58 74,58" {...fillOf("#38bdf8")} />
          <polygon points="16,62 84,62 72,84 28,84" fill="#fbbf24" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {target === "sailboat_bot" && (
        <g>
          <polygon points="50,14 26,58 74,58" fill="#38bdf8" stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="16,62 84,62 72,84 28,84" {...fillOf("#fbbf24")} />
        </g>
      )}
      {target === "fish_tail" && (
        <g>
          <ellipse cx="42" cy="50" rx="26" ry="18" fill="#38bdf8" stroke="#1e293b" strokeWidth="2.5" />
          <polygon points="68,50 90,32 90,68" {...fillOf("#fbbf24")} />
        </g>
      )}
      {target === "fish_body" && (
        <g>
          <ellipse cx="42" cy="50" rx="26" ry="18" {...fillOf("#38bdf8")} />
          <polygon points="68,50 90,32 90,68" fill="#fbbf24" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {target === "snowman_top" && (
        <g>
          <circle cx="50" cy="30" r="16" {...fillOf("#bae6fd")} />
          <circle cx="50" cy="66" r="24" fill="#bae6fd" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {target === "snowman_bot" && (
        <g>
          <circle cx="50" cy="30" r="16" fill="#bae6fd" stroke="#1e293b" strokeWidth="2.5" />
          <circle cx="50" cy="66" r="24" {...fillOf("#bae6fd")} />
        </g>
      )}
      {target === "mushroom_top" && (
        <g>
          <path d="M18 54 A32 32 0 0 1 82 54 Z" {...fillOf("#fb7185")} />
          <rect x="40" y="54" width="20" height="32" fill="#fde68a" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {target === "mushroom_bot" && (
        <g>
          <path d="M18 54 A32 32 0 0 1 82 54 Z" fill="#fb7185" stroke="#1e293b" strokeWidth="2.5" />
          <rect x="40" y="54" width="20" height="32" {...fillOf("#fde68a")} />
        </g>
      )}
      {target === "robot_head" && (
        <g>
          <rect x="30" y="16" width="40" height="28" rx="4" {...fillOf("#38bdf8")} />
          <rect x="24" y="48" width="52" height="36" rx="6" fill="#a78bfa" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {target === "robot_body" && (
        <g>
          <rect x="30" y="16" width="40" height="28" rx="4" fill="#38bdf8" stroke="#1e293b" strokeWidth="2.5" />
          <rect x="24" y="48" width="52" height="36" rx="6" {...fillOf("#a78bfa")} />
        </g>
      )}
      {target === "kite_top" && (
        <g>
          <polygon points="50,12 78,44 50,76 22,44" {...fillOf("#f472b6")} />
          <line x1="50" y1="76" x2="50" y2="94" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
      {target === "candy_mid" && (
        <g>
          <polygon points="14,34 32,50 14,66" fill="#fb7185" stroke="#1e293b" strokeWidth="2.5" />
          <rect x="32" y="34" width="36" height="32" rx="8" {...fillOf("#34d399")} />
          <polygon points="86,34 68,50 86,66" fill="#fb7185" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  );
}

export function PaperCutPreview({ shape }: { shape: string }) {
  return (
    <div className="flex items-center justify-center gap-3 sm:gap-5 bg-amber-50/80 border-2 border-amber-200 rounded-2xl px-5 py-4 mb-2">
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 90 90" className="w-20 h-20">
          <rect x="12" y="12" width="66" height="66" rx="4" fill="#fdba74" stroke="#9a3412" strokeWidth="2" />
          <line x1="45" y1="8" x2="45" y2="82" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="4 3" />
          <path d="M54 24 A 14 14 0 0 1 36 24" fill="none" stroke="#dc2626" strokeWidth="2" />
        </svg>
        <span className="text-[11px] font-bold text-amber-800">1. 对折彩纸</span>
      </div>
      <span className="text-xl font-black text-amber-500">→</span>
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 90 90" className="w-20 h-20">
          <rect x="38" y="12" width="38" height="66" rx="3" fill="#fdba74" stroke="#9a3412" strokeWidth="2" />
          <line x1="38" y1="10" x2="38" y2="80" stroke="#7c2d12" strokeWidth="3" />
          {shape === "heart" && (
            <path d="M38 30 C48 16, 70 22, 68 38 C66 54, 46 64, 38 72" fill="#fb7185" fillOpacity="0.4" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="4 2" />
          )}
          {shape === "butterfly" && (
            <path d="M38 28 C58 14, 72 28, 60 44 C70 54, 60 72, 38 62" fill="#fb7185" fillOpacity="0.4" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="4 2" />
          )}
          {shape === "house_sym" && (
            <path d="M38 18 L70 44 L62 44 L62 72 L38 72" fill="#fb7185" fillOpacity="0.4" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="4 2" />
          )}
          {shape === "star_sym" && (
            <path d="M38 16 L46 34 L68 36 L52 50 L58 70 L38 60" fill="#fb7185" fillOpacity="0.4" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="4 2" />
          )}
          {shape === "arrow_up" && (
            <path d="M38 16 L68 46 L52 46 L52 72 L38 72" fill="#fb7185" fillOpacity="0.4" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="4 2" />
          )}
          {shape === "diamond_sym" && (
            <path d="M38 16 L68 45 L38 74" fill="#fb7185" fillOpacity="0.4" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="4 2" />
          )}
        </svg>
        <span className="text-[11px] font-bold text-amber-800">2. ✂️ 沿红线剪下</span>
      </div>
      <span className="text-xl font-black text-amber-500">→</span>
      <div className="flex flex-col items-center">
        <div className="w-20 h-20 rounded-xl border-2 border-dashed border-amber-400 bg-white flex items-center justify-center text-2xl font-black text-amber-500">
          ?
        </div>
        <span className="text-[11px] font-bold text-amber-800">3. 展开选图形</span>
      </div>
    </div>
  );
}
