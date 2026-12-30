import json
import pathlib
import random
from typing import Any, Dict, List, Optional
from core.config import get_static_dir
from subjects.base import SubjectEngine, subject_registry

POEMS_PATH = pathlib.Path(__file__).resolve().parent.parent / "data" / "poems.json"
POEMS_CACHE: List[Dict[str, Any]] = json.loads(POEMS_PATH.read_text("utf-8")) if POEMS_PATH.exists() else []


def _pinyin_audio_url(filename: Optional[str]) -> Optional[str]:
    if not filename:
        return None
    pinyin_dir = get_static_dir() / "pinyin_audio"
    if (pinyin_dir / filename).exists():
        return f"/media/pinyin_audio/{filename}"
    return None


SIMPLE_FINALS = [
    {"symbol": "a", "tts": "啊", "audio_base": "a", "tones": ["ā", "á", "ǎ", "à"], "tones_tts": ["阿姨", "啊？", "小马", "大树"], "word": "阿姨"},
    {"symbol": "o", "tts": "喔", "audio_base": "o", "tones": ["ō", "ó", "ǒ", "ò"], "tones_tts": ["喔喔叫", "哦？", "小我", "卧倒"], "word": "公鸡喔喔叫"},
    {"symbol": "e", "tts": "鹅", "audio_base": "e", "tones": ["ē", "é", "ě", "è"], "tones_tts": ["婀", "鹅", "恶心", "饿"], "word": "白鹅"},
    {"symbol": "i", "tts": "衣", "audio_base": "i", "tones": ["ī", "í", "ǐ", "ì"], "tones_tts": ["衣", "移", "椅", "意"], "word": "衣服"},
    {"symbol": "u", "tts": "乌", "audio_base": "u", "tones": ["ū", "ú", "ǔ", "ù"], "tones_tts": ["乌", "无", "五", "物"], "word": "乌鸦"},
    {"symbol": "ü", "tts": "迂", "audio_base": "v", "tones": ["ǖ", "ǘ", "ǚ", "ǜ"], "tones_tts": ["迂", "鱼", "雨", "玉"], "word": "小鱼"},
]

INITIALS = [
    {"symbol": "b", "tts": "玻", "example": "bā 八"},
    {"symbol": "p", "tts": "坡", "example": "pá 爬"},
    {"symbol": "m", "tts": "摸", "example": "mā 妈"},
    {"symbol": "f", "tts": "佛", "example": "fó 佛"},
    {"symbol": "d", "tts": "得", "example": "dà 大"},
    {"symbol": "t", "tts": "特", "example": "tù 兔"},
    {"symbol": "n", "tts": "讷", "example": "nǚ 女"},
    {"symbol": "l", "tts": "勒", "example": "lè 乐"},
    {"symbol": "g", "tts": "哥", "example": "gē 哥"},
    {"symbol": "k", "tts": "科", "example": "kē 棵"},
    {"symbol": "h", "tts": "喝", "example": "hē 喝"},
    {"symbol": "j", "tts": "基", "example": "jī 鸡"},
    {"symbol": "q", "tts": "欺", "example": "qī 七"},
    {"symbol": "x", "tts": "希", "example": "xī 西"},
    {"symbol": "zh", "tts": "知", "example": "zhī 只"},
    {"symbol": "ch", "tts": "吃", "example": "chī 吃"},
    {"symbol": "sh", "tts": "诗", "example": "shū 书"},
    {"symbol": "r", "tts": "日", "example": "rì 日"},
    {"symbol": "z", "tts": "资", "example": "zì 字"},
    {"symbol": "c", "tts": "雌", "example": "cì 刺"},
    {"symbol": "s", "tts": "思", "example": "sì 四"},
    {"symbol": "y", "tts": "衣", "example": "yī 一"},
    {"symbol": "w", "tts": "乌", "example": "wǔ 五"},
]

