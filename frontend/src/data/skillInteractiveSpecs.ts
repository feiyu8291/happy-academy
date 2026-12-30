export interface DemoToken {
  id?: string;
  fromIds?: string[];
  text: string;
  role?: "normal" | "highlight" | "fly" | "result" | "operator";
}

export interface FormulaDemoStep {
  caption: string;
  tokens: DemoToken[];
}

export interface AreaGridDemoStep {
  caption: string;
  splitLeft?: boolean;
  splitRight?: boolean;
  revealedCells: number[]; // indices 0..3 of the 2x2 grid
  showSum?: boolean;
}

export interface AreaGridSpec {
  rowLabels: [string, string]; // e.g. ["20", "4"]
  colLabels: [string, string]; // e.g. ["30", "6"]
  cells: [string, string, string, string]; // [r0c0, r0c1, r1c0, r1c1]
  total: string;
  equationTitle: string;
}

export interface AssembleSlot {
  id: string;
  answer: string;
  prefix?: string;
  suffix?: string;
}

export interface StrategyChoice {
  question: string;
  options: { label: string; correct: boolean; feedback: string }[];
}

export type SkillInteractiveSpec =
  | {
      kind: "formula_fly";
      storyHook?: string;
      demoSteps: FormulaDemoStep[];
      assemble?: {
        strategyChoice?: StrategyChoice;
        prompt: string;
        slots: AssembleSlot[];
        blocks: string[];
        hint: string;
      };
    }
  | {
      kind: "area_grid";
      storyHook?: string;
      grid: AreaGridSpec;
      demoSteps: AreaGridDemoStep[];
      assemble?: {
        strategyChoice?: StrategyChoice;
        prompt: string;
        grid: AreaGridSpec;
        blocks: string[];
        hint: string;
      };
    };

