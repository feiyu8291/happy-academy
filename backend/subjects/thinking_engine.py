import random
from typing import Any, Dict, List, Optional

THINKING_CHAPTERS: List[Dict[str, str]] = [
    {"code": "thinking_ch01", "ch": "01", "level": "K1", "title": "第1讲 认识圆柱", "desc": "辨认圆柱与非圆柱立体图形", "emoji": "🥫", "engine": "svg_pick"},
    {"code": "thinking_ch02", "ch": "02", "level": "K2", "title": "第2讲 守恒", "desc": "数量、面积与体积守恒认知", "emoji": "🥤", "engine": "svg_compare"},
    {"code": "thinking_ch03", "ch": "03", "level": "K2", "title": "第3讲 注意力训练", "desc": "听觉记数串与抗干扰找目标", "emoji": "🎯", "engine": "grid_maze"},
    {"code": "thinking_ch04", "ch": "04", "level": "K2", "title": "第4讲 故事题运算", "desc": "看图列算式与算式配故事", "emoji": "📖", "engine": "story_ops"},
    {"code": "thinking_ch05", "ch": "05", "level": "K1", "title": "第5讲 多角度分类", "desc": "按颜色、形状与用途找同类", "emoji": "🗂️", "engine": "classify_stat"},
    {"code": "thinking_ch06", "ch": "06", "level": "K3", "title": "第6讲 统计进阶", "desc": "分类计数并看懂统计柱状图", "emoji": "📊", "engine": "classify_stat"},
    {"code": "thinking_ch07", "ch": "07", "level": "K2", "title": "第7讲 迷宫游戏", "desc": "4×4 / 5×5 点选走迷宫，避开死胡同", "emoji": "🌀", "engine": "grid_maze"},
    {"code": "thinking_ch07_adv", "ch": "07+", "level": "K3", "title": "第7讲(进阶) 复杂迷宫", "desc": "6×6 / 7×7 多分支大迷宫挑战", "emoji": "🧭", "engine": "grid_maze"},
    {"code": "thinking_ch08", "ch": "08", "level": "K2", "title": "第8讲 图形拼接", "desc": "观察轮廓选出正确拼接图形", "emoji": "🧩", "engine": "svg_pick"},
    {"code": "thinking_ch09", "ch": "09", "level": "K1", "title": "第9讲 数的比较", "desc": "一一对应与 > < = 符号比较", "emoji": "⚖️", "engine": "svg_compare"},
    {"code": "thinking_ch10", "ch": "10", "level": "K3", "title": "第10讲 轴对称图形", "desc": "沿对称轴折叠能否完全重合", "emoji": "🦋", "engine": "svg_pick"},
    {"code": "thinking_ch11", "ch": "11", "level": "K2", "title": "第11讲 周期推理", "desc": "发现 AB/AAB/ABC 重复规律", "emoji": "🔁", "engine": "sequence_logic"},
    {"code": "thinking_ch12", "ch": "12", "level": "K3", "title": "第12讲 图形等分", "desc": "认识二等分、三等分与四等分", "emoji": "🍕", "engine": "svg_pick"},
    {"code": "thinking_ch13", "ch": "13", "level": "K1", "title": "第13讲 操作中的加法", "desc": "借助实物分合理解加法含义", "emoji": "➕", "engine": "story_ops"},
    {"code": "thinking_ch14", "ch": "14", "level": "K3", "title": "第14讲 方格游戏", "desc": "舒尔特方格与 4×4 简单数独", "emoji": "🔢", "engine": "grid_maze"},
    {"code": "thinking_ch15", "ch": "15", "level": "K2", "title": "第15讲 空间方位", "desc": "分辨上下左右与斜角方位", "emoji": "🧭", "engine": "grid_maze"},
    {"code": "thinking_ch16", "ch": "16", "level": "K1", "title": "第16讲 操作中的减法", "desc": "拿走一部分，理解减法含义", "emoji": "➖", "engine": "story_ops"},
    {"code": "thinking_ch17", "ch": "17", "level": "G1", "title": "第17讲 图形的运动", "desc": "识别平移、旋转与轴对称翻折", "emoji": "🔄", "engine": "svg_pick"},
    {"code": "thinking_ch18", "ch": "18", "level": "K3", "title": "第18讲 测量游戏", "desc": "自然测量、尺子读数与步长关系", "emoji": "📏", "engine": "svg_compare"},
    {"code": "thinking_ch19", "ch": "19", "level": "G1", "title": "第19讲 类比推理", "desc": "图形与数字规律的类比推断", "emoji": "💡", "engine": "sequence_logic"},
    {"code": "thinking_ch20", "ch": "20", "level": "G1", "title": "第20讲 柱体探秘", "desc": "认识棱柱圆柱切面、棱数与特征", "emoji": "📦", "engine": "svg_pick"},
]

CHAPTER_META = {c["code"]: c for c in THINKING_CHAPTERS}

SHAPE_COLORS = ["#38bdf8", "#34d399", "#a78bfa", "#fbbf24", "#fb7185"]


def _q(
    level_code: str,
    mode: str,
    key: str,
    prompt: str,
    kind: str,
    data: Dict[str, Any],
    options: Optional[List[Any]],
    answer: Any,
    hint: Optional[str] = None,
) -> Dict[str, Any]:
    res: Dict[str, Any] = {
        "level_code": level_code,
        "mode": mode,
        "item_key": f"{mode}:{key}",
        "prompt": prompt,
        "thinking_kind": kind,
        "thinking_data": data,
        "answer": answer,
    }
    if options is not None:
        res["options"] = options
    if hint:
        res["formula_hint"] = hint
    return res


def _gen_ch01() -> Dict[str, Any]:
    cyl_variants = ["cylinder", "cylinder_wide", "cylinder_thin", "cylinder_short", "cylinder_tilt"]
    non_cyls = ["cube", "cone", "frustum", "pyramid"]
    roll = random.random()
    if roll < 0.4:
        cyl = random.choice(cyl_variants)
        others = random.sample(non_cyls, 3)
        items = [{"id": cyl, "shape": cyl, "color": random.choice(SHAPE_COLORS)}] + [
            {"id": o, "shape": o, "color": random.choice(SHAPE_COLORS)} for o in others
        ]
        random.shuffle(items)
        return _q(
            "K1", "thinking_ch01", f"cyl_{cyl}_{'_'.join(others)}",
            "下面哪个立体图形是【圆柱】？请点一点！",
            "svg_pick", {"cards": items}, None, cyl,
            "圆柱头是圆、脚是圆，身体上下一样粗"
        )
    if roll < 0.8:
        target = random.choice(non_cyls)
        cyls = random.sample(cyl_variants, 3)
        items = [{"id": target, "shape": target, "color": random.choice(SHAPE_COLORS)}] + [
            {"id": f"{c}_{i}", "shape": c, "color": random.choice(SHAPE_COLORS)} for i, c in enumerate(cyls)
        ]
        random.shuffle(items)
        return _q(
            "K1", "thinking_ch01", f"notcyl_{target}_{'_'.join(cyls)}",
            "下面哪个立体图形【不是】圆柱？请找出来！",
            "svg_pick", {"cards": items}, None, target,
            "圆柱上下一样粗，不会一头尖或有棱角"
        )
    # 生活中的圆柱实物辨认
    cyl_objs = [("🥫", "易拉罐"), ("🔋", "电池"), ("🧻", "卷纸"), ("🥤", "直筒水杯"), ("🥁", "小圆鼓")]
    non_objs = [("🧊", "魔方"), ("⚽", "足球"), ("🍦", "甜筒"), ("📦", "纸箱"), ("🎲", "骰子")]
    if random.choice([True, False]):
        ans_em, ans_nm = random.choice(cyl_objs)
        wrongs = random.sample(non_objs, 3)
        items = [{"id": ans_nm, "emoji": ans_em, "label": ans_nm}] + [
            {"id": nm, "emoji": em, "label": nm} for em, nm in wrongs
        ]
        random.shuffle(items)
        return _q(
            "K1", "thinking_ch01", f"life_cyl_{ans_nm}_{wrongs[0][1]}",
            "生活中的图形：下面哪个物品的形状最像【圆柱】？",
            "classify_pick", {"items": items}, None, ans_nm,
            "找一找上下一样粗、两头圆圆的物品"
        )
    ans_em, ans_nm = random.choice(non_objs)
    cyls = random.sample(cyl_objs, 3)
    items = [{"id": ans_nm, "emoji": ans_em, "label": ans_nm}] + [
        {"id": nm, "emoji": em, "label": nm} for em, nm in cyls
    ]
    random.shuffle(items)
    return _q(
        "K1", "thinking_ch01", f"life_notcyl_{ans_nm}_{cyls[0][1]}",
        "生活中的图形：下面哪个物品【不是】圆柱形？",
        "classify_pick", {"items": items}, None, ans_nm,
        f"{ans_nm}不是上下一样粗的圆柱哦"
    )


