export type CraftCategory = "folding" | "cutting" | "plate_upcycle" | "clay";
export type CraftLevel = "K1" | "K2-K3" | "G1-G2";
export type CraftSafety = "green" | "yellow" | "orange";

export type CraftSvgKind =
  | "square_half_fold"
  | "triangle_fold"
  | "boat_hull"
  | "boat_done"
  | "plane_crease"
  | "plane_wings"
  | "plane_done"
  | "tulip_cup"
  | "tulip_stem"
  | "tulip_done"
  | "fortune_corners"
  | "fortune_flip"
  | "fortune_done"
  | "tear_strips"
  | "tear_paste_tree"
  | "tear_done"
  | "cut_waves"
  | "cut_fish_paste"
  | "cut_fish_done"
  | "fold_six"
  | "cut_snowflake"
  | "snowflake_open"
  | "plate_paint"
  | "plate_turtle_legs"
  | "plate_turtle_done"
  | "plate_sunflower_petals"
  | "plate_sunflower_done"
  | "roll_wrap"
  | "rocket_cone_fins"
  | "rocket_done"
  | "clay_roll_snake"
  | "clay_coil_lollipop"
  | "clay_lollipop_done"
  | "clay_watermelon_layers"
  | "clay_watermelon_done"
  | "clay_dino_body"
  | "clay_dino_spikes"
  | "clay_dino_done";

export interface CraftStep {
  title: string;
  instruction: string;
  tip?: string;
  svgKind: CraftSvgKind;
}

export interface CraftTutorial {
  id: string;
  category: CraftCategory;
  title: string;
  emoji: string;
  level: CraftLevel;
  safety: CraftSafety;
  duration: string;
  summary: string;
  safetyNote: string;
  materials: { name: string; emoji: string }[];
  steps: CraftStep[];
}

export const CRAFT_SAFETY_META: Record<
  CraftSafety,
  { label: string; age: string; badgeCls: string; desc: string }
> = {
  green: {
    label: "绿标安全",
    age: "3-4岁 · K1+",
    badgeCls: "bg-emerald-100 text-emerald-700 border-emerald-200",
    desc: "无需剪刀，无危险工具，纯折纸/手撕/安全黏土",
  },
  yellow: {
    label: "黄标引导",
    age: "4-6岁 · K2-K3",
    badgeCls: "bg-amber-100 text-amber-800 border-amber-200",
    desc: "使用圆头儿童安全剪刀与可水洗固体胶，请在家长视线内操作",
  },
  orange: {
    label: "橙标协作",
    age: "6-8岁 · G1-G2",
    badgeCls: "bg-orange-100 text-orange-800 border-orange-200",
    desc: "涉及立体结构固定或较厚纸材裁剪，建议家长陪同协作",
  },
};

export const CRAFT_CATEGORY_CARDS: {
  key: CraftCategory;
  title: string;
  desc: string;
  emoji: string;
  color: string;
}[] = [
  {
    key: "folding",
    title: "折纸工坊",
    desc: "锻炼空间想象、对折记忆与几何感知",
    emoji: "⛵",
    color: "border-sky-200 hover:border-sky-400",
  },
  {
    key: "cutting",
    title: "撕纸与剪纸",
    desc: "锻炼手部小肌肉控制与对称图形思维",
    emoji: "✂️",
    color: "border-rose-200 hover:border-rose-400",
  },
  {
    key: "plate_upcycle",
    title: "纸盘与旧物改造",
    desc: "环保创意改造，学会色彩搭配与立体组装",
    emoji: "🚀",
    color: "border-amber-200 hover:border-amber-400",
  },
  {
    key: "clay",
    title: "趣味黏土塑形",
    desc: "搓圆压扁捏造型，培养触觉感知与创造力",
    emoji: "🍭",
    color: "border-emerald-200 hover:border-emerald-400",
  },
];

