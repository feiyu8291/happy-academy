export interface SkillPracticeQuestion {
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeNumericOptions(ans: number, offsets: number[] = [-10, -2, -1, 1, 2, 10, 5, -5]): string[] {
  const set = new Set<number>([ans]);
  const shuffled = [...offsets].sort(() => Math.random() - 0.5);
  for (const off of shuffled) {
    if (set.size >= 4) break;
    const cand = ans + off;
    if (cand >= 0 || ans < 0) set.add(cand);
  }
  let step = 1;
  while (set.size < 4) {
    set.add(ans + step);
    step += 1;
  }
  return Array.from(set)
    .map(String)
    .sort(() => Math.random() - 0.5);
}

function makeCustomOptions(ans: string, distractors: string[]): string[] {
  const set = new Set<string>([ans]);
  for (const d of distractors) {
    if (set.size >= 4) break;
    if (d !== ans) set.add(d);
  }
  return Array.from(set).sort(() => Math.random() - 0.5);
}

function buildOneQuestion(skillId: string): SkillPracticeQuestion {
  switch (skillId) {
    case "distributive_law": {
      const c = randInt(12, 48);
      const a = randInt(15, 85);
      const b = 100 - a;
      const ans = c * 100;
      return {
        prompt: `巧算：${c} × ${a} + ${c} × ${b} = ?`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-100, 100, -c, c, -10, 10]),
        explanation: `提取公因数 ${c}：${c} × (${a} + ${b}) = ${c} × 100 = ${ans}`,
      };
    }
    case "quotient_invariant": {
      const k = randInt(3, 18);
      const dividend = k * 100;
      const ans = k * 4;
      return {
        prompt: `巧算：${dividend} ÷ 25 = ?`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-4, 4, -2, 2, 10, -1]),
        explanation: `同时乘 4：(${dividend} × 4) ÷ (25 × 4) = ${dividend * 4} ÷ 100 = ${ans}`,
      };
    }
    case "decimal_make_ten": {
      const base = randInt(12, 25);
      const x = randInt(15, 45) / 100;
      const y = Number((1 - x).toFixed(2));
      const aInt = randInt(2, 5);
      const bInt = 9 - aInt;
      const first = Number((base + 0.5).toFixed(1));
      const p1 = Number((aInt + x).toFixed(2));
      const p2 = Number((bInt + y).toFixed(2));
      const ans = Number((first - 10).toFixed(1));
      return {
        prompt: `巧算：${first} - ${p1} - ${p2} = ?`,
        answer: String(ans),
        options: makeCustomOptions(String(ans), [
          String(Number((ans + 1).toFixed(1))),
          String(Number((ans - 1).toFixed(1))),
          String(Number((ans + 0.5).toFixed(1))),
        ]),
        explanation: `连续减两数等于减它们的和：${first} - (${p1} + ${p2}) = ${first} - 10 = ${ans}`,
      };
    }
    case "fraction_compare": {
      const pairs: [string, string, string, string][] = [
        ["3/5", "5/8", "5/8", "交叉相乘：3×8=24 < 5×5=25，故 5/8 更大"],
        ["4/7", "5/9", "4/7", "交叉相乘：4×9=36 > 5×7=35，故 4/7 更大"],
        ["7/8", "8/9", "8/9", "都离 1 差一小块：1/8 > 1/9，剩得越少原本越大，故 8/9 更大"],
        ["5/6", "7/9", "5/6", "交叉相乘：5×9=45 > 6×7=42，故 5/6 更大"],
      ];
      const [f1, f2, ans, exp] = pick(pairs);
      return {
        prompt: `下面两个分数中，哪一个更大？${f1} 和 ${f2}`,
        answer: ans,
        options: makeCustomOptions(ans, [f1 === ans ? f2 : f1, "一样大", "无法比较"]),
        explanation: exp,
      };
    }
    case "triangle_area": {
      const base = randInt(4, 14);
      const height = randInt(3, 12);
      const area = (base * height) / 2;
      if (area % 1 === 0) {
        return {
          prompt: `三角形的面积是 ${area}，底是 ${base}，这条底对应的高是多少？`,
          answer: String(height),
          options: makeNumericOptions(height, [-2, -1, 1, 2, 3]),
          explanation: `高 = 面积 × 2 ÷ 底 = ${area} × 2 ÷ ${base} = ${height}`,
        };
      }
      const b2 = base * 2;
      const a2 = base * height;
      return {
        prompt: `三角形的底是 ${b2}，高是 ${height}，它的面积是多少？`,
        answer: String(a2),
        options: makeNumericOptions(a2, [-height, height, a2, -4, 4]),
        explanation: `面积 = 底 × 高 ÷ 2 = ${b2} × ${height} ÷ 2 = ${a2}`,
      };
    }
    case "trapezoid_area": {
      const top = randInt(3, 8);
      const bottom = top + randInt(2, 6);
      const layers = bottom - top + 1;
      const ans = ((top + bottom) * layers) / 2;
      return {
        prompt: `一堆圆木顶层有 ${top} 根，底层有 ${bottom} 根，共堆了 ${layers} 层，共有多少根？`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-layers, layers, -2, 2, 5]),
        explanation: `(${top} + ${bottom}) × ${layers} ÷ 2 = ${ans}`,
      };
    }
    case "percent_discount": {
      const orig = randInt(2, 9) * 50;
      const disc = pick([8, 7, 6, 9]);
      const ans = (orig * disc) / 10;
      return {
        prompt: `一件商品原价 ${orig} 元，现在打 ${disc} 折出售，现价多少元？`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-10, 10, -20, 20, -5, 5]),
        explanation: `${disc} 折即 ${disc * 10}%，现价 = ${orig} × 0.${disc} = ${ans}（元）`,
      };
    }
    case "cuboid_volume": {
      const l = randInt(3, 8);
      const w = randInt(2, 6);
      const h = randInt(2, 5);
      const ans = l * w * h;
      return {
        prompt: `长方体的长 ${l}、宽 ${w}、高 ${h}，它的体积是多少？`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-l, l, -w, w, 4, -4]),
        explanation: `体积 = 长 × 宽 × 高 = ${l} × ${w} × ${h} = ${ans}`,
      };
    }
    case "gauss_sum": {
      const n = pick([10, 20, 30, 50]);
      const ans = ((1 + n) * n) / 2;
      return {
        prompt: `高斯求和：1 + 2 + 3 + ... + ${n} = ?`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-n, n, -10, 10, -5, 5]),
        explanation: `(1 + ${n}) × ${n} ÷ 2 = ${ans}`,
      };
    }
    case "fraction_telescope": {
      const n = randInt(4, 9);
      const ans = `${n - 1}/${n}`;
      return {
        prompt: `裂项巧算：1/(1×2) + 1/(2×3) + ... + 1/(${n - 1}×${n}) = ?`,
        answer: ans,
        options: makeCustomOptions(ans, [`${n}/${n + 1}`, `1/${n}`, `${n - 2}/${n}`]),
        explanation: `中间全部抵消，只剩 1 - 1/${n} = ${ans}`,
      };
    }
    case "sum_diff": {
      const small = randInt(8, 25);
      const diff = randInt(4, 18) * 2;
      const big = small + diff;
      const sum = big + small;
      return {
        prompt: `两数之和是 ${sum}，差是 ${diff}，其中较大的数是多少？`,
        answer: String(big),
        options: makeNumericOptions(big, [-diff, -2, 2, 4, -4]),
        explanation: `大数 = (和 + 差) ÷ 2 = (${sum} + ${diff}) ÷ 2 = ${big}`,
      };
    }
    case "sum_multiple": {
      const one = randInt(12, 35);
      const mult = randInt(2, 4);
      const total = one * (mult + 1);
      return {
        prompt: `甲是乙的 ${mult} 倍，甲和乙一共有 ${total} 个，乙有多少个？`,
        answer: String(one),
        options: makeNumericOptions(one, [-4, 4, -2, 2, 6]),
        explanation: `乙（1 倍量）= ${total} ÷ (${mult} + 1) = ${one}`,
      };
    }
    case "chicken_rabbit": {
      const rabbits = randInt(2, 9);
      const chickens = randInt(3, 10);
      const heads = rabbits + chickens;
      const legs = rabbits * 4 + chickens * 2;
      return {
        prompt: `鸡兔同笼，共 ${heads} 个头，${legs} 只脚，笼中有几只兔子？`,
        answer: String(rabbits),
        options: makeNumericOptions(rabbits, [-2, -1, 1, 2, 3]),
        explanation: `假设全是鸡共 ${heads * 2} 只脚，兔 = (${legs} - ${heads * 2}) ÷ 2 = ${rabbits}（只）`,
      };
    }
    case "profit_loss": {
      const people = randInt(5, 14);
      const surplus = randInt(2, 8);
      const deficit = randInt(2, 7);
      const perA = randInt(3, 6);
      const perB = perA + 1;
      // Only valid when (surplus + deficit) / 1 = people:
      const pCount = surplus + deficit;
      return {
        prompt: `分苹果：每人分 ${perA} 个多 ${surplus} 个；每人分 ${perB} 个少 ${deficit} 个，共有几人？`,
        answer: String(pCount),
        options: makeNumericOptions(pCount, [-2, -1, 1, 2, 3]),
        explanation: `人数 = (盈 + 亏) ÷ 分配差 = (${surplus} + ${deficit}) ÷ (${perB} - ${perA}) = ${pCount}`,
      };
    }
    case "meeting_speed": {
      const v1 = randInt(3, 7) * 10;
      const v2 = randInt(2, 6) * 10;
      const t = randInt(2, 6);
      const dist = (v1 + v2) * t;
      return {
        prompt: `甲速度 ${v1}km/h，乙速度 ${v2}km/h，相距 ${dist}km 相向而行，几小时相遇？`,
        answer: String(t),
        options: makeNumericOptions(t, [-1, 1, 2, 3]),
        explanation: `相遇时间 = ${dist} ÷ (${v1} + ${v2}) = ${t}（小时）`,
      };
    }
    case "chasing_speed": {
      const vSlow = randInt(3, 5) * 10;
      const diff = randInt(1, 3) * 10;
      const vFast = vSlow + diff;
      const t = randInt(2, 6);
      const gap = diff * t;
      return {
        prompt: `慢车先行 ${gap}km（速度 ${vSlow}km/h），快车以 ${vFast}km/h 去追，几小时追上？`,
        answer: String(t),
        options: makeNumericOptions(t, [-1, 1, 2, 3]),
        explanation: `追及时间 = ${gap} ÷ (${vFast} - ${vSlow}) = ${t}（小时）`,
      };
    }
    case "tree_planting": {
      const gap = pick([4, 5, 10]);
      const intervals = randInt(8, 25);
      const len = gap * intervals;
      const ans = intervals + 1;
      return {
        prompt: `长 ${len} 米的路一旁每隔 ${gap} 米种一棵树，两端都种，共需几棵树？`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-2, -1, 1, 2]),
        explanation: `间隔数 = ${len} ÷ ${gap} = ${intervals}，两端都种 = ${intervals} + 1 = ${ans}`,
      };
    }
    case "cycle_remainder": {
      const colors = ["红", "黄", "蓝", "绿"];
      const n = randInt(15, 39);
      const rem = n % 4;
      const ans = colors[rem === 0 ? 3 : rem - 1];
      return {
        prompt: `彩旗按“红、黄、蓝、绿”依次循环排列，第 ${n} 面是什么颜色？`,
        answer: ans,
        options: [...colors].sort(() => Math.random() - 0.5),
        explanation: `${n} ÷ 4 余 ${rem}（余 0 为最后一个），对应“${ans}”`,
      };
    }
    case "parity_check": {
      const count = randInt(5, 15);
      const isOdd = count % 2 === 1;
      const ans = isOdd ? "奇数" : "偶数";
      return {
        prompt: `连续把 ${count} 个不同的奇数相加，得到的和一定是？`,
        answer: ans,
        options: makeCustomOptions(ans, [isOdd ? "偶数" : "奇数", "可能是奇也可能是偶", "一定是质数"]),
        explanation: `奇数个奇数相加，结果一定是奇数；偶数个奇数相加一定是偶数`,
      };
    }
    case "divisibility_rule": {
      const a = randInt(1, 7);
      const b = randInt(1, 7);
      const c = randInt(1, 8);
      const sum = a + b + c;
      const minFill = (3 - (sum % 3)) % 3;
      return {
        prompt: `四位数 ${a}${b}□${c} 能被 3 整除，□ 里最小可以填数字几？`,
        answer: String(minFill),
        options: makeNumericOptions(minFill, [1, 2, 3, 4]),
        explanation: `已知数字和为 ${sum}，加上 ${minFill} 后为 ${sum + minFill}（3 的倍数）`,
      };
    }
    case "perimeter_shift": {
      const l = randInt(10, 20);
      const w = randInt(6, 12);
      const ans = (l + w) * 2;
      return {
        prompt: `长 ${l}、宽 ${w} 的长方形角上剪去一个 2×2 的小正方形，剩下图形的周长是多少？`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-4, -8, 4, 8]),
        explanation: `把剪角处的两条短边向外平移，周长完全不变，仍为 (${l} + ${w}) × 2 = ${ans}`,
      };
    }
    case "half_area_model": {
      const area = randInt(6, 25) * 4;
      const ans = area / 2;
      return {
        prompt: `长方形面积是 ${area}，内部以长为底、对边上任一点为顶点的三角形面积是多少？`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-4, 4, -10, 10]),
        explanation: `由一半模型知，该三角形面积正好是长方形面积的一半：${area} ÷ 2 = ${ans}`,
      };
    }
    case "pigeonhole_principle": {
      const kinds = randInt(3, 5);
      const target = randInt(2, 4);
      const ans = kinds * (target - 1) + 1;
      return {
        prompt: `盒子里有 ${kinds} 种颜色的球各 10 个，至少摸出几个才能保证有 ${target} 个颜色相同？`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-2, -1, 1, 2]),
        explanation: `最不利情况每种摸 ${target - 1} 个共 ${kinds * (target - 1)} 个，再摸 1 个即 ${ans} 个`,
      };
    }
    case "abs_nonnegative": {
      const a = randInt(1, 7);
      const b = randInt(1, 7);
      const ans = a - b;
      return {
        prompt: `已知 |x - ${a}| + (y + ${b})² = 0，那么 x + y 的值是多少？`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-2, -1, 1, 2, 4]),
        explanation: `由非负性得 x = ${a}, y = -${b}，故 x + y = ${ans}`,
      };
    }
    case "poly_brackets": {
      const k = randInt(2, 4);
      const m = randInt(2, 6);
      const ans = `${k}x + ${k * m}`;
      return {
        prompt: `去括号化简：${k * 2}x - ${k}(x - ${m}) = ?`,
        answer: ans,
        options: makeCustomOptions(ans, [
          `${k}x - ${k * m}`,
          `${k}x - ${m}`,
          `${k}x + ${m}`,
        ]),
        explanation: `注意括号前负号：${k * 2}x - ${k}x + ${k * m} = ${ans}`,
      };
    }
    case "linear_equation": {
      const x = randInt(2, 9);
      const a = randInt(2, 5);
      const b = randInt(1, 8);
      const rhs = a * x - b;
      return {
        prompt: `解一元一次方程：${a}x - ${b} = ${rhs}，x = ?`,
        answer: String(x),
        options: makeNumericOptions(x, [-2, -1, 1, 2]),
        explanation: `移项得 ${a}x = ${rhs + b}，解得 x = ${x}`,
      };
    }
    case "algebraic_identities": {
      const sum = randInt(5, 10);
      const prod = randInt(2, 12);
      const ans = sum * sum - 2 * prod;
      return {
        prompt: `已知 a + b = ${sum}，ab = ${prod}，则 a² + b² = ?`,
        answer: String(ans),
        options: makeNumericOptions(ans, [prod, -prod, -2, 2]),
        explanation: `a² + b² = (a + b)² - 2ab = ${sum * sum} - ${2 * prod} = ${ans}`,
      };
    }
    case "cross_factoring": {
      const r1 = randInt(1, 5);
      const r2 = randInt(r1 + 1, 7);
      const p = r1 + r2;
      const q = r1 * r2;
      const ans = `(x - ${r1})(x - ${r2})`;
      return {
        prompt: `因式分解：x² - ${p}x + ${q} = ?`,
        answer: ans,
        options: makeCustomOptions(ans, [
          `(x + ${r1})(x + ${r2})`,
          `(x - ${r1})(x + ${r2})`,
          `(x + ${r1})(x - ${r2})`,
        ]),
        explanation: `(-${r1})×(-${r2})=${q} 且 (-${r1})+(-${r2})=-${p}，故分解为 ${ans}`,
      };
    }
    case "linear_func_kb": {
      const configs = [
        { k: 2, b: 3, miss: "第四象限", exp: "k>0 过一三，b>0 上移过二，不经过第四象限" },
        { k: -2, b: 5, miss: "第三象限", exp: "k<0 过二四，b>0 上移过一，不经过第三象限" },
        { k: 3, b: -4, miss: "第二象限", exp: "k>0 过一三，b<0 下移过四，不经过第二象限" },
        { k: -3, b: -2, miss: "第一象限", exp: "k<0 过二四，b<0 下移过三，不经过第一象限" },
      ];
      const cfg = pick(configs);
      return {
        prompt: `一次函数 y = ${cfg.k}x ${cfg.b >= 0 ? `+ ${cfg.b}` : `- ${Math.abs(cfg.b)}`} 的图像不经过哪个象限？`,
        answer: cfg.miss,
        options: makeCustomOptions(cfg.miss, ["第一象限", "第二象限", "第三象限", "第四象限"]),
        explanation: cfg.exp,
      };
    }
    case "inverse_prop_area": {
      const kAbs = randInt(4, 14);
      const quad = pick(["第二象限", "第四象限"]);
      const ans = -kAbs;
      return {
        prompt: `点 P 在反比例函数 y = k/x（${quad}）图像上，向两坐标轴作垂线围成矩形面积为 ${kAbs}，k = ?`,
        answer: String(ans),
        options: makeCustomOptions(String(ans), [String(kAbs), String(-kAbs * 2), String(kAbs / 2)]),
        explanation: `矩形面积 = |k| = ${kAbs}，且在${quad} k < 0，所以 k = ${ans}`,
      };
    }
    case "quadratic_vertex": {
      const h = randInt(1, 5);
      const k = randInt(1, 8);
      const ans = `(${h}, ${k})`;
      return {
        prompt: `抛物线 y = 2(x - ${h})² + ${k} 的顶点坐标是？`,
        answer: ans,
        options: makeCustomOptions(ans, [`(-${h}, ${k})`, `(${h}, -${k})`, `(-${h}, -${k})`]),
        explanation: `顶点式 y = a(x - h)² + k 的顶点直接为 (h, k)，即 ${ans}`,
      };
    }
    case "pythagorean_triple": {
      const triples: [number, number, number][] = [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
        [8, 15, 17],
      ];
      const [a, b, c] = pick(triples);
      return {
        prompt: `直角三角形斜边为 ${c}，一条直角边为 ${a}，另一条直角边是多少？`,
        answer: String(b),
        options: makeNumericOptions(b, [-2, -1, 1, 2, 3]),
        explanation: `由勾股定理：√(${c}² - ${a}²) = ${b}`,
      };
    }
    case "vieta_theorem": {
      const s = randInt(4, 8);
      const p = randInt(1, 4);
      const ans = s * s - 2 * p;
      return {
        prompt: `方程 x² - ${s}x + ${p} = 0 的两根为 x₁、x₂，求 x₁² + x₂² = ?`,
        answer: String(ans),
        options: makeNumericOptions(ans, [2 * p, -p, p, -4]),
        explanation: `x₁ + x₂ = ${s}, x₁x₂ = ${p}，故 x₁² + x₂² = ${s}² - 2×${p} = ${ans}`,
      };
    }
    case "area_model_mult": {
      const t1 = randInt(2, 5);
      const u1 = randInt(1, 9);
      const t2 = randInt(2, 5);
      const u2 = randInt(1, 9);
      const a = t1 * 10 + u1;
      const b = t2 * 10 + u2;
      const ans = a * b;
      const p1 = t1 * 10 * t2 * 10;
      const p2 = t1 * 10 * u2;
      const p3 = u1 * t2 * 10;
      const p4 = u1 * u2;
      return {
        prompt: `用拆数网格法计算：${a} × ${b} = ?`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-100, -20, -10, 10, 20, 100]),
        explanation: `(${t1 * 10}+${u1})×(${t2 * 10}+${u2}) = ${p1} + ${p2} + ${p3} + ${p4} = ${ans}`,
      };
    }
    case "teen_and_same_head_mult": {
      const mode = randInt(0, 1);
      if (mode === 0) {
        const u1 = randInt(2, 9);
        const u2 = randInt(2, 9);
        const a = 10 + u1;
        const b = 10 + u2;
        const ans = a * b;
        return {
          prompt: `用“十几乘十几”口诀计算：${a} × ${b} = ?`,
          answer: String(ans),
          options: makeNumericOptions(ans, [-20, -10, -2, 2, 10, 20]),
          explanation: `(${a} + ${u2}) × 10 + ${u1} × ${u2} = ${(a + u2) * 10} + ${u1 * u2} = ${ans}`,
        };
      }
      const h = randInt(2, 9);
      const u1 = randInt(1, 9);
      const u2 = 10 - u1;
      const a = h * 10 + u1;
      const b = h * 10 + u2;
      const ans = a * b;
      const tailStr = String(u1 * u2).padStart(2, "0");
      return {
        prompt: `用“首同尾合十”口诀计算：${a} × ${b} = ?`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-100, -10, -1, 10, 100, 200]),
        explanation: `头：${h}×(${h}+1)=${h * (h + 1)}，尾：${u1}×${u2}=${tailStr}，结果 ${ans}`,
      };
    }
    case "special_mult_tricks": {
      const kind = randInt(0, 2);
      if (kind === 0) {
        const t = randInt(2, 8);
        const u = randInt(1, 9);
        const a = t * 10 + u;
        const ans = a * 11;
        return {
          prompt: `用“×11”速算口诀计算：${a} × 11 = ?`,
          answer: String(ans),
          options: makeNumericOptions(ans, [-100, -10, 10, 11, 100]),
          explanation: `两边一拉（${t} 和 ${u}），中间相加 ${t}+${u}=${t + u}${t + u >= 10 ? "（满十进一）" : ""}，得 ${ans}`,
        };
      }
      if (kind === 1) {
        const a = randInt(14, 86);
        const ans = a * 99;
        return {
          prompt: `巧算：${a} × 99 = ?`,
          answer: String(ans),
          options: makeNumericOptions(ans, [-100, -10, 10, 99, 100]),
          explanation: `${a} × (100 - 1) = ${a * 100} - ${a} = ${ans}`,
        };
      }
      const is25 = randInt(0, 1) === 0;
      if (is25) {
        const k = randInt(3, 15);
        const b = k * 4;
        const ans = 25 * b;
        return {
          prompt: `凑整巧算：25 × ${b} = ?`,
          answer: String(ans),
          options: makeNumericOptions(ans, [-100, -50, 50, 100, 200]),
          explanation: `25 × 4 × ${k} = 100 × ${k} = ${ans}`,
        };
      }
      const k = randInt(2, 9);
      const b = k * 8;
      const ans = 125 * b;
      return {
        prompt: `凑整巧算：125 × ${b} = ?`,
        answer: String(ans),
        options: makeNumericOptions(ans, [-1000, -100, 100, 1000]),
        explanation: `125 × 8 × ${k} = 1000 × ${k} = ${ans}`,
      };
    }
    default: {
      return {
        prompt: "计算：12 × 25 = ?",
        answer: "300",
        options: ["200", "250", "300", "350"],
        explanation: "3 × (4 × 25) = 3 × 100 = 300",
      };
    }
  }
}

export function generateSkillPractice(skillId: string, count = 5): SkillPracticeQuestion[] {
  const list: SkillPracticeQuestion[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (list.length < count && guard < 30) {
    guard += 1;
    const q = buildOneQuestion(skillId);
    if (!seen.has(q.prompt) || guard > 20) {
      seen.add(q.prompt);
      list.push(q);
    }
  }
  return list;
}
