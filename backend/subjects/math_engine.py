import random
from typing import Any, Dict, List, Optional
from subjects.base import SubjectEngine, subject_registry
from subjects.thinking_engine import generate_thinking_questions

K0_EMOJIS = [
    ("🍎", "苹果"),
    ("🍓", "草莓"),
    ("🐻", "小熊"),
    ("🐰", "小兔子"),
    ("🌟", "小星星"),
    ("🚗", "小汽车"),
]

ONE_TO_ONE_PAIRS = [
    ("🐰", "小兔子", "🥕", "胡萝卜"),
    ("🐻", "小熊", "🍯", "蜂蜜罐"),
    ("🐱", "小猫", "🐟", "小鱼"),
    ("🐶", "小狗", "🦴", "骨头"),
]

CHINESE_DIGITS = {
    1: "一", 2: "二", 3: "三", 4: "四", 5: "五",
    6: "六", 7: "七", 8: "八", 9: "九",
}


def _to_cn_num(n: int) -> str:
    if n < 10:
        return CHINESE_DIGITS[n]
    tens, ones = divmod(n, 10)
    t_str = "" if tens == 1 else CHINESE_DIGITS[tens]
    o_str = "" if ones == 0 else CHINESE_DIGITS[ones]
    return f"{t_str}十{o_str}"


def _multiplication_formula(a: int, b: int) -> str:
    x, y = min(a, b), max(a, b)
    prod = x * y
    if prod < 10:
        return f"{CHINESE_DIGITS[x]}{CHINESE_DIGITS[y]}得{CHINESE_DIGITS[prod]}"
    return f"{CHINESE_DIGITS[x]}{CHINESE_DIGITS[y]}{_to_cn_num(prod)}"


def _make_numeric_options(answer: int, min_val: int = 1, max_val: int = 20) -> List[int]:
    opts = {answer}
    while len(opts) < 4:
        offset = random.choice([-3, -2, -1, 1, 2, 3, 4, -4])
        candidate = answer + offset
        if min_val <= candidate <= max_val:
            opts.add(candidate)
        else:
            opts.add(random.randint(min_val, max_val))
    result = list(opts)
    random.shuffle(result)
    return result