def _gen_ch02() -> Dict[str, Any]:
    sub = random.choice(["quantity", "area", "volume"])
    if sub == "quantity":
        left_c, right_c = random.choice([
            (3, 3), (4, 4), (5, 5), (6, 6), (7, 7), (8, 8),
            (6, 4), (5, 3), (6, 5), (7, 4), (8, 5),
            (3, 5), (4, 6), (4, 7), (5, 8),
        ])
        ans = "一样多" if left_c == right_c else ("左边多" if left_c > right_c else "右边多")
        emoji = random.choice(["🍎", "🌟", "🐰", "🍓", "🎈"])
        return _q(
            "K2", "thinking_ch02", f"qty_{left_c}_{right_c}_{emoji}",
            "左边摆得紧密，右边摆得松散，比一比哪一边数量多？",
            "svg_compare",
            {"subtype": "quantity", "left_count": left_c, "right_count": right_c, "emoji": emoji},
            ["左边多", "右边多", "一样多"], ans,
            f"数一数：左边有 {left_c} 个，右边有 {right_c} 个"
        )
    if sub == "area":
        left_b, right_b = random.choice([
            (4, 4), (6, 6), (4, 3), (4, 5), (3, 4), (5, 4), (6, 4), (4, 6), (5, 6), (6, 5)
        ])
        ans = "一样大" if left_b == right_b else ("左边大" if left_b > right_b else "右边大")
        return _q(
            "K2", "thinking_ch02", f"area_{left_b}_{right_b}",
            "仔细数一数涂色小方格，两边涂色面积谁更大？",
            "svg_compare",
            {"subtype": "area", "left_blocks": left_b, "right_blocks": right_b},
            ["左边大", "右边大", "一样大"], ans,
            f"切开拼摆不改变小方格总数：左边 {left_b} 格，右边 {right_b} 格"
        )
    if random.choice([True, False]):
        drink = random.choice(["果汁", "牛奶", "草莓汁", "橙汁"])
        return _q(
            "K2", "thinking_ch02", f"volume_pour_{drink}",
            f"把矮胖杯里的{drink}全倒进高瘦杯里，{drink}变多还是变少？",
            "svg_compare",
            {"subtype": "volume", "mode": "pour"},
            ["变多了", "变少了", "一样多"], "一样多",
            f"杯子胖瘦变了，但{drink}总量没有增减"
        )
    l_lvl, r_lvl = random.choice([(85, 35), (80, 45), (30, 75), (45, 85), (50, 50), (70, 70)])
    ans = "一样多" if l_lvl == r_lvl else ("左边多" if l_lvl > r_lvl else "右边多")
    return _q(
        "K2", "thinking_ch02", f"volume_same_{l_lvl}_{r_lvl}",
        "这两个一模一样的杯子里，哪一杯果汁更多？",
        "svg_compare",
        {"subtype": "volume", "mode": "same_cups", "left_pct": l_lvl, "right_pct": r_lvl},
        ["左边多", "右边多", "一样多"], ans,
        "杯子粗细一样时，液面越高果汁越多"
    )


def _gen_ch03() -> Dict[str, Any]:
    sub = random.choice(["find_target", "audio_forward", "audio_backward"])
    if sub == "find_target":
        length = random.choice([4, 5])
        base = [str(random.randint(1, 9)) for _ in range(length)]
        target = "".join(base)
        opts = {target}
        while len(opts) < 4:
            cand = list(base)
            i = random.randint(0, length - 1)
            cand[i] = str((int(cand[i]) + random.choice([1, 2, 3])) % 9 + 1)
            opts.add("".join(cand))
        opt_list = list(opts)
        random.shuffle(opt_list)
        return _q(
            "K2", "thinking_ch03", f"find_{target}",
            f"抗干扰挑战：请在下面找出和【 {target} 】完全一样的数字串！",
            "attention_pick", {"subtype": "find_target", "target": target},
            opt_list, target, "一个数字一个数字仔细核对"
        )
    digit_len = random.choice([3, 4])
    digits = random.sample(list("123456789"), digit_len)
    spoken = "，".join(digits)
    is_back = sub == "audio_backward"
    ans = "".join(reversed(digits)) if is_back else "".join(digits)
    opts = {ans}
    while len(opts) < 4:
        cand = list(digits)
        random.shuffle(cand)
        s = "".join(cand)
        if s != ans:
            opts.add(s)
    opt_list = list(opts)
    random.shuffle(opt_list)
    mode_label = "倒着" if is_back else "按顺序"
    hint = (
        "注意是【倒着】选！先听到的放最后，再点击小喇叭听一遍吧"
        if is_back
        else "再点击小喇叭仔细听一遍，按听到的顺序选出来哦"
    )
    return _q(
        "K2", "thinking_ch03", f"audio_{sub}_{ans}",
        f"听觉注意力：点击小喇叭听数字，然后【{mode_label}】选出数字串！",
        "attention_pick", {"subtype": "audio", "spoken_text": spoken, "reverse": is_back},
        opt_list, ans, hint
    )


def _gen_ch04() -> Dict[str, Any]:
    is_add = random.choice([True, False])
    a = random.randint(2, 7)
    b = random.randint(1, 4)
    add_scenes = [
        ("🐰", "草地上原有 {a} 只小兔子，又跑来 {b} 只，现在一共有几只？"),
        ("🐦", "树枝上停了 {a} 只小鸟，又飞来 {b} 只，一共有几只小鸟？"),
        ("🎈", "小明手里有 {a} 个气球，妈妈又买来 {b} 个，现在有几个？"),
        ("🐟", "鱼缸里游着 {a} 条小鱼，又放进 {b} 条，现在有几条？"),
    ]
    sub_scenes = [
        ("🍎", "树上有 {total} 个苹果，摘走了 {b} 个，树上还剩几个？"),
        ("🍪", "盘子里有 {total} 块饼干，吃掉了 {b} 块，还剩几块？"),
        ("🚗", "停车场停着 {total} 辆汽车，开走了 {b} 辆，还剩几辆？"),
        ("🍓", "篮子里有 {total} 颗草莓，送给朋友 {b} 颗，还剩几颗？"),
    ]
    if is_add:
        em, tpl = random.choice(add_scenes)
        ans_eq = f"{a} + {b} = {a + b}"
        story = tpl.format(a=a, b=b)
        opts = [ans_eq, f"{a} - {b} = {max(0, a - b)}", f"{a + 1} + {b} = {a + b + 1}", f"{a} + {b + 1} = {a + b + 1}"]
    else:
        em, tpl = random.choice(sub_scenes)
        total = a + b
        ans_eq = f"{total} - {b} = {a}"
        story = tpl.format(total=total, b=b)
        opts = [ans_eq, f"{total} + {b} = {total + b}", f"{total} - {a} = {b}", f"{total - 1} - {b} = {max(0, a - 1)}"]
    opts = list(dict.fromkeys(opts))
    while len(opts) < 4:
        opts.append(f"{a + 2} + {b} = {a + b + 2}")
    random.shuffle(opts)
    return _q(
        "K2", "thinking_ch04", f"story_{em}_{a}_{b}_{is_add}",
        story,
        "story_ops",
        {"subtype": "story_eq", "emoji": em, "a": a if is_add else a + b, "b": b, "op": "+" if is_add else "-"},
        opts, ans_eq, "合起来用加法，拿走或飞走用减法"
    )


