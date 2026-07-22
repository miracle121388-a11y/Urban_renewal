# UrbanTwin REST API

本地地址：`http://127.0.0.1:8000`。交互式 OpenAPI 文档位于 `/docs`，所有业务接口以 `/api` 开头。

## 分析模式

| 模式 | 适用场景 | 行为 |
| --- | --- | --- |
| `demo` | 内置示例项目 | 返回固定且完整的演示结果 |
| `rules` | 自定义项目、未配置模型 | 仅依据文件元数据和可提取文本生成预评估，不推断图片内容 |
| `deepseek` | 已配置 DeepSeek | 结合可提取文本、规则线索和知识库摘要生成专家建议；不读取图片内容 |
| `rules-fallback` | DeepSeek 调用失败 | 保留失败原因，安全回落到规则预评估 |

可通过 `GET /api/capabilities` 获取当前服务模式、支持输入和限制。

## 核心流程

### 1. 创建项目

```http
POST /api/projects
Content-Type: application/json

{
  "name": "玄武区示范社区",
  "location": "江苏省南京市玄武区",
  "latitude": 32.061,
  "longitude": 118.805
}
```

更新基本信息使用 `PATCH /api/projects/{project_id}`，字段均为可选。名称和位置会去除首尾空格，且至少包含 2 个有效字符。分析运行期间禁止修改项目信息并返回 `409`，避免地图中心和分析结果不一致。

### 2. 上传资料

```http
POST /api/projects/{project_id}/uploads
Content-Type: multipart/form-data
```

表单字段名为 `files`，支持多文件。当前支持图片、TXT、Markdown 和可提取文字的 PDF；单文件最大 50MB、单次最多 20 个。上传采用整批校验和回滚，不会留下半批文件。图片作为现场证据归档，DeepSeek 不读取其内容。

### 3. 启动并查询分析任务

```http
POST /api/projects/{project_id}/analyze
```

返回 `202 Accepted`：

```json
{
  "message": "诊断任务已启动",
  "project_id": 2,
  "job": {
    "id": 8,
    "status": "queued",
    "progress": 1,
    "current_stage": "任务已排队",
    "ai_mode": "rules"
  }
}
```

任务查询：

- `GET /api/jobs/{job_id}`：查询单个任务
- `GET /api/projects/{project_id}/jobs`：查询项目最近任务
- `GET /api/projects/{project_id}`：获取项目、最新任务和完整诊断结果

任务状态为 `queued | running | completed | failed`。当前版本使用单服务进程内后台任务；服务重启时未完成任务会明确标记为失败，可重新发起，不会长期卡在运行中。

### 4. 人工复核问题点

```http
PATCH /api/projects/{project_id}/issues/{issue_id}
Content-Type: application/json

{
  "status": "confirmed",
  "reviewer": "张工",
  "note": "现场踏勘确认",
  "latitude": 32.0612,
  "longitude": 118.8053,
  "severity": "high"
}
```

`status` 可为 `pending | confirmed | rejected`。确认或排除问题时必须填写复核人。风险等级、坐标和备注会保存在复核记录中；复核后 Markdown 和 PDF 会自动重生成，被排除的问题不进入新报告。

问题清单与复核统计：`GET /api/projects/{project_id}/issues`。

### 5. 数字孪生、知识检索与方案推演

获取项目的街区、建筑、关联问题、100 条模拟访谈聚合与三套方案：

```http
GET /api/projects/{project_id}/twin
```

检索规范知识库，`q` 和 `category` 均为可选参数：

```http
GET /api/knowledge?q=无障碍&category=无障碍
```

按预算（万元）和更新目标运行方案推演：

```http
POST /api/projects/{project_id}/simulations
Content-Type: application/json

{
  "budget": 1800,
  "objective": "提升居民满意度"
}
```

响应包含三套方案的预算可行性、资金缺口和目标匹配度。该结果为前期演示测算，不替代工程造价咨询。

### 6. 获取交付物

- `GET /api/projects/{project_id}/report.pdf`
- `GET /api/projects/{project_id}/report.md`
- `GET /api/projects/{project_id}/export.json`

JSON 导出适合接入机构项目管理、GIS 或数据中台。

## 其他接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 服务、数据库和分析模式健康检查 |
| GET | `/api/demo` | 内置只读示例 |
| GET | `/api/projects` | 项目列表 |
| GET | `/api/projects/{id}/twin` | 建筑级街区数字档案 |
| GET | `/api/knowledge` | 规范知识检索与分类统计 |
| POST | `/api/projects/{id}/simulations` | 预算与目标驱动的方案推演 |
| DELETE | `/api/projects/{id}/uploads/{file_id}` | 删除资料并使旧结果失效 |
| DELETE | `/api/projects/{id}` | 删除非示例项目及本地文件；运行中的项目返回 `409` |

所有响应包含 `X-Request-ID` 与 `X-Process-Time-Ms`，便于日志关联和性能观测。错误使用 FastAPI 标准 JSON：

```json
{"detail": "错误说明"}
```

## 生产集成边界

当前版本定位为单机构 MVP。上线前应在反向代理或 API 网关增加统一身份认证、HTTPS、限流与审计；大量并发分析应把 `analysis_jobs` 接入 Celery、RQ 或云任务队列，并把本地上传目录替换为对象存储。
