<div align="center">

# UrbanTwin

### 面向老旧街区全过程的 AI 数字孪生与方案推演平台

把现场图片、居民访谈和历史资料转化为可复核的问题地图、更新方案与专业报告。

[![CI](https://github.com/miracle121388-a11y/Urban_renewal/actions/workflows/ci.yml/badge.svg)](https://github.com/miracle121388-a11y/Urban_renewal/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.116-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=0b1f2a)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)

[快速开始](#-三分钟启动) · [功能](#-核心能力) · [架构](#-系统架构) · [API](docs/API.md) · [贡献](CONTRIBUTING.md) · [路线图](#-路线图)

</div>

![UrbanTwin dashboard](docs/assets/dashboard.png)

## 为什么做 UrbanTwin？

传统城市更新前期研判依赖大量现场踏勘、访谈整理和跨专业沟通。通用聊天机器人能生成文字，却很难形成可追溯、可定位、可人工确认的业务成果。

UrbanTwin 将 AI 放入真实工作流，而不是替代专业判断：

- 每个问题关联现场或文本证据；
- 问题点可以确认、排除、修正坐标与风险等级；
- 人工复核后自动更新 PDF、Markdown 和 JSON；
- 没有模型时只输出规则预评估，不伪装成视觉识别结果。

> [!IMPORTANT]
> UrbanTwin 用于城市更新前期研判，不替代结构安全鉴定、工程勘察、法定规划、造价咨询或行政决策。

## ✨ 核心能力

| 能力 | 说明 | 交付物 |
| --- | --- | --- |
| 多源资料管理 | 批量上传 JPG/PNG/WEBP、TXT、Markdown、可提取文字 PDF | 可追溯证据库 |
| DeepSeek 专家研判 | 综合访谈、PDF 文本、规则线索与规范知识；无 Key 时安全回退 | 专业建议、问题清单与引用依据 |
| 影像证据归档 | 管理现场图片并关联项目；图片内容由人工或独立视觉服务复核 | 可追溯现场证据 |
| GIS 问题地图 | 高/中/低风险落点与证据详情 | 空间问题图谱 |
| 居民需求洞察 | 高频诉求、群体差异与潜在冲突 | 需求矩阵 |
| 更新方案比选 | 三类策略、五维评分、投资与分期行动 | 方案组合建议 |
| 人工复核闭环 | 确认、排除、修正问题并记录复核人 | 已审核问题库 |
| 项目生命周期 | 编辑名称与地图中心、安全删除项目及关联资料 | 可维护项目档案 |
| 街区数字孪生 | 10 栋建筑一楼一档、健康评分、问题关联与空间图层 | 可交互街区数字档案 |
| 城市知识库 | 20 条规范与导则、分类筛选、全文检索与引用边界 | 可沉淀专业知识资产 |
| 方案推演 | 输入预算与更新目标，比较可行性、资金缺口与匹配度 | 三套空间化更新方案 |
| 多格式交付 | 复核后自动重生成成果 | PDF、Markdown、JSON |
| 系统对接 | OpenAPI、任务状态、请求 ID 和结构化导出 | REST API |

## 🚀 三分钟启动

### Docker Compose（推荐）

```bash
git clone https://github.com/miracle121388-a11y/Urban_renewal.git
cd Urban_renewal
docker compose up --build
```

打开 <http://localhost:8080>。默认使用规则预评估，内置示例无需 API Key。

如需在 Docker 中启用 DeepSeek，先按下文创建 `backend/.env`，再运行：

```bash
docker compose --env-file backend/.env up --build
```

### 本地开发

要求：Python 3.11+、Node.js 20+。

```bash
# 终端 1：API
cd backend
python -m pip install -r requirements.txt
python main.py
```

```bash
# 终端 2：Web
cd frontend
npm install
npm run dev
```

| 服务 | 地址 |
| --- | --- |
| 工作台 | <http://127.0.0.1:5173> |
| API | <http://127.0.0.1:8000> |
| Swagger UI | <http://127.0.0.1:8000/docs> |

Windows 用户也可以在安装 Python 依赖后双击 `start-dev.bat`。

## 🧠 分析模式

UrbanTwin 明确区分演示、本地预评估与 DeepSeek 专家研判：

| 模式 | 触发条件 | 输出边界 |
| --- | --- | --- |
| `demo` | 内置只读示例 | 展示完整产品链路，不对应真实住区 |
| `rules` | 自定义项目未配置模型 | 仅分析文件元数据与可提取文本；图片标记为待复核 |
| `deepseek` | `AI_PROVIDER=deepseek` 且配置 Key | 结合可提取文本、规则线索和知识库摘要进行专家研判 |
| `rules-fallback` | DeepSeek 调用失败 | 记录失败原因并安全回落，不中断项目 |

启用 DeepSeek：

```bash
cd backend
cp .env.example .env
```

```dotenv
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=your-key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-pro
DEEPSEEK_REASONING_EFFORT=high
```

也可将模型改为 `deepseek-v4-flash` 以降低延迟和成本。密钥只保存在后端，`.env` 已被 Git 忽略。

> [!NOTE]
> DeepSeek V4 API 为文本模型。本项目不会把图片发送给 DeepSeek，也不会把文本研判包装成视觉识别；图片会进入证据库，等待人工复核或后续接入独立视觉服务。

## 🏗 系统架构

```mermaid
flowchart LR
    U[规划师 / 街道 / 设计团队] --> W[React 工作台]
    W -->|REST + Multipart| A[FastAPI]
    A --> F[事务式文件存储]
    A --> J[(SQLite 任务与项目)]
    A --> P{分析适配器}
    P --> R[规则预评估]
    P --> D[DeepSeek 专家研判]
    A --> K[(城市更新知识库)]
    R --> H[人工复核]
    D --> H
    H --> G[PDF / Markdown / JSON]
    W --> M[Leaflet / OpenStreetMap]
```

更多设计决策见 [架构文档](docs/ARCHITECTURE.md)。

## 🔌 API 与系统集成

完整接口、请求示例和生产边界见 [docs/API.md](docs/API.md)。

```bash
# 服务能力
curl http://127.0.0.1:8000/api/capabilities

# 创建项目
curl -X POST http://127.0.0.1:8000/api/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"示范社区","location":"江苏省南京市"}'
```

健康检查和能力接口会同时返回 `configured_provider` / `provider` 与实际 `ai_mode`，便于区分“已选择 DeepSeek 但尚未配置密钥”和“DeepSeek 正在运行”。

关键接口：

- `POST /api/projects/{id}/uploads`：事务式批量上传；
- `POST /api/projects/{id}/analyze`：创建持久化分析任务；
- `GET /api/jobs/{job_id}`：查询任务状态；
- `PATCH /api/projects/{id}/issues/{issue_id}`：人工复核；
- `GET /api/projects/{id}/twin`：建筑级数字孪生档案；
- `GET /api/knowledge`：规范知识检索与分类统计；
- `POST /api/projects/{id}/simulations`：按预算和目标进行方案推演；
- `GET /api/projects/{id}/export.json`：对接 GIS 或数据中台。

新增页面路由：`/dashboard` 综合研判、`/block/:id` 街区数字孪生、`/building/:id` 建筑档案、`/simulator` 方案推演、`/knowledge` 城市知识库。

## ✅ 质量保障

```bash
# 后端
cd backend
python -m unittest discover -s tests -v
python -m compileall -q app main.py

# 前端
cd ../frontend
npm run typecheck
npm run build
```

GitHub Actions 会在每次 Push 和 Pull Request 上运行相同检查。测试覆盖任务状态、规则预评估、非法文件回滚、问题复核、报告重生成和 JSON 导出。

## 📁 仓库结构

```text
Urban_renewal/
├─ .github/                 Issue、PR、CI 与依赖更新配置
├─ backend/
│  ├─ app/                  API、分析流水线、数据库和报告
│  ├─ static/demo/          脱敏演示素材
│  └─ tests/                API 回归测试
├─ frontend/
│  └─ src/                  工作台、地图、需求、方案和报告
├─ docs/
│  ├─ API.md                REST 对接文档
│  └─ ARCHITECTURE.md       架构与生产演进
├─ docker-compose.yml
├─ LICENSE                  MIT 开源许可证
└─ README.md
```

## 🗺 路线图

- [x] 图片、文本与 PDF 证据库
- [x] 规则/多模态双分析模式
- [x] 人工复核与多格式报告
- [x] 持久任务、API 和 Docker 部署
- [x] 建筑级数字孪生与街区数字档案
- [x] 城市更新规范知识库与可解释检索
- [x] 预算/目标驱动的三方案推演
- [ ] OCR 与扫描 PDF
- [ ] 对象存储和外部任务队列
- [ ] 项目级权限、审计与数据留存策略
- [ ] 机构 GIS 底图与问题点批量编辑
- [ ] 造价指标库和方案版本对比

路线图讨论请使用 [Feature Request](https://github.com/miracle121388-a11y/Urban_renewal/issues/new?template=feature_request.yml)。

## 🤝 参与贡献

欢迎规划、建筑、GIS、后端、前端和 AI 工程方向的贡献。提交代码前请阅读：

- [贡献指南](CONTRIBUTING.md)
- [行为准则](CODE_OF_CONDUCT.md)
- [安全策略](SECURITY.md)
- [变更记录](CHANGELOG.md)

## 数据与合规

内置街景为 AI 生成的演示素材，不对应真实住区或居民，不可作为实际项目证据。上传居民访谈、可识别人脸的影像或项目内部资料前，应完成授权、脱敏和留存周期设置。

## 许可证

本项目采用 [MIT License](LICENSE)。你可以自由使用、修改和分发本项目，但须保留原始版权与许可声明。城市更新业务数据、底图和第三方模型仍受各自的授权条款约束。