def _gen_ch05() -> Dict[str, Any]:
    categories = [
        ("水果", [("🍎", "苹果"), ("🍌", "香蕉"), ("🍇", "葡萄"), ("🍉", "西瓜"), ("🍓", "草莓"), ("🍑", "桃子")]),
        ("小动物", [("🐱", "小猫"), ("🐰", "小兔"), ("🐻", "小熊"), ("🐶", "小狗"), ("🐸", "青蛙"), ("🐼", "熊猫")]),
        ("交通工具", [("🚗", "汽车"), ("🚌", "公交"), ("✈️", "飞机"), ("🚂", "火车"), ("🚢", "轮船"), ("🚲", "自行车")]),
        ("文具", [("✏️", "铅笔"), ("📚", "书本"), ("📏", "尺子"), ("✂️", "剪刀"), ("🖍️", "蜡笔"), ("🎒", "书包")]),
        ("蔬菜", [("🥕", "胡萝卜"), ("🌽", "玉米"), ("🍅", "番茄"), ("🥦", "西兰花"), ("🍆", "茄子"), ("🥔", "土豆")]),
        ("服饰", [("👕", "T恤"), ("👖", "裤子"), ("👗", "连衣裙"), ("🧢", "帽子"), ("👟", "鞋子"), ("🧦", "袜子")]),
        ("球类运动", [("⚽", "足球"), ("🏀", "篮球"), ("🎾", "网球"), ("⚾", "棒球"), ("🏐", "排球"), ("🏓", "乒乓球")]),
        ("美食甜点", [("🍰", "蛋糕"), ("🍩", "甜甜圈"), ("🍪", "饼干"), ("🍦", "冰淇淋"), ("🥐", "面包"), ("🍫", "巧克力")]),
    ]
    cat_idx, odd_cat_idx = random.sample(range(len(categories)), 2)
    cat_name, same_pool = categories[cat_idx]
    _, diff_pool = categories[odd_cat_idx]
    chosen_same = random.sample(same_pool, 3)
    odd_emoji, odd_name = random.choice(diff_pool)
    items = [{"id": name, "emoji": em, "label": name} for em, name in chosen_same]
    items.append({"id": odd_name, "emoji": odd_emoji, "label": odd_name})
    random.shuffle(items)
    same_sig = "_".join(nm for _, nm in chosen_same)
    return _q(
        "K1", "thinking_ch05", f"cls_{cat_name}_{odd_name}_{same_sig}",
        "下面哪个物品和其他三个【不是同一类】？请找出来！",
        "classify_pick", {"items": items, "category": cat_name},
        None, odd_name, f"其他三个都是{cat_name}哦"
    )


def _gen_ch06() -> Dict[str, Any]:
    themes = [
        [("🍎", "苹果"), ("🍌", "香蕉"), ("🍇", "葡萄")],
        [("🐱", "小猫"), ("🐶", "小狗"), ("🐰", "小兔")],
        [("✏️", "铅笔"), ("📚", "书本"), ("📏", "尺子")],
        [("🚗", "汽车"), ("🚌", "公交"), ("🚲", "单车")],
    ]
    items_pool = random.choice(themes)
    counts = random.sample([2, 3, 4, 5, 6], 3)
    stats = [{"emoji": em, "label": lb, "count": c} for (em, lb), c in zip(items_pool, counts)]
    ask_type = random.choice(["most", "least", "total"])
    if ask_type == "total":
        total = sum(counts)
        opts = list({total, total + 1, total - 1, total + 2})
        random.shuffle(opts)
        return _q(
            "K3", "thinking_ch06", f"stat_sum_{counts}_{items_pool[0][1]}",
            "看统计柱状图，这三种物品【一共有多少个】？",
            "stat_chart", {"stats": stats},
            opts, total, f"{counts[0]} + {counts[1]} + {counts[2]} = {total}"
        )
    target = max(stats, key=lambda x: x["count"]) if ask_type == "most" else min(stats, key=lambda x: x["count"])
    prompt = f"看统计柱状图，哪种物品数量【{'最多' if ask_type == 'most' else '最少'}】？"
    return _q(
        "K3", "thinking_ch06", f"stat_{ask_type}_{counts}_{items_pool[0][1]}",
        prompt,
        "stat_chart", {"stats": stats},
        [f"{s['emoji']} {s['label']}" for s in stats],
        f"{target['emoji']} {target['label']}",
        f"{target['label']}有 {target['count']} 个"
    )


def _maze_shortest_path(size: int, start: List[int], goal: List[int], wall_set: set) -> int:
    queue = [(start[0], start[1], 0)]
    seen = {(start[0], start[1])}
    while queue:
        r, c, dist = queue.pop(0)
        if [r, c] == goal:
            return dist
        for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            nr, nc = r + dr, c + dc
            if 0 <= nr < size and 0 <= nc < size and (nr, nc) not in wall_set and (nr, nc) not in seen:
                seen.add((nr, nc))
                queue.append((nr, nc, dist + 1))
    return -1


def _carve_maze_walls(size: int, start: List[int], goal: List[int]) -> List[List[int]]:
    """通过随机游走主路 + 分支走廊雕刻出带死胡同且必连通的迷宫墙体。"""
    for _ in range(40):
        path: List[tuple] = [(start[0], start[1])]
        visited = {(start[0], start[1])}
        while path and path[-1] != (goal[0], goal[1]):
            r, c = path[-1]
            nbrs = []
            for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                nr, nc = r + dr, c + dc
                if 0 <= nr < size and 0 <= nc < size and (nr, nc) not in visited:
                    adj_open = sum(
                        1
                        for ar, ac in [(-1, 0), (1, 0), (0, -1), (0, 1)]
                        if (nr + ar, nc + ac) in visited
                    )
                    if adj_open <= 1 or (nr, nc) == (goal[0], goal[1]):
                        nbrs.append((nr, nc))
            if nbrs:
                nxt = random.choice(nbrs)
                visited.add(nxt)
                path.append(nxt)
            else:
                path.pop()

        if not path:
            continue

        open_cells = set(path)
        branch_seeds = random.sample(path, min(len(path), 3 if size <= 5 else 5))
        for sr, sc in branch_seeds:
            cur = (sr, sc)
            for _step in range(random.randint(1, size - 1)):
                nbrs = []
                for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nr, nc = cur[0] + dr, cur[1] + dc
                    if 0 <= nr < size and 0 <= nc < size and (nr, nc) not in open_cells:
                        adj_open = sum(
                            1
                            for ar, ac in [(-1, 0), (1, 0), (0, -1), (0, 1)]
                            if (nr + ar, nc + ac) in open_cells
                        )
                        if adj_open <= 1:
                            nbrs.append((nr, nc))
                if not nbrs:
                    break
                cur = random.choice(nbrs)
                open_cells.add(cur)

        wall_set = {
            (r, c)
            for r in range(size)
            for c in range(size)
            if (r, c) not in open_cells
        }
        dist = _maze_shortest_path(size, start, goal, wall_set)
        if dist >= size + 1 and len(wall_set) >= size:
            return [[r, c] for r, c in sorted(wall_set)]

    fallback_walls = set()
    for r in range(1, size - 1, 2):
        for c in range(1, size - 1):
            if [r, c] != start and [r, c] != goal:
                fallback_walls.add((r, c))
    if _maze_shortest_path(size, start, goal, fallback_walls) > 0:
        return [[r, c] for r, c in sorted(fallback_walls)]
    return []