COMPOUND_FINALS = [
    {"symbol": "ai", "tts": "哀", "audio_file": "ai1.mp3", "example": "bái 白"},
    {"symbol": "ei", "tts": "诶", "audio_file": "ei1.mp3", "example": "fēi 飞"},
    {"symbol": "ui", "tts": "威", "audio_file": "ui1.mp3", "example": "shuǐ 水"},
    {"symbol": "ao", "tts": "熬", "audio_file": "ao1.mp3", "example": "māo 猫"},
    {"symbol": "ou", "tts": "欧", "audio_file": "ou1.mp3", "example": "gǒu 狗"},
    {"symbol": "iu", "tts": "优", "audio_file": "iu1.mp3", "example": "niú 牛"},
    {"symbol": "ie", "tts": "耶", "audio_file": "ie1.mp3", "example": "yè 叶"},
    {"symbol": "üe", "tts": "约", "audio_file": "ve1.mp3", "example": "yuè 月"},
    {"symbol": "er", "tts": "儿", "audio_file": "er2.mp3", "example": "ěr 耳"},
    {"symbol": "an", "tts": "安", "audio_file": "an1.mp3", "example": "shān 山"},
    {"symbol": "en", "tts": "恩", "audio_file": "en1.mp3", "example": "rén 人"},
    {"symbol": "in", "tts": "因", "audio_file": "in1.mp3", "example": "lín 林"},
    {"symbol": "un", "tts": "温", "audio_file": "un1.mp3", "example": "yún 云"},
    {"symbol": "ang", "tts": "昂", "audio_file": "ang1.mp3", "example": "yáng 羊"},
    {"symbol": "eng", "tts": "哼", "audio_file": "eng1.mp3", "example": "fēng 风"},
    {"symbol": "ing", "tts": "英", "audio_file": "ing1.mp3", "example": "xīng 星"},
    {"symbol": "ong", "tts": "轰", "audio_file": "ong1.mp3", "example": "chóng 虫"},
]

PINYIN_BLENDS = [
    {"syllable": "bā", "parts": "b + ā", "char": "八", "emoji": "8️⃣", "audio_file": "ba1.mp3"},
    {"syllable": "mā", "parts": "m + ā", "char": "妈", "emoji": "👩", "audio_file": "ma1.mp3"},
    {"syllable": "mǎ", "parts": "m + ǎ", "char": "马", "emoji": "🐴", "audio_file": "ma3.mp3"},
    {"syllable": "huā", "parts": "h + u + ā", "char": "花", "emoji": "🌸", "audio_file": "hua1.mp3"},
    {"syllable": "niǎo", "parts": "n + i + ǎo", "char": "鸟", "emoji": "🐦", "audio_file": "niao3.mp3"},
    {"syllable": "yú", "parts": "y + ú", "char": "鱼", "emoji": "🐟", "audio_file": "yu2.mp3"},
    {"syllable": "shān", "parts": "sh + ān", "char": "山", "emoji": "⛰️", "audio_file": "shan1.mp3"},
    {"syllable": "shuǐ", "parts": "sh + uǐ", "char": "水", "emoji": "💧", "audio_file": "shui3.mp3"},
    {"syllable": "yuè", "parts": "y + üè", "char": "月", "emoji": "🌙", "audio_file": "yue4.mp3"},
    {"syllable": "rì", "parts": "r + ì", "char": "日", "emoji": "☀️", "audio_file": "ri4.mp3"},
    {"syllable": "yáng", "parts": "y + áng", "char": "羊", "emoji": "🐑", "audio_file": "yang2.mp3"},
    {"syllable": "gǒu", "parts": "g + ǒu", "char": "狗", "emoji": "🐶", "audio_file": "gou3.mp3"},
]

