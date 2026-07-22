# 更新日志

本文件记录 UrbanTwin 的重要变化。版本说明采用 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 的组织方式，并遵循[语义化版本](https://semver.org/lang/zh-CN/)原则。

## 2.0.0 - 2026-07-22

### Added

- 街区数字孪生、建筑档案、城市更新知识库与预算方案推演。
- DeepSeek 专家研判模式及证据边界、知识引用和安全回退测试。

### Changed

- 外部模型配置统一为 `DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL` 与 `DEEPSEEK_MODEL`。
- 图片作为可追溯证据归档；DeepSeek 仅处理可提取文本、规则线索和知识库摘要。

## 1.2.0 - 2026-07-20

### Added

- 项目信息编辑、安全删除和完整问题复核工作流。
- MIT License。
- GitHub Actions、Dependabot、Issue 表单与 Pull Request 模板。
- 贡献指南、安全政策、社区行为准则和架构文档。
- 面向 GitHub 的项目截图、快速开始和完整 README。

### Changed

- 问题复核支持调整状态、风险、坐标、复核人和备注，并自动重生成报告。
- 移除无功能入口和固定研判面积，避免在真实项目中产生误导。
- 加强项目名称、复核责任和运行中删除的接口校验。

## 1.1.0 - 2026-07-20

### Added

- 城市更新项目、议题、分析任务、评审与报告的一体化工作台。
- `demo`、`rules`、外部模型与 `rules-fallback` 分析模式。
- 可查询的任务状态、结构化问题清单和报告导出接口。
- Docker Compose 本地部署方式。

### Changed

- 聚焦可落地的文本与图片调研分析，收敛非核心展示内容。
- 强化人工复核、数据脱敏和外部模型使用边界。

## 1.0.0 - 2026-07-19

### Added

- UrbanTwin 初始版本。