class MathSubjectEngine(SubjectEngine):
    subject_code = "math"

    def supported_levels(self) -> List[str]:
        return ["K1", "K2", "K3", "G1", "G2", "G3"]

    def _gen_count(self, level_code: str, max_n: int) -> Dict[str, Any]:
        emoji, label = random.choice(K0_EMOJIS)
        count = random.randint(1, max_n)
        return {
            "level_code": level_code,
            "mode": "count_match",
            "item_key": f"{level_code.lower()}_count:{count}",
            "prompt": f"点一点，数一数，一共有几个{label}？",
            "emoji": emoji,
            "count": count,
            "options": _make_numeric_options(count, 1, max_n),
            "answer": count,
        }

    def _gen_feed(self, level_code: str, max_n: int) -> Dict[str, Any]:
        animal_emoji, animal_name, food_emoji, food_name = random.choice(ONE_TO_ONE_PAIRS)
        target = random.randint(1, max_n)
        return {
            "level_code": level_code,
            "mode": "feed_animal",
            "item_key": f"{level_code.lower()}_feed:{target}",
            "prompt": f"请给{animal_name}喂 {target} 个{food_name}！",
            "animal_emoji": animal_emoji,
            "food_emoji": food_emoji,
            "target_count": target,
            "answer": target,
        }

    def _gen_one_to_one(self, level_code: str) -> Dict[str, Any]:
        a_emoji, a_name, b_emoji, b_name = random.choice(ONE_TO_ONE_PAIRS)
        a_count = random.randint(2, 6)
        if random.choice([True, False]):
            b_count = a_count
        else:
            b_count = max(1, min(7, a_count + random.choice([-1, 1, 2])))
            if b_count == a_count:
                b_count = a_count + 1
        if a_count == b_count:
            answer = "一样多"
        elif a_count > b_count:
            answer = f"{a_name}多"
        else:
            answer = f"{b_name}多"
        return {
            "level_code": level_code,
            "mode": "one_to_one",
            "item_key": f"{level_code.lower()}_1to1:{a_count}vs{b_count}",
            "prompt": f"点左边再点右边配对消除，比一比{a_name}和{b_name}谁更多？",
            "group_a": {"emoji": a_emoji, "name": a_name, "count": a_count},
            "group_b": {"emoji": b_emoji, "name": b_name, "count": b_count},
            "options": [f"{a_name}多", "一样多", f"{b_name}多"],
            "answer": answer,
        }

    def _gen_compare(self, level_code: str, max_n: int = 10) -> Dict[str, Any]:
        left_emoji, left_name = random.choice(K0_EMOJIS)
        right_emoji, right_name = random.choice([x for x in K0_EMOJIS if x[0] != left_emoji])
        left_count = random.randint(1, max_n)
        right_count = random.randint(1, max_n)
        while right_count == left_count:
            right_count = random.randint(1, max_n)
        ask_more = random.choice([True, False])
        prompt = "哪一边的数量更多？" if ask_more else "哪一边的数量更少？"
        answer = (
            ("左边" if left_count > right_count else "右边")
            if ask_more
            else ("左边" if left_count < right_count else "右边")
        )
        return {
            "level_code": level_code,
            "mode": "compare_count",
            "item_key": f"{level_code.lower()}_cmp:{left_count}vs{right_count}",
            "prompt": prompt,
            "group_a": {"emoji": left_emoji, "name": left_name, "count": left_count},
            "group_b": {"emoji": right_emoji, "name": right_name, "count": right_count},
            "options": ["左边", "右边"],
            "answer": answer,
        }

    def _gen_k1(self, mode: Optional[str] = None) -> Dict[str, Any]:
        chosen = mode or random.choice(["count_match", "feed_animal"])
        if chosen == "feed_animal":
            return self._gen_feed("K1", 5)
        if chosen == "one_to_one":
            return self._gen_one_to_one("K1")
        if chosen == "compare_count":
            return self._gen_compare("K1", 5)
        return self._gen_count("K1", 5)

    def _gen_k2(self, mode: Optional[str] = None) -> Dict[str, Any]:
        chosen = mode or random.choice(["count_match", "feed_animal", "one_to_one"])
        if chosen == "feed_animal":
            return self._gen_feed("K2", 8)
        if chosen == "one_to_one":
            return self._gen_one_to_one("K2")
        if chosen == "compare_count":
            return self._gen_compare("K2", 8)
        return self._gen_count("K2", 10)

    def _gen_div_share(self, level_code: str) -> Dict[str, Any]:
        groups = random.randint(2, 4)
        per_group = random.randint(1, 5 if level_code == "K3" else 6)
        total = groups * per_group
        emoji, label = random.choice([("🍎", "苹果"), ("🍓", "草莓"), ("🍪", "饼干"), ("🌟", "星星")])
        return {
            "level_code": level_code,
            "mode": "div_share",
            "item_key": f"{level_code.lower()}_div_share:{total}/{groups}",
            "prompt": f"把 {total} 个{label}平均分给 {groups} 个小朋友，每人分几个？",
            "a": total,
            "b": groups,
            "op": "÷",
            "emoji": emoji,
            "visual_hint": True,
            "formula_hint": f"{total} ÷ {groups} = {per_group}（{_multiplication_formula(groups, per_group)}）",
            "options": _make_numeric_options(per_group, 1, 9),
            "answer": per_group,
        }

    def _gen_div_table(self) -> Dict[str, Any]:
        b = random.randint(2, 9)
        q = random.randint(1, 9)
        a = b * q
        return {
            "level_code": "G2",
            "mode": "div_table",
            "item_key": f"g2_div:{a}/{b}",
            "prompt": f"{a} ÷ {b} = ?",
            "a": a,
            "b": b,
            "op": "÷",
            "visual_hint": False,
            "formula_hint": _multiplication_formula(b, q),
            "options": _make_numeric_options(q, 1, 9),
            "answer": q,
        }

    def _gen_div_fill(self) -> Dict[str, Any]:
        b = random.randint(2, 9)
        q = random.randint(1, 9)
        a = b * q
        hint = _multiplication_formula(b, q)
        if random.choice([True, False]):
            return {
                "level_code": "G2",
                "mode": "div_fill",
                "item_key": f"g2_div_fill_d:{a}/{b}",
                "prompt": f"{a} ÷ ( ? ) = {q}",
                "a": a,
                "b": b,
                "op": "÷",
                "formula_hint": hint,
                "options": _make_numeric_options(b, 1, 9),
                "answer": b,
            }
        return {
            "level_code": "G2",
            "mode": "div_fill",
            "item_key": f"g2_div_fill_n:{a}/{b}",
            "prompt": f"( ? ) ÷ {b} = {q}",
            "a": a,
            "b": b,
            "op": "÷",
            "formula_hint": hint,
            "options": _make_numeric_options(a, 2, 81),
            "answer": a,
        }

    def _gen_div_remainder(self) -> Dict[str, Any]:
        b = random.randint(2, 7)
        q = random.randint(1, 8)
        r = random.randint(1, b - 1)
        a = b * q + r
        ans = f"{q} 余 {r}"
        opts = {ans}
        candidates = [
            f"{q} 余 {((r % (b - 1)) + 1) if b > 2 else r + 1}",
            f"{q + 1} 余 {r}",
            f"{max(1, q - 1)} 余 {r}",
            f"{q}",
            f"{q + 1}",
        ]
        for c in candidates:
            if len(opts) < 4:
                opts.add(c)
        opt_list = list(opts)
        random.shuffle(opt_list)
        return {
            "level_code": "G2",
            "mode": "div_remainder",
            "item_key": f"g2_div_rem:{a}/{b}",
            "prompt": f"{a} ÷ {b} = ?",
            "a": a,
            "b": b,
            "op": "÷",
            "formula_hint": f"{b} × {q} = {b * q}，还余 {r}",
            "options": opt_list,
            "answer": ans,
        }

    def _gen_k3(self, mode: Optional[str] = None) -> Dict[str, Any]:
        chosen = mode or random.choice(["compare_count", "add_10", "sub_10", "one_to_one"])
        if chosen == "div_share":
            return self._gen_div_share("K3")
        if chosen == "sub_10":
            a = random.randint(2, 10)
            b = random.randint(1, a - 1)
            ans = a - b
            return {
                "level_code": "K3",
                "mode": "sub_10",
                "item_key": f"k3_sub:{a}-{b}",
                "prompt": f"{a} - {b} = ?",
                "a": a,
                "b": b,
                "op": "-",
                "visual_hint": True,
                "options": _make_numeric_options(ans, 0, 10),
                "answer": ans,
            }
        if chosen == "add_10" or chosen == "add_20":
            a = random.randint(1, 9)
            b = random.randint(1, 10 - a)
            ans = a + b
            return {
                "level_code": "K3",
                "mode": "add_10",
                "item_key": f"k3_add:{a}+{b}",
                "prompt": f"{a} + {b} = ?",
                "a": a,
                "b": b,
                "op": "+",
                "visual_hint": True,
                "options": _make_numeric_options(ans, 2, 10),
                "answer": ans,
            }
        if chosen == "count_match":
            return self._gen_count("K3", 10)
        if chosen == "feed_animal":
            return self._gen_feed("K3", 8)
        if chosen == "one_to_one":
            return self._gen_one_to_one("K3")
        return self._gen_compare("K3", 10)

    def _gen_g1(self, mode: Optional[str] = None) -> Dict[str, Any]:
        chosen_mode = mode or random.choice(["add_20", "sub_20", "add_tens", "arith_fill", "arith_chain"])
        if chosen_mode == "div_share":
            return self._gen_div_share("G1")
        if chosen_mode == "arith_fill":
            if random.choice([True, False]):
                a = random.randint(2, 14)
                b = random.randint(1, 20 - a)
                total = a + b
                return {
                    "level_code": "G1",
                    "mode": "arith_fill",
                    "item_key": f"g1_fill_add:{a}+{b}",
                    "prompt": f"{a} + ( ? ) = {total}",
                    "options": _make_numeric_options(b, 1, 18),
                    "answer": b,
                }
            total = random.randint(6, 20)
            b = random.randint(1, total - 1)
            rem = total - b
            return {
                "level_code": "G1",
                "mode": "arith_fill",
                "item_key": f"g1_fill_sub:{total}-{b}",
                "prompt": f"{total} - ( ? ) = {rem}",
                "options": _make_numeric_options(b, 1, 18),
                "answer": b,
            }
        if chosen_mode == "arith_chain":
            kind = random.choice(["add_add", "sub_sub", "mix"])
            if kind == "add_add":
                x = random.randint(2, 8)
                y = random.randint(2, 7)
                z = random.randint(1, 20 - x - y)
                ans = x + y + z
                prompt = f"{x} + {y} + {z} = ?"
            elif kind == "sub_sub":
                x = random.randint(10, 20)
                y = random.randint(1, 6)
                z = random.randint(1, x - y)
                ans = x - y - z
                prompt = f"{x} - {y} - {z} = ?"
            else:
                x = random.randint(6, 15)
                y = random.randint(1, x - 1)
                z = random.randint(1, 20 - (x - y))
                ans = x - y + z
                prompt = f"{x} - {y} + {z} = ?"
            return {
                "level_code": "G1",
                "mode": "arith_chain",
                "item_key": f"g1_chain:{prompt}",
                "prompt": prompt,
                "options": _make_numeric_options(ans, 0, 20),
                "answer": ans,
            }
        if chosen_mode == "arith_compare":
            a = random.randint(2, 12)
            b = random.randint(1, 8)
            lhs = a + b
            rhs = max(1, lhs + random.choice([0, -2, -1, 1, 2]))
            ans = "=" if lhs == rhs else (">" if lhs > rhs else "<")
            return {
                "level_code": "G1",
                "mode": "arith_compare",
                "item_key": f"g1_cmp:{a}+{b}vs{rhs}",
                "prompt": f"{a} + {b}  ( ? )  {rhs}",
                "formula_hint": f"先算左边 {a} + {b} = {lhs}，再和 {rhs} 比较",
                "options": [">", "<", "="],
                "answer": ans,
            }
        if chosen_mode == "add_tens":
            if random.choice([True, False]):
                a = random.randint(1, 6) * 10
                b = random.randint(1, 9 - a // 10) * 10
                ans = a + b
                prompt = f"{a} + {b} = ?"
                op = "+"
            else:
                a = random.randint(3, 9) * 10
                b = random.randint(1, a // 10 - 1) * 10
                ans = a - b
                prompt = f"{a} - {b} = ?"
                op = "-"
            return {
                "level_code": "G1",
                "mode": "add_tens",
                "item_key": f"g1_tens:{prompt}",
                "prompt": prompt,
                "a": a,
                "b": b,
                "op": op,
                "visual_hint": False,
                "options": _make_numeric_options(ans, 10, 90),
                "answer": ans,
            }

        if chosen_mode == "sub_20":
            a = random.randint(5, 20)
            b = random.randint(1, a - 1)
            ans = a - b
            return {
                "level_code": "G1",
                "mode": "sub_20",
                "item_key": f"g1_sub:{a}-{b}",
                "prompt": f"{a} - {b} = ?",
                "a": a,
                "b": b,
                "op": "-",
                "visual_hint": False,
                "options": _make_numeric_options(ans, 0, 20),
                "answer": ans,
            }

        a = random.randint(1, 15)
        b = random.randint(1, 20 - a)
        ans = a + b
        return {
            "level_code": "G1",
            "mode": "add_20",
            "item_key": f"g1_add:{a}+{b}",
            "prompt": f"{a} + {b} = ?",
            "a": a,
            "b": b,
            "op": "+",
            "visual_hint": a <= 10 and b <= 10,
            "options": _make_numeric_options(ans, 2, 20),
            "answer": ans,
        }

    def _gen_g2(self, mode: Optional[str] = None) -> Dict[str, Any]:
        chosen_mode = mode or random.choice(["mult_random", "mult_formula", "add_100", "sub_100", "mult_mix", "div_table"])
        if chosen_mode == "div_table":
            return self._gen_div_table()
        if chosen_mode == "div_fill":
            return self._gen_div_fill()
        if chosen_mode == "div_remainder":
            return self._gen_div_remainder()
        if chosen_mode == "sub_100":
            a = random.randint(25, 98)
            b = random.randint(11, a - 5)
            ans = a - b
            return {
                "level_code": "G2",
                "mode": "sub_100",
                "item_key": f"g2_sub:{a}-{b}",
                "prompt": f"{a} - {b} = ?",
                "a": a,
                "b": b,
                "op": "-",
                "visual_hint": False,
                "options": _make_numeric_options(ans, 1, 95),
                "answer": ans,
            }
        if chosen_mode == "arith_mix_100":
            a = random.randint(20, 60)
            b = random.randint(10, 95 - a)
            c = random.randint(5, a + b - 5)
            ans = a + b - c
            return {
                "level_code": "G2",
                "mode": "arith_mix_100",
                "item_key": f"g2_mix100:{a}+{b}-{c}",
                "prompt": f"{a} + {b} - {c} = ?",
                "visual_hint": False,
                "options": _make_numeric_options(ans, 1, 99),
                "answer": ans,
            }
        if chosen_mode == "add_100" or chosen_mode == "add_20":
            a = random.randint(12, 79)
            b = random.randint(11, 99 - a)
            ans = a + b
            return {
                "level_code": "G2",
                "mode": "add_100",
                "item_key": f"g2_add:{a}+{b}",
                "prompt": f"{a} + {b} = ?",
                "a": a,
                "b": b,
                "op": "+",
                "visual_hint": False,
                "options": _make_numeric_options(ans, 20, 100),
                "answer": ans,
            }

        a = random.randint(1, 9)
        b = random.randint(1, 9)
        prod = a * b
        hint = _multiplication_formula(a, b)

        if chosen_mode == "mult_mix":
            c = random.randint(1, 9)
            ans = prod + c
            return {
                "level_code": "G2",
                "mode": "mult_mix",
                "item_key": f"g2_mix:{a}x{b}+{c}",
                "prompt": f"{a} × {b} + {c} = ?",
                "formula_hint": f"先算 {a}×{b}（{hint}），再加上 {c}",
                "options": _make_numeric_options(ans, 2, 90),
                "answer": ans,
            }

        if chosen_mode == "mult_formula":
            return {
                "level_code": "G2",
                "mode": "mult_formula",
                "item_key": f"g2_mult_fill:{a}x{b}",
                "prompt": f"{a} × ( ? ) = {prod}",
                "a": a,
                "b": b,
                "product": prod,
                "formula_hint": hint,
                "options": _make_numeric_options(b, 1, 9),
                "answer": b,
            }

        return {
            "level_code": "G2",
            "mode": "mult_random",
            "item_key": f"g2_mult:{a}x{b}",
            "prompt": f"{a} × {b} = ?",
            "a": a,
            "b": b,
            "op": "×",
            "formula_hint": hint,
            "options": _make_numeric_options(prod, 1, 81),
            "answer": prod,
        }

    def _gen_g3(self, mode: Optional[str] = None) -> Dict[str, Any]:
        chosen_mode = mode or random.choice(
            [
                "add_1000",
                "sub_1000",
                "mult_2digit",
                "div_multi",
                "arith_bracket",
                "frac_compare",
                "rect_measure",
                "decimal_1d",
                "unit_time",
            ]
        )
        if chosen_mode == "rect_measure":
            return self._gen_rect_measure("G3")
        if chosen_mode == "decimal_1d":
            return self._gen_decimal_1d("G3")
        if chosen_mode == "unit_time":
            return self._gen_unit_time("G3")
        if chosen_mode == "add_1000":
            a = random.randint(125, 680)
            b = random.randint(115, 999 - a)
            ans = a + b
            return {
                "level_code": "G3",
                "mode": "add_1000",
                "item_key": f"g3_add1000:{a}+{b}",
                "prompt": f"{a} + {b} = ?",
                "a": a,
                "b": b,
                "op": "+",
                "visual_hint": False,
                "formula_hint": "相同数位对齐，从个位加起，满十向前一位进 1",
                "options": _make_numeric_options(ans, 200, 999),
                "answer": ans,
            }
        if chosen_mode == "sub_1000":
            a = random.randint(320, 985)
            b = random.randint(115, a - 45)
            ans = a - b
            return {
                "level_code": "G3",
                "mode": "sub_1000",
                "item_key": f"g3_sub1000:{a}-{b}",
                "prompt": f"{a} - {b} = ?",
                "a": a,
                "b": b,
                "op": "-",
                "visual_hint": False,
                "formula_hint": "相同数位对齐，不够减时向前一位借 1 当 10",
                "options": _make_numeric_options(ans, 20, 900),
                "answer": ans,
            }
        if chosen_mode == "mult_2digit":
            a = random.randint(12, 49)
            b = random.randint(12, 39)
            ans = a * b
            return {
                "level_code": "G3",
                "mode": "mult_2digit",
                "item_key": f"g3_mult2d:{a}x{b}",
                "prompt": f"{a} × {b} = ?",
                "a": a,
                "b": b,
                "op": "×",
                "visual_hint": False,
                "formula_hint": f"可打开右上角草稿纸列竖式，或拆成 {a}×{b // 10 * 10} + {a}×{b % 10}",
                "options": _make_numeric_options(ans, 100, 2500),
                "answer": ans,
            }
        if chosen_mode == "div_multi":
            divisor = random.randint(3, 9)
            quotient = random.randint(12, 48)
            dividend = divisor * quotient
            return {
                "level_code": "G3",
                "mode": "div_multi",
                "item_key": f"g3_div:{dividend}/{divisor}",
                "prompt": f"{dividend} ÷ {divisor} = ?",
                "a": dividend,
                "b": divisor,
                "op": "÷",
                "visual_hint": False,
                "formula_hint": f"从最高位除起，想 {divisor} × ( ? ) = {dividend}",
                "options": _make_numeric_options(quotient, 10, 60),
                "answer": quotient,
            }
        if chosen_mode == "frac_compare":
            if random.random() < 0.5:
                den = random.randint(4, 9)
                n1, n2 = random.sample(range(1, den), 2)
                d1, d2 = den, den
                hint = f"分母相同看分子：{n1} 和 {n2} 比大小"
            else:
                num = random.randint(1, 3)
                d1, d2 = random.sample(range(num + 1, 10), 2)
                n1, n2 = num, num
                hint = f"分子相同看分母：平均分的份数越多，每一份反而越小"
            sym = ">" if n1 * d2 > n2 * d1 else "<"
            return {
                "level_code": "G3",
                "mode": "frac_compare",
                "item_key": f"g3_frac:{n1}/{d1}_{n2}/{d2}",
                "prompt": f"{n1}/{d1} ( ? ) {n2}/{d2}",
                "formula_hint": hint,
                "options": [">", "<", "="],
                "answer": sym,
            }
        # arith_bracket
        a = random.randint(12, 45)
        b = random.randint(8, 35)
        c = random.randint(3, 9)
        ans = (a + b) * c
        return {
            "level_code": "G3",
            "mode": "arith_bracket",
            "item_key": f"g3_bracket:({a}+{b})x{c}",
            "prompt": f"({a} + {b}) × {c} = ?",
            "visual_hint": False,
            "formula_hint": f"有小括号先算括号里：{a} + {b} = {a + b}，再乘 {c}",
            "options": _make_numeric_options(ans, 50, 900),
            "answer": ans,
        }

    def _gen_clock_read(self, level_code: str) -> Dict[str, Any]:
        h = random.randint(1, 12)
        if level_code in ("K1", "K2", "K3"):
            m = 0
        elif level_code == "G1":
            m = random.choice([0, 30])
        elif level_code == "G2":
            m = random.choice(list(range(0, 60, 5)))
        else:
            m = random.choice([x for x in range(1, 60) if x % 15 != 0])
        ans = f"{h}:{m:02d}"
        opts = {ans}
        if level_code == "G3":
            candidates = [
                f"{(h % 12) + 1}:{m:02d}",
                f"{12 if h == 1 else h - 1}:{m:02d}",
                f"{h}:{(m + 1) % 60:02d}",
                f"{h}:{(m - 1) % 60:02d}",
                f"{h}:{(60 - m) % 60:02d}",
            ]
            random.shuffle(candidates)
            for c in candidates:
                if len(opts) >= 4:
                    break
                opts.add(c)
        while len(opts) < 4:
            oh = random.randint(1, 12)
            if level_code in ("K1", "K2", "K3"):
                om = 0
            elif level_code == "G1":
                om = random.choice([0, 30])
            elif level_code == "G2":
                om = random.choice(list(range(0, 60, 5)))
            else:
                om = random.randint(1, 59)
            opts.add(f"{oh}:{om:02d}")
        opt_list = list(opts)
        random.shuffle(opt_list)
        return {
            "level_code": level_code,
            "mode": "clock_read",
            "item_key": f"clock:{level_code}:{ans}",
            "prompt": (
                "看清时针和 1 分钟小格刻度，现在是几点几分？"
                if level_code == "G3"
                else "看一看表盘上的时针和分针，现在是几点？"
            ),
            "clock": {"hour": h, "minute": m},
            "options": opt_list,
            "answer": ans,
        }

    def _gen_money_shop(self, level_code: str) -> Dict[str, Any]:
        items = [
            ("✏️", "铅笔", 2),
            ("📏", "尺子", 3),
            ("📓", "笔记本", 5),
            ("🍎", "大苹果", 4),
            ("🧃", "果汁", 6),
            ("🧸", "小熊", 8),
            ("🎒", "小书包", 15),
            ("⚽", "足球", 18),
        ]
        if level_code in ("K1", "K2", "K3"):
            emoji, name, price = random.choice(items[:6])
            b_emoji, b_name, b_price = random.choice([x for x in items[:6] if x[1] != name])
            ans = price + b_price
            return {
                "level_code": level_code,
                "mode": "money_shop",
                "item_key": f"money_sum:{price}+{b_price}",
                "prompt": f"买一个 {price} 元的{name}和一个 {b_price} 元的{b_name}，一共需要几元？",
                "shop": {
                    "item_emoji": f"{emoji}+{b_emoji}",
                    "item_name": f"{name} + {b_name}",
                    "price": ans,
                    "items": [
                        {"emoji": emoji, "name": name, "qty": 1, "price": price},
                        {"emoji": b_emoji, "name": b_name, "qty": 1, "price": b_price},
                    ],
                },
                "options": _make_numeric_options(ans, 2, 20),
                "answer": ans,
            }
        if level_code == "G3":
            g3_items = [
                ("📓", "精装笔记本", 12),
                ("🎨", "水彩笔", 16),
                ("🎒", "双肩书包", 28),
                ("⚽", "足球", 24),
                ("📚", "故事书", 14),
                ("🧸", "毛绒玩具", 19),
            ]
            e1, n1, p1 = random.choice(g3_items)
            e2, n2, p2 = random.choice([x for x in g3_items if x[1] != n1])
            qty = random.choice([2, 3])
            total_cost = qty * p1 + p2
            paid = 100 if total_cost > 45 else 50
            ans = paid - total_cost
            return {
                "level_code": "G3",
                "mode": "money_shop",
                "item_key": f"money_g3:{qty}x{p1}+{p2}:{paid}",
                "prompt": f"买 {qty} 个 {p1} 元的{n1}和 1 个 {p2} 元的{n2}，付 {paid} 元应找回多少元？",
                "formula_hint": f"先算总价：{qty} × {p1} + {p2} = {total_cost} 元，再用 {paid} - {total_cost}",
                "shop": {
                    "item_emoji": f"{e1}+{e2}",
                    "item_name": f"{qty}个{n1}(¥{p1}/个) + 1个{n2}(¥{p2})",
                    "paid": paid,
                    "items": [
                        {"emoji": e1, "name": n1, "qty": qty, "price": p1},
                        {"emoji": e2, "name": n2, "qty": 1, "price": p2},
                    ],
                },
                "options": _make_numeric_options(ans, 1, paid - 5),
                "answer": ans,
            }
        emoji, name, price = random.choice(items[2:])
        paid = 10 if price < 10 else 20
        ans = paid - price
        return {
            "level_code": level_code,
            "mode": "money_shop",
            "item_key": f"money_chg:{paid}-{price}",
            "prompt": f"买{name}花了 {price} 元，付给售货员 {paid} 元，应找回多少元？",
            "shop": {
                "item_emoji": emoji,
                "item_name": name,
                "price": price,
                "paid": paid,
                "items": [{"emoji": emoji, "name": name, "qty": 1, "price": price}],
            },
            "options": _make_numeric_options(ans, 1, paid),
            "answer": ans,
        }

    def _gen_number_pattern(self, level_code: str) -> Dict[str, Any]:
        if level_code == "G3":
            kind = random.choice(["second_diff", "mul_add"])
            if kind == "second_diff":
                start = random.randint(1, 5)
                d0 = random.randint(1, 3)
                inc = random.choice([1, 2])
                seq = [start]
                for i in range(4):
                    seq.append(seq[-1] + d0 + i * inc)
                hint = f"相邻两数的差依次增加 {inc}（+{d0}, +{d0 + inc}, +{d0 + 2 * inc}...）"
                key = f"seq_g3_d2:{start}:{d0}:{inc}"
            else:
                start = random.randint(1, 4)
                add_c = random.choice([1, 2, 3])
                seq = [start]
                for _ in range(4):
                    seq.append(seq[-1] * 2 + add_c)
                hint = f"前一个数 × 2 + {add_c} 得到后一个数"
                key = f"seq_g3_ma:{start}:{add_c}"
            miss_idx = random.choice([3, 4])
            ans = seq[miss_idx]
            display_seq: List[Optional[int]] = [None if i == miss_idx else v for i, v in enumerate(seq)]
            return {
                "level_code": "G3",
                "mode": "number_pattern",
                "item_key": f"{key}:{miss_idx}",
                "prompt": "观察进阶数列规律，问号处应该填几？",
                "sequence": display_seq,
                "formula_hint": hint,
                "options": _make_numeric_options(ans, max(1, ans - 15), ans + 18),
                "answer": ans,
            }
        if level_code in ("K1", "K2", "K3"):
            step = random.choice([1, 2])
            start = random.randint(1, 5)
        elif level_code == "G1":
            step = random.choice([2, 3, 5, 10])
            start = random.randint(1, 10) if step < 10 else random.choice([10, 20, 30])
        else:
            step = random.choice([3, 4, 5, 6, 8])
            start = random.randint(2, 15)
        seq = [start + step * i for i in range(5)]
        miss_idx = random.choice([2, 3, 4])
        ans = seq[miss_idx]
        display_seq = [None if i == miss_idx else v for i, v in enumerate(seq)]
        return {
            "level_code": level_code,
            "mode": "number_pattern",
            "item_key": f"seq:{start}+{step}:{miss_idx}",
            "prompt": "观察数字排列规律，问号处应该填几？",
            "sequence": display_seq,
            "formula_hint": f"每次增加 {step}",
            "options": _make_numeric_options(ans, max(1, ans - 10), ans + 12),
            "answer": ans,
        }

    def _gen_rect_measure(self, level_code: str) -> Dict[str, Any]:
        is_square = random.random() < 0.35
        ask_area = random.random() < 0.5
        if is_square:
            side = random.randint(4, 15)
            ans = side * side if ask_area else side * 4
            prompt = (
                f"正方形边长是 {side} 厘米，它的面积是多少平方厘米？"
                if ask_area
                else f"正方形边长是 {side} 厘米，它的周长是多少厘米？"
            )
            hint = f"正方形面积 = 边长 × 边长 = {side} × {side}" if ask_area else f"正方形周长 = 边长 × 4 = {side} × 4"
            key = f"rect_sq:{side}:{'a' if ask_area else 'p'}"
        else:
            w = random.randint(6, 18)
            h = random.randint(3, w - 1)
            ans = w * h if ask_area else (w + h) * 2
            prompt = (
                f"长方形长 {w} 厘米、宽 {h} 厘米，它的面积是多少平方厘米？"
                if ask_area
                else f"长方形长 {w} 厘米、宽 {h} 厘米，它的周长是多少厘米？"
            )
            hint = f"长方形面积 = 长 × 宽 = {w} × {h}" if ask_area else f"长方形周长 = (长 + 宽) × 2 = ({w} + {h}) × 2"
            key = f"rect_rec:{w}x{h}:{'a' if ask_area else 'p'}"
        return {
            "level_code": level_code,
            "mode": "rect_measure",
            "item_key": key,
            "prompt": prompt,
            "formula_hint": hint,
            "options": _make_numeric_options(ans, max(4, ans - 20), ans + 25),
            "answer": ans,
        }

    def _gen_decimal_1d(self, level_code: str) -> Dict[str, Any]:
        is_add = random.random() < 0.55
        if is_add:
            a10 = random.randint(12, 85)
            b10 = random.randint(11, 95)
            ans10 = a10 + b10
            op = "+"
            hint = f"小数点对齐：{a10 / 10:.1f} + {b10 / 10:.1f}，先算十分位再算整数部分"
        else:
            a10 = random.randint(35, 98)
            b10 = random.randint(11, a10 - 5)
            ans10 = a10 - b10
            op = "-"
            hint = f"小数点对齐：{a10 / 10:.1f} - {b10 / 10:.1f}，不够减向前一位借 1 当 10"
        ans_str = f"{ans10 / 10:.1f}"
        opts = {ans_str}
        for delta in (-10, 10, -1, 1, -2, 2, -20, 20):
            if len(opts) >= 4:
                break
            cand = ans10 + delta
            if cand > 0:
                opts.add(f"{cand / 10:.1f}")
        opt_list = list(opts)
        random.shuffle(opt_list)
        return {
            "level_code": level_code,
            "mode": "decimal_1d",
            "item_key": f"dec1d:{a10}{op}{b10}",
            "prompt": f"{a10 / 10:.1f} {op} {b10 / 10:.1f} = ?",
            "formula_hint": hint,
            "options": opt_list,
            "answer": ans_str,
        }

    def _gen_unit_time(self, level_code: str) -> Dict[str, Any]:
        kind = random.choice(["elapsed", "km_m", "ton_kg", "min_sec"])
        if kind == "elapsed":
            sh = random.randint(7, 11)
            sm = random.choice([10, 15, 20, 25, 30, 35, 40, 45, 50])
            dur = random.choice([25, 35, 40, 45, 50, 55, 65, 75])
            total_m = sh * 60 + sm + dur
            eh, em = divmod(total_m, 60)
            prompt = f"小明从 {sh}:{sm:02d} 开始阅读，到 {eh}:{em:02d} 结束，一共读了多少分钟？"
            hint = f"1 小时 = 60 分钟，先算到整点 {sh + 1}:00 经过的分钟数，再加上后面的分钟数"
            ans = dur
            key = f"ut_el:{sh}:{sm}+{dur}"
        elif kind == "km_m":
            km = random.randint(2, 8)
            m = random.choice([200, 350, 500, 650, 800])
            ans = km * 1000 + m
            prompt = f"{km} 千米 {m} 米 = ( ? ) 米"
            hint = f"1 千米 = 1000 米，所以 {km} 千米 = {km * 1000} 米"
            key = f"ut_km:{km}_{m}"
        elif kind == "ton_kg":
            ton = random.randint(2, 7)
            kg = random.choice([150, 300, 450, 600, 750])
            ans = ton * 1000 + kg
            prompt = f"{ton} 吨 {kg} 千克 = ( ? ) 千克"
            hint = f"1 吨 = 1000 千克，所以 {ton} 吨 = {ton * 1000} 千克"
            key = f"ut_ton:{ton}_{kg}"
        else:
            mins = random.randint(2, 6)
            secs = random.choice([10, 15, 20, 30, 45])
            ans = mins * 60 + secs
            prompt = f"{mins} 分 {secs} 秒 = ( ? ) 秒"
            hint = f"1 分 = 60 秒，所以 {mins} 分 = {mins * 60} 秒"
            key = f"ut_ms:{mins}_{secs}"
        return {
            "level_code": level_code,
            "mode": "unit_time",
            "item_key": key,
            "prompt": prompt,
            "formula_hint": hint,
            "options": _make_numeric_options(ans, max(10, ans - 120), ans + 150),
            "answer": ans,
        }

    def _gen_shape_find(self, level_code: str) -> Dict[str, Any]:
        if level_code in ("K1", "K2"):
            shapes = [
                ("circle", "圆形", "#ef4444"),
                ("square", "正方形", "#3b82f6"),
                ("triangle", "三角形", "#f59e0b"),
                ("rect", "长方形", "#10b981"),
            ]
            target_kind, target_label, _ = random.choice(shapes)
            others = [s for s in shapes if s[0] != target_kind]
            target_count = random.randint(3, 4)
            items = []
            for i in range(9):
                if i < target_count:
                    color = random.choice(["#ef4444", "#3b82f6", "#f59e0b", "#10b981", "#8b5cf6"])
                    items.append({"kind": target_kind, "label": target_label, "color": color, "is_target": True})
                else:
                    okind, olabel, ocolor = random.choice(others)
                    items.append({"kind": okind, "label": olabel, "color": ocolor, "is_target": False})
            random.shuffle(items)
            for idx, it in enumerate(items):
                it["id"] = idx
            return {
                "level_code": level_code,
                "mode": "shape_find",
                "item_key": f"shape_find:{level_code}:{target_kind}:{target_count}",
                "prompt": f"请在图上点击圈出所有的【{target_label}】（共 {target_count} 个）！",
                "shape_board": {"target_label": target_label, "target_count": target_count, "items": items},
                "answer": "found_all",
            }

        # K3-G2: Either advanced shapes or odd/even numbers
        if random.choice([True, False]):
            shapes = [
                ("star", "五角星", "#f59e0b"),
                ("diamond", "菱形", "#8b5cf6"),
                ("triangle", "三角形", "#10b981"),
                ("circle", "圆形", "#3b82f6"),
            ]
            target_kind, target_label, _ = random.choice(shapes)
            others = [s for s in shapes if s[0] != target_kind]
            target_count = random.randint(3, 4)
            items = []
            for i in range(9):
                if i < target_count:
                    color = random.choice(["#ef4444", "#3b82f6", "#f59e0b", "#10b981", "#8b5cf6"])
                    items.append({"kind": target_kind, "label": target_label, "color": color, "is_target": True})
                else:
                    okind, olabel, ocolor = random.choice(others)
                    items.append({"kind": okind, "label": olabel, "color": ocolor, "is_target": False})
            random.shuffle(items)
            for idx, it in enumerate(items):
                it["id"] = idx
            return {
                "level_code": level_code,
                "mode": "shape_find",
                "item_key": f"shape_find:{level_code}:{target_kind}:{target_count}",
                "prompt": f"请在图上点击圈出所有的【{target_label}】（共 {target_count} 个）！",
                "shape_board": {"target_label": target_label, "target_count": target_count, "items": items},
                "answer": "found_all",
            }

        want_even = random.choice([True, False])
        target_label = "双数（偶数）" if want_even else "单数（奇数）"
        evens = random.sample([2, 4, 6, 8, 10, 12, 14, 16, 18, 20], 6)
        odds = random.sample([1, 3, 5, 7, 9, 11, 13, 15, 17, 19], 6)
        target_count = 4
        nums = (evens[:4] + odds[:5]) if want_even else (odds[:4] + evens[:5])
        items = []
        for n in nums:
            is_t = (n % 2 == 0) if want_even else (n % 2 == 1)
            items.append({"kind": "number", "label": str(n), "color": "#0ea5e9", "is_target": is_t})
        random.shuffle(items)
        for idx, it in enumerate(items):
            it["id"] = idx
        return {
            "level_code": level_code,
            "mode": "shape_find",
            "item_key": f"num_find:{level_code}:{want_even}:{','.join(str(x['label']) for x in items[:3])}",
            "prompt": f"请在图上点击圈出所有的【{target_label}】（共 {target_count} 个）！",
            "shape_board": {"target_label": target_label, "target_count": target_count, "items": items},
            "answer": "found_all",
        }

    def _gen_drag_sort(self, level_code: str) -> Dict[str, Any]:
        if level_code in ("K1", "K2"):
            if random.choice([True, False]):
                cat_a, cat_b = "圆形", "方形"
                pool_a = [
                    {"label": "红圆", "shape": "circle", "color": "#ef4444", "category": cat_a},
                    {"label": "蓝圆", "shape": "circle", "color": "#3b82f6", "category": cat_a},
                    {"label": "黄圆", "shape": "circle", "color": "#f59e0b", "category": cat_a},
                ]
                pool_b = [
                    {"label": "绿方", "shape": "square", "color": "#10b981", "category": cat_b},
                    {"label": "紫方", "shape": "square", "color": "#8b5cf6", "category": cat_b},
                    {"label": "蓝方", "shape": "square", "color": "#0ea5e9", "category": cat_b},
                ]
            else:
                cat_a, cat_b = "水果", "文具"
                pool_a = [
                    {"label": "苹果", "emoji": "🍎", "category": cat_a},
                    {"label": "香蕉", "emoji": "🍌", "category": cat_a},
                    {"label": "草莓", "emoji": "🍓", "category": cat_a},
                ]
                pool_b = [
                    {"label": "铅笔", "emoji": "✏️", "category": cat_b},
                    {"label": "书本", "emoji": "📖", "category": cat_b},
                    {"label": "尺子", "emoji": "📏", "category": cat_b},
                ]
            items = pool_a + pool_b
        else:
            if random.choice([True, False]):
                cat_a, cat_b = "单数（奇数）", "双数（偶数）"
                odds = random.sample([1, 3, 5, 7, 9, 11, 13, 15, 17, 19], 3)
                evens = random.sample([2, 4, 6, 8, 10, 12, 14, 16, 18, 20], 3)
                items = [{"label": str(n), "emoji": "", "category": cat_a} for n in odds] + [
                    {"label": str(n), "emoji": "", "category": cat_b} for n in evens
                ]
            else:
                cat_a, cat_b = "小于 10", "大于等于 10"
                smalls = random.sample(range(1, 10), 3)
                larges = random.sample(range(10, 30), 3)
                items = [{"label": str(n), "emoji": "", "category": cat_a} for n in smalls] + [
                    {"label": str(n), "emoji": "", "category": cat_b} for n in larges
                ]
        random.shuffle(items)
        for idx, it in enumerate(items):
            it["id"] = idx
        return {
            "level_code": level_code,
            "mode": "drag_sort",
            "item_key": f"drag_sort:{level_code}:{cat_a}:{cat_b}:{','.join(x['label'] for x in items[:3])}",
            "prompt": f"把卡片拖进对应的篮子：【{cat_a}】还是【{cat_b}】？",
            "sort_board": {"cat_a": cat_a, "cat_b": cat_b, "items": items},
            "answer": "sorted_all",
        }

    def _gen_make_ten(self, level_code: str) -> Dict[str, Any]:
        a = random.choice([9, 8, 7, 6])
        need = 10 - a
        b = random.randint(need + 1, 9)
        part2 = b - need
        total = a + b
        hint = f"凑十法：把 {b} 分成 {need} 和 {part2}，先算 {a}+{need}=10，再算 10+{part2}={total}"
        ask_split = random.choice([True, False])
        if ask_split:
            return {
                "level_code": level_code,
                "mode": "make_ten",
                "item_key": f"make_ten_split:{a}+{b}",
                "prompt": f"用【凑十法】算 {a} + {b}：先把 {b} 分成 {need} 和 ( ? )？",
                "split_hint": {"method": "凑十法", "a": a, "b": b, "op": "+", "part1": need, "part2": part2, "result": total, "ask": "part2"},
                "formula_hint": hint,
                "options": _make_numeric_options(part2, 1, 9),
                "answer": part2,
            }
        return {
            "level_code": level_code,
            "mode": "make_ten",
            "item_key": f"make_ten_sum:{a}+{b}",
            "prompt": f"用【凑十法】计算：{a} + {b} = ?",
            "split_hint": {"method": "凑十法", "a": a, "b": b, "op": "+", "part1": need, "part2": part2, "result": total, "ask": "result"},
            "formula_hint": hint,
            "options": _make_numeric_options(total, 11, 18),
            "answer": total,
        }

    def _gen_break_ten(self, level_code: str) -> Dict[str, Any]:
        a = random.randint(11, 18)
        ones = a - 10
        b = random.randint(ones + 1, 9)
        diff = a - b
        use_break = random.choice([True, False])
        if use_break:
            # 破十法: 把 a 分成 10 和 ones，先算 10 - b，再加上 ones
            step1 = 10 - b
            hint = f"破十法：把 {a} 分成 10 和 {ones}，先算 10-{b}={step1}，再算 {step1}+{ones}={diff}"
            return {
                "level_code": level_code,
                "mode": "break_ten",
                "item_key": f"break_ten:{a}-{b}",
                "prompt": f"用【破十法】计算：{a} - {b} = ?（先算 10 - {b}）",
                "split_hint": {"method": "破十法", "a": a, "b": b, "op": "-", "part1": 10, "part2": ones, "step1": step1, "result": diff},
                "formula_hint": hint,
                "options": _make_numeric_options(diff, 1, 9),
                "answer": diff,
            }
        # 平十法: 把 b 分成 ones 和 rem，先算 a - ones = 10，再算 10 - rem
        rem = b - ones
        hint = f"平十法：把 {b} 分成 {ones} 和 {rem}，先算 {a}-{ones}=10，再算 10-{rem}={diff}"
        return {
            "level_code": level_code,
            "mode": "break_ten",
            "item_key": f"flat_ten:{a}-{b}",
            "prompt": f"用【平十法】计算：{a} - {b} = ?（先把 {b} 分成 {ones} 和 {rem}）",
            "split_hint": {"method": "平十法", "a": a, "b": b, "op": "-", "part1": ones, "part2": rem, "step1": 10, "result": diff},
            "formula_hint": hint,
            "options": _make_numeric_options(diff, 1, 9),
            "answer": diff,
        }

    def generate_questions(
        self, level_code: str, count: int = 10, mode: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        normalized = "K1" if level_code == "K0" else level_code
        if mode == "thinking" or (mode and mode.startswith("thinking_")):
            return generate_thinking_questions(normalized, count, mode)
        if mode in (
            "clock_read",
            "money_shop",
            "number_pattern",
            "shape_find",
            "drag_sort",
            "make_ten",
            "break_ten",
            "rect_measure",
            "decimal_1d",
            "unit_time",
        ):
            special_gen = {
                "clock_read": self._gen_clock_read,
                "money_shop": self._gen_money_shop,
                "number_pattern": self._gen_number_pattern,
                "shape_find": self._gen_shape_find,
                "drag_sort": self._gen_drag_sort,
                "make_ten": self._gen_make_ten,
                "break_ten": self._gen_break_ten,
                "rect_measure": self._gen_rect_measure,
                "decimal_1d": self._gen_decimal_1d,
                "unit_time": self._gen_unit_time,
            }[mode]
            results: List[Dict[str, Any]] = []
            seen_keys = set()
            for _ in range(count):
                picked = special_gen(normalized)
                for _retry in range(20):
                    if picked["item_key"] not in seen_keys:
                        break
                    picked = special_gen(normalized)
                seen_keys.add(picked["item_key"])
                results.append(picked)
            return results
        dispatch = {
            "K1": self._gen_k1,
            "K2": self._gen_k2,
            "K3": self._gen_k3,
            "G1": self._gen_g1,
            "G2": self._gen_g2,
            "G3": self._gen_g3,
        }
        gen = dispatch.get(normalized)
        if not gen:
            raise ValueError(f"Unsupported math level: {level_code}")
        results: List[Dict[str, Any]] = []
        seen_keys = set()
        for _ in range(count):
            picked = gen(mode)
            for _retry in range(20):
                if picked["item_key"] not in seen_keys:
                    break
                picked = gen(mode)
            seen_keys.add(picked["item_key"])
            results.append(picked)
        return results


math_engine = MathSubjectEngine()
subject_registry.register(math_engine)