HANZI_BANK = [
    {"char": "日", "pinyin": "rì", "emoji": "☀️", "word": "太阳", "level": "K1"},
    {"char": "月", "pinyin": "yuè", "emoji": "🌙", "word": "月亮", "level": "K1"},
    {"char": "水", "pinyin": "shuǐ", "emoji": "💧", "word": "喝水", "level": "K1"},
    {"char": "火", "pinyin": "huǒ", "emoji": "🔥", "word": "火苗", "level": "K1"},
    {"char": "山", "pinyin": "shān", "emoji": "⛰️", "word": "大山", "level": "K1"},
    {"char": "石", "pinyin": "shí", "emoji": "🪨", "word": "石头", "level": "K1"},
    {"char": "木", "pinyin": "mù", "emoji": "🪵", "word": "木头", "level": "K1"},
    {"char": "花", "pinyin": "huā", "emoji": "🌸", "word": "花朵", "level": "K1"},
    {"char": "草", "pinyin": "cǎo", "emoji": "🌿", "word": "小草", "level": "K2"},
    {"char": "树", "pinyin": "shù", "emoji": "🌳", "word": "大树", "level": "K2"},
    {"char": "鸟", "pinyin": "niǎo", "emoji": "🐦", "word": "小鸟", "level": "K2"},
    {"char": "鱼", "pinyin": "yú", "emoji": "🐟", "word": "小鱼", "level": "K2"},
    {"char": "虫", "pinyin": "chóng", "emoji": "🐛", "word": "小虫", "level": "K2"},
    {"char": "马", "pinyin": "mǎ", "emoji": "🐴", "word": "小马", "level": "K2"},
    {"char": "牛", "pinyin": "niú", "emoji": "🐮", "word": "黄牛", "level": "K2"},
    {"char": "羊", "pinyin": "yáng", "emoji": "🐑", "word": "绵羊", "level": "K2"},
    {"char": "云", "pinyin": "yún", "emoji": "☁️", "word": "白云", "level": "K3"},
    {"char": "雨", "pinyin": "yǔ", "emoji": "🌧️", "word": "下雨", "level": "K3"},
    {"char": "风", "pinyin": "fēng", "emoji": "💨", "word": "春风", "level": "K3"},
    {"char": "雪", "pinyin": "xuě", "emoji": "❄️", "word": "雪花", "level": "K3"},
    {"char": "星", "pinyin": "xīng", "emoji": "⭐", "word": "星星", "level": "K3"},
    {"char": "手", "pinyin": "shǒu", "emoji": "✋", "word": "小手", "level": "K3"},
    {"char": "足", "pinyin": "zú", "emoji": "🦶", "word": "手足", "level": "K3"},
    {"char": "目", "pinyin": "mù", "emoji": "👀", "word": "目光", "level": "K3"},
    {"char": "书", "pinyin": "shū", "emoji": "📚", "word": "看书", "level": "G1"},
    {"char": "笔", "pinyin": "bǐ", "emoji": "✏️", "word": "铅笔", "level": "G1"},
    {"char": "春", "pinyin": "chūn", "emoji": "🌱", "word": "春天", "level": "G1"},
    {"char": "夏", "pinyin": "xià", "emoji": "🌞", "word": "夏天", "level": "G1"},
    {"char": "秋", "pinyin": "qiū", "emoji": "🍁", "word": "秋天", "level": "G1"},
    {"char": "冬", "pinyin": "dōng", "emoji": "⛄", "word": "冬天", "level": "G1"},
    {"char": "江", "pinyin": "jiāng", "emoji": "🌊", "word": "长江", "level": "G2"},
    {"char": "海", "pinyin": "hǎi", "emoji": "🏖️", "word": "大海", "level": "G2"},
    {"char": "河", "pinyin": "hé", "emoji": "🏞️", "word": "河流", "level": "G1"},
    {"char": "湖", "pinyin": "hú", "emoji": "💧", "word": "湖泊", "level": "G1"},
    {"char": "田", "pinyin": "tián", "emoji": "🌾", "word": "农田", "level": "G1"},
    {"char": "土", "pinyin": "tǔ", "emoji": "🪴", "word": "泥土", "level": "G1"},
    {"char": "早", "pinyin": "zǎo", "emoji": "🌅", "word": "早晨", "level": "G1"},
    {"char": "晚", "pinyin": "wǎn", "emoji": "🌆", "word": "夜晚", "level": "G1"},
    {"char": "学", "pinyin": "xué", "emoji": "🎒", "word": "学习", "level": "G1"},
    {"char": "校", "pinyin": "xiào", "emoji": "🏫", "word": "学校", "level": "G1"},
    {"char": "歌", "pinyin": "gē", "emoji": "🎵", "word": "唱歌", "level": "G2"},
    {"char": "画", "pinyin": "huà", "emoji": "🎨", "word": "画画", "level": "G2"},
    {"char": "桥", "pinyin": "qiáo", "emoji": "🌉", "word": "石桥", "level": "G2"},
    {"char": "船", "pinyin": "chuán", "emoji": "⛵", "word": "小船", "level": "G2"},
    {"char": "车", "pinyin": "chē", "emoji": "🚗", "word": "汽车", "level": "G2"},
    {"char": "灯", "pinyin": "dēng", "emoji": "💡", "word": "台灯", "level": "G2"},
    {"char": "钟", "pinyin": "zhōng", "emoji": "⏰", "word": "时钟", "level": "G2"},
    {"char": "礼", "pinyin": "lǐ", "emoji": "🎁", "word": "礼物", "level": "G2"},
    {"char": "笑", "pinyin": "xiào", "emoji": "😄", "word": "微笑", "level": "G2"},
    {"char": "哭", "pinyin": "kū", "emoji": "😢", "word": "哭泣", "level": "G2"},
    {"char": "跑", "pinyin": "pǎo", "emoji": "🏃", "word": "跑步", "level": "G2"},
    {"char": "跳", "pinyin": "tiào", "emoji": "🦘", "word": "跳高", "level": "G2"},
    {"char": "读", "pinyin": "dú", "emoji": "📖", "word": "朗读", "level": "G2"},
    {"char": "写", "pinyin": "xiě", "emoji": "📝", "word": "写字", "level": "G2"},
    {"char": "彩", "pinyin": "cǎi", "emoji": "🌈", "word": "彩虹", "level": "G2"},
    {"char": "森", "pinyin": "sēn", "emoji": "🌲", "word": "森林", "level": "G2"},
    {"char": "甜", "pinyin": "tián", "emoji": "🍯", "word": "香甜", "level": "G2"},
    {"char": "暖", "pinyin": "nuǎn", "emoji": "☀️", "word": "温暖", "level": "G2"},
    {"char": "晨", "pinyin": "chén", "emoji": "🌄", "word": "清晨", "level": "G3"},
    {"char": "霞", "pinyin": "xiá", "emoji": "🌅", "word": "朝霞", "level": "G3"},
    {"char": "霜", "pinyin": "shuāng", "emoji": "❄️", "word": "秋霜", "level": "G3"},
    {"char": "雾", "pinyin": "wù", "emoji": "🌫️", "word": "大雾", "level": "G3"},
    {"char": "溪", "pinyin": "xī", "emoji": "🏞️", "word": "小溪", "level": "G3"},
    {"char": "峰", "pinyin": "fēng", "emoji": "🏔️", "word": "山峰", "level": "G3"},
    {"char": "岭", "pinyin": "lǐng", "emoji": "⛰️", "word": "山岭", "level": "G3"},
    {"char": "航", "pinyin": "háng", "emoji": "🚀", "word": "航天", "level": "G3"},
    {"char": "勇", "pinyin": "yǒng", "emoji": "🦁", "word": "勇敢", "level": "G3"},
    {"char": "诚", "pinyin": "chéng", "emoji": "🤝", "word": "诚实", "level": "G3"},
    {"char": "谦", "pinyin": "qiān", "emoji": "🙇", "word": "谦虚", "level": "G3"},
    {"char": "勤", "pinyin": "qín", "emoji": "🐝", "word": "勤劳", "level": "G3"},
    {"char": "思", "pinyin": "sī", "emoji": "💭", "word": "思考", "level": "G3"},
    {"char": "察", "pinyin": "chá", "emoji": "🔍", "word": "观察", "level": "G3"},
    {"char": "研", "pinyin": "yán", "emoji": "🔬", "word": "研究", "level": "G3"},
    {"char": "创", "pinyin": "chuàng", "emoji": "💡", "word": "创造", "level": "G3"},
    {"char": "赞", "pinyin": "zàn", "emoji": "👍", "word": "称赞", "level": "G3"},
    {"char": "敬", "pinyin": "jìng", "emoji": "🎖️", "word": "敬佩", "level": "G3"},
    {"char": "丰", "pinyin": "fēng", "emoji": "🌾", "word": "丰收", "level": "G3"},
    {"char": "翠", "pinyin": "cuì", "emoji": "🎋", "word": "翠绿", "level": "G3"},
    {"char": "静", "pinyin": "jìng", "emoji": "🤫", "word": "安静", "level": "G3"},
    {"char": "净", "pinyin": "jìng", "emoji": "🧼", "word": "干净", "level": "G3"},
    {"char": "筑", "pinyin": "zhù", "emoji": "🏛️", "word": "建筑", "level": "G3"},
    {"char": "旅", "pinyin": "lǚ", "emoji": "🧳", "word": "旅行", "level": "G3"},
]