def _build_maze_question(level_code: str, mode_code: str, sizes: List[int]) -> Dict[str, Any]:
    size = random.choice(sizes)
    corners = [
        ([0, 0], [size - 1, size - 1]),
        ([0, size - 1], [size - 1, 0]),
        ([size - 1, 0], [0, size - 1]),
        ([size - 1, size - 1], [0, 0]),
    ]
    start, goal = random.choice(corners)
    walls = _carve_maze_walls(size, start, goal)

    pairs = [("🐭", "🧀", "小老鼠"), ("🐰", "🥕", "小兔子"), ("🐻", "🍯", "小熊"), ("🐱", "🐟", "小猫咪")]
    s_em, g_em, s_name = random.choice(pairs)
    wall_sig = "".join(f"{r}{c}" for r, c in walls[:8])
    return _q(
        level_code, mode_code, f"maze_{size}_{start[0]}{start[1]}_{wall_sig}_{random.randint(10, 999)}",
        f"{s_name}走迷宫（{size}×{size}）：点击格子或用方向键，帮 {s_em} 找到 {g_em}！",
        "maze_grid",
        {"size": size, "start": start, "goal": goal, "walls": walls, "start_emoji": s_em, "goal_emoji": g_em},
        None, "GOAL",
        "遇到墙🧱要绕开，直线无墙可以直接滑步过去哦"
    )


def _gen_ch07() -> Dict[str, Any]:
    return _build_maze_question("K2", "thinking_ch07", [4, 5])


def _gen_ch07_adv() -> Dict[str, Any]:
    return _build_maze_question("K3", "thinking_ch07_adv", [6, 7])


def _gen_ch08() -> Dict[str, Any]:
    puzzles = [
        {"target": "house_top", "title": "小房子缺了屋顶", "missing": "triangle", "opts": ["triangle", "circle", "semicircle", "star"]},
        {"target": "house_bot", "title": "小房子缺了墙身", "missing": "square", "opts": ["square", "circle", "triangle", "diamond"]},
        {"target": "icecream_top", "title": "甜筒缺了冰淇淋球", "missing": "circle", "opts": ["circle", "square", "rectangle", "diamond"]},
        {"target": "icecream_bot", "title": "甜筒缺了蛋卷筒", "missing": "triangle_down", "opts": ["triangle_down", "square", "circle", "hexagon"]},
        {"target": "tree_bot", "title": "大树缺了树干", "missing": "rect_tall", "opts": ["rect_tall", "circle", "triangle", "hexagon"]},
        {"target": "tree_top", "title": "大树缺了树冠", "missing": "triangle", "opts": ["triangle", "circle", "square", "oval"]},
        {"target": "rocket_top", "title": "火箭缺了尖头", "missing": "triangle", "opts": ["triangle", "semicircle", "square", "trapezoid"]},
        {"target": "rocket_body", "title": "火箭缺了箭身", "missing": "rect_tall", "opts": ["rect_tall", "circle", "triangle", "diamond"]},
        {"target": "sailboat_top", "title": "帆船缺了白帆", "missing": "triangle", "opts": ["triangle", "square", "circle", "oval"]},
        {"target": "sailboat_bot", "title": "帆船缺了船身", "missing": "trapezoid", "opts": ["trapezoid", "circle", "triangle", "star"]},
        {"target": "fish_tail", "title": "小鱼缺了尾巴", "missing": "triangle", "opts": ["triangle", "square", "circle", "hexagon"]},
        {"target": "fish_body", "title": "小鱼缺了胖身体", "missing": "oval", "opts": ["oval", "square", "triangle", "rect_tall"]},
        {"target": "snowman_top", "title": "雪人缺了圆脑袋", "missing": "circle", "opts": ["circle", "square", "triangle", "diamond"]},
        {"target": "snowman_bot", "title": "雪人缺了大肚子", "missing": "circle", "opts": ["circle", "rectangle", "pentagon", "star"]},
        {"target": "mushroom_top", "title": "蘑菇缺了半圆伞盖", "missing": "semicircle", "opts": ["semicircle", "square", "diamond", "rect_tall"]},
        {"target": "mushroom_bot", "title": "蘑菇缺了蘑菇柄", "missing": "rect_tall", "opts": ["rect_tall", "circle", "triangle", "star"]},
        {"target": "robot_head", "title": "机器人缺了方脑袋", "missing": "rectangle", "opts": ["rectangle", "circle", "triangle", "star"]},
        {"target": "robot_body", "title": "机器人缺了身体", "missing": "square", "opts": ["square", "circle", "triangle", "oval"]},
        {"target": "kite_top", "title": "风筝缺了菱形风筝面", "missing": "diamond", "opts": ["diamond", "circle", "rectangle", "trapezoid"]},
        {"target": "candy_mid", "title": "糖果缺了中间的糖块", "missing": "rectangle", "opts": ["rectangle", "triangle", "star", "hexagon"]},
    ]
    p = random.choice(puzzles)
    cards = [{"id": s, "shape": s, "color": random.choice(SHAPE_COLORS)} for s in p["opts"]]
    random.shuffle(cards)
    return _q(
        "K2", "thinking_ch08", f"puz_{p['target']}",
        f"图形拼接：{p['title']}，应该选下面哪一块拼上去？",
        "svg_pick", {"cards": cards, "puzzle_target": p["target"]},
        None, p["missing"], "看清楚虚线缺口的形状再选哦"
    )


def _gen_ch09() -> Dict[str, Any]:
    roll = random.random()
    if roll < 0.30:
        a = random.randint(1, 12)
        b = random.choice([a, max(1, a - random.randint(1, 4)), min(12, a + random.randint(1, 4))])
        ans = "=" if a == b else (">" if a > b else "<")
        return _q(
            "K1", "thinking_ch09", f"cmp_{a}_{b}",
            f"比一比 {a} 和 {b} 的大小，中间应该填哪个符号？",
            "svg_compare", {"subtype": "symbol", "a": a, "b": b},
            [">", "<", "="], ans,
            "大嘴鱼口永远朝向更大的数！"
        )
    if roll < 0.55:
        nums = sorted(random.sample(range(1, 13), 3))
        if random.choice([True, False]):
            a, b, c = nums
            ans = "<,<"
            hint = f"{a} 小于 {b}，{b} 小于 {c}，大嘴都朝右"
        else:
            c, b, a = nums
            ans = ">,>"
            hint = f"{c} 大于 {b}，{b} 大于 {a}，大嘴都朝左"
        return _q(
            "K1", "thinking_ch09", f"tcmp_{a}_{b}_{c}_{ans}",
            "三数连比：从左到右比一比，圆圈里应该填哪组符号？",
            "triple_compare", {"nums": [a, b, c]},
            None, ans, hint
        )
    if roll < 0.80:
        fruits = [("🍉", "西瓜"), ("🍊", "橘子"), ("🍎", "苹果"), ("🍓", "草莓")]
        em, nm = random.choice(fruits)
        left_count = random.randint(3, 7)
        is_less = random.choice([True, False])
        sym = "<" if is_less else ">"
        ans = left_count + 1 if is_less else left_count - 1
        opts = sorted(list({ans, left_count, max(1, ans - 1), ans + 1, ans + 2})[:4])
        prompt = (
            f"右边空盘子里【最少】要放几个{nm}，算式才成立？"
            if is_less
            else f"右边空盘子里【最多】可以放几个{nm}，算式才成立？"
        )
        hint = (
            f"右边要比 {left_count} 多，最少多 1 个，所以是 {ans}"
            if is_less
            else f"右边要少于 {left_count}，最多只少 1 个，所以是 {ans}"
        )
        return _q(
            "K1", "thinking_ch09", f"ext_{nm}_{left_count}_{sym}",
            prompt,
            "inequality_extremum",
            {"emoji": em, "name": nm, "left_count": left_count, "symbol": sym, "ask": "min" if is_less else "max"},
            opts, ans, hint
        )
    # 果树水果比大小
    trees = [("🍎", "苹果树"), ("🍐", "梨树"), ("🍊", "橘子树"), ("🍑", "桃树")]
    t1, t2 = random.sample(trees, 2)
    c1, c2 = random.sample(range(3, 10), 2)
    ans = ">" if c1 > c2 else "<"
    return _q(
        "K1", "thinking_ch09", f"tree_{t1[1]}_{c1}_{t2[1]}_{c2}",
        f"数一数两棵树上的水果，中间应该填哪个符号？",
        "svg_compare",
        {"subtype": "tree_symbol", "left_emoji": t1[0], "left_name": t1[1], "left_count": c1, "right_emoji": t2[0], "right_name": t2[1], "right_count": c2},
        [">", "<"], ans,
        f"左边有 {c1} 个，右边有 {c2} 个，大嘴朝向多的那一棵"
    )