export const CRAFT_TUTORIALS: CraftTutorial[] = [
  // 1. 折纸工坊
  {
    id: "fold_boat",
    category: "folding",
    title: "水上小帆船",
    emoji: "⛵",
    level: "K1",
    safety: "green",
    duration: "8 分钟",
    summary: "只需 3 步对角折，折出一艘立在桌上的小帆船！",
    safetyNote: "全程纯折纸，无需剪刀和胶水，用手指把折痕压平即可。",
    materials: [
      { name: "正方形彩纸 1 张", emoji: "🟨" },
      { name: "彩笔（可选画波浪）", emoji: "🖍️" },
    ],
    steps: [
      {
        title: "对角折成大三角形",
        instruction: "把正方形彩纸的两个对角对齐，轻轻合拢，用小手把折痕压平，变成一个大三角形。",
        tip: "角对角要对齐哦，像一座小山峰！",
        svgKind: "triangle_fold",
      },
      {
        title: "底边向上翻折成船身",
        instruction: "把大三角形平放，拿着下面的底边往上折一小条，变成结实的船身。",
        tip: "往上折大约两根手指那么宽就行。",
        svgKind: "boat_hull",
      },
      {
        title: "小帆船启航啦",
        instruction: "翻过来立在桌面上，用彩笔画上小窗户和海浪，小帆船就做好啦！",
        svgKind: "boat_done",
      },
    ],
  },
  {
    id: "fold_plane",
    category: "folding",
    title: "入门纸飞机",
    emoji: "✈️",
    level: "K1",
    safety: "green",
    duration: "8 分钟",
    summary: "学习中线对折，折一架飞得稳稳的小飞机！",
    safetyNote: "试飞纸飞机时请朝向空旷处，不要对着小朋友的眼睛投掷。",
    materials: [
      { name: "A4 打印纸或长方形纸 1 张", emoji: "📄" },
      { name: "贴纸（可选装饰）", emoji: "⭐" },
    ],
    steps: [
      {
        title: "纵向对折找中线",
        instruction: "把长方形纸左右对折再打开，中间就出现一条竖直的中心折痕。",
        svgKind: "square_half_fold",
      },
      {
        title: "上面两角向中线折",
        instruction: "把左上角和右上角分别向中间的折痕折下来，对齐中线，形成尖尖的机头。",
        svgKind: "plane_crease",
      },
      {
        title: "对折机身并折出机翼",
        instruction: "沿着中心线把两边合拢，再把左右两片翅膀分别向下折平，一对对称机翼就完成啦。",
        svgKind: "plane_wings",
      },
      {
        title: "装饰并试飞",
        instruction: "贴上你喜欢的星星贴纸，轻轻捏住机腹，平平地向前推出去试试能飞多远！",
        svgKind: "plane_done",
      },
    ],
  },
  {
    id: "fold_tulip",
    category: "folding",
    title: "立体郁金香花",
    emoji: "🌷",
    level: "K2-K3",
    safety: "green",
    duration: "12 分钟",
    summary: "两张彩纸组合，折出春天的花朵和绿叶！",
    safetyNote: "需要用固体胶棒把花朵和花茎粘在一起，注意不要涂到衣服上。",
    materials: [
      { name: "红色或粉色正方形纸（花朵）", emoji: "🟥" },
      { name: "绿色正方形纸（花茎）", emoji: "🟩" },
      { name: "固体胶棒", emoji: "🧴" },
    ],
    steps: [
      {
        title: "折出三角形花瓣",
        instruction: "把红纸对角折成三角形，再把左右两个底角向上斜折，做成郁金香张开的花瓣。",
        svgKind: "tulip_cup",
      },
      {
        title: "绿色彩纸折花茎与叶子",
        instruction: "用绿纸先折出对角中线，把左右两边向中线收拢成细细的花茎，再把下端向上折出小叶子。",
        svgKind: "tulip_stem",
      },
      {
        title: "组合花朵与花茎",
        instruction: "在花茎顶端涂一点固体胶，把红红的郁金香花朵粘上去，一朵漂亮的郁金香诞生啦！",
        svgKind: "tulip_done",
      },
    ],
  },
  {
    id: "fold_fortune",
    category: "folding",
    title: "经典东南西北",
    emoji: "🧭",
    level: "G1-G2",
    safety: "green",
    duration: "15 分钟",
    summary: "连续两次四向向心对折，锻炼几何对称与动手记忆！",
    safetyNote: "纯折纸益智玩具，完成后可以和爸爸妈妈一起玩问答游戏。",
    materials: [
      { name: "正方形彩纸 1 张", emoji: "🟦" },
      { name: "黑色水彩笔", emoji: "🖊️" },
    ],
    steps: [
      {
        title: "四个角向中心点折",
        instruction: "先十字对折找出中心点，再把正方形的四个角依次向中心点折拢。",
        svgKind: "fortune_corners",
      },
      {
        title: "翻面再向中心点折一次",
        instruction: "把纸翻到背面，再次把新的四个角向中心点折拢，变成一个更小的正方形。",
        svgKind: "fortune_flip",
      },
      {
        title: "写上文字撑开手指套",
        instruction: "对折压出十字活动缝，在里面写上有趣的小指令，四根手指伸进外侧小口袋就能玩啦！",
        svgKind: "fortune_done",
      },
    ],
  },

  // 2. 撕纸与剪纸
  {
    id: "cut_tear_tree",
    category: "cutting",
    title: "彩纸撕贴云朵大树",
    emoji: "🌳",
    level: "K1",
    safety: "green",
    duration: "10 分钟",
    summary: "完全不用剪刀，用小手撕出毛茸茸的大树和白云！",
    safetyNote: "全程手撕 + 固体胶棒，3 岁宝宝也能安全独立完成。",
    materials: [
      { name: "白色底纸 1 张", emoji: "⬜" },
      { name: "绿/棕/蓝色彩纸", emoji: "🟩" },
      { name: "固体胶棒", emoji: "🧴" },
    ],
    steps: [
      {
        title: "撕出树干与绿叶碎块",
        instruction: "用拇指和食指捏住棕色纸撕成长条当树干，再把绿纸撕成大大小小的圆片或小块当树叶。",
        tip: "撕得不整齐才更像真树叶哦！",
        svgKind: "tear_strips",
      },
      {
        title: "拼贴大树与蓝天白云",
        instruction: "在底纸上先粘好棕色树干，再把绿叶和撕好的白色云朵涂上固体胶，一层层粘上去。",
        svgKind: "tear_paste_tree",
      },
      {
        title: "添画小细节完成作品",
        instruction: "用彩笔在树下画几朵小花或小草，一幅充满童趣的撕纸画就完成啦！",
        svgKind: "tear_done",
      },
    ],
  },
  {
    id: "cut_wave_fish",
    category: "cutting",
    title: "波浪线小鱼剪贴",
    emoji: "🐟",
    level: "K2-K3",
    safety: "yellow",
    duration: "15 分钟",
    summary: "练习用儿童安全剪刀沿弧线和波浪线剪裁！",
    safetyNote: "请使用圆头儿童安全剪刀，剪纸时左手转动纸张，右手保持剪刀朝前。",
    materials: [
      { name: "彩色卡纸若干", emoji: "🟧" },
      { name: "圆头儿童安全剪刀", emoji: "✂️" },
      { name: "固体胶棒与水彩笔", emoji: "🖍️" },
    ],
    steps: [
      {
        title: "画出波浪线与小鱼尾巴",
        instruction: "在蓝纸上画两条波浪线当海水，在橙纸上画一条胖胖的三角形小鱼和心形鱼尾。",
        svgKind: "cut_waves",
      },
      {
        title: "沿线安全剪裁并粘贴",
        instruction: "拿稳圆头安全剪刀，慢慢沿着画好的线剪下波浪海水和小鱼，用固体胶贴到底纸上。",
        svgKind: "cut_fish_paste",
      },
      {
        title: "画出小气泡与笑脸",
        instruction: "给小鱼画上圆圆的大眼睛和吐出来的小气泡，海底小鱼就游起来啦！",
        svgKind: "cut_fish_done",
      },
    ],
  },
  {
    id: "cut_snowflake",
    category: "cutting",
    title: "六瓣对称雪花窗花",
    emoji: "❄️",
    level: "G1-G2",
    safety: "yellow",
    duration: "15 分钟",
    summary: "通过折纸与剪缺口，感受神奇的轴对称几何之美！",
    safetyNote: "使用安全剪刀时注意不要剪断最顶端的连接角，否则雪花会散开哦。",
    materials: [
      { name: "白色薄正方形纸", emoji: "⬜" },
      { name: "儿童安全剪刀", emoji: "✂️" },
      { name: "铅笔", emoji: "✏️" },
    ],
    steps: [
      {
        title: "对折再三等分折成尖角",
        instruction: "把正方形纸对角折成三角形，再像折扇子一样左右平均折成三份，剪平多余底边。",
        svgKind: "fold_six",
      },
      {
        title: "在斜边剪出小三角形和半圆",
        instruction: "用铅笔在两条斜边上画几个小三角形和月牙缺口，用剪刀小心剪下来。",
        svgKind: "cut_snowflake",
      },
      {
        title: "展开惊喜时刻",
        instruction: "轻轻一层层把纸展开并抚平，一片六瓣对称的精美雪花窗花就出现啦！",
        svgKind: "snowflake_open",
      },
    ],
  },

  // 3. 纸盘与旧物改造
  {
    id: "plate_turtle",
    category: "plate_upcycle",
    title: "纸盘小乌龟",
    emoji: "🐢",
    level: "K1",
    safety: "green",
    duration: "12 分钟",
    summary: "把一次性纸盘涂成龟壳，粘上纸条四肢变身小乌龟！",
    safetyNote: "使用可水洗彩笔或手指画颜料，做完记得协助宝宝洗干净小手。",
    materials: [
      { name: "一次性白色纸盘 1 个", emoji: "🍽️" },
      { name: "绿色彩纸与可水洗彩笔", emoji: "🖍️" },
      { name: "固体胶棒", emoji: "🧴" },
    ],
    steps: [
      {
        title: "涂色画出龟壳花纹",
        instruction: "把纸盘扣过来当龟壳，用绿色和黄色水彩笔在上面画满格子或圆点花纹。",
        svgKind: "plate_paint",
      },
      {
        title: "贴上乌龟脑袋和四条腿",
        instruction: "用绿纸撕或剪出 1 个圆圆的脑袋、4 条短短的小腿和 1 条小尾巴，涂胶粘在纸盘边缘背面。",
        svgKind: "plate_turtle_legs",
      },
      {
        title: "画上微笑小表情",
        instruction: "给小乌龟画上圆圆的眼睛和弯弯的笑脸，一只萌萌的纸盘小乌龟爬出来啦！",
        svgKind: "plate_turtle_done",
      },
    ],
  },
  {
    id: "plate_sunflower",
    category: "plate_upcycle",
    title: "纸盘向日葵",
    emoji: "🌻",
    level: "K2-K3",
    safety: "yellow",
    duration: "15 分钟",
    summary: "剪贴一圈金黄花瓣，做出阳光般灿烂的向日葵！",
    safetyNote: "裁剪黄色花瓣时请使用圆头安全剪刀，注意手指远离剪刀口。",
    materials: [
      { name: "白色纸盘 1 个", emoji: "🍽️" },
      { name: "黄色卡纸与棕色纸", emoji: "🟨" },
      { name: "圆头安全剪刀与胶棒", emoji: "✂️" },
    ],
    steps: [
      {
        title: "给花心涂色并剪花瓣",
        instruction: "把纸盘中间涂成棕色当花盘，再把黄色卡纸剪成大约 10 片水滴形花瓣。",
        svgKind: "plate_sunflower_petals",
      },
      {
        title: "绕圈贴满向日葵花瓣",
        instruction: "沿着纸盘外圈背面，把黄色花瓣一瓣挨着一瓣整齐粘成一圈，再画上瓜子格子，向日葵就绽放啦！",
        svgKind: "plate_sunflower_done",
      },
    ],
  },
  {
    id: "upcycle_rocket",
    category: "plate_upcycle",
    title: "纸筒小火箭",
    emoji: "🚀",
    level: "G1-G2",
    safety: "orange",
    duration: "20 分钟",
    summary: "旧纸巾筒变废为宝，组装会站立的立体太空火箭！",
    safetyNote: "剪硬纸板和固定火箭尖顶时，请爸爸妈妈帮忙一起扶稳或用胶带固定。",
    materials: [
      { name: "空纸巾筒 1 个", emoji: "🧻" },
      { name: "红/蓝/黄卡纸", emoji: "🟥" },
      { name: "安全剪刀与双面胶/胶带", emoji: "🩹" },
    ],
    steps: [
      {
        title: "包上彩色火箭机身",
        instruction: "量好纸巾筒的高度，用蓝色彩纸把纸筒包起来粘牢，贴上圆圆的太空舷窗。",
        svgKind: "roll_wrap",
      },
      {
        title: "制作圆锥火箭头与尾翼",
        instruction: "剪一个半圆卷成圆锥当火箭头，再剪 3 个直角三角形当火箭尾翼粘在底部四周。",
        tip: "尾翼要尽量剪一样大，火箭才能稳稳站在桌上哦！",
        svgKind: "rocket_cone_fins",
      },
      {
        title: "贴上红色火焰发射",
        instruction: "在底部内侧贴几条红黄色火焰纸条，倒数 3、2、1，太空小火箭准备发射！",
        svgKind: "rocket_done",
      },
    ],
  },

  // 4. 趣味黏土塑形
  {
    id: "clay_lollipop",
    category: "clay",
    title: "彩虹棒棒糖",
    emoji: "🍭",
    level: "K1",
    safety: "green",
    duration: "10 分钟",
    summary: "练习双手“搓长条”和“螺旋卷绕”，简单又解压！",
    safetyNote: "选用无硼砂安全超轻黏土，注意提醒低龄宝宝不要把黏土放进嘴里。",
    materials: [
      { name: "红、黄、蓝超轻黏土", emoji: "🌈" },
      { name: "安全小塑料棒或纸棒 1 根", emoji: "🥢" },
    ],
    steps: [
      {
        title: "搓出三根彩色细长条",
        instruction: "各取一小块红、黄、蓝黏土，放在手心或桌面上来回搓动，变成三根差不多长的细长条。",
        svgKind: "clay_roll_snake",
      },
      {
        title: "并在一起卷成螺旋圆饼",
        instruction: "把三根彩色长条并排贴紧，从一头慢慢像蜗牛壳一样一圈一圈卷起来。",
        svgKind: "clay_coil_lollipop",
      },
      {
        title: "插上小棒完成棒棒糖",
        instruction: "把小塑料棒轻轻插进彩色圆饼底部，一根香甜好看的彩虹棒棒糖做好啦（不能真吃哦）！",
        svgKind: "clay_lollipop_done",
      },
    ],
  },
  {
    id: "clay_watermelon",
    category: "clay",
    title: "萌萌西瓜切片",
    emoji: "🍉",
    level: "K2-K3",
    safety: "green",
    duration: "12 分钟",
    summary: "用揉圆、压扁和拼色技巧，做出逼真的小西瓜！",
    safetyNote: "黏土作品做好后放在通风处晾干即可定型保存。",
    materials: [
      { name: "红、白、绿、黑超轻黏土", emoji: "🎨" },
    ],
    steps: [
      {
        title: "做三层颜色叠叠乐",
        instruction: "分别把绿色、白色和红色黏土揉圆并轻轻压成大小递增的半圆形，从外到内叠贴在一起。",
        svgKind: "clay_watermelon_layers",
      },
      {
        title: "点缀黑黑的小西瓜籽",
        instruction: "把黑色黏土搓成极小的小水滴，一颗颗轻轻按在红色瓜瓤上，一块诱人的西瓜切片完成啦！",
        svgKind: "clay_watermelon_done",
      },
    ],
  },
  {
    id: "clay_dino",
    category: "clay",
    title: "立体小恐龙",
    emoji: "🦕",
    level: "G1-G2",
    safety: "green",
    duration: "18 分钟",
    summary: "综合运用水滴形、圆柱形与三角形配件组合立体小恐龙！",
    safetyNote: "多部件连接时轻轻按压即可粘牢；完成后记得洗手。",
    materials: [
      { name: "绿色、黄色、白色超轻黏土", emoji: "🦕" },
      { name: "黑色小圆点（做眼睛）", emoji: "⚫" },
    ],
    steps: [
      {
        title: "捏出身体与长脖子",
        instruction: "取一大块绿黏土搓成胖水滴做身体和尾巴，再捏一条粗圆柱向上弯曲当长脖子和小脑袋。",
        svgKind: "clay_dino_body",
      },
      {
        title: "装上四条短腿与背刺",
        instruction: "做 4 个小短圆柱粘在身体下方站稳，再用黄色黏土捏几个小三角沿着背脊排成一排。",
        svgKind: "clay_dino_spikes",
      },
      {
        title: "点上大眼睛",
        instruction: "在脑袋两侧贴上白眼底和黑眼珠，一只神气的小绿恐龙就站起来啦！",
        svgKind: "clay_dino_done",
      },
    ],
  },
];