IDIOM_BANK = [
    {"idiom": "画蛇添足", "blank": "画（　）添足", "answer": "蛇", "distractors": ["龙", "马", "虎"], "meaning": "比喻做多余的事反而不合适"},
    {"idiom": "守株待兔", "blank": "守（　）待兔", "answer": "株", "distractors": ["树", "林", "枝"], "meaning": "比喻不主动努力而心存侥幸"},
    {"idiom": "亡羊补牢", "blank": "亡（　）补牢", "answer": "羊", "distractors": ["牛", "马", "猪"], "meaning": "出了问题及时补救还不算晚"},
    {"idiom": "井底之蛙", "blank": "井（　）之蛙", "answer": "底", "distractors": ["边", "上", "中"], "meaning": "比喻见识狭小的人"},
    {"idiom": "掩耳盗铃", "blank": "掩（　）盗铃", "answer": "耳", "distractors": ["目", "口", "鼻"], "meaning": "比喻自己欺骗自己"},
    {"idiom": "狐假虎威", "blank": "狐（　）虎威", "answer": "假", "distractors": ["真", "借", "怕"], "meaning": "比喻倚仗别人的势力欺压人"},
    {"idiom": "刻舟求剑", "blank": "刻（　）求剑", "answer": "舟", "distractors": ["木", "石", "岸"], "meaning": "比喻拘泥成法不知变通"},
    {"idiom": "叶公好龙", "blank": "叶公好（　）", "answer": "龙", "distractors": ["虎", "凤", "鹤"], "meaning": "比喻表面爱好其实并不真正喜欢"},
    {"idiom": "自相矛盾", "blank": "自相矛（　）", "answer": "盾", "distractors": ["剑", "枪", "弓"], "meaning": "比喻说话做事前后抵触"},
    {"idiom": "拔苗助长", "blank": "拔（　）助长", "answer": "苗", "distractors": ["草", "树", "花"], "meaning": "比喻急于求成反而坏事"},
    {"idiom": "盲人摸象", "blank": "盲人摸（　）", "answer": "象", "distractors": ["牛", "马", "鹿"], "meaning": "比喻以偏概全"},
    {"idiom": "杯弓蛇影", "blank": "杯弓（　）影", "answer": "蛇", "distractors": ["龙", "鱼", "鸟"], "meaning": "比喻疑神疑鬼、自相惊扰"},
    {"idiom": "精卫填海", "blank": "精卫（　）海", "answer": "填", "distractors": ["过", "看", "入"], "meaning": "比喻意志坚定、不畏艰难"},
    {"idiom": "夸父追日", "blank": "夸父追（　）", "answer": "日", "distractors": ["月", "星", "风"], "meaning": "比喻人有宏大志向或巨大决心"},
    {"idiom": "愚公移山", "blank": "愚公（　）山", "answer": "移", "distractors": ["开", "爬", "看"], "meaning": "比喻坚持不懈终能克服困难"},
    {"idiom": "闻鸡起舞", "blank": "闻鸡起（　）", "answer": "舞", "distractors": ["床", "早", "飞"], "meaning": "比喻有志报国的人及时奋起"},
    {"idiom": "凿壁偷光", "blank": "凿壁偷（　）", "answer": "光", "distractors": ["火", "灯", "影"], "meaning": "形容家贫而刻苦读书"},
    {"idiom": "水滴石穿", "blank": "水滴（　）穿", "answer": "石", "distractors": ["木", "铁", "山"], "meaning": "比喻坚持不懈力量虽小也能成功"},
]

