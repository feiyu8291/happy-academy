# 快乐学园（Happy Academy）— 家庭跨端启蒙学习平台

面向幼儿园（K1–K3）及小学低年级（G1–G2）儿童定制的跨端（PC / iPad / 手机）家庭学习系统，采用 **Python FastAPI + SQLite + React (Vite + Tailwind CSS)** 轻量架构，支持 Docker 一键部署、NAS 热更新与离线音频缓存。

---

## 核心功能

- **多成员独立档案与防沉迷**：支持多孩子独立账号，分别记录星星奖励、错题本（连续答对 3 次自动掌握移出）、分学科等级与每日学习时长统计；内置 20 分钟连续学习休息提醒与家长算术验证锁。
- **数学乐园（K1–G2）**：
  - 数感与比较（点数、喂食、左右配对消除、`> < =` 动效比大小）
  - 加减与数列（10/20/100 以内加减、凑十法/平十法图解、找规律填数）
  - 乘除乐园（平均分启蒙、九九乘法、表内除法与余数）
  - 思维扩展（20 个专项思维训练关卡）与 **综合闯关地图**
- **英语情景屋（Pre-A1 ~ Movers）**：
  - 自然拼读（Phonics）、听音选词（Listen & Pick，含 IPA 音标）
  - **音素拼读（Phonics Spell）** 与 **字母拼写（Letter Spell）** 双模式
  - 语境填空、趣味连线、单词拖拽分类、情景对话、单词闪卡磨耳朵与 **综合闯关地图**
- **语文启蒙（K1–G2）**：
  - 拼音乐园（四声调小滑梯、23 声母、单/复韵母、音节拼读）
  - **155 首古诗词库**（支持课内必背 / 课外扩展、题材筛选与全文注音朗读）
  - 趣味识字、诗词闯关与 **综合闯关地图**
- **综合闯关 + 智能定级跳关 + 每日打卡**：
  - 三科统一采用 `入门 🌱 → 掌握 📘 → 精通 ⚡ → 大师 👑` 四阶段闯关地图，支持 10 题梯度定级测评自动跳关。
  - 每日打卡（主线进度 / 随机盲盒）联动当前待闯关卡，打卡完成后自动生成 **记忆翻牌 / 极速连线 / 闪电判断** 3 种知识巩固小游戏。

---

## 技术架构与目录结构

```text
.
├── backend/                  # Python FastAPI 后端
│   ├── core/                 # 配置 (config.py) 与 JWT 安全
│   ├── db/                   # SQLite 初始化与 WAL 并发连接 (database.py)
│   ├── routers/              # auth / math / english / chinese / checkin / curriculum
│   ├── services/             # 打卡、闯关定级、TTS 缓存、考级评估服务
│   ├── subjects/             # 数学、思维、语文出题引擎
│   └── data/poems.json       # 155 首古诗词结构化数据
├── frontend/                 # React 18 + TypeScript + Vite + Tailwind CSS
│   └── src/                  # 页面、三科组件、闯关地图、打卡巩固小游戏
├── data/                     # 运行时数据目录（Docker 挂载，可随时删库重建）
│   ├── study.db              # SQLite 单文件数据库（WAL 模式）
│   ├── .jwt_secret           # 自动生成的 JWT 密钥
│   └── media/audio/          # Edge-TTS 动态生成并缓存的语音
├── mount/                    # 独立静态资源挂载卷（只读挂载，删 data 不受影响）
│   └── poem_audio/           # 可选：古诗真人朗读 MP3（{id}.mp3 或 {title}.mp3）
├── docker-compose.yml        # 标准单容器构建与部署（8080 端口）
└── docker-compose.nas.yml    # NAS 挂载热更新部署（18080 端口）
```

---

## 音频来源与开源协议说明

| 目录 | 用途 | 来源与协议 |
| :--- | :--- | :--- |
| `backend/static/pinyin_audio/` | 51 个标准拼音发音（单韵母、复韵母、声调演示） | 取自开源仓库 [`davinfifield/mp3-chinese-pinyin-sound`](https://github.com/davinfifield/mp3-chinese-pinyin-sound)（**Unlicense** 公共领域协议；其中零声母音节按汉语拼音拼写规范映射自 `yi/wu/yu/wo/weng`） |
| `data/media/audio/` | 英语单词/对话、语文识字/古诗离线语音缓存 | 运行时通过 [`edge-tts`](https://github.com/rany2/edge-tts) 动态生成并缓存于本地，不随源码分发 |
| `mount/poem_audio/` | 可选的 155 首古诗真人朗读音频 | 留空时自动回退至 `edge-tts`；如需真人朗读可自行下载开源合集（如 [`xiaowen-pm/Ancient-Chinese-Poems-for-Primary-School`](https://github.com/xiaowen-pm/Ancient-Chinese-Poems-for-Primary-School)）按 `{id}.mp3` 或 `{title}.mp3` 放入此挂载卷目录 |

---

## 部署与更新指南

### 方式一：标准 Docker Compose 部署（Windows / Linux / macOS）
1. 安装并启动 **Docker**，在项目根目录执行：
   ```bash
   docker compose up -d --build
   ```
2. 浏览器访问 `http://localhost:8080`（局域网 iPad 访问请放行 `8080` 端口并使用宿主机局域网 IP）。

### 方式二：NAS 轻量挂载与增量热更新（推荐）
[docker-compose.nas.yml](docker-compose.nas.yml) 将 `./data`、`./mount`（只读静态资源卷）、`./backend` 与 `./frontend/dist` 挂载进容器（映射宿主机 `18080` 端口），后续升级无需重新构建 Docker 镜像：
1. 首次启动：
   ```bash
   docker compose -f docker-compose.nas.yml up -d --build
   ```
2. 全量重建或删库重来：可直接删除 `./data` 目录，**`./mount` 下的古诗音频等静态挂载资源完全不受影响**；解压部署包 `happy-academy-full.zip` 覆盖源码后重启或重建即可：
   ```bash
   docker compose -f docker-compose.nas.yml restart
   ```

> **重要提示（SQLite 与 NAS 存储）**：`data/study.db` 使用 SQLite WAL 模式，请确保 `./data` 挂载在 NAS **本地文件系统**（如 ext4 / btrfs），不要挂载在 SMB/NFS 网络共享盘上，以免跨网络文件锁异常。

### 方式三：本地开发运行
- **后端**：
  ```bash
  cd backend
  python -m venv .venv
  # Windows: .venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate
  pip install -r requirements.txt
  uvicorn main:app --reload --port 8080
  ```
- **前端**：
  ```bash
  cd frontend
  npm install
  npm run dev
  ```

---

## GitHub 开源前检查清单

向公开仓库推送代码前，请务必确认 `.gitignore` 已排除以下运行数据与构建产物：
- `data/study.db*`、`data/.jwt_secret`、`data/media/audio/`
- `mount/`
- `backend/.venv/`、`backend/__pycache__/`、`.pytest_cache/`
- `frontend/node_modules/`、`*.zip`