def _gen_ch10() -> Dict[str, Any]:
    sym_shapes = [
        "heart", "butterfly", "isosceles", "square_sym",
        "diamond_sym", "star_sym", "pentagon_sym", "hexagon_sym",
        "arrow_up", "cross_sym", "house_sym", "circle_sym",
    ]
    asym_shapes = [
        "flag_asym", "lightning", "l_shape", "scalene",
        "parallelogram", "hook_asym", "stair_asym", "boot_asym",
    ]
    roll = random.random()
    if roll < 0.35:
        cut_pool = ["heart", "butterfly", "house_sym", "star_sym", "arrow_up", "diamond_sym"]
        ans_id = random.choice(cut_pool)
        wrongs = random.sample([s for s in sym_shapes + asym_shapes if s != ans_id], 3)
        cards = [{"id": ans_id, "shape": ans_id, "color": "#f97316"}] + [
            {"id": w, "shape": w, "color": "#f97316"} for w in wrongs
        ]
        random.shuffle(cards)
        return _q(
            "K3", "thinking_ch10", f"cut_{ans_id}_{wrongs[0]}",
            "折纸剪图形：把正方形纸沿虚线对折、按红色虚线剪下并打开，会变成哪个图形？",
            "paper_cut_unfold", {"cut_shape": ans_id, "cards": cards},
            None, ans_id, "闭口处画的是图形的一半，打开后左右对称拼成完整图形"
        )
    if roll < 0.68:
        ans_id = random.choice(sym_shapes)
        wrongs = random.sample(asym_shapes, 3)
        cards = [{"id": ans_id, "shape": ans_id, "color": "#fb7185"}] + [
            {"id": w, "shape": w, "color": "#38bdf8"} for w in wrongs
        ]
        random.shuffle(cards)
        return _q(
            "K3", "thinking_ch10", f"sym_{ans_id}_{wrongs[0]}",
            "轴对称图形：下面哪个图形沿虚线对折后两边能【完全重合】？",
            "svg_pick", {"cards": cards, "show_axis": True},
            None, ans_id, "对折后左右形状、方向一模一样才是轴对称"
        )
    ans_id = random.choice(asym_shapes)
    syms = random.sample(sym_shapes, 3)
    cards = [{"id": ans_id, "shape": ans_id, "color": "#fb7185"}] + [
        {"id": s, "shape": s, "color": "#34d399"} for s in syms
    ]
    random.shuffle(cards)
    return _q(
        "K3", "thinking_ch10", f"asym_{ans_id}_{syms[0]}",
        "找不同：下面哪个图形沿虚线对折后【不能】完全重合？",
        "svg_pick", {"cards": cards, "show_axis": True},
        None, ans_id, "左右两边不对称的就不是轴对称图形"
    )


def _gen_ch11() -> Dict[str, Any]:
    if random.choice([True, False]):
        palette = [
            {"id": "red", "label": "红花", "color": "#f43f5e"},
            {"id": "yellow", "label": "黄花", "color": "#f59e0b"},
            {"id": "blue", "label": "蓝花", "color": "#38bdf8"},
            {"id": "purple", "label": "紫花", "color": "#a855f7"},
        ]
        chosen = random.sample(palette, 3)
        pat_type = random.choice(["AB", "AAB", "ABC"])
        if pat_type == "AB":
            unit = [chosen[0], chosen[1]]
            full = unit * 4
        elif pat_type == "AAB":
            unit = [chosen[0], chosen[0], chosen[1]]
            full = unit * 3
        else:
            unit = [chosen[0], chosen[1], chosen[2]]
            full = unit * 3
        missing = sorted(random.sample(range(2, len(full) - 1), 2))
        return _q(
            "K2", "thinking_ch11", f"cfill_{pat_type}_{missing[0]}_{missing[1]}",
            "小花涂色规律：找出排列周期，点击白色小花涂上正确的颜色！",
            "cycle_fill_mid",
            {"sequence": full, "missing": missing, "palette": chosen[: 2 if pat_type != "ABC" else 3]},
            None, "SOLVED", f"按照 {pat_type} 的顺序重复排列哦"
        )
    pool = ["🍎", "🍌", "⭐", "🌙", "🔺", "🔵", "🍓", "🎈"]
    a, b, c = random.sample(pool, 3)
    pat_type = random.choice(["AB", "AAB", "ABB", "ABC"])
    if pat_type == "AB":
        seq = [a, b, a, b, a, "?"]
        ans = b
    elif pat_type == "AAB":
        seq = [a, a, b, a, a, "?"]
        ans = b
    elif pat_type == "ABB":
        seq = [a, b, b, a, b, "?"]
        ans = b
    else:
        seq = [a, b, c, a, b, "?"]
        ans = c
    opts = list({ans, a, b, c})
    while len(opts) < 4:
        cand = random.choice(pool)
        if cand not in opts:
            opts.append(cand)
    random.shuffle(opts)
    return _q(
        "K2", "thinking_ch11", f"per_{pat_type}_{a}_{b}_{c}",
        "周期推理：找一找排列规律，问号处应该填什么？",
        "sequence_logic", {"subtype": "period", "sequence": seq},
        opts, ans, f"按照 {pat_type} 的规律重复出现"
    )


def _gen_ch12() -> Dict[str, Any]:
    eq_halves = ["eq_half", "eq_half_rect", "eq_half_tri", "eq_half_diag"]
    eq_thirds = ["eq_third_circle", "eq_third_rect"]
    eq_quarters = ["eq_quarter", "eq_quarter_circle", "eq_quarter_strip", "eq_cube_cross", "eq_cube_parallel"]
    uneq_halves = ["uneq_half_1", "uneq_half_2", "uneq_half_3"]
    uneq_others = ["uneq_third_1", "uneq_q_1", "uneq_q_2", "uneq_q_3", "uneq_cube_1"]

    q_type = random.choice(["find_half", "find_third", "find_quarter", "find_unequal"])
    if q_type == "find_half":
        ans = random.choice(eq_halves)
        wrongs = random.sample(uneq_halves + uneq_others, 3)
        cards = [{"id": ans, "shape": ans, "color": "#34d399"}] + [
            {"id": w, "shape": w, "color": random.choice(SHAPE_COLORS)} for w in wrongs
        ]
        random.shuffle(cards)
        return _q("K3", "thinking_ch12", f"half_{ans}_{wrongs[0]}", "图形等分：下面哪个图形被【平均分】成了 2 份（二等分）？", "svg_pick", {"cards": cards}, None, ans, "两份的大小、形状必须完全一样")
    if q_type == "find_third":
        ans = random.choice(eq_thirds)
        wrongs = ["uneq_third_1"] + random.sample(uneq_halves + uneq_others[:2], 2)
        cards = [{"id": ans, "shape": ans, "color": "#38bdf8"}] + [
            {"id": w, "shape": w, "color": random.choice(SHAPE_COLORS)} for w in wrongs
        ]
        random.shuffle(cards)
        return _q("K3", "thinking_ch12", f"third_{ans}_{wrongs[0]}", "图形等分：下面哪个图形被【平均分】成了 3 份（三等分）？", "svg_pick", {"cards": cards}, None, ans, "三份的大小、形状必须完全相同")
    if q_type == "find_quarter":
        ans = random.choice(eq_quarters)
        wrongs = random.sample(uneq_others, 3)
        cards = [{"id": ans, "shape": ans, "color": "#a78bfa"}] + [
            {"id": w, "shape": w, "color": random.choice(SHAPE_COLORS)} for w in wrongs
        ]
        random.shuffle(cards)
        return _q("K3", "thinking_ch12", f"quarter_{ans}_{wrongs[0]}", "图形等分：下面哪个图形被【平均分】成了 4 份（四等分）？", "svg_pick", {"cards": cards}, None, ans, "四份的大小、形状必须完全相同")

    # find_unequal
    ans = random.choice(uneq_halves + uneq_others)
    eqs = random.sample(eq_halves + eq_thirds + eq_quarters, 3)
    cards = [{"id": ans, "shape": ans, "color": "#fb7185"}] + [
        {"id": e, "shape": e, "color": random.choice(SHAPE_COLORS)} for e in eqs
    ]
    random.shuffle(cards)
    return _q("K3", "thinking_ch12", f"uneq_{ans}_{eqs[0]}", "图形等分：下面哪个图形【没有】被平均分？", "svg_pick", {"cards": cards}, None, ans, "有一份大、有一份小，就不是平均分")