ANTONYM_BANK = [
    {"word": "轻", "answer": "重", "distractors": ["大", "快", "高"], "level": "G1"},
    {"word": "快", "answer": "慢", "distractors": ["急", "早", "远"], "level": "G1"},
    {"word": "真", "answer": "假", "distractors": ["好", "新", "明"], "level": "G1"},
    {"word": "宽", "answer": "窄", "distractors": ["长", "深", "粗"], "level": "G2"},
    {"word": "深", "answer": "浅", "distractors": ["低", "暗", "冷"], "level": "G2"},
    {"word": "冷", "answer": "暖", "distractors": ["凉", "暗", "湿"], "level": "G2"},
    {"word": "胜", "answer": "败", "distractors": ["强", "难", "坏"], "level": "G2"},
    {"word": "美", "answer": "丑", "distractors": ["旧", "假", "暗"], "level": "G2"},
    {"word": "勤劳", "answer": "懒惰", "distractors": ["认真", "马虎", "勇敢"], "level": "G3"},
    {"word": "认真", "answer": "马虎", "distractors": ["仔细", "骄傲", "缓慢"], "level": "G3"},
    {"word": "勇敢", "answer": "胆小", "distractors": ["坚强", "粗心", "安静"], "level": "G3"},
    {"word": "谦虚", "answer": "骄傲", "distractors": ["诚实", "温和", "善良"], "level": "G3"},
    {"word": "安全", "answer": "危险", "distractors": ["安静", "干净", "迅速"], "level": "G3"},
    {"word": "炎热", "answer": "寒冷", "distractors": ["温暖", "潮湿", "干燥"], "level": "G3"},
    {"word": "黑暗", "answer": "光明", "distractors": ["明亮", "清晨", "模糊"], "level": "G3"},
    {"word": "弯曲", "answer": "笔直", "distractors": ["平坦", "倾斜", "粗糙"], "level": "G3"},
]

