export interface FormulaStepPracticeRow {
  caption: string;
  parts: (
    | { type: "text"; text: string }
    | { type: "slot"; id: string; answer: string; options: string[] }
  )[];
}

export type AnimatedPracticeQuestion =
  | {
      kind: "tree_mult";
      leftVal: number;
      rightVal: number;
      rowLabels: [string, string];
      colLabels: [string, string];
      cells: [string, string, string, string];
      total: string;
      /** Indices in order: 0..3 = rowLabels[0..1], colLabels[0..1]; 4..7 = cells[0..3]; 8 = total */
      blankKeys: number[];
      slotOptions: string[][];
      hint: string;
      prompt: string;
    }
  | {
      kind: "formula_steps";
      prompt: string;
      rows: FormulaStepPracticeRow[];
      hint: string;
    };

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function pickEven(arr: number[]): number {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeSlotOptions(ans: string, candidates: string[] = []): string[] {
  const set = new Set<string>([ans]);
  for (const c of candidates) {
    if (set.size >= 4) break;
    if (c && c !== ans && !c.startsWith("-")) set.add(c);
  }
  const num = Number(ans);
  if (!Number.isNaN(num)) {
    const isDecimal = ans.includes(".");
    const step = isDecimal ? 1 : num >= 1000 ? 100 : num >= 100 ? 10 : 2;
    const offsets = [step, -step, step * 2, -step * 2, 1, -1, 10, -10];
    for (const off of offsets) {
      if (set.size >= 4) break;
      const cand = Number((num + off).toFixed(isDecimal ? 1 : 0));
      if (cand > 0) set.add(String(cand));
    }
  }
  return shuffle(Array.from(set).slice(0, 4));
}

export const ANIMATED_PRACTICE_SKILL_IDS = new Set([
  "area_model_mult",
  "distributive_law",
  "teen_and_same_head_mult",
  "special_mult_tricks",
  "quotient_invariant",
  "decimal_make_ten",
  "gauss_sum",
  "sum_diff",
  "chicken_rabbit",
  "fraction_compare",
  "triangle_area",
  "trapezoid_area",
  "percent_discount",
  "cuboid_volume",
  "fraction_telescope",
  "sum_multiple",
  "profit_loss",
  "meeting_speed",
  "chasing_speed",
  "tree_planting",
  "cycle_remainder",
  "parity_check",
  "divisibility_rule",
  "perimeter_shift",
  "half_area_model",
  "pigeonhole_principle",
  "abs_nonnegative",
  "poly_brackets",
  "linear_equation",
  "algebraic_identities",
  "cross_factoring",
  "linear_func_kb",
  "inverse_prop_area",
  "quadratic_vertex",
  "pythagorean_triple",
  "vieta_theorem",
]);

function buildOneAnimatedQuestion(skillId: string): AnimatedPracticeQuestion {
  switch (skillId) {
    case "area_model_mult": {
      const t1 = randInt(2, 5);
      const u1 = randInt(1, 9);
      const t2 = randInt(2, 5);
      const u2 = randInt(1, 9);
      const leftVal = t1 * 10 + u1;
      const rightVal = t2 * 10 + u2;
      const r0 = String(t1 * 10);
      const r1 = String(u1);
      const c0 = String(t2 * 10);
      const c1 = String(u2);
      const p0 = String(t1 * 10 * t2 * 10);
      const p1 = String(t1 * 10 * u2);
      const p2 = String(u1 * t2 * 10);
      const p3 = String(u1 * u2);
      const total = String(leftVal * rightVal);

      const variant = randInt(0, 1);
      const blankKeys = variant === 0 ? [1, 2, 4, 7, 8] : [0, 3, 5, 6, 8];
      const allVals = [r0, r1, c0, c1, p0, p1, p2, p3, total];
      const distractorsMap: Record<number, string[]> = {
        0: [String(t1), String((t1 + 1) * 10), String(t1 * 10 - 10)],
        1: [String(t1), String(u1 + 2), String(u1 * 10)],
        2: [String(t2), String((t2 + 1) * 10), String(t2 * 10 - 10)],
        3: [String(t2), String(u2 + 2), String(u2 * 10)],
        4: [String(Number(p0) / 10), String(Number(p0) + 100), String(Number(p0) - 100)],
        5: [String(Number(p1) + 10), String(Number(p1) + 20), String(t1 * u2)],
        6: [String(Number(p2) + 10), String(Number(p2) + 30), String(u1 * t2)],
        7: [String(u1 + u2), String(Number(p3) + 2), String(Number(p3) + 4)],
        8: [String(Number(total) + 10), String(Number(total) - 10), String(Number(total) + 100)],
      };

      return {
        kind: "tree_mult",
        leftVal,
        rightVal,
        rowLabels: [r0, r1],
        colLabels: [c0, c1],
        cells: [p0, p1, p2, p3],
        total,
        blankKeys,
        slotOptions: blankKeys.map((k) => makeSlotOptions(allVals[k], distractorsMap[k])),
        hint: "先把两位数拆成整十 + 个位，再把对应乘积填进竖式，最后相加！",
        prompt: `按动画步骤拆数并竖式计算：${leftVal} × ${rightVal}`,
      };
    }

    case "distributive_law": {
      const c = randInt(14, 46);
      const a = randInt(18, 82);
      const b = 100 - a;
      const ans = String(c * 100);
      return {
        kind: "formula_steps",
        prompt: `巧算：${c} × ${a} + ${c} × ${b}`,
        rows: [
          {
            caption: "① 提取相同因数到括号外",
            parts: [
              { type: "slot", id: "s1", answer: String(c), options: makeSlotOptions(String(c), [String(a), String(b), String(c + 10)]) },
              { type: "text", text: "× (" },
              { type: "slot", id: "s2", answer: String(a), options: makeSlotOptions(String(a), [String(c), String(a + 10), String(b)]) },
              { type: "text", text: "+" },
              { type: "slot", id: "s3", answer: String(b), options: makeSlotOptions(String(b), [String(b + 10), String(c), "100"]) },
              { type: "text", text: ")" },
            ],
          },
          {
            caption: "② 括号凑成 100，一步出结果",
            parts: [
              { type: "text", text: `${c} × 100 =` },
              { type: "slot", id: "s4", answer: ans, options: makeSlotOptions(ans, [String(c * 10), String(c * 100 + 100), String(c * 100 - 100)]) },
            ],
          },
        ],
        hint: `两边都有相同的因数 ${c}，把 ${a} 和 ${b} 放进括号凑成 100！`,
      };
    }

    case "teen_and_same_head_mult": {
      const mode = randInt(0, 1);
      if (mode === 0) {
        const u1 = randInt(2, 9);
        const u2 = randInt(2, 9);
        const a = 10 + u1;
        const b = 10 + u2;
        const sumTen = (a + u2) * 10;
        const tailProd = u1 * u2;
        const ans = String(a * b);
        return {
          kind: "formula_steps",
          prompt: `十几乘十几速算：${a} × ${b}`,
          rows: [
            {
              caption: "① 一数加另一数的尾，乘 10",
              parts: [
                { type: "text", text: `(${a} +` },
                { type: "slot", id: "s1", answer: String(u2), options: makeSlotOptions(String(u2), [String(b), String(u1), String(u2 + 2)]) },
                { type: "text", text: ") × 10 =" },
                { type: "slot", id: "s2", answer: String(sumTen), options: makeSlotOptions(String(sumTen), [String(a + u2), String(sumTen + 10), String(sumTen - 10)]) },
              ],
            },
            {
              caption: "② 加上尾乘尾得出结果",
              parts: [
                { type: "text", text: `${sumTen} +` },
                { type: "slot", id: "s3", answer: String(tailProd), options: makeSlotOptions(String(tailProd), [String(u1 + u2), String(tailProd + 2), String(tailProd + 10)]) },
                { type: "text", text: "=" },
                { type: "slot", id: "s4", answer: ans, options: makeSlotOptions(ans, [String(Number(ans) + 10), String(Number(ans) - 10), String(sumTen)]) },
              ],
            },
          ],
          hint: `用 ${a} 加另一个数的尾 ${u2} 再乘 10，最后加上 ${u1}×${u2}=${tailProd}！`,
        };
      }
      const h = randInt(2, 8);
      const u1 = randInt(2, 8);
      const u2 = 10 - u1;
      const a = h * 10 + u1;
      const b = h * 10 + u2;
      const headPart = String(h * (h + 1));
      const tailPart = String(u1 * u2).padStart(2, "0");
      const ans = String(a * b);
      return {
        kind: "formula_steps",
        prompt: `首同尾合十速算：${a} × ${b}`,
        rows: [
          {
            caption: "① 头 × (头 + 1) 放前面",
            parts: [
              { type: "text", text: `${h} ×` },
              { type: "slot", id: "s1", answer: String(h + 1), options: makeSlotOptions(String(h + 1), [String(h), String(h + 2), String(h - 1)]) },
              { type: "text", text: "=" },
              { type: "slot", id: "s2", answer: headPart, options: makeSlotOptions(headPart, [String(h * h), String(h * (h + 2)), String(h + h + 1)]) },
            ],
          },
          {
            caption: "② 尾 × 尾接在后面",
            parts: [
              { type: "text", text: `${u1} × ${u2} =` },
              { type: "slot", id: "s3", answer: tailPart, options: makeSlotOptions(tailPart, [String(u1 + u2), String(u1 * u2 + 4), String(u1 * u2 + 10)]) },
              { type: "text", text: "→ 结果 =" },
              { type: "slot", id: "s4", answer: ans, options: makeSlotOptions(ans, [String(Number(ans) + 100), String(Number(ans) - 100), String(Number(ans) + 10)]) },
            ],
          },
        ],
        hint: `十位都是 ${h}，所以算 ${h}×(${h}+1)=${headPart}，后面接 ${u1}×${u2}=${tailPart}！`,
      };
    }

    case "special_mult_tricks": {
      const k = randInt(3, 12);
      const b = k * 4;
      const ans = String(25 * b);
      return {
        kind: "formula_steps",
        prompt: `凑整速算：25 × ${b}`,
        rows: [
          {
            caption: "① 看到 25 找好朋友 4 拆数",
            parts: [
              { type: "text", text: "25 ×" },
              { type: "slot", id: "s1", answer: "4", options: makeSlotOptions("4", ["2", "8", "5"]) },
              { type: "text", text: "×" },
              { type: "slot", id: "s2", answer: String(k), options: makeSlotOptions(String(k), [String(k + 1), String(k - 1), String(k + 2)]) },
            ],
          },
          {
            caption: "② 25 × 4 变成 100 再乘",
            parts: [
              { type: "slot", id: "s3", answer: "100", options: makeSlotOptions("100", ["50", "200", "1000"]) },
              { type: "text", text: `× ${k} =` },
              { type: "slot", id: "s4", answer: ans, options: makeSlotOptions(ans, [String(Number(ans) + 100), String(Number(ans) - 100), String(Number(ans) + 50)]) },
            ],
          },
        ],
        hint: `把 ${b} 拆成 4 × ${k}，先算 25 × 4 = 100！`,
      };
    }

    case "quotient_invariant": {
      const q = randInt(12, 36);
      const dividend = q * 25;
      const top = String(dividend * 4);
      const ans = String(q);
      return {
        kind: "formula_steps",
        prompt: `商不变巧算：${dividend} ÷ 25`,
        rows: [
          {
            caption: "① 被除数与除数同乘 4",
            parts: [
              { type: "text", text: `(${dividend} ×` },
              { type: "slot", id: "s1", answer: "4", options: makeSlotOptions("4", ["2", "8", "10"]) },
              { type: "text", text: ") ÷ (25 ×" },
              { type: "slot", id: "s2", answer: "4", options: makeSlotOptions("4", ["2", "8", "10"]) },
              { type: "text", text: ")" },
            ],
          },
          {
            caption: "② 除数变 100 直接口算",
            parts: [
              { type: "slot", id: "s3", answer: top, options: makeSlotOptions(top, [String(dividend * 2), String(Number(top) + 100), String(Number(top) - 100)]) },
              { type: "text", text: "÷" },
              { type: "slot", id: "s4", answer: "100", options: makeSlotOptions("100", ["50", "200", "1000"]) },
              { type: "text", text: "=" },
              { type: "slot", id: "s5", answer: ans, options: makeSlotOptions(ans, [String(q + 2), String(q - 2), String(q * 10)]) },
            ],
          },
        ],
        hint: "看到除以 25，上下同时乘 4 把除数变成 100！",
      };
    }

    case "decimal_make_ten": {
      const whole = randInt(15, 29);
      const d1 = randInt(12, 48) / 10;
      const d2 = Number((10 - d1).toFixed(1));
      const totalStart = Number((whole + 0.5).toFixed(1));
      const ans = String(Number((totalStart - 10).toFixed(1)));
      return {
        kind: "formula_steps",
        prompt: `连减凑整：${totalStart} - ${d1} - ${d2}`,
        rows: [
          {
            caption: "① 连减两个数等于减去它们的和",
            parts: [
              { type: "text", text: `${totalStart} - (` },
              { type: "slot", id: "s1", answer: String(d1), options: makeSlotOptions(String(d1), [String(d2), String(totalStart), String(Number((d1 + 1).toFixed(1)))]) },
              { type: "text", text: "+" },
              { type: "slot", id: "s2", answer: String(d2), options: makeSlotOptions(String(d2), [String(d1), "10", String(Number((d2 + 1).toFixed(1)))]) },
              { type: "text", text: ")" },
            ],
          },
          {
            caption: "② 括号里凑成 10 再减",
            parts: [
              { type: "text", text: `${totalStart} -` },
              { type: "slot", id: "s3", answer: "10", options: makeSlotOptions("10", ["5", "9", "11"]) },
              { type: "text", text: "=" },
              { type: "slot", id: "s4", answer: ans, options: makeSlotOptions(ans, [String(Number(ans) + 1), String(Number(ans) - 1), String(Number(ans) + 10)]) },
            ],
          },
        ],
        hint: `${d1} 和 ${d2} 刚好凑成 10！`,
      };
    }

    case "gauss_sum": {
      const n = pickEven([10, 20, 30, 40]);
      const pairSum = 1 + n;
      const half = n / 2;
      const ans = String(pairSum * half);
      return {
        kind: "formula_steps",
        prompt: `高斯求和：1 + 2 + … + ${n}`,
        rows: [
          {
            caption: "① (首项 + 末项) × 项数 ÷ 2",
            parts: [
              { type: "text", text: "(1 +" },
              { type: "slot", id: "s1", answer: String(n), options: makeSlotOptions(String(n), [String(n - 1), String(n + 1), String(half)]) },
              { type: "text", text: ") ×" },
              { type: "slot", id: "s2", answer: String(n), options: makeSlotOptions(String(n), [String(half), String(n + 1), String(n - 2)]) },
              { type: "text", text: "÷ 2" },
            ],
          },
          {
            caption: "② 首尾和乘对数",
            parts: [
              { type: "text", text: `${pairSum} ×` },
              { type: "slot", id: "s3", answer: String(half), options: makeSlotOptions(String(half), [String(n), String(half + 1), String(half - 1)]) },
              { type: "text", text: "=" },
              { type: "slot", id: "s4", answer: ans, options: makeSlotOptions(ans, [String(pairSum * n), String(Number(ans) + 10), String(Number(ans) - 10)]) },
            ],
          },
        ],
        hint: `首尾相加是 1 + ${n} = ${pairSum}，一共有 ${n} ÷ 2 = ${half} 对！`,
      };
    }

    case "sum_diff": {
      const small = randInt(10, 28);
      const diff = randInt(4, 16) * 2;
      const big = small + diff;
      const sum = big + small;
      return {
        kind: "formula_steps",
        prompt: `和差问题：两数之和是 ${sum}，差是 ${diff}`,
        rows: [
          {
            caption: "① 大数 = (和 + 差) ÷ 2",
            parts: [
              { type: "text", text: `(${sum} +` },
              { type: "slot", id: "s1", answer: String(diff), options: makeSlotOptions(String(diff), [String(diff / 2), String(diff + 4), String(sum)]) },
              { type: "text", text: ") ÷ 2 =" },
              { type: "slot", id: "s2", answer: String(big), options: makeSlotOptions(String(big), [String(small), String(big + 2), String(big - 2)]) },
            ],
          },
          {
            caption: "② 小数 = 大数 - 差",
            parts: [
              { type: "text", text: `${big} - ${diff} =` },
              { type: "slot", id: "s3", answer: String(small), options: makeSlotOptions(String(small), [String(small + 2), String(small - 2), String(big)]) },
            ],
          },
        ],
        hint: `把差 ${diff} 补给小数就变成两个大数：(${sum} + ${diff}) ÷ 2 = ${big}！`,
      };
    }

    case "chicken_rabbit": {
      const heads = randInt(8, 16);
      const rabbits = randInt(3, heads - 3);
      const chickens = heads - rabbits;
      const legs = chickens * 2 + rabbits * 4;
      const assumedLegs = heads * 2;
      const extraLegs = legs - assumedLegs;
      return {
        kind: "formula_steps",
        prompt: `鸡兔同笼：共 ${heads} 个头，${legs} 只脚`,
        rows: [
          {
            caption: "① 假设全是鸡，算出少了几只脚",
            parts: [
              { type: "text", text: `${heads} × 2 =` },
              { type: "slot", id: "s1", answer: String(assumedLegs), options: makeSlotOptions(String(assumedLegs), [String(heads * 4), String(assumedLegs + 2), String(assumedLegs - 2)]) },
              { type: "text", text: `，差 ${legs} - ${assumedLegs} =` },
              { type: "slot", id: "s2", answer: String(extraLegs), options: makeSlotOptions(String(extraLegs), [String(extraLegs + 2), String(extraLegs - 2), String(rabbits)]) },
            ],
          },
          {
            caption: "② 多出的脚 ÷ 2 得兔子，再算鸡",
            parts: [
              { type: "text", text: `兔 = ${extraLegs} ÷ 2 =` },
              { type: "slot", id: "s3", answer: String(rabbits), options: makeSlotOptions(String(rabbits), [String(chickens), String(rabbits + 1), String(rabbits - 1)]) },
              { type: "text", text: "，鸡 =" },
              { type: "slot", id: "s4", answer: String(chickens), options: makeSlotOptions(String(chickens), [String(rabbits), String(chickens + 1), String(chickens - 1)]) },
            ],
          },
        ],
        hint: `每只兔子比鸡多 2 只脚，多出的 ${extraLegs} 只脚 ÷ 2 就是兔子数量！`,
      };
    }

    case "fraction_compare": {
      const a = randInt(2, 7);
      const b = a + randInt(2, 4);
      const c = randInt(2, 7);
      const d = c + randInt(2, 4);
      const leftCross = a * d;
      const rightCross = b * c;
      const sign = leftCross > rightCross ? ">" : leftCross < rightCross ? "<" : "=";
      return {
        kind: "formula_steps",
        prompt: `交叉相乘比大小：${a}/${b} 与 ${c}/${d}`,
        rows: [
          {
            caption: "① 左分子×右分母，右分子×左分母",
            parts: [
              { type: "text", text: `${a}×${d} =` },
              { type: "slot", id: "s1", answer: String(leftCross), options: makeSlotOptions(String(leftCross), [String(a * b), String(leftCross + 4)]) },
              { type: "text", text: `，${c}×${b} =` },
              { type: "slot", id: "s2", answer: String(rightCross), options: makeSlotOptions(String(rightCross), [String(c * d), String(rightCross + 4)]) },
            ],
          },
          {
            caption: "② 比较大小符号",
            parts: [
              { type: "text", text: `${a}/${b}` },
              { type: "slot", id: "s3", answer: sign, options: [">", "<", "=", "≥"] },
              { type: "text", text: `${c}/${d}` },
            ],
          },
        ],
        hint: `左边乘积 ${leftCross}，右边乘积 ${rightCross}，哪边大就朝哪边开口！`,
      };
    }

    case "triangle_area": {
      const base = randInt(4, 14);
      const height = randInt(3, 10) * 2;
      const area = (base * height) / 2;
      return {
        kind: "formula_steps",
        prompt: `三角形底 ${base}cm，高 ${height}cm，求面积`,
        rows: [
          {
            caption: "① 先算底 × 高（平行四边形面积）",
            parts: [
              { type: "text", text: `${base} × ${height} =` },
              { type: "slot", id: "s1", answer: String(base * height), options: makeSlotOptions(String(base * height), [String(area), String(base + height)]) },
            ],
          },
          {
            caption: "② 再除以 2 得三角形面积",
            parts: [
              { type: "text", text: `${base * height} ÷ 2 =` },
              { type: "slot", id: "s2", answer: String(area), options: makeSlotOptions(String(area), [String(base * height), String(area + 4)]) },
            ],
          },
        ],
        hint: "三角形面积 = 底 × 高 ÷ 2，千万别忘除以 2！",
      };
    }

    case "trapezoid_area": {
      const top = randInt(3, 8);
      const bottom = top + randInt(3, 8);
      const height = randInt(2, 6) * 2;
      const sumBase = top + bottom;
      const area = (sumBase * height) / 2;
      return {
        kind: "formula_steps",
        prompt: `梯形上底 ${top}、下底 ${bottom}、高 ${height}，求面积`,
        rows: [
          {
            caption: "① 先算 (上底 + 下底)",
            parts: [
              { type: "text", text: `${top} + ${bottom} =` },
              { type: "slot", id: "s1", answer: String(sumBase), options: makeSlotOptions(String(sumBase), [String(bottom - top), String(top * 2)]) },
            ],
          },
          {
            caption: "② 再乘高除以 2",
            parts: [
              { type: "text", text: `${sumBase} × ${height} ÷ 2 =` },
              { type: "slot", id: "s2", answer: String(area), options: makeSlotOptions(String(area), [String(sumBase * height), String(area + 6)]) },
            ],
          },
        ],
        hint: `梯形面积 = (${top} + ${bottom}) × ${height} ÷ 2 = ${area}！`,
      };
    }

    case "percent_discount": {
      const orig = pickEven([100, 200, 300, 400, 500]);
      const disc = pickEven([7, 8, 9]);
      const rate = disc * 10;
      const now = (orig * disc) / 10;
      return {
        kind: "formula_steps",
        prompt: `原价 ${orig} 元打 ${disc} 折，求现价`,
        rows: [
          {
            caption: "① 几折就是百分之几十",
            parts: [
              { type: "text", text: `${disc} 折 =` },
              { type: "slot", id: "s1", answer: `${rate}%`, options: shuffle([`${rate}%`, `${disc}%`, `${100 - rate}%`, "50%"]) },
            ],
          },
          {
            caption: "② 原价 × 折扣 = 现价",
            parts: [
              { type: "text", text: `${orig} × ${rate}% =` },
              { type: "slot", id: "s2", answer: String(now), options: makeSlotOptions(String(now), [String(orig - now), String(orig + 20)]) },
            ],
          },
        ],
        hint: `${disc} 折就是 ${rate}%，用原价 ${orig} × 0.${disc} = ${now} 元！`,
      };
    }

    case "cuboid_volume": {
      const l = randInt(4, 8);
      const w = randInt(3, 6);
      const h = randInt(2, 5);
      const edgeSum = 4 * (l + w + h);
      const vol = l * w * h;
      return {
        kind: "formula_steps",
        prompt: `长方体长 ${l}、宽 ${w}、高 ${h}，求棱长和与体积`,
        rows: [
          {
            caption: "① 棱长总和 = 4 × (长 + 宽 + 高)",
            parts: [
              { type: "text", text: `4 × (${l} + ${w} + ${h}) =` },
              { type: "slot", id: "s1", answer: String(edgeSum), options: makeSlotOptions(String(edgeSum), [String(l + w + h), String(2 * (l + w + h))]) },
            ],
          },
          {
            caption: "② 体积 = 长 × 宽 × 高",
            parts: [
              { type: "text", text: `${l} × ${w} × ${h} =` },
              { type: "slot", id: "s2", answer: String(vol), options: makeSlotOptions(String(vol), [String(vol + 10), String(edgeSum)]) },
            ],
          },
        ],
        hint: `棱长总和要乘 4，体积是 ${l}×${w}×${h}=${vol}！`,
      };
    }

    case "fraction_telescope": {
      const end = pickEven([6, 8, 10, 12]);
      const ans = `${end - 1}/${end}`;
      return {
        kind: "formula_steps",
        prompt: `裂项巧算：1/(1×2) + 1/(2×3) + … + 1/(${end - 1}×${end})`,
        rows: [
          {
            caption: "① 裂成两项相减，中间全部抵消，只剩头减尾",
            parts: [
              { type: "text", text: "1 - 1/" },
              { type: "slot", id: "s1", answer: String(end), options: makeSlotOptions(String(end), [String(end - 1), String(end + 1), "2"]) },
              { type: "text", text: "=" },
              { type: "slot", id: "s2", answer: ans, options: shuffle([ans, `1/${end}`, `${end - 2}/${end}`, `${end}/${end + 1}`]) },
            ],
          },
        ],
        hint: `头是 1，尾是 1/${end}，相减得 ${ans}！`,
      };
    }

    case "sum_multiple": {
      const mult = randInt(2, 5);
      const small = randInt(8, 20);
      const total = small * (mult + 1);
      const big = small * mult;
      return {
        kind: "formula_steps",
        prompt: `和倍问题：大数是小数的 ${mult} 倍，两数之和是 ${total}`,
        rows: [
          {
            caption: "① 小数看成 1 份，大数是倍数份",
            parts: [
              { type: "text", text: `总份数 = ${mult} + 1 =` },
              { type: "slot", id: "s1", answer: String(mult + 1), options: makeSlotOptions(String(mult + 1), [String(mult), String(mult - 1)]) },
            ],
          },
          {
            caption: "② 求出小数与大数",
            parts: [
              { type: "text", text: `小数 = ${total} ÷ ${mult + 1} =` },
              { type: "slot", id: "s2", answer: String(small), options: makeSlotOptions(String(small), [String(big), String(small + 2)]) },
              { type: "text", text: "，大数 =" },
              { type: "slot", id: "s3", answer: String(big), options: makeSlotOptions(String(big), [String(small), String(big + 4)]) },
            ],
          },
        ],
        hint: `总份数是 ${mult}+1=${mult + 1} 份，先算 1 份小数 ${small}！`,
      };
    }

    case "profit_loss": {
      const people = randInt(4, 10);
      const a = randInt(3, 5);
      const b = a + 2;
      const surplus = randInt(3, 7);
      const deficit = 2 * people - surplus;
      if (deficit <= 0) {
        return buildOneAnimatedQuestion("sum_diff");
      }
      const totalDiff = surplus + deficit;
      const candies = a * people + surplus;
      return {
        kind: "formula_steps",
        prompt: `盈亏问题：每人 ${a} 颗多 ${surplus} 颗，每人 ${b} 颗少 ${deficit} 颗`,
        rows: [
          {
            caption: "① 总差额 = 盈 + 亏，除以分法差得人数",
            parts: [
              { type: "text", text: `(${surplus} + ${deficit}) ÷ (${b} - ${a}) =` },
              { type: "slot", id: "s1", answer: String(people), options: makeSlotOptions(String(people), [String(totalDiff), String(people + 2)]) },
            ],
          },
          {
            caption: "② 算出糖果总数",
            parts: [
              { type: "text", text: `${a} × ${people} + ${surplus} =` },
              { type: "slot", id: "s2", answer: String(candies), options: makeSlotOptions(String(candies), [String(candies + 4), String(candies - 4)]) },
            ],
          },
        ],
        hint: `总差额 ${totalDiff} ÷ 每人差 2 = ${people} 人，再算 ${a}×${people}+${surplus}=${candies} 颗！`,
      };
    }

    case "meeting_speed": {
      const v1 = randInt(4, 7) * 10;
      const v2 = randInt(3, 6) * 10;
      const t = randInt(2, 5);
      const vSum = v1 + v2;
      const dist = vSum * t;
      return {
        kind: "formula_steps",
        prompt: `相遇问题：甲每小时 ${v1}km，乙每小时 ${v2}km，相距 ${dist}km 相向而行`,
        rows: [
          {
            caption: "① 先算速度和",
            parts: [
              { type: "text", text: `${v1} + ${v2} =` },
              { type: "slot", id: "s1", answer: String(vSum), options: makeSlotOptions(String(vSum), [String(Math.abs(v1 - v2) || 20), String(vSum + 10)]) },
            ],
          },
          {
            caption: "② 相遇时间 = 总路程 ÷ 速度和",
            parts: [
              { type: "text", text: `${dist} ÷ ${vSum} =` },
              { type: "slot", id: "s2", answer: String(t), options: makeSlotOptions(String(t), [String(t + 1), String(t + 2)]) },
              { type: "text", text: "小时" },
            ],
          },
        ],
        hint: `相向而行算速度和 ${vSum}，${dist} ÷ ${vSum} = ${t} 小时！`,
      };
    }

    case "chasing_speed": {
      const vSlow = randInt(4, 6) * 10;
      const diff = randInt(2, 3) * 10;
      const vFast = vSlow + diff;
      const t = randInt(2, 5);
      const dist = diff * t;
      return {
        kind: "formula_steps",
        prompt: `追及问题：快车 ${vFast}km/h 追慢车 ${vSlow}km/h，相距 ${dist}km`,
        rows: [
          {
            caption: "① 先算速度差",
            parts: [
              { type: "text", text: `${vFast} - ${vSlow} =` },
              { type: "slot", id: "s1", answer: String(diff), options: makeSlotOptions(String(diff), [String(vFast + vSlow), String(diff + 10)]) },
            ],
          },
          {
            caption: "② 追及时间 = 路程差 ÷ 速度差",
            parts: [
              { type: "text", text: `${dist} ÷ ${diff} =` },
              { type: "slot", id: "s2", answer: String(t), options: makeSlotOptions(String(t), [String(t + 1), String(t + 2)]) },
              { type: "text", text: "小时" },
            ],
          },
        ],
        hint: `同向追及用速度差 ${diff}，${dist} ÷ ${diff} = ${t} 小时！`,
      };
    }

    case "tree_planting": {
      const gap = pickEven([4, 5, 10]);
      const intervals = randInt(8, 20);
      const totalLen = gap * intervals;
      const trees = intervals + 1;
      return {
        kind: "formula_steps",
        prompt: `植树问题：${totalLen} 米路每隔 ${gap} 米种一棵（两端都种）`,
        rows: [
          {
            caption: "① 先算间隔数 = 总长 ÷ 间距",
            parts: [
              { type: "text", text: `${totalLen} ÷ ${gap} =` },
              { type: "slot", id: "s1", answer: String(intervals), options: makeSlotOptions(String(intervals), [String(trees), String(intervals - 1)]) },
            ],
          },
          {
            caption: "② 两端都种，棵数 = 间隔数 + 1",
            parts: [
              { type: "text", text: `${intervals} + 1 =` },
              { type: "slot", id: "s2", answer: String(trees), options: makeSlotOptions(String(trees), [String(intervals), String(intervals - 1)]) },
            ],
          },
        ],
        hint: `两端都种树要比间隔数多 1：${intervals} + 1 = ${trees} 棵！`,
      };
    }

    case "cycle_remainder": {
      const colors = ["红", "黄", "蓝", "绿"];
      const n = randInt(17, 35);
      const rem = n % 4;
      const ansColor = rem === 0 ? colors[3] : colors[rem - 1];
      return {
        kind: "formula_steps",
        prompt: `彩旗按“红黄蓝绿”每 4 面一循环，第 ${n} 面是什么颜色？`,
        rows: [
          {
            caption: "① 总数 ÷ 4 看余数（整除余 0 看最后 1 个）",
            parts: [
              { type: "text", text: `${n} ÷ 4 = ${Math.floor(n / 4)} …… 余` },
              { type: "slot", id: "s1", answer: String(rem), options: ["0", "1", "2", "3"] },
            ],
          },
          {
            caption: "② 对应周期里的颜色",
            parts: [
              { type: "text", text: `第 ${n} 面是` },
              { type: "slot", id: "s2", answer: ansColor, options: shuffle(colors) },
            ],
          },
        ],
        hint: `${n} ÷ 4 余 ${rem}，对应红(1)黄(2)蓝(3)绿(0)中的“${ansColor}”！`,
      };
    }

    case "parity_check": {
      const cnt = randInt(5, 25) * 2 + 1;
      return {
        kind: "formula_steps",
        prompt: `判断：${cnt} 个连续奇数相加，和是奇数还是偶数？`,
        rows: [
          {
            caption: "① 看奇数的个数是奇还是偶",
            parts: [
              { type: "text", text: `${cnt} 个奇数（奇数个奇数相加）→ 和是` },
              { type: "slot", id: "s1", answer: "奇数", options: ["奇数", "偶数", "无法确定", "0"] },
            ],
          },
        ],
        hint: "奇数个奇数相加得奇数，偶数个奇数相加才得偶数！",
      };
    }

    case "divisibility_rule": {
      const a = randInt(2, 7);
      const b = randInt(1, 8);
      const c = randInt(1, 8);
      const baseSum = a + b + c;
      const minFill = (3 - (baseSum % 3)) % 3;
      return {
        kind: "formula_steps",
        prompt: `四位数 ${a}□${b}${c} 能被 3 整除，□ 最小填几？`,
        rows: [
          {
            caption: "① 先把已知各位数字加起来",
            parts: [
              { type: "text", text: `${a} + ${b} + ${c} =` },
              { type: "slot", id: "s1", answer: String(baseSum), options: makeSlotOptions(String(baseSum), [String(baseSum + 1), String(baseSum - 1)]) },
            ],
          },
          {
            caption: "② 加上 □ 凑成 3 的倍数",
            parts: [
              { type: "text", text: `${baseSum} + □ 是 3 的倍数，□ 最小 =` },
              { type: "slot", id: "s2", answer: String(minFill), options: shuffle([String(minFill), String((minFill + 1) % 10), String((minFill + 2) % 10), String((minFill + 4) % 10)]) },
            ],
          },
        ],
        hint: `${baseSum} + ${minFill} = ${baseSum + minFill}，刚好是 3 的倍数！`,
      };
    }

    case "perimeter_shift": {
      const l = randInt(10, 18);
      const w = randInt(6, 12);
      const sumLW = l + w;
      const perim = sumLW * 2;
      return {
        kind: "formula_steps",
        prompt: `楼梯形外框长 ${l}cm、宽 ${w}cm，平移转化求周长`,
        rows: [
          {
            caption: "① 平移补齐成完整长方形：长 + 宽",
            parts: [
              { type: "text", text: `${l} + ${w} =` },
              { type: "slot", id: "s1", answer: String(sumLW), options: makeSlotOptions(String(sumLW), [String(l * w), String(sumLW + 2)]) },
            ],
          },
          {
            caption: "② 周长 = (长 + 宽) × 2",
            parts: [
              { type: "text", text: `${sumLW} × 2 =` },
              { type: "slot", id: "s2", answer: String(perim), options: makeSlotOptions(String(perim), [String(sumLW), String(perim + 4)]) },
            ],
          },
        ],
        hint: `楼梯形平移后周长等于长方形周长 (${l}+${w})×2 = ${perim}！`,
      };
    }

    case "half_area_model": {
      const l = randInt(8, 16);
      const w = randInt(4, 10) * 2;
      const rectArea = l * w;
      const half = rectArea / 2;
      return {
        kind: "formula_steps",
        prompt: `长方形长 ${l}、宽 ${w}，内接阴影三角形占一半，求阴影面积`,
        rows: [
          {
            caption: "① 先算长方形总面积",
            parts: [
              { type: "text", text: `${l} × ${w} =` },
              { type: "slot", id: "s1", answer: String(rectArea), options: makeSlotOptions(String(rectArea), [String((l + w) * 2), String(half)]) },
            ],
          },
          {
            caption: "② 一半模型：总面积 ÷ 2",
            parts: [
              { type: "text", text: `${rectArea} ÷ 2 =` },
              { type: "slot", id: "s2", answer: String(half), options: makeSlotOptions(String(half), [String(rectArea), String(half + 4)]) },
            ],
          },
        ],
        hint: `阴影三角形面积是长方形面积的一半：${rectArea} ÷ 2 = ${half}！`,
      };
    }

    case "pigeonhole_principle": {
      const kinds = randInt(3, 6);
      const need = kinds + 1;
      return {
        kind: "formula_steps",
        prompt: `盒里有 ${kinds} 种颜色的球，至少摸几个才能保证有 2 个颜色相同？`,
        rows: [
          {
            caption: "① 最不利原则：每种颜色先各摸 1 个，再加 1 个",
            parts: [
              { type: "text", text: "最不利" },
              { type: "slot", id: "s1", answer: String(kinds), options: makeSlotOptions(String(kinds), [String(kinds - 1), String(kinds + 2)]) },
              { type: "text", text: "个 + 1 =" },
              { type: "slot", id: "s2", answer: String(need), options: makeSlotOptions(String(need), [String(kinds), String(kinds * 2)]) },
            ],
          },
        ],
        hint: `最倒霉摸 ${kinds} 个颜色全不同，再摸 1 个必有重复，共 ${need} 个！`,
      };
    }

    case "abs_nonnegative": {
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      const sum = a - b;
      return {
        kind: "formula_steps",
        prompt: `已知 |x - ${a}| + (y + ${b})² = 0，求 x + y`,
        rows: [
          {
            caption: "① “0 + 0 = 0” 模型：各自等于 0",
            parts: [
              { type: "text", text: "x =" },
              { type: "slot", id: "s1", answer: String(a), options: shuffle([String(a), String(-a), String(b), String(a + 1)]) },
              { type: "text", text: "，y =" },
              { type: "slot", id: "s2", answer: String(-b), options: shuffle([String(-b), String(b), String(a), "0"]) },
            ],
          },
          {
            caption: "② 计算 x + y",
            parts: [
              { type: "text", text: `${a} + (${-b}) =` },
              { type: "slot", id: "s3", answer: String(sum), options: shuffle([String(sum), String(a + b), String(-sum), String(sum + 2)]) },
            ],
          },
        ],
        hint: `x - ${a} = 0 得 x = ${a}，y + ${b} = 0 得 y = ${-b}，相加得 ${sum}！`,
      };
    }

    case "poly_brackets": {
      const k = randInt(2, 5);
      const m = randInt(2, 6);
      const c = k * m;
      return {
        kind: "formula_steps",
        prompt: `去括号化简：${k + 1}x - ${k}(x - ${m})`,
        rows: [
          {
            caption: "① 负号乘进括号，括号内变号",
            parts: [
              { type: "text", text: `${k + 1}x - ${k}x +` },
              { type: "slot", id: "s1", answer: String(c), options: makeSlotOptions(String(c), [String(m), String(-c), String(k + m)]) },
            ],
          },
          {
            caption: "② 合并同类项",
            parts: [
              { type: "text", text: `结果 = x +` },
              { type: "slot", id: "s2", answer: String(c), options: makeSlotOptions(String(c), [String(m), String(c + 2)]) },
            ],
          },
        ],
        hint: `-${k} × (-${m}) = +${c}，负负得正别忘变号！`,
      };
    }

    case "linear_equation": {
      const xAns = randInt(2, 8);
      const rhs = 5 + xAns;
      return {
        kind: "formula_steps",
        prompt: `解方程：3(x + 1) - 2(x - 1) = ${rhs}`,
        rows: [
          {
            caption: "① 去括号合并同类项：3x + 3 - 2x + 2",
            parts: [
              { type: "text", text: "x +" },
              { type: "slot", id: "s1", answer: "5", options: ["1", "2", "5", "6"] },
              { type: "text", text: `= ${rhs}` },
            ],
          },
          {
            caption: "② 移项求解 x",
            parts: [
              { type: "text", text: "x =" },
              { type: "slot", id: "s2", answer: String(xAns), options: makeSlotOptions(String(xAns), [String(rhs + 5), String(xAns + 2)]) },
            ],
          },
        ],
        hint: `3 - (-2) = +5，所以 x + 5 = ${rhs}，解得 x = ${xAns}！`,
      };
    }

    case "algebraic_identities": {
      const d = randInt(2, 6);
      const a = 100 + d;
      const b = 100 - d;
      const sq = d * d;
      const ans = 10000 - sq;
      return {
        kind: "formula_steps",
        prompt: `平方差巧算：${a} × ${b}`,
        rows: [
          {
            caption: "① 写成 (100 + d)(100 - d) = 100² - d²",
            parts: [
              { type: "text", text: "10000 -" },
              { type: "slot", id: "s1", answer: String(sq), options: makeSlotOptions(String(sq), [String(d), String(d * 2)]) },
            ],
          },
          {
            caption: "② 算出最终结果",
            parts: [
              { type: "text", text: `${a} × ${b} =` },
              { type: "slot", id: "s2", answer: String(ans), options: makeSlotOptions(String(ans), [String(10000 - d), String(ans + 10)]) },
            ],
          },
        ],
        hint: `100² - ${d}² = 10000 - ${sq} = ${ans}！`,
      };
    }

    case "cross_factoring": {
      const p = randInt(2, 6);
      const q = p + randInt(1, 4);
      const sum = p + q;
      const prod = p * q;
      const ansStr = `(x+${p})(x+${q})`;
      return {
        kind: "formula_steps",
        prompt: `十字相乘分解：x² + ${sum}x + ${prod}`,
        rows: [
          {
            caption: `① 找两个数相乘 = ${prod}，相加 = ${sum}`,
            parts: [
              { type: "text", text: `${prod} =` },
              { type: "slot", id: "s1", answer: String(p), options: makeSlotOptions(String(p), [String(p + 1), String(prod)]) },
              { type: "text", text: "×" },
              { type: "slot", id: "s2", answer: String(q), options: makeSlotOptions(String(q), [String(q + 1), String(sum)]) },
            ],
          },
          {
            caption: "② 横向写出因式分解结果",
            parts: [
              { type: "text", text: "结果 =" },
              { type: "slot", id: "s3", answer: ansStr, options: shuffle([ansStr, `(x-${p})(x-${q})`, `(x+${p + 1})(x+${q})`, `(x+${sum})(x+1)`]) },
            ],
          },
        ],
        hint: `${p} × ${q} = ${prod} 且 ${p} + ${q} = ${sum}，所以是 ${ansStr}！`,
      };
    }

    case "linear_func_kb": {
      const k = randInt(1, 4);
      const b = randInt(1, 5);
      return {
        kind: "formula_steps",
        prompt: `一次函数 y = -${k}x + ${b} 不经过第几象限？`,
        rows: [
          {
            caption: "① k < 0 过二四象限，b > 0 向上移再过一象限",
            parts: [
              { type: "text", text: "经过一、二、四象限，不经过" },
              { type: "slot", id: "s1", answer: "第三象限", options: ["第一象限", "第二象限", "第三象限", "第四象限"] },
            ],
          },
        ],
        hint: "k < 0 向右下倾斜且 b > 0 交于 y 轴正半轴，不经过第三象限！",
      };
    }

    case "inverse_prop_area": {
      const s = randInt(2, 7);
      const absK = s * 2;
      return {
        kind: "formula_steps",
        prompt: `反比例函数 y = k/x（第一象限）上一点向坐标轴作垂线，三角形面积为 ${s}，求 k`,
        rows: [
          {
            caption: "① 三角形面积 = |k| / 2",
            parts: [
              { type: "text", text: `|k| = ${s} × 2 =` },
              { type: "slot", id: "s1", answer: String(absK), options: makeSlotOptions(String(absK), [String(s), String(absK + 2)]) },
            ],
          },
        ],
        hint: `反比例函数三角形面积是 |k|/2，所以 k = ${s} × 2 = ${absK}！`,
      };
    }

    case "quadratic_vertex": {
      const h = randInt(1, 5);
      const k = randInt(1, 6);
      const b = -2 * h;
      const c = h * h + k;
      const ans = `(${h}, ${k})`;
      return {
        kind: "formula_steps",
        prompt: `二次函数 y = x² ${b}x + ${c} 的顶点坐标`,
        rows: [
          {
            caption: "① 配成顶点式 y = (x - h)² + k",
            parts: [
              { type: "text", text: "y = (x -" },
              { type: "slot", id: "s1", answer: String(h), options: makeSlotOptions(String(h), [String(b), String(h + 1)]) },
              { type: "text", text: ")² +" },
              { type: "slot", id: "s2", answer: String(k), options: makeSlotOptions(String(k), [String(c), String(h * h)]) },
            ],
          },
          {
            caption: "② 直接读出顶点坐标",
            parts: [
              { type: "text", text: "顶点 =" },
              { type: "slot", id: "s3", answer: ans, options: shuffle([ans, `(${-h}, ${k})`, `(${h}, ${-k})`, `(${k}, ${h})`]) },
            ],
          },
        ],
        hint: `配成 (x - ${h})² + ${k}，顶点就是 (${h}, ${k})！`,
      };
    }

    case "pythagorean_triple": {
      const scale = randInt(2, 4);
      const a = 3 * scale;
      const b = 4 * scale;
      const c = 5 * scale;
      return {
        kind: "formula_steps",
        prompt: `直角三角形两直角边为 ${a} 和 ${b}，用勾股数秒算斜边`,
        rows: [
          {
            caption: "① 约去公因数看出 3 - 4 - 5 模型",
            parts: [
              { type: "text", text: `${a} : ${b} = 3 : 4，倍数 =` },
              { type: "slot", id: "s1", answer: String(scale), options: makeSlotOptions(String(scale), ["3", "4", "5"]) },
            ],
          },
          {
            caption: "② 斜边 = 5 × 倍数",
            parts: [
              { type: "text", text: `斜边 = 5 × ${scale} =` },
              { type: "slot", id: "s2", answer: String(c), options: makeSlotOptions(String(c), [String(a + b), String(c + 2)]) },
            ],
          },
        ],
        hint: `3-4-5 放大 ${scale} 倍就是 ${a}-${b}-${c}！`,
      };
    }

    default: {
      // vieta_theorem
      const s = randInt(4, 8);
      const p = randInt(2, 5);
      const ans = s * s - 2 * p;
      return {
        kind: "formula_steps",
        prompt: `方程 x² - ${s}x + ${p} = 0 的两根为 x₁、x₂，求 x₁² + x₂²`,
        rows: [
          {
            caption: "① 由韦达定理得两根和与积",
            parts: [
              { type: "text", text: "x₁ + x₂ =" },
              { type: "slot", id: "s1", answer: String(s), options: makeSlotOptions(String(s), [String(-s), String(p)]) },
              { type: "text", text: "，x₁x₂ =" },
              { type: "slot", id: "s2", answer: String(p), options: makeSlotOptions(String(p), [String(-p), String(s)]) },
            ],
          },
          {
            caption: "② 转化为 (x₁ + x₂)² - 2x₁x₂",
            parts: [
              { type: "text", text: `${s}² - 2×${p} =` },
              { type: "slot", id: "s3", answer: String(ans), options: makeSlotOptions(String(ans), [String(s * s), String(s * s + 2 * p)]) },
            ],
          },
        ],
        hint: `x₁² + x₂² = (x₁+x₂)² - 2x₁x₂ = ${s}² - ${2 * p} = ${ans}！`,
      };
    }
  }
}

export function generateAnimatedPractice(skillId: string, count = 5): AnimatedPracticeQuestion[] {
  const list: AnimatedPracticeQuestion[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (list.length < count && guard < 30) {
    guard += 1;
    const q = buildOneAnimatedQuestion(skillId);
    if (!seen.has(q.prompt) || guard > 20) {
      seen.add(q.prompt);
      list.push(q);
    }
  }
  return list;
}