def _gen_ch13() -> Dict[str, Any]:
    a = random.randint(1, 8)
    b = random.randint(1, 8)
    ans = a + b
    opts = list({ans, max(1, ans - 1), ans + 1, ans + 2})
    random.shuffle(opts)
    return _q(
        "K1", "thinking_ch13", f"opadd_{a}_{b}",
        f"盘子里先放了 {a} 个红苹果，又放进 {b} 个青苹果，合起来一共几个？",
        "story_ops", {"subtype": "op_add", "a": a, "b": b},
        opts, ans, f"把两部分合起来：{a} + {b} = {ans}"
    )


def _gen_ch14() -> Dict[str, Any]:
    roll = random.random()
    if roll < 0.25:
        # 图形密码代换方格（1.jpg / 10.jpg右）
        shapes = [
            {"id": "tri", "emoji": "🔺", "name": "红三角"},
            {"id": "sq", "emoji": "🟦", "name": "蓝方块"},
            {"id": "cir", "emoji": "🟡", "name": "黄圆片"},
        ]
        vals = random.sample([1, 2, 3, 4], 3)
        use_rel = random.choice([True, False])
        legend = [
            {"id": shapes[0]["id"], "emoji": shapes[0]["emoji"], "value": vals[0], "text": f"{shapes[0]['emoji']} = {vals[0]}"},
            {"id": shapes[1]["id"], "emoji": shapes[1]["emoji"], "value": vals[1], "text": f"{shapes[1]['emoji']} = {vals[1]}"},
            {
                "id": shapes[2]["id"],
                "emoji": shapes[2]["emoji"],
                "value": vals[0] + 1 if use_rel else vals[2],
                "text": f"{shapes[2]['emoji']} 比 {shapes[0]['emoji']} 多 1" if use_rel else f"{shapes[2]['emoji']} = {vals[2]}",
            },
        ]
        coords = random.sample([(r, c) for r in range(3) for c in range(3)], 3)
        template = [[None for _ in range(3)] for _ in range(3)]
        solution = [[0 for _ in range(3)] for _ in range(3)]
        for item, (r, c) in zip(legend, coords):
            template[r][c] = item["emoji"]
            solution[r][c] = item["value"]
        token = random.choice(["🟢", "🍄", "🍬"])
        return _q(
            "K3", "thinking_ch14", f"cipher_{vals[0]}_{coords[0]}",
            f"图形密码方格：看左边图形和数量的关系，在右边对应格子里点出正确数量的 {token}！",
            "grid_cipher",
            {"legend": legend, "template": template, "solution": solution, "token": token},
            None, "SOLVED",
            "先算出每个图形代表几，再找准它在九宫格里的位置"
        )
    if roll < 0.45:
        # 1~9 九宫格缺 2 个数排序填入（2.jpg右）
        nums = list(range(1, 10))
        random.shuffle(nums)
        grid = [nums[0:3], nums[3:6], nums[6:9]]
        h1 = (1, random.randint(0, 2))
        h2 = (2, random.randint(0, 2))
        v1, v2 = grid[h1[0]][h1[1]], grid[h2[0]][h2[1]]
        small_v, large_v = min(v1, v2), max(v1, v2)
        grid[h1[0]][h1[1]] = None
        grid[h2[0]][h2[1]] = None
        solution = [r[:] for r in grid]
        solution[h1[0]][h1[1]] = small_v
        solution[h2[0]][h2[1]] = large_v
        return _q(
            "K3", "thinking_ch14", f"miss9_{small_v}_{large_v}",
            "九宫格找缺数：原本有 1~9 九个数，把缺少的【较小】数放第 2 排，【较大】数放第 3 排！",
            "grid_missing_num",
            {"puzzle": grid, "solution": solution, "candidates": [small_v, large_v]},
            None, "SOLVED",
            f"1~9 中少了 {small_v} 和 {large_v}，小的放上面一排，大的放下面一排"
        )
    if roll < 0.65:
        # 每行每列只有 1 朵小花其余是小草（2.jpg左）
        perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
        p = random.choice(perms)
        solution = [["🌸" if c == p[r] else "🌿" for c in range(3)] for r in range(3)]
        holes = sorted(random.sample([(r, c) for r in range(3) for c in range(3)], 4))
        puzzle = [[None if (r, c) in holes else solution[r][c] for c in range(3)] for r in range(3)]
        return _q(
            "K3", "thinking_ch14", f"flower_{p}_{holes[0]}",
            "小花与小草：每一横排、每一竖排都【只有 1 朵小花】，点击问号格标出 🌸 或 🌿！",
            "grid_row_col_flower",
            {"puzzle": puzzle, "solution": solution},
            None, "SOLVED",
            "哪一行或哪一列已经有 🌸 了，这一排其余空格就只能是 🌿"
        )
    if roll < 0.82:
        grid_size = random.choice([3, 4])
        nums = list(range(1, grid_size * grid_size + 1))
        random.shuffle(nums)
        sig = "".join(str(x) for x in nums[:5])
        return _q(
            "K3", "thinking_ch14", f"schulte_{grid_size}_{sig}",
            f"舒尔特方格（{grid_size}×{grid_size}）：请按【1 → {grid_size * grid_size}】的顺序依次点击数字！",
            "schulte_grid", {"size": grid_size, "numbers": nums}, None, grid_size * grid_size,
            f"眼睛看全局，按 1 到 {grid_size * grid_size} 顺序点哦"
        )
    bases = [
        [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]],
        [[2, 1, 4, 3], [4, 3, 2, 1], [1, 2, 3, 4], [3, 4, 1, 2]],
        [[3, 4, 1, 2], [1, 2, 3, 4], [4, 3, 2, 1], [2, 1, 4, 3]],
        [[4, 3, 2, 1], [2, 1, 4, 3], [3, 4, 1, 2], [1, 2, 3, 4]],
        [[1, 3, 4, 2], [4, 2, 1, 3], [2, 4, 3, 1], [3, 1, 2, 4]],
        [[2, 4, 1, 3], [1, 3, 2, 4], [4, 2, 3, 1], [3, 1, 4, 2]],
    ]
    base_idx = random.randrange(len(bases))
    base = bases[base_idx]
    all_coords = [(r, c) for r in range(4) for c in range(4)]
    holes = sorted(random.sample(all_coords, random.choice([3, 4])))
    puzzle = [[None if (r, c) in holes else base[r][c] for c in range(4)] for r in range(4)]
    return _q(
        "K3", "thinking_ch14", f"sudoku_{base_idx}_{holes}",
        "4×4 简单数独：每行、每列都要有 1、2、3、4 且不重复，点击空格填入数字！",
        "mini_sudoku", {"puzzle": puzzle, "solution": base}, None, "SOLVED",
        "用排除法：看所在行和列还缺哪个数"
    )