export const SKILL_INTERACTIVE_SPECS: Record<string, SkillInteractiveSpec> = {
  distributive_law: {
    kind: "formula_fly",
    storyHook: "文具店买了 37 支钢笔和 37 个笔记本，怎么一次算出总价？",
    demoSteps: [
      {
        caption: "① 找到两边都有的好朋友数 37（蓝），和要凑整的 64、36（橙）！",
        tokens: [
          { id: "c1", text: "37", role: "fly" },
          { text: "×", role: "operator" },
          { id: "a1", text: "64", role: "highlight" },
          { text: "+", role: "operator" },
          { id: "c2", text: "37", role: "fly" },
          { text: "×", role: "operator" },
          { id: "b1", text: "36", role: "highlight" },
        ],
      },
      {
        caption: "② 两个 37 飞到前面合并，64 和 36 依次飞进括号相加！",
        tokens: [
          { id: "c_out", fromIds: ["c1", "c2"], text: "37", role: "fly" },
          { text: "× (", role: "operator" },
          { id: "a2", fromIds: ["a1"], text: "64", role: "highlight" },
          { text: "+", role: "operator" },
          { id: "b2", fromIds: ["b1"], text: "36", role: "highlight" },
          { text: ")", role: "operator" },
        ],
      },
      {
        caption: "③ 括号里 64 + 36 合并演变成 100！",
        tokens: [
          { id: "c3", text: "37", role: "fly" },
          { text: "×", role: "operator" },
          { id: "sum100", fromIds: ["a2", "b2"], text: "100", role: "highlight" },
        ],
      },
      {
        caption: "④ 等号后面算出最终结果 3700！",
        tokens: [
          { text: "37", role: "normal" },
          { text: "×", role: "operator" },
          { text: "100", role: "normal" },
          { text: "=", role: "operator" },
          { fromIds: ["c3", "sum100"], text: "3700", role: "result" },
        ],
      },
    ],
    assemble: {
      strategyChoice: {
        question: "看到 28 × 73 + 28 × 27，第一步选哪种策略最快？",
        options: [
          { label: "提取公因数 28，括号里 73+27 凑百", correct: true, feedback: "太聪明了！73+27 正好等于 100！" },
          { label: "先硬算 28×73 再算 28×27", correct: false, feedback: "硬算太慢啦，注意两边都有相同的 28 哦！" },
        ],
      },
      prompt: "把数字积木飞入虚线框，巧算 28 × 73 + 28 × 27：",
      slots: [
        { id: "s1", answer: "28", suffix: "× (" },
        { id: "s2", answer: "73", suffix: "+" },
        { id: "s3", answer: "27", suffix: ") =" },
        { id: "s4", answer: "2800" },
      ],
      blocks: ["28", "73", "27", "2800", "100", "37"],
      hint: "先把共同因数 28 提到括号外，再把 73 和 27 凑成 100 哦！",
    },
  },

  area_model_mult: {
    kind: "area_grid",
    storyHook: "小熊买了 24 盒彩笔，每盒 36 支，不列竖式怎么一眼看清总数？",
    grid: {
      equationTitle: "24 × 36 = (20 + 4) × (30 + 6)",
      rowLabels: ["20", "4"],
      colLabels: ["30", "6"],
      cells: ["600", "120", "120", "24"],
      total: "864",
    },
    demoSteps: [
      {
        caption: "① 先把左边的 24 拆成 20 和 4",
        splitLeft: true,
        splitRight: false,
        revealedCells: [],
      },
      {
        caption: "② 再把右边的 36 拆成 30 和 6",
        splitLeft: true,
        splitRight: true,
        revealedCells: [],
      },
      {
        caption: "③ 20 和 30 组合相乘：20 × 30 = 600 飞入竖式",
        splitLeft: true,
        splitRight: true,
        revealedCells: [0],
      },
      {
        caption: "④ 20 和 6 组合相乘：20 × 6 = 120 飞入竖式",
        splitLeft: true,
        splitRight: true,
        revealedCells: [0, 1],
      },
      {
        caption: "⑤ 4 和 30 组合相乘：4 × 30 = 120 飞入竖式",
        splitLeft: true,
        splitRight: true,
        revealedCells: [0, 1, 2],
      },
      {
        caption: "⑥ 4 和 6 组合相乘：4 × 6 = 24 飞入竖式",
        splitLeft: true,
        splitRight: true,
        revealedCells: [0, 1, 2, 3],
      },
      {
        caption: "⑦ 收起前面算式，4 个积列竖式对齐相加等于 864！",
        splitLeft: true,
        splitRight: true,
        revealedCells: [0, 1, 2, 3],
        showSum: true,
      },
    ],
    assemble: {
      prompt: "把 4 个积木块拖入（或点击飞入）23 × 42 的面积网格中：",
      grid: {
        equationTitle: "23 × 42 = (20 + 3) × (40 + 2)",
        rowLabels: ["20", "3"],
        colLabels: ["40", "2"],
        cells: ["800", "40", "120", "6"],
        total: "966",
      },
      blocks: ["800", "40", "120", "6", "60", "200"],
      hint: "行头 × 列头 就是对应格子的面积，例如 20 × 40 = 800！",
    },
  },

  teen_and_same_head_mult: {
    kind: "formula_fly",
    demoSteps: [
      {
        caption: "① 十几乘十几（14 × 15）：高亮 14 与 15 的尾巴 5！",
        tokens: [
          { id: "n1", text: "14", role: "highlight" },
          { text: "× 1", role: "operator" },
          { id: "u2", text: "5", role: "highlight" },
        ],
      },
      {
        caption: "② 14 和 5 依次飞进括号相加乘 10，尾巴 4 和 5 飞到后面相乘！",
        tokens: [
          { text: "(", role: "operator" },
          { id: "a14", fromIds: ["n1"], text: "14", role: "fly" },
          { text: "+", role: "operator" },
          { id: "a5", fromIds: ["u2"], text: "5", role: "fly" },
          { text: ") × 10 +", role: "operator" },
          { id: "u1", fromIds: ["n1"], text: "4", role: "fly" },
          { text: "×", role: "operator" },
          { id: "u2b", fromIds: ["u2"], text: "5", role: "fly" },
        ],
      },
      {
        caption: "③ 分别算出 19 × 10 = 190 和 4 × 5 = 20！",
        tokens: [
          { id: "p1", fromIds: ["a14", "a5"], text: "190", role: "fly" },
          { text: "+", role: "operator" },
          { id: "p2", fromIds: ["u1", "u2b"], text: "20", role: "fly" },
        ],
      },
      {
        caption: "④ 合并算出答案 210！（首同尾合十用 头×(头+1) 接 尾×尾）",
        tokens: [
          { text: "190 + 20 =", role: "normal" },
          { fromIds: ["p1", "p2"], text: "210", role: "result" },
        ],
      },
    ],
    assemble: {
      prompt: "用“十几乘十几”口诀拼出 13 × 16 的速算步骤：",
      slots: [
        { id: "s1", prefix: "( 13 +", answer: "6", suffix: ") × 10 +" },
        { id: "s2", answer: "3", suffix: "×" },
        { id: "s3", answer: "6", suffix: "=" },
        { id: "s4", answer: "208" },
      ],
      blocks: ["6", "3", "6", "208", "190", "18"],
      hint: "13 加另一个数的尾 6 得 19，乘 10 是 190，再加 3×6=18！",
    },
  },

  special_mult_tricks: {
    kind: "formula_fly",
    storyHook: "25 个小朋友每人发 36 颗糖，看到 25 先找谁帮忙？",
    demoSteps: [
      {
        caption: "① 看到 25（蓝）找好朋友 4！准备把 36（橙）拆开。",
        tokens: [
          { id: "m25", text: "25", role: "fly" },
          { text: "×", role: "operator" },
          { id: "m36", text: "36", role: "highlight" },
        ],
      },
      {
        caption: "② 36 拆出 4 和 9 飞入算式！",
        tokens: [
          { id: "m25b", text: "25", role: "fly" },
          { text: "×", role: "operator" },
          { id: "m4", fromIds: ["m36"], text: "4", role: "fly" },
          { text: "×", role: "operator" },
          { id: "m9", fromIds: ["m36"], text: "9", role: "highlight" },
        ],
      },
      {
        caption: "③ 25 和 4 飞到一起合并变成 100！",
        tokens: [
          { id: "m100", fromIds: ["m25b", "m4"], text: "100", role: "fly" },
          { text: "×", role: "operator" },
          { id: "m9b", fromIds: ["m9"], text: "9", role: "highlight" },
        ],
      },
      {
        caption: "④ 一步心算得出结果 900！",
        tokens: [
          { text: "100 × 9 =", role: "normal" },
          { fromIds: ["m100", "m9b"], text: "900", role: "result" },
        ],
      },
    ],
    assemble: {
      strategyChoice: {
        question: "遇到 25 × 28，选哪张速算策略卡最快？",
        options: [
          { label: "找好朋友 4（把 28 拆成 4 × 7）", correct: true, feedback: "选对了！25 × 4 = 100，一秒出答案！" },
          { label: "把 25 拆成 20 + 5 做四格乘法", correct: false, feedback: "四格法也能算，但看到 25 找 4 凑整更快哦！" },
        ],
      },
      prompt: "帮 25 找好朋友 4，巧算 25 × 28：",
      slots: [
        { id: "s1", prefix: "25 ×", answer: "4", suffix: "×" },
        { id: "s2", answer: "7", suffix: "=" },
        { id: "s3", answer: "100", suffix: "× 7 =" },
        { id: "s4", answer: "700" },
      ],
      blocks: ["4", "7", "100", "700", "8", "200"],
      hint: "28 可以拆成 4 × 7，先算 25 × 4 = 100！",
    },
  },

  quotient_invariant: {
    kind: "formula_fly",
    demoSteps: [
      {
        caption: "① 除数是 25 太难除？给被除数和除数同时乘 4！",
        tokens: [
          { text: "600 ÷ 25", role: "normal" },
          { text: "= (600", role: "normal" },
          { text: "× 4", role: "highlight" },
          { text: ") ÷ (25", role: "normal" },
          { text: "× 4", role: "highlight" },
          { text: ")", role: "normal" },
        ],
      },
      {
        caption: "② 除数变成整百数 100，商的大小不变！",
        tokens: [
          { text: "2400", role: "fly" },
          { text: "÷", role: "operator" },
          { text: "100", role: "highlight" },
          { text: "=", role: "operator" },
          { text: "24", role: "result" },
        ],
      },
    ],
    assemble: {
      prompt: "用商不变性质巧算 700 ÷ 25：",
      slots: [
        { id: "s1", prefix: "( 700 ×", answer: "4", suffix: ") ÷ ( 25 ×" },
        { id: "s2", answer: "4", suffix: ") = 2800 ÷" },
        { id: "s3", answer: "100", suffix: "=" },
        { id: "s4", answer: "28" },
      ],
      blocks: ["4", "4", "100", "28", "10", "70"],
      hint: "看到除以 25，上下同时乘 4 把除数变成 100！",
    },
  },

  decimal_make_ten: {
    kind: "formula_fly",
    demoSteps: [
      {
        caption: "① 连续减去两个小数，等于减去它们的和！",
        tokens: [
          { text: "15.7", role: "normal" },
          { text: "- 3.64", role: "highlight" },
          { text: "- 6.36", role: "highlight" },
        ],
      },
      {
        caption: "② 3.64 和 6.36 飞进括号凑成整数 10！",
        tokens: [
          { text: "15.7 - (", role: "normal" },
          { text: "3.64 + 6.36", role: "fly" },
          { text: ") =", role: "operator" },
          { text: "15.7 - 10", role: "highlight" },
        ],
      },
      {
        caption: "③ 15.7 减 10，轻松得出 5.7！",
        tokens: [
          { text: "15.7 - 10 =", role: "normal" },
          { text: "5.7", role: "result" },
        ],
      },
    ],
    assemble: {
      prompt: "把凑整好朋友放进括号，巧算 18.5 - 2.25 - 7.75：",
      slots: [
        { id: "s1", prefix: "18.5 - (", answer: "2.25", suffix: "+" },
        { id: "s2", answer: "7.75", suffix: ") = 18.5 -" },
        { id: "s3", answer: "10", suffix: "=" },
        { id: "s4", answer: "8.5" },
      ],
      blocks: ["2.25", "7.75", "10", "8.5", "5", "9.5"],
      hint: "0.25 和 0.75 相加凑成 1，2.25 + 7.75 = 10！",
    },
  },

  gauss_sum: {
    kind: "formula_fly",
    demoSteps: [
      {
        caption: "① 首尾配对：1 + 100 = 101，2 + 99 = 101……每对都是 101！",
        tokens: [
          { text: "(1 + 100)", role: "highlight" },
          { text: "+", role: "operator" },
          { text: "(2 + 99)", role: "highlight" },
          { text: "+ …", role: "normal" },
        ],
      },
      {
        caption: "② 一共有 100 个数，两两配对就是 100 ÷ 2 = 50 对！",
        tokens: [
          { text: "101", role: "fly" },
          { text: "×", role: "operator" },
          { text: "(100 ÷ 2)", role: "highlight" },
          { text: "=", role: "operator" },
          { text: "101 × 50", role: "fly" },
        ],
      },
      {
        caption: "③ 首尾和 × 项数 ÷ 2，秒出 5050！",
        tokens: [
          { text: "101 × 50 =", role: "normal" },
          { text: "5050", role: "result" },
        ],
      },
    ],
    assemble: {
      prompt: "套用高斯求和公式计算 1 + 2 + … + 20：",
      slots: [
        { id: "s1", prefix: "( 1 +", answer: "20", suffix: ") ×" },
        { id: "s2", answer: "20", suffix: "÷ 2 = 21 ×" },
        { id: "s3", answer: "10", suffix: "=" },
        { id: "s4", answer: "210" },
      ],
      blocks: ["20", "20", "10", "210", "19", "420"],
      hint: "（首项 1 + 末项 20）× 项数 20 ÷ 2 = 21 × 10！",
    },
  },

  sum_diff: {
    kind: "formula_fly",
    storyHook: "哥哥和妹妹共有 48 颗糖，哥哥比妹妹多 12 颗，怎么让两人一样多？",
    demoSteps: [
      {
        caption: "① 把多的 12 颗加回去，两人就都变成“大数”啦！",
        tokens: [
          { text: "48", role: "normal" },
          { text: "+ 12", role: "highlight" },
          { text: "=", role: "operator" },
          { text: "60（两个大数）", role: "fly" },
        ],
      },
      {
        caption: "② 除以 2 算出大数，再减差 12 就是小数！",
        tokens: [
          { text: "大数 = 60 ÷ 2 =", role: "normal" },
          { text: "30", role: "result" },
          { text: "小数 = 30 - 12 =", role: "normal" },
          { text: "18", role: "result" },
        ],
      },
    ],
    assemble: {
      prompt: "两数之和是 36，差是 8，拼出求大数和小数的算式：",
      slots: [
        { id: "s1", prefix: "大数 = ( 36 +", answer: "8", suffix: ") ÷ 2 =" },
        { id: "s2", answer: "22", suffix: "，小数 =" },
        { id: "s3", answer: "14" },
      ],
      blocks: ["8", "22", "14", "28", "18"],
      hint: "大数 = (和 + 差) ÷ 2 = 44 ÷ 2 = 22，小数 = 22 - 8！",
    },
  },

  chicken_rabbit: {
    kind: "formula_fly",
    storyHook: "笼子里有 10 个头、28 只脚，如果全部小动物都“抬起 2 只脚”会怎样？",
    demoSteps: [
      {
        caption: "① 假设 10 只全是鸡，一共只有 10 × 2 = 20 只脚！",
        tokens: [
          { text: "🐣 × 10", role: "highlight" },
          { text: "→ 脚数 =", role: "operator" },
          { text: "20 只", role: "fly" },
        ],
      },
      {
        caption: "② 实际 28 只脚，多出 28 - 20 = 8 只脚，全是兔子多出的！",
        tokens: [
          { text: "多出 8 只脚", role: "highlight" },
          { text: "÷ (4 - 2) =", role: "operator" },
          { text: "4 只🐰", role: "result" },
        ],
      },
    ],
    assemble: {
      prompt: "鸡兔共 8 只，脚共 22 只，用假设法算出兔和鸡：",
      slots: [
        { id: "s1", prefix: "假设全鸡：8 × 2 =", answer: "16", suffix: "只脚，兔 = (22 - 16) ÷ 2 =" },
        { id: "s2", answer: "3", suffix: "只，鸡 =" },
        { id: "s3", answer: "5" },
      ],
      blocks: ["16", "3", "5", "6", "4"],
      hint: "每只兔子比鸡多 2 只脚，多出的 6 只脚除以 2 就是兔子数量！",
    },
  },

  // ================= 补齐小学 G3-6 与奥数动画演示 =================
  fraction_compare: {
    kind: "formula_fly",
    storyHook: "比较 5/7 和 7/10 哪个更大，通分太麻烦？用交叉相乘一秒定胜负！",
    demoSteps: [
      {
        caption: "① 摆出两个分数：5/7 和 7/10",
        tokens: [
          { text: "5 / 7", role: "highlight" },
          { text: "vs", role: "operator" },
          { text: "7 / 10", role: "highlight" },
        ],
      },
      {
        caption: "② 左分子 × 右分母 = 5 × 10 = 50（代表左边）",
        tokens: [
          { text: "5 × 10 =", role: "normal" },
          { text: "50", role: "fly" },
        ],
      },
      {
        caption: "③ 右分子 × 左分母 = 7 × 7 = 49（代表右边）",
        tokens: [
          { text: "7 × 7 =", role: "normal" },
          { text: "49", role: "fly" },
        ],
      },
      {
        caption: "④ 50 > 49，所以左边更大：5/7 > 7/10！",
        tokens: [
          { text: "50 > 49", role: "highlight" },
          { text: "→", role: "operator" },
          { text: "5/7 > 7/10", role: "result" },
        ],
      },
    ],
  },

  triangle_area: {
    kind: "formula_fly",
    storyHook: "为什么三角形面积一定要除以 2？因为两个一样的三角形能拼成平行四边形！",
    demoSteps: [
      {
        caption: "① 先算底 × 高，得到平行四边形面积",
        tokens: [
          { text: "底 × 高 =", role: "normal" },
          { text: "平行四边形面积", role: "highlight" },
        ],
      },
      {
        caption: "② 三角形是它的一半，所以必须 ÷ 2",
        tokens: [
          { text: "三角形面积 =", role: "normal" },
          { text: "底 × 高 ÷ 2", role: "fly" },
        ],
      },
      {
        caption: "③ 反求底：先把面积 × 2 还原成平行四边形，再 ÷ 高！",
        tokens: [
          { text: "底 = 24 × 2 ÷ 6 =", role: "normal" },
          { text: "8 厘米", role: "result" },
        ],
      },
    ],
  },

  trapezoid_area: {
    kind: "formula_fly",
    storyHook: "把两个完全一样的梯形倒扣拼在一起，就变成底为 (上底+下底) 的平行四边形！",
    demoSteps: [
      {
        caption: "① 找准梯形的上底 4、下底 10、高 6",
        tokens: [
          { text: "上底 4", role: "highlight" },
          { text: "+", role: "operator" },
          { text: "下底 10", role: "highlight" },
          { text: "，高 6", role: "normal" },
        ],
      },
      {
        caption: "② 两个梯形拼成大平行四边形：底 = 4 + 10 = 14",
        tokens: [
          { text: "(4 + 10)", role: "fly" },
          { text: "× 6 =", role: "operator" },
          { text: "84", role: "normal" },
        ],
      },
      {
        caption: "③ 再除以 2，得到一个梯形的面积：42！",
        tokens: [
          { text: "84 ÷ 2 =", role: "normal" },
          { text: "42", role: "result" },
        ],
      },
    ],
  },

  percent_discount: {
    kind: "formula_fly",
    storyHook: "原价 200 元打八五折，就是现价占原价的 85%！",
    demoSteps: [
      {
        caption: "① 几折就是百分之几十：八五折 = 85% = 0.85",
        tokens: [
          { text: "八五折", role: "highlight" },
          { text: "=", role: "operator" },
          { text: "0.85", role: "fly" },
        ],
      },
      {
        caption: "② 求现价用乘法：原价 × 折扣",
        tokens: [
          { text: "现价 = 200 × 0.85 =", role: "normal" },
          { text: "170 元", role: "result" },
        ],
      },
      {
        caption: "③ 省下的钱：200 - 170 = 30 元（原价 × 15%）",
        tokens: [
          { text: "省下：200 × (1 - 0.85) =", role: "normal" },
          { text: "30 元", role: "fly" },
        ],
      },
    ],
  },

  cuboid_volume: {
    kind: "formula_fly",
    storyHook: "长 5、宽 4、高 3 的长方体，怎么一口气算出棱长总和、表面积和体积？",
    demoSteps: [
      {
        caption: "① 12 条棱分成 4 组 (长+宽+高)",
        tokens: [
          { text: "棱长和 = 4 × (5 + 4 + 3) =", role: "normal" },
          { text: "48", role: "fly" },
        ],
      },
      {
        caption: "② 6 个面两两相对：前/上/右面各乘 2",
        tokens: [
          { text: "表面积 = 2 × (5×4 + 5×3 + 4×3) =", role: "normal" },
          { text: "94", role: "fly" },
        ],
      },
      {
        caption: "③ 体积 = 长 × 宽 × 高",
        tokens: [
          { text: "体积 = 5 × 4 × 3 =", role: "normal" },
          { text: "60", role: "result" },
        ],
      },
    ],
  },

  fraction_telescope: {
    kind: "formula_fly",
    storyHook: "1/(1×2) + 1/(2×3) + … + 1/(9×10) 通分要算疯了，裂项后中间全抵消！",
    demoSteps: [
      {
        caption: "① 母积子差裂成两项相减：1/(n×(n+1)) = 1/n - 1/(n+1)",
        tokens: [
          { text: "1/(1×2) =", role: "normal" },
          { text: "1 - 1/2", role: "highlight" },
          { text: "，1/(2×3) =", role: "normal" },
          { text: "1/2 - 1/3", role: "highlight" },
        ],
      },
      {
        caption: "② 一减一加，中间的 -1/2 和 +1/2 全部抵消！",
        tokens: [
          { text: "(1 - 1/2) + (1/2 - 1/3) + … + (1/9 - 1/10)", role: "fly" },
        ],
      },
      {
        caption: "③ 只剩头和尾：1 - 1/10 = 9/10！",
        tokens: [
          { text: "1 - 1/10 =", role: "normal" },
          { text: "9/10", role: "result" },
        ],
      },
    ],
  },

  sum_multiple: {
    kind: "formula_fly",
    storyHook: "苹果树是梨树的 3 倍，共有 64 棵，把梨树看成 1 份，苹果树就是 3 份！",
    demoSteps: [
      {
        caption: "① 确定“1 份”是小数（梨树），大数是 3 份，共 1 + 3 = 4 份",
        tokens: [
          { text: "总份数 = 3 + 1 =", role: "normal" },
          { text: "4 份", role: "highlight" },
        ],
      },
      {
        caption: "② 和 ÷ 总份数 = 1 份（小数）",
        tokens: [
          { text: "梨树 = 64 ÷ 4 =", role: "normal" },
          { text: "16 棵", role: "fly" },
        ],
      },
      {
        caption: "③ 大数 = 小数 × 倍数",
        tokens: [
          { text: "苹果树 = 16 × 3 =", role: "normal" },
          { text: "48 棵", role: "result" },
        ],
      },
    ],
  },

  profit_loss: {
    kind: "formula_fly",
    storyHook: "分糖果：每人 4 颗多 5 颗，每人 6 颗少 3 颗，前后一共相差几颗糖？",
    demoSteps: [
      {
        caption: "① 一盈一亏，总差额 = 盈 + 亏",
        tokens: [
          { text: "总差额 = 5 + 3 =", role: "normal" },
          { text: "8 颗", role: "highlight" },
        ],
      },
      {
        caption: "② 每人分法差：6 - 4 = 2 颗",
        tokens: [
          { text: "人数 = 8 ÷ (6 - 4) =", role: "normal" },
          { text: "4 人", role: "fly" },
        ],
      },
      {
        caption: "③ 代回任一条件算出糖果总数",
        tokens: [
          { text: "糖果 = 4 × 4 + 5 =", role: "normal" },
          { text: "21 颗", role: "result" },
        ],
      },
    ],
  },

  meeting_speed: {
    kind: "formula_fly",
    storyHook: "甲乙相向而行，就像两只小手一起把路程“拉近”！",
    demoSteps: [
      {
        caption: "① 相向而行，每小时共走（速度和）：60 + 40 = 100 km",
        tokens: [
          { text: "速度和 = 60 + 40 =", role: "normal" },
          { text: "100 km/h", role: "highlight" },
        ],
      },
      {
        caption: "② 相遇时间 = 总路程 ÷ 速度和",
        tokens: [
          { text: "时间 = 300 ÷ 100 =", role: "normal" },
          { text: "3 小时", role: "result" },
        ],
      },
    ],
  },

  chasing_speed: {
    kind: "formula_fly",
    storyHook: "同向追及，慢车在前面跑，快车每小时只追近“速度差”那么多！",
    demoSteps: [
      {
        caption: "① 同向而行，每小时追近（速度差）：75 - 55 = 20 km",
        tokens: [
          { text: "速度差 = 75 - 55 =", role: "normal" },
          { text: "20 km/h", role: "highlight" },
        ],
      },
      {
        caption: "② 追及时间 = 原本相距路程 ÷ 速度差",
        tokens: [
          { text: "时间 = 80 ÷ 20 =", role: "normal" },
          { text: "4 小时", role: "result" },
        ],
      },
    ],
  },

  tree_planting: {
    kind: "formula_fly",
    storyHook: "100 米路每隔 5 米种一棵，先算有几个间隔，再看两端种不种！",
    demoSteps: [
      {
        caption: "① 先算间隔数 = 总长 ÷ 间距",
        tokens: [
          { text: "间隔数 = 100 ÷ 5 =", role: "normal" },
          { text: "20 个", role: "highlight" },
        ],
      },
      {
        caption: "② 两端都种树，棵数 = 间隔数 + 1",
        tokens: [
          { text: "棵数 = 20 + 1 =", role: "normal" },
          { text: "21 棵", role: "result" },
        ],
      },
    ],
  },

  cycle_remainder: {
    kind: "formula_fly",
    storyHook: "彩旗按“红黄蓝绿”每 4 面一循环，第 27 面是什么颜色？",
    demoSteps: [
      {
        caption: "① 先找周期长度：红黄蓝绿共 4 面一周期",
        tokens: [
          { text: "周期 =", role: "normal" },
          { text: "4", role: "highlight" },
        ],
      },
      {
        caption: "② 总数 ÷ 周期看余数：27 ÷ 4 = 6 组 …… 余 3",
        tokens: [
          { text: "27 ÷ 4 = 6 ……", role: "normal" },
          { text: "余 3", role: "fly" },
        ],
      },
      {
        caption: "③ 余 3 就看周期第 3 个：红(1)、黄(2)、蓝(3) → 蓝色！",
        tokens: [
          { text: "第 27 面 =", role: "normal" },
          { text: "蓝色", role: "result" },
        ],
      },
    ],
  },

  parity_check: {
    kind: "formula_fly",
    storyHook: "不用算出结果，光看个位奇偶就能秒判算式对不对！",
    demoSteps: [
      {
        caption: "① 牢记：奇 ± 奇 = 偶，奇 ± 偶 = 奇，偶 ± 偶 = 偶",
        tokens: [
          { text: "奇数 + 奇数 =", role: "normal" },
          { text: "偶数", role: "highlight" },
        ],
      },
      {
        caption: "② 判断 2025 个连续奇数之和：2025 个奇数相加 = 奇数！",
        tokens: [
          { text: "奇数个奇数相加 =", role: "normal" },
          { text: "奇数", role: "result" },
        ],
      },
    ],
  },

  divisibility_rule: {
    kind: "formula_fly",
    storyHook: "判断 4□25 能不能被 3 整除，把各位数字加起来就行！",
    demoSteps: [
      {
        caption: "① 能被 3 整除看“各位数字和”是不是 3 的倍数",
        tokens: [
          { text: "4 + □ + 2 + 5 =", role: "normal" },
          { text: "11 + □", role: "highlight" },
        ],
      },
      {
        caption: "② 11 再加 1 得 12（3 的倍数），最小填 1！",
        tokens: [
          { text: "11 + 1 = 12", role: "fly" },
          { text: "→ □ 最小 =", role: "operator" },
          { text: "1", role: "result" },
        ],
      },
    ],
  },

  perimeter_shift: {
    kind: "formula_fly",
    storyHook: "凹字形、楼梯形求周长别一段段加！把凹边向外平移，直接变成长方形！",
    demoSteps: [
      {
        caption: "① 把楼梯台阶的横边向上平移、竖边向右平移",
        tokens: [
          { text: "零碎台阶边", role: "highlight" },
          { text: "→ 平移补齐 →", role: "operator" },
          { text: "完整长方形", role: "fly" },
        ],
      },
      {
        caption: "② 周长 = (长 + 宽) × 2",
        tokens: [
          { text: "(12 + 8) × 2 =", role: "normal" },
          { text: "40 cm", role: "result" },
        ],
      },
    ],
  },

  half_area_model: {
    kind: "formula_fly",
    storyHook: "长方形里任意找一个点连向四个角，上下两块三角形面积加起来永远是一半！",
    demoSteps: [
      {
        caption: "① 阴影三角形与长方形“同底等高”，面积 = 长方形面积 ÷ 2",
        tokens: [
          { text: "阴影面积 =", role: "normal" },
          { text: "总面积 ÷ 2", role: "highlight" },
        ],
      },
      {
        caption: "② 长方形面积 60，阴影面积 = 60 ÷ 2 = 30！",
        tokens: [
          { text: "60 ÷ 2 =", role: "normal" },
          { text: "30", role: "result" },
        ],
      },
    ],
  },

  pigeonhole_principle: {
    kind: "formula_fly",
    storyHook: "至少几只才能保证有 2 个颜色相同？一定要先按“最倒霉”情况拿！",
    demoSteps: [
      {
        caption: "① 最倒霉的情况：红黄蓝 3 种颜色各摸出 1 只（共 3 只）",
        tokens: [
          { text: "最不利：1红 + 1黄 + 1蓝 =", role: "normal" },
          { text: "3 只", role: "highlight" },
        ],
      },
      {
        caption: "② 再多摸 1 只，不管什么颜色，必定凑成一对！",
        tokens: [
          { text: "3 + 1 =", role: "normal" },
          { text: "4 只", role: "result" },
        ],
      },
    ],
  },

  // ================= 补齐初中 G7-9 全部技巧动画演示 =================
  abs_nonnegative: {
    kind: "formula_fly",
    storyHook: "两个绝对值或平方加起来等于 0，因为它们都不可能是负数，只能各自为 0！",
    demoSteps: [
      {
        caption: "① |a - 3| ≥ 0 且 (b + 2)² ≥ 0，两个非负数相加等于 0",
        tokens: [
          { text: "|a - 3|", role: "highlight" },
          { text: "+", role: "operator" },
          { text: "(b + 2)²", role: "highlight" },
          { text: "= 0", role: "normal" },
        ],
      },
      {
        caption: "② “0 + 0 = 0” 模型：令两项各自等于 0",
        tokens: [
          { text: "a - 3 = 0", role: "fly" },
          { text: "且", role: "operator" },
          { text: "b + 2 = 0", role: "fly" },
        ],
      },
      {
        caption: "③ 解得 a = 3，b = -2，所以 a + b = 1！",
        tokens: [
          { text: "a = 3, b = -2", role: "normal" },
          { text: "→ a + b =", role: "operator" },
          { text: "1", role: "result" },
        ],
      },
    ],
  },

  poly_brackets: {
    kind: "formula_fly",
    storyHook: "括号前面是“负号”，就像门卫变脸：括号里每一项都要变号！",
    demoSteps: [
      {
        caption: "① 括号前是 -2，乘进括号时正负号全部翻转",
        tokens: [
          { text: "3x - 2(x - 4) =", role: "normal" },
          { text: "3x - 2x + 8", role: "highlight" },
        ],
      },
      {
        caption: "② 合并同类项：3x - 2x = x",
        tokens: [
          { text: "(3 - 2)x + 8 =", role: "normal" },
          { text: "x + 8", role: "result" },
        ],
      },
    ],
  },

  linear_equation: {
    kind: "formula_fly",
    storyHook: "方程带分母别慌，两边同时乘最小公倍数，分母瞬间消失！",
    demoSteps: [
      {
        caption: "① 分母是 2 和 3，最小公倍数是 6，两边同乘 6",
        tokens: [
          { text: "3(x + 1) - 2(x - 1) =", role: "fly" },
          { text: "6", role: "highlight" },
        ],
      },
      {
        caption: "② 去括号并合并同类项：3x + 3 - 2x + 2 = 6",
        tokens: [
          { text: "x + 5 =", role: "normal" },
          { text: "6", role: "fly" },
        ],
      },
      {
        caption: "③ 移项变号得解：x = 6 - 5 = 1！",
        tokens: [
          { text: "x =", role: "normal" },
          { text: "1", role: "result" },
        ],
      },
    ],
  },

  algebraic_identities: {
    kind: "formula_fly",
    storyHook: "102 × 98 一看就对称于 100，写成 (100+2)(100-2) 秒用平方差！",
    demoSteps: [
      {
        caption: "① 拆成 (a + b)(a - b)：102 × 98 = (100 + 2)(100 - 2)",
        tokens: [
          { text: "(100 + 2)", role: "highlight" },
          { text: "×", role: "operator" },
          { text: "(100 - 2)", role: "highlight" },
        ],
      },
      {
        caption: "② 套用平方差公式 a² - b² = 100² - 2²",
        tokens: [
          { text: "100² - 2² =", role: "normal" },
          { text: "10000 - 4", role: "fly" },
        ],
      },
      {
        caption: "③ 一步口算得出 9996！",
        tokens: [
          { text: "10000 - 4 =", role: "normal" },
          { text: "9996", role: "result" },
        ],
      },
    ],
  },

  cross_factoring: {
    kind: "formula_fly",
    storyHook: "分解 x² + 5x + 6，就是找两个数“乘起来等于 6、加起来等于 5”！",
    demoSteps: [
      {
        caption: "① 拆常数项 6：试试 2 × 3 = 6",
        tokens: [
          { text: "6 =", role: "normal" },
          { text: "2 × 3", role: "highlight" },
        ],
      },
      {
        caption: "② 检验交叉和：2 + 3 = 5（正好等于一次项系数！）",
        tokens: [
          { text: "2 + 3 =", role: "normal" },
          { text: "5", role: "fly" },
        ],
      },
      {
        caption: "③ 横向写括号：(x + 2)(x + 3)！",
        tokens: [
          { text: "x² + 5x + 6 =", role: "normal" },
          { text: "(x + 2)(x + 3)", role: "result" },
        ],
      },
    ],
  },

  linear_func_kb: {
    kind: "formula_fly",
    storyHook: "一次函数 y = kx + b 经过哪几个象限？k 定上升下降，b 定上下截距！",
    demoSteps: [
      {
        caption: "① k = -2 < 0：直线从左上往右下倾斜（必过二、四象限）",
        tokens: [
          { text: "k = -2 < 0", role: "highlight" },
          { text: "→", role: "operator" },
          { text: "经过二、四象限", role: "fly" },
        ],
      },
      {
        caption: "② b = 3 > 0：与 y 轴交在正半轴（向上移，再过第一象限）",
        tokens: [
          { text: "b = 3 > 0", role: "highlight" },
          { text: "→", role: "operator" },
          { text: "经过一、二、四象限", role: "result" },
        ],
      },
    ],
  },

  inverse_prop_area: {
    kind: "formula_fly",
    storyHook: "反比例函数 y = k/x 上任选一点作垂线，围出的长方形面积永远等于 |k|！",
    demoSteps: [
      {
        caption: "① 矩形面积 = |x·y| = |k|，三角形面积是它的一半 = |k| / 2",
        tokens: [
          { text: "S△ =", role: "normal" },
          { text: "|k| / 2", role: "highlight" },
        ],
      },
      {
        caption: "② 已知 S△ = 3，直接得出 |k| = 6（在第二象限 k < 0）",
        tokens: [
          { text: "|k| = 3 × 2 = 6", role: "fly" },
          { text: "→ k =", role: "operator" },
          { text: "-6", role: "result" },
        ],
      },
    ],
  },

  quadratic_vertex: {
    kind: "formula_fly",
    storyHook: "二次函数一般式 y = ax² + bx + c，用配方法就能一眼看出顶点坐标！",
    demoSteps: [
      {
        caption: "① 对 y = x² - 4x + 7 前两项配完全平方（加 4 再减 4）",
        tokens: [
          { text: "(x² - 4x + 4) - 4 + 7", role: "highlight" },
        ],
      },
      {
        caption: "② 写成顶点式 y = (x - 2)² + 3",
        tokens: [
          { text: "y = (x - 2)² + 3", role: "fly" },
        ],
      },
      {
        caption: "③ 顶点坐标就是 (2, 3)，最小值是 3！",
        tokens: [
          { text: "顶点 =", role: "normal" },
          { text: "(2, 3)", role: "result" },
        ],
      },
    ],
  },

  pythagorean_triple: {
    kind: "formula_fly",
    storyHook: "直角三角形不用每次硬算平方！记住 3-4-5、5-12-13 等勾股数直接秒答！",
    demoSteps: [
      {
        caption: "① 两直角边 6 和 8，先约去公因数 2 → 3 和 4",
        tokens: [
          { text: "6 : 8 =", role: "normal" },
          { text: "3 : 4", role: "highlight" },
        ],
      },
      {
        caption: "② 联想勾股数 3 - 4 - 5，再乘回倍数 2",
        tokens: [
          { text: "斜边 = 5 × 2 =", role: "normal" },
          { text: "10", role: "result" },
        ],
      },
    ],
  },

  vieta_theorem: {
    kind: "formula_fly",
    storyHook: "一元二次方程 ax² + bx + c = 0 不用解根，直接读出两根之和与两根之积！",
    demoSteps: [
      {
        caption: "① 记住韦达定理：x₁ + x₂ = -b/a，x₁·x₂ = c/a",
        tokens: [
          { text: "x₁ + x₂ = 5", role: "highlight" },
          { text: "，", role: "operator" },
          { text: "x₁·x₂ = 3", role: "highlight" },
        ],
      },
      {
        caption: "② 求 x₁² + x₂²，转化为 (x₁ + x₂)² - 2x₁x₂",
        tokens: [
          { text: "5² - 2 × 3 =", role: "fly" },
          { text: "25 - 6 =", role: "normal" },
          { text: "19", role: "result" },
        ],
      },
    ],
  },
};