TONE_NAMES = ["一声平", "二声扬", "三声拐弯", "四声降"]


class ChineseSubjectEngine(SubjectEngine):
    subject_code = "chinese"

    def supported_levels(self) -> List[str]:
        return ["K1", "K2", "K3", "G1", "G2", "G3"]

    def _gen_pinyin_tone(self, level_code: str) -> Dict[str, Any]:
        vowel = random.choice(SIMPLE_FINALS)
        tone_idx = random.randint(0, 3)
        ans = vowel["tones"][tone_idx]
        opts = list(vowel["tones"])
        random.shuffle(opts)
        return {
            "level_code": level_code,
            "mode": "pinyin_tone",
            "item_key": f"cn_tone:{ans}",
            "prompt": f"听一听，选出【{vowel['symbol']}】的第 {tone_idx + 1} 声（{TONE_NAMES[tone_idx]}）！",
            "tts_text": vowel["tones_tts"][tone_idx],
            "audio_url": _pinyin_audio_url(f"{vowel['audio_base']}{tone_idx + 1}.mp3"),
            "tone_index": tone_idx,
            "pinyin_hint": f"四声调口诀：{TONE_NAMES[tone_idx]}",
            "options": opts,
            "answer": ans,
        }

    def _gen_pinyin_pick(self, level_code: str, pool: List[Dict[str, Any]], mode: str, label: str) -> Dict[str, Any]:
        target = random.choice(pool)
        others = random.sample([x for x in pool if x["symbol"] != target["symbol"]], 3)
        opts = [target["symbol"]] + [o["symbol"] for o in others]
        random.shuffle(opts)
        audio_file = target.get("audio_file") or (f"{target['audio_base']}1.mp3" if target.get("audio_base") else None)
        return {
            "level_code": level_code,
            "mode": mode,
            "item_key": f"cn_{mode}:{target['symbol']}",
            "prompt": f"点小喇叭听发音，选出正确的{label}！",
            "tts_text": target["tts"],
            "audio_url": _pinyin_audio_url(audio_file),
            "pinyin_hint": target.get("example") or target.get("word", ""),
            "options": opts,
            "answer": target["symbol"],
        }

    def _gen_pinyin_blend(self, level_code: str) -> Dict[str, Any]:
        target = random.choice(PINYIN_BLENDS)
        others = random.sample([x for x in PINYIN_BLENDS if x["syllable"] != target["syllable"]], 3)
        opts = [target["syllable"]] + [o["syllable"] for o in others]
        random.shuffle(opts)
        return {
            "level_code": level_code,
            "mode": "pinyin_blend",
            "item_key": f"cn_blend:{target['syllable']}",
            "prompt": f"{target['emoji']} 【{target['char']}】字怎么拼读？（{target['parts']}）",
            "tts_text": target["char"],
            "audio_url": _pinyin_audio_url(target.get("audio_file")),
            "emoji": target["emoji"],
            "options": opts,
            "answer": target["syllable"],
        }

    def _gen_hanzi(self, level_code: str) -> Dict[str, Any]:
        pool = [h for h in HANZI_BANK if h["level"] == level_code] or HANZI_BANK
        target = random.choice(pool)
        others = random.sample([h for h in HANZI_BANK if h["char"] != target["char"]], 3)
        opts = [target["char"]] + [o["char"] for o in others]
        random.shuffle(opts)
        return {
            "level_code": level_code,
            "mode": "hanzi_pick",
            "item_key": f"cn_hanzi:{target['char']}",
            "prompt": f"看图听音识字：{target['emoji']}（{target['word']}），下面哪个是【{target['pinyin']}】？",
            "tts_text": f"{target['char']}，{target['word']}",
            "emoji": target["emoji"],
            "options": opts,
            "answer": target["char"],
        }

    def _pick_poems(self, level_code: str) -> List[Dict[str, Any]]:
        matched = [p for p in POEMS_CACHE if p.get("level_code") == level_code or p.get("grade") == level_code]
        return matched if len(matched) >= 3 else POEMS_CACHE

    def _gen_poetry_fill(self, level_code: str) -> Dict[str, Any]:
        pool = self._pick_poems(level_code)
        poem = random.choice(pool)
        line_obj = random.choice(poem["lines"])
        hanzi_indices = [i for i, ch in enumerate(line_obj["chars"]) if "\u4e00" <= ch <= "\u9fff"]
        if not hanzi_indices:
            return self._gen_hanzi(level_code)
        blank_idx = random.choice(hanzi_indices)
        ans_char = line_obj["chars"][blank_idx]
        masked_text = "".join("（ ? ）" if i == blank_idx else ch for i, ch in enumerate(line_obj["chars"]))
        distractors = random.sample([h["char"] for h in HANZI_BANK if h["char"] != ans_char], 3)
        opts = [ans_char] + distractors
        random.shuffle(opts)
        return {
            "level_code": level_code,
            "mode": "poetry_fill",
            "item_key": f"cn_pfill:{poem['id']}:{masked_text}",
            "prompt": f"《{poem['title']}》· {poem['author']}：补全诗句中的空缺字",
            "tts_text": line_obj["text"],
            "poem_line": masked_text,
            "poem_pinyin": " ".join(py for py in line_obj["pinyin"] if py),
            "options": opts,
            "answer": ans_char,
        }

    def _gen_poetry_next(self, level_code: str) -> Dict[str, Any]:
        pool = [p for p in self._pick_poems(level_code) if len(p["lines"]) >= 2]
        if not pool:
            pool = [p for p in POEMS_CACHE if len(p["lines"]) >= 2]
        poem = random.choice(pool)
        idx = random.randint(0, len(poem["lines"]) - 2)
        q_line = poem["lines"][idx]["text"]
        ans_line = poem["lines"][idx + 1]["text"]

        other_lines = []
        for _ in range(20):
            op = random.choice(POEMS_CACHE)
            ol = random.choice(op["lines"])["text"]
            if ol != ans_line and ol != q_line and ol not in other_lines:
                other_lines.append(ol)
            if len(other_lines) == 3:
                break
        opts = [ans_line] + other_lines[:3]
        random.shuffle(opts)
        return {
            "level_code": level_code,
            "mode": "poetry_next",
            "item_key": f"cn_pnext:{poem['id']}:{idx}",
            "prompt": f"《{poem['title']}》上下句接龙：下一句是哪句？",
            "tts_text": q_line,
            "poem_line": q_line,
            "options": opts,
            "answer": ans_line,
        }

    def _gen_idiom_fill(self, level_code: str) -> Dict[str, Any]:
        item = random.choice(IDIOM_BANK)
        opts = [item["answer"]] + item["distractors"][:3]
        random.shuffle(opts)
        return {
            "level_code": level_code,
            "mode": "idiom_fill",
            "item_key": f"cn_idiom:{item['idiom']}",
            "prompt": f"补全成语：{item['blank']}（{item['meaning']}）",
            "tts_text": item["idiom"],
            "options": opts,
            "answer": item["answer"],
        }

    def _gen_antonym_match(self, level_code: str) -> Dict[str, Any]:
        pool = [a for a in ANTONYM_BANK if a["level"] == level_code] or ANTONYM_BANK
        item = random.choice(pool)
        opts = [item["answer"]] + item["distractors"][:3]
        random.shuffle(opts)
        return {
            "level_code": level_code,
            "mode": "antonym_match",
            "item_key": f"cn_antonym:{item['word']}",
            "prompt": f"“{item['word']}”的反义词是哪一个？",
            "tts_text": f"{item['word']}的反义词",
            "options": opts,
            "answer": item["answer"],
        }

    def generate_questions(
        self, level_code: str, count: int = 10, mode: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        lvl = level_code if level_code in self.supported_levels() else "K1"

        def gen_one() -> Dict[str, Any]:
            chosen = mode
            if not chosen or chosen == "mixed":
                if lvl == "K1":
                    chosen = random.choice(["pinyin_tone", "pinyin_final", "hanzi_pick", "poetry_fill"])
                elif lvl == "K2":
                    chosen = random.choice(["pinyin_initial", "hanzi_pick", "poetry_fill", "poetry_next"])
                elif lvl == "K3":
                    chosen = random.choice(["pinyin_final", "pinyin_blend", "hanzi_pick", "poetry_fill", "poetry_next"])
                elif lvl == "G1":
                    chosen = random.choice(["pinyin_blend", "hanzi_pick", "poetry_fill", "poetry_next", "antonym_match"])
                elif lvl == "G2":
                    chosen = random.choice(["hanzi_pick", "poetry_fill", "poetry_next", "idiom_fill", "antonym_match"])
                else:
                    chosen = random.choice(["hanzi_pick", "poetry_fill", "poetry_next", "idiom_fill", "antonym_match"])

            if chosen == "pinyin_tone":
                return self._gen_pinyin_tone(lvl)
            if chosen == "pinyin_initial":
                return self._gen_pinyin_pick(lvl, INITIALS, "pinyin_initial", "声母")
            if chosen == "pinyin_final":
                pool = SIMPLE_FINALS if lvl in ("K1", "K2") else COMPOUND_FINALS
                return self._gen_pinyin_pick(lvl, pool, "pinyin_final", "韵母")
            if chosen == "pinyin_blend":
                return self._gen_pinyin_blend(lvl)
            if chosen == "poetry_fill":
                return self._gen_poetry_fill(lvl)
            if chosen == "poetry_next":
                return self._gen_poetry_next(lvl)
            if chosen == "idiom_fill":
                return self._gen_idiom_fill(lvl)
            if chosen == "antonym_match":
                return self._gen_antonym_match(lvl)
            return self._gen_hanzi(lvl)

        results: List[Dict[str, Any]] = []
        seen = set()
        for _ in range(count):
            q = gen_one()
            for _retry in range(20):
                if q["item_key"] not in seen:
                    break
                q = gen_one()
            seen.add(q["item_key"])
            results.append(q)
        return results


chinese_engine = ChineseSubjectEngine()
subject_registry.register(chinese_engine)