def _gen_ch15() -> Dict[str, Any]:
    if random.choice([True, False]):
        c1, c2 = random.sample([(r, c) for r in range(3) for c in range(3)], 2)
        def _desc(r: int, c: int) -> str:
            from_top = random.choice([True, False])
            from_left = random.choice([True, False])
            row_txt = f"从上往下数第 {r + 1} 排" if from_top else f"从下往上数第 {3 - r} 排"
            col_txt = f"从左往右数第 {c + 1} 格" if from_left else f"从右往左数第 {3 - c} 格"
            return f"{row_txt}、{col_txt}"
        clue1 = _desc(*c1)
        clue2 = _desc(*c2)
        return _q(
            "K2", "thinking_ch15", f"coord_{c1}_{c2}",
            "排数坐标找宝藏：看下面两条线索，在 3×3 棋盘上依次点出 ① 号和 ② 号宝藏！",
            "grid_coord_locate",
            {"targets": [{"r": c1[0], "c": c1[1], "clue": clue1}, {"r": c2[0], "c": c2[1], "clue": clue2}]},
            None, "SOLVED",
            "先数清是从上还是从下数第几排，再数从左还是从右数第几格"
        )
    animals = [
        ("🐱", "小猫"), ("🐶", "小狗"), ("🐰", "小兔子"), ("🐻", "小熊"),
        ("🦊", "小狐狸"), ("🐼", "小熊猫"), ("🐸", "小青蛙"), ("🦁", "小狮子"), ("🐨", "小考拉"),
    ]
    center = random.choice(animals)
    pool = [a for a in animals if a != center]
    chosen = random.sample(pool, 8)
    dir_names = ["左上", "上面", "右上", "左边", "右边", "左下", "下面", "右下"]
    neighbors = [(d, em, nm) for d, (em, nm) in zip(dir_names, chosen)]
    target_d, ans_em, ans_nm = random.choice(neighbors)
    wrong_choices = random.sample([x for x in neighbors if x[0] != target_d], 3)
    opts = [f"{ans_em} {ans_nm}"] + [f"{em} {nm}" for _, em, nm in wrong_choices]
    random.shuffle(opts)
    return _q(
        "K2", "thinking_ch15", f"dir_{center[1]}_{target_d}_{ans_nm}",
        f"空间方位：看九宫格，在中心 {center[0]} {center[1]}【{target_d}】的是谁？",
        "spatial_grid", {"center": center, "neighbors": neighbors},
        opts, f"{ans_em} {ans_nm}", f"先找到中间的{center[0]}，再往{target_d}看"
    )


def _gen_ch16() -> Dict[str, Any]:
    total = random.randint(4, 10)
    take = random.randint(1, total - 1)
    ans = total - take
    opts = list({ans, ans + 1, max(0, ans - 1), total})
    while len(opts) < 4:
        opts.append(random.randint(1, 10))
    opts = opts[:4]
    random.shuffle(opts)
    return _q(
        "K1", "thinking_ch16", f"opsub_{total}_{take}",
        f"原来有 {total} 块饼干，划掉拿走 {take} 块，还剩下几块？",
        "story_ops", {"subtype": "op_sub", "total": total, "take": take},
        opts, ans, f"从总数里拿走：{total} - {take} = {ans}"
    )


def _gen_ch17() -> Dict[str, Any]:
    shapes = ["flag_asym", "arrow_up", "l_shape", "lightning", "scalene", "hook_asym", "stair_asym", "boot_asym"]
    shape = random.choice(shapes)
    motion = random.choice(["平移", "旋转", "轴对称"])
    rot_cls = random.choice(["rotate-90", "rotate-180", "-rotate-90"])
    flip_cls = random.choice(["-scale-x-100", "-scale-y-100"])
    trans_cls = random.choice(["translate-x-2", "-translate-y-1"])
    return _q(
        "G1", "thinking_ch17", f"mot_{shape}_{motion}_{rot_cls}_{flip_cls}",
        "观察左边图形变成右边图形的过程，这是哪种图形运动？",
        "svg_motion", {"motion": motion, "shape": shape, "rot_cls": rot_cls, "flip_cls": flip_cls, "trans_cls": trans_cls},
        ["平移", "旋转", "轴对称"], motion,
        "平移方向不变，旋转围绕中心转动，轴对称像照镜子翻折"
    )


def _gen_ch18() -> Dict[str, Any]:
    roll = random.random()
    if roll < 0.55:
        item_label = random.choice(["✏️ 铅笔", "🎀 丝带", "🖌️ 画笔", "🐛 毛毛虫", "🔑 钥匙"])
        unit_emoji = random.choice(["📎", "🟦"])
        unit_name = "回形针" if unit_emoji == "📎" else "小方块"
        units = random.randint(3, 8)
        opts = list({units, units + 1, max(1, units - 1), units + 2})
        random.shuffle(opts)
        return _q(
            "K3", "thinking_ch18", f"len_{item_label}_{unit_emoji}_{units}",
            f"自然测量：一个{unit_name}算 1 格，这根{item_label}大约有几个{unit_name}长？",
            "svg_compare", {"subtype": "measure_len", "units": units, "item_label": item_label, "unit_emoji": unit_emoji},
            opts, units, f"首尾相接，数一数一共有几个{unit_name}"
        )
    if roll < 0.85:
        start_cm = random.randint(1, 3)
        length = random.randint(2, 6)
        end_cm = start_cm + length
        max_cm = max(8, end_cm + 1)
        item_label = random.choice(["✏️ 铅笔", "🖍️ 蜡笔", "🔑 钥匙"])
        opts = list({length, end_cm, length + 1, max(1, length - 1)})
        while len(opts) < 4:
            opts.append(random.randint(1, 9))
        opts = opts[:4]
        random.shuffle(opts)
        return _q(
            "K3", "thinking_ch18", f"ruler_{item_label}_{start_cm}_{end_cm}",
            f"尺子测量：{item_label}从刻度 {start_cm} 到刻度 {end_cm}，它长几格？",
            "svg_compare", {"subtype": "measure_offset", "start_cm": start_cm, "end_cm": end_cm, "max_cm": max_cm, "item_label": item_label},
            opts, length, f"不是从 0 开始时要用终点减起点：{end_cm} - {start_cm} = {length}"
        )
    pairs = [
        ("🐘", "大象步子大", "🐥", "小鸡步子小", "大象步数少", "小鸡步数少"),
        ("🦒", "长颈鹿步子大", "🐜", "小蚂蚁步子小", "长颈鹿步数少", "小蚂蚁步数少"),
        ("🐎", "小马步子大", "🐢", "乌龟步子小", "小马步数少", "乌龟步数少"),
        ("🦘", "袋鼠跳得远", "🐌", "蜗牛爬得短", "袋鼠次数少", "蜗牛次数少"),
    ]
    b_em, b_lb, s_em, s_lb, ans_b, ans_s = random.choice(pairs)
    ask_less = random.choice([True, False])
    ans = ans_b if ask_less else ans_s
    return _q(
        "K3", "thinking_ch18", f"step_{b_em}_{ask_less}",
        f"走同一段路，{b_lb}，{s_lb}，谁走的【步数更{'少' if ask_less else '多'}】？",
        "svg_compare", {"subtype": "step_compare", "big_emoji": b_em, "big_label": b_lb, "small_emoji": s_em, "small_label": s_lb},
        [ans_b, ans_s, "一样多"], ans,
        "路程一样时，步子越大需要的步数越少，步子越小步数越多"
    )


def _gen_ch19() -> Dict[str, Any]:
    if random.choice([True, False]):
        rule_type = random.choice(["mul", "add", "double"])
        if rule_type == "mul":
            step = random.choice([2, 3, 4, 5])
            n = random.randint(2, 6)
            ans = n * step
            pairs = [(1, step), (2, 2 * step), (3, 3 * step)]
            hint = f"右边的数都是左边乘以 {step}"
            prompt = f"数字类比：1 → {step}，2 → {2 * step}，3 → {3 * step}，那么 {n} → ( ? )"
        elif rule_type == "add":
            diff = random.randint(2, 6)
            n = random.randint(4, 9)
            ans = n + diff
            pairs = [(1, 1 + diff), (2, 2 + diff), (3, 3 + diff)]
            hint = f"右边的数都比左边多 {diff}"
            prompt = f"数字类比：1 → {1 + diff}，2 → {2 + diff}，3 → {3 + diff}，那么 {n} → ( ? )"
        else:
            n = random.randint(4, 9)
            ans = n * 2 + 1
            pairs = [(1, 3), (2, 5), (3, 7)]
            hint = "右边的数是左边的 2 倍再加 1"
            prompt = f"数字类比：1 → 3，2 → 5，3 → 7，那么 {n} → ( ? )"
        opts = list({ans, ans + 1, max(1, ans - 1), ans + 2})
        random.shuffle(opts)
        return _q(
            "G1", "thinking_ch19", f"ana_num_{rule_type}_{n}_{ans}",
            prompt,
            "sequence_logic", {"subtype": "analogy_num", "pairs": pairs, "target": n},
            opts, ans, hint
        )

    analogies = [
        ("大红圆 → 小红圆，那么 大蓝正方形 → ( ? )", "小蓝正方形", ["小蓝正方形", "大红正方形", "小蓝圆形", "大蓝圆形"], "颜色和形状不变，大小从大变小"),
        ("1个苹果 → 2个苹果，那么 1根香蕉 → ( ? )", "2根香蕉", ["2根香蕉", "1根香蕉", "3根香蕉", "2个苹果"], "数量从 1 个变成 2 个"),
        ("白天 → 太阳，那么 夜晚 → ( ? )", "月亮", ["月亮", "太阳", "白云", "彩虹"], "对应时间能看到的景物"),
        ("小鸟 → 天上飞，那么 小鱼 → ( ? )", "水里游", ["水里游", "树上爬", "天上飞", "草地跑"], "按动物生活的地方来类比"),
        ("夏天 → 穿短袖，那么 冬天 → ( ? )", "穿棉袄", ["穿棉袄", "穿短袖", "戴泳镜", "穿凉鞋"], "按季节穿对应衣服"),
        ("正方形 → 4条边，那么 三角形 → ( ? )", "3条边", ["3条边", "4条边", "5条边", "6条边"], "数一数图形有几条边"),
        ("汽车 → 公路，那么 轮船 → ( ? )", "大海", ["大海", "公路", "铁轨", "天空"], "交通工具行驶的地方"),
        ("左手 → 左脚，那么 右手 → ( ? )", "右脚", ["右脚", "左脚", "左手", "脑袋"], "左右位置对应"),
        ("红苹果 → 红色，那么 黄香蕉 → ( ? )", "黄色", ["黄色", "红色", "绿色", "蓝色"], "水果对应的颜色"),
        ("大象 → 长鼻子，那么 长颈鹿 → ( ? )", "长脖子", ["长脖子", "短尾巴", "大耳朵", "小翅膀"], "动物最明显的特征"),
        ("铅笔 → 写字，那么 剪刀 → ( ? )", "剪纸", ["剪纸", "写字", "吃饭", "画画"], "工具的用途"),
        ("早晨 → 起床，那么 晚上 → ( ? )", "睡觉", ["睡觉", "起床", "上学", "做操"], "时间与对应的活动"),
    ]
    p_text, ans, opts, hint = random.choice(analogies)
    opts_copy = list(opts)
    random.shuffle(opts_copy)
    return _q(
        "G1", "thinking_ch19", f"ana_text_{ans}",
        f"规律类比：{p_text}",
        "sequence_logic", {"subtype": "analogy_shape"},
        opts_copy, ans, hint
    )


def _gen_ch20() -> Dict[str, Any]:
    prisms = [
        ("三棱柱", "三角形", "3个长方形", "3条", "prism_tri"),
        ("四棱柱（长方体）", "正方形/长方形", "4个长方形", "4条", "prism_rect"),
        ("五棱柱", "五边形", "5个长方形", "5条", "prism_pent"),
        ("六棱柱", "六边形", "6个长方形", "6条", "prism_hex"),
        ("圆柱", "圆形", "1个曲面", "0条（光滑圆边）", "cylinder"),
    ]
    name, face, side_desc, edge_desc, shape_id = random.choice(prisms)
    q_kind = random.choice(["slice", "base", "side", "edge"])
    if q_kind == "slice":
        opts = ["圆形", "三角形", "正方形/长方形", "五边形", "六边形"]
        picked = [face] + random.sample([o for o in opts if o != face], 3)
        random.shuffle(picked)
        return _q(
            "G1", "thinking_ch20", f"prism_slice_{shape_id}",
            f"柱体探秘：把【{name}】横着切一刀，它的横切面是什么形状？",
            "svg_motion", {"motion": "prism_slice", "prism_shape": shape_id, "action_label": "横着切一刀 ✂️"},
            picked, face, "柱体的横切面和它上下底面形状一模一样"
        )
    if q_kind == "base":
        opts = ["圆形", "三角形", "正方形/长方形", "五边形", "六边形"]
        picked = [face] + random.sample([o for o in opts if o != face], 3)
        random.shuffle(picked)
        return _q(
            "G1", "thinking_ch20", f"prism_base_{shape_id}",
            f"柱体探秘：【{name}】上下两个底面是什么形状？",
            "svg_motion", {"motion": "prism_slice", "prism_shape": shape_id, "action_label": "看上下底面 👀"},
            picked, face, "柱体头和脚一模一样"
        )
    if q_kind == "side":
        opts = ["3个长方形", "4个长方形", "5个长方形", "6个长方形", "1个曲面"]
        picked = [side_desc] + random.sample([o for o in opts if o != side_desc], 3)
        random.shuffle(picked)
        return _q(
            "G1", "thinking_ch20", f"prism_side_{shape_id}",
            f"柱体探秘：【{name}】展开后，中间一圈侧面是由什么组成的？",
            "svg_motion", {"motion": "prism_slice", "prism_shape": shape_id, "action_label": "展开看侧面 📦"},
            picked, side_desc, "几棱柱的侧面就有几个长方形，圆柱侧面是曲面"
        )
    opts = ["3条", "4条", "5条", "6条", "0条（光滑圆边）"]
    picked = [edge_desc] + random.sample([o for o in opts if o != edge_desc], 3)
    random.shuffle(picked)
    return _q(
        "G1", "thinking_ch20", f"prism_edge_{shape_id}",
        f"柱体探秘：【{name}】的顶面有几条直直的边？",
        "svg_motion", {"motion": "prism_slice", "prism_shape": shape_id, "action_label": "数顶面的边 ✏️"},
        picked, edge_desc, "底面是几边形就有几条直边"
    )


GENERATORS = {
    "thinking_ch01": _gen_ch01,
    "thinking_ch02": _gen_ch02,
    "thinking_ch03": _gen_ch03,
    "thinking_ch04": _gen_ch04,
    "thinking_ch05": _gen_ch05,
    "thinking_ch06": _gen_ch06,
    "thinking_ch07": _gen_ch07,
    "thinking_ch07_adv": _gen_ch07_adv,
    "thinking_ch08": _gen_ch08,
    "thinking_ch09": _gen_ch09,
    "thinking_ch10": _gen_ch10,
    "thinking_ch11": _gen_ch11,
    "thinking_ch12": _gen_ch12,
    "thinking_ch13": _gen_ch13,
    "thinking_ch14": _gen_ch14,
    "thinking_ch15": _gen_ch15,
    "thinking_ch16": _gen_ch16,
    "thinking_ch17": _gen_ch17,
    "thinking_ch18": _gen_ch18,
    "thinking_ch19": _gen_ch19,
    "thinking_ch20": _gen_ch20,
}


def generate_thinking_questions(level_code: str, count: int, mode: Optional[str] = None) -> List[Dict[str, Any]]:
    if mode and mode in GENERATORS:
        gen = GENERATORS[mode]
        results: List[Dict[str, Any]] = []
        seen_keys = set()
        for _ in range(count):
            picked = gen()
            for _retry in range(25):
                if picked["item_key"] not in seen_keys:
                    break
                picked = gen()
            seen_keys.add(picked["item_key"])
            results.append(picked)
        return results

    matching = [c["code"] for c in THINKING_CHAPTERS if c["level"] == level_code]
    if not matching:
        matching = [c["code"] for c in THINKING_CHAPTERS]
    results = []
    seen_keys = set()
    for _ in range(count):
        picked = GENERATORS[random.choice(matching)]()
        for _retry in range(25):
            if picked["item_key"] not in seen_keys:
                break
            picked = GENERATORS[random.choice(matching)]()
        seen_keys.add(picked["item_key"])
        results.append(picked)
    return results
