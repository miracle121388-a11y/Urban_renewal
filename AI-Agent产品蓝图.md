# 纪文翰型城市更新服务商：原子级 Agent 清单（简版）

定位：只围绕其已验证的主链——**找项目 → 调研诊断 → 定位/IP/业态 → 轻空间统筹 → 招商开店 → 内容活动 → 经营复盘与续单**。

## 怎么看这份表

- 下面是70个“垂直 Agent 节点”，每个只完成一个明确任务；它们不是70套独立软件，可由同一工作流和数据底座组合运行。
- “开源参考”是可复用组件，不是开箱即用的城市更新产品；真正需要自研的是业务字段、规则、证据链和审批流程。
- 规划、测绘、施工图、结构、消防、文保、造价、施工、监理、物业安保和法律签审仍由相应人员或伙伴负责。

## 1. 商机、投标与合同

| # | 垂直 Agent | 只做一件事：输入 → 输出 | 开源参考 | 人工关口 |
|---:|---|---|---|---|
| 1 | 项目信号 Agent | 政府/国企公开页面 → 新增或变化的项目卡 | [changedetection.io] + [Crawlee] | 仅采合法公开/授权数据 |
| 2 | 内容线索 Agent | 评论、私信、报名信息 → 潜在项目线索卡 | [Crawlee] + [Twenty] | 平台权限及联系人授权 |
| 3 | 线索去重 Agent | 多来源项目和客户 → 唯一线索记录 | [OpenRefine] + [Twenty] | 商务确认是否同一项目 |
| 4 | 决策链 Agent | 公开资料、会议记录 → 客户角色与验收关系图 | [Twenty] + [pgvector] | 不推断私人关系 |
| 5 | Go/No-Go Agent | 预算、能力、胜率、产能、回款 → 投/不投评分卡 | [OPA] + [LangGraph] | 经营负责人最终决定 |
| 6 | 招标要求 Agent | 招标PDF及附件 → 全部响应项和截止清单 | [PaddleOCR] + [RAGFlow] | 投标经理逐条对原文 |
| 7 | 资格审查 Agent | 门槛、证书、人员、业绩 → 资格差距表 | [RAGFlow] + [OPA] | 核验原件与法律实体 |
| 8 | 评分反解 Agent | 评分办法 → 得分任务与证据责任人 | [RAGFlow] + [OPA] | 主创确认差异化策略 |
| 9 | 案例匹配 Agent | 项目工作包 → 可引用的同类案例证据 | [RAGFlow] + [pgvector] | 区分中标、参与和获奖 |
| 10 | 伙伴缺口 Agent | 工作范围与自有能力 → 专业伙伴需求单 | [OPA] + [Twenty] | 资质和责任由人工核验 |
| 11 | 技术方案 Agent | 响应矩阵、案例、方法 → 方案底稿 | [RAGFlow] + [LangGraph] | 核心洞察由主创完成 |
| 12 | 交付排期 Agent | 工作包、人员、依赖 → 项目甘特图 | [OpenProject] + [OR-Tools] | 项目负责人确认产能 |
| 13 | 投标报价 Agent | 工时、采购、差旅、风险 → 成本和报价底稿 | [OpenProject] + [OR-Tools] | 最终价格由财务/经营批准 |
| 14 | 标书合规 Agent | 标书终稿 → 漏项、错页、签章和版本清单 | [OPA] + [RAGFlow] | 授权人最终提交 |
| 15 | 合同风险 Agent | 合同文本 → 范围、验收、付款、成果权风险表 | [OpenContracts] + [RAGFlow] | 法务给最终意见 |

## 2. 资料、踏勘与诊断

| # | 垂直 Agent | 只做一件事：输入 → 输出 | 开源参考 | 人工关口 |
|---:|---|---|---|---|
| 16 | 项目资料 Agent | 合同、图纸、方案、表格 → 带来源和版本的资料索引 | [PaddleOCR] + [RAGFlow] | 文件所有人确认最新版 |
| 17 | 缺件识别 Agent | 交付任务与现有资料 → 补件清单 | [RAGFlow] + [OPA] | 客户确认可提供范围 |
| 18 | 商铺普查 Agent | GPS、照片、现场表单 → 一铺一档与空铺表 | [QField] + [QGIS] | 调研员现场确认 |
| 19 | 空间问题 Agent | 现场照片与点位 → 立面、照明、导视、休憩问题候选 | [Qwen3-VL] + [QGIS] | 不凭照片认定安全/违建 |
| 20 | 客流基线 Agent | 分时人工/设备计数 → 工作日、周末、昼夜基线 | [QField] + [Superset] | 校准天气、活动和采样偏差 |
| 21 | 动线分析 Agent | 入口、停留、路径点 → 热区、冷区和断点图 | [QGIS] + [PostGIS] | 运营人员现场复核 |
| 22 | 客群证据 Agent | 问卷、访谈、评论 → 客群需求证据库 | [FunASR] + [RAGFlow] | 检查样本偏差 |
| 23 | 竞品街区 Agent | 同类项目公开资料 → 可比条件与经营对照表 | [Crawlee] + [RAGFlow] | 不照抄网红案例 |
| 24 | 租金价格 Agent | 授权租金、挂牌价、客单价 → 价格基准表 | [OpenRefine] + [Superset] | 区分挂牌价和成交价 |
| 25 | 文化考证 Agent | 地方志、档案、口述史 → 带出处的文化事实卡 | [Crawlee] + [RAGFlow] | 当地专家/当事人核实 |
| 26 | 诉求整理 Agent | 业主、商户、居民、物业访谈 → 诉求与冲突矩阵 | [FunASR] + [RAGFlow] | 会议主持人确认语义 |
| 27 | 问题归因 Agent | 空间、商户、客流、访谈证据 → 问题树 | [LangGraph] + [RAGFlow] | 策划、招商、运营会审 |
| 28 | 机会排序 Agent | 问题、影响、成本、速度 → 近期机会优先级 | [OR-Tools] + [Superset] | 客户决定预算和取舍 |

## 3. 定位、IP、业态与商业方案

| # | 垂直 Agent | 只做一件事：输入 → 输出 | 开源参考 | 人工关口 |
|---:|---|---|---|---|
| 29 | 目标客群 Agent | 客群证据与供给缺口 → 优先服务人群卡 | [RAGFlow] + [Superset] | 不凭想象贴标签 |
| 30 | 定位表达 Agent | 文化、客群、区位、经营目标 → 2—3套定位陈述 | [RAGFlow] + [LangGraph] | 创意总监作最终取舍 |
| 31 | 时段场景 Agent | 分时客流和客群任务 → 工作日/周末、昼/夜场景表 | [Superset] + [LangGraph] | 运营团队验证可执行性 |
| 32 | 文化 IP Agent | 已核实文化事实 → 故事母题、栏目和禁用表达 | [RAGFlow] + [LangGraph] | 文化、商标和版权审核 |
| 33 | 功能分区 Agent | 动线、节点、场景 → 街段功能分区图 | [QGIS] + [OR-Tools] | 空间与运营联合确认 |
| 34 | 业态组合 Agent | 客群、铺位、供给缺口 → 品类、数量、面积和比例 | [OR-Tools] + [Superset] | 招商负责人核市场供给 |
| 35 | 商业模型 Agent | 租金、活动、媒体、运营成本 → 保守/基准/积极经营情景 | [Superset] + [OR-Tools] | 只做经营测算，不冒充投融资可研 |
| 36 | 分期路线 Agent | 机会、预算、依赖 → 30/90/180/365天路线 | [OpenProject] + [OR-Tools] | 客户批准投资和里程碑 |

## 4. 轻空间与落地统筹

| # | 垂直 Agent | 只做一件事：输入 → 输出 | 开源参考 | 人工关口 |
|---:|---|---|---|---|
| 37 | 设计任务书 Agent | 定位、业态、节点、运营需求 → 可交给设计伙伴的brief | [RAGFlow] + [OpenProject] | 设计负责人确认专业输入 |
| 38 | 场景概念 Agent | 现场照片、IP、节点目标 → 入口和昼夜氛围候选 | [ComfyUI] + [QGIS] | 标注“概念示意，非施工依据” |
| 39 | 组件深化 Agent | 已选概念 → 导视、灯光、街具、装置组件清单 | [ComfyUI] + [ezdxf] | 设计师深化尺寸和材料 |
| 40 | 专业接口 Agent | 概念、CAD/IFC、商户条件 → 结构、消防、机电、物业接口表 | [ezdxf] + [IfcOpenShell] | 持证伙伴判断并签审 |
| 41 | 供应商比价 Agent | 统一规格与多家报价 → 价格、材料、工期偏差表 | [OpenProject] + [OPA] | 采购/专业人员定标 |
| 42 | 安装进度 Agent | 生产、运输、进场、安装节点 → 关键路径和逾期预警 | [OpenProject] + [QField] | 现场负责人确认 |
| 43 | 空间验收 Agent | 现场照片、问题单、交付要求 → 验收证据包 | [QField] + [OpenProject] | 专业验收由责任方签字 |

## 5. 招商、商务与开店

| # | 垂直 Agent | 只做一件事：输入 → 输出 | 开源参考 | 人工关口 |
|---:|---|---|---|---|
| 44 | 品牌库 Agent | 品牌、主理人、历史联系 → 去重后的招商数据库 | [Twenty] + [OpenRefine] | 联系信息须有合法来源 |
| 45 | 铺位条件 Agent | 面积、租金、排烟、电力、噪声等 → 铺位硬条件卡 | [QField] + [Twenty] | 物业/专业伙伴核实 |
| 46 | 铺位匹配 Agent | 品牌需求与铺位硬条件 → 可解释的匹配排序 | [pgvector] + [OR-Tools] | 招商负责人决定推荐 |
| 47 | 招商触达 Agent | 品牌画像、铺位、政策 → 个性化邀约草稿 | [Twenty] + [LangGraph] | 只出草稿，不自动发送 |
| 48 | 招商跟进 Agent | 联系、带看、异议、下一步 → 漏斗与逾期提醒 | [Twenty] + [OpenProject] | 招商人员确认每次互动 |
| 49 | 商务条件 Agent | 租金、免租、联营、多版本条件 → 条件差异和收益影响 | [OPA] + [Twenty] | 业主、财务授权 |
| 50 | 合同义务 Agent | 商户合同 → 租期、递增、交付、证照和关键日期 | [OpenContracts] + [OpenProject] | 法务复核条款 |
| 51 | 装修节点 Agent | 签约、设计、审图、施工、证照 → 一店一进度表 | [OpenProject] + [QField] | 专业审批由伙伴/客户完成 |
| 52 | 开业就绪 Agent | 人员、商品、设备、证照、现场 → 红黄绿检查表 | [OpenProject] + [OPA] | 项目负责人决定是否开业 |

## 6. 内容、活动与开街

| # | 垂直 Agent | 只做一件事：输入 → 输出 | 开源参考 | 人工关口 |
|---:|---|---|---|---|
| 53 | 内容日历 Agent | IP、商户、节庆、经营任务 → 周/月发布排期 | [OpenProject] + [LangGraph] | 主编确认选题 |
| 54 | 脚本生成 Agent | 经核实的项目素材 → 单条图文/短视频脚本 | [RAGFlow] + [LangGraph] | 编辑核事实和表达 |
| 55 | 内容审校 Agent | 内容终稿与素材 → 事实、权利、AIGC标识检查单 | [RAGFlow] + [c2pa-rs] | 版权、肖像和品牌人工审核 |
| 56 | 多平台改写 Agent | 一份母内容 → 各平台标题、长度和视频版本 | [LangGraph] + [FFmpeg] | 发布前逐平台审批 |
| 57 | 媒体达人 Agent | 选题、受众、历史表现 → 媒体/达人候选名单 | [Twenty] + [pgvector] | 核验假流量、价格和品牌风险 |
| 58 | 活动执行 Agent | 活动概念、场地、商户、预算 → 任务、人员、物料和时间表 | [OpenProject] + [OR-Tools] | 活动负责人及安全单位批准 |
| 59 | 开街指挥 Agent | 完工、开业、活动、媒体、应急状态 → 当日战情板 | [OpenProject] + [Superset] | 现场总指挥决策 |

## 7. 运营、验收与续单

| # | 垂直 Agent | 只做一件事：输入 → 输出 | 开源参考 | 人工关口 |
|---:|---|---|---|---|
| 60 | 运营 SOP Agent | 运营合同与岗位 → 日/周/月标准动作 | [OpenProject] + [OPA] | 有正式运营范围才启用 |
| 61 | 日常巡场 Agent | GPS、照片、检查表 → 环境、秩序和商户异常 | [QField] + [OpenProject] | 现场人员确认 |
| 62 | 工单分派 Agent | 异常、责任边界、SLA → 责任人和截止时间 | [OpenProject] + [LangGraph] | 重大问题人工升级 |
| 63 | 商户健康 Agent | 销售、客流、点评、欠费、活动 → 可解释健康预警 | [Superset] + [PyOD] | 不做黑箱淘汰；有授权数据才启用 |
| 64 | 销售异常 Agent | 分时客流、核销、销售 → 异常候选和待查原因 | [Superset] + [PyOD] | 异常不等于原因 |
| 65 | 会员分群 Agent | 预约、核销、复访行为 → 可运营人群分组 | [PostHog] + [Superset] | 最小必要、不得做人脸画像 |
| 66 | 客诉分级 Agent | 投诉内容与历史工单 → 等级、责任和回复草稿 | [Zammad] + [LangGraph] | 敏感事件由客户/法务回应 |
| 67 | 营销归因 Agent | 内容、短链、预约、券码、核销 → 到店转化链 | [Matomo] + [PostHog] | 无追踪链时只报告相关性 |
| 68 | 经营月报 Agent | 街区、商户、活动、内容数据 → 客户月报底稿 | [Superset] + [Quarto] | 项目经理解释数字 |
| 69 | 履约证据 Agent | 合同指标、交付、确认、结果 → 验收证据包 | [RAGFlow] + [OpenProject] | 客户正式验收 |
| 70 | 回款续约 Agent | 验收、发票、应收、未完成机会 → 回款和续约清单 | [Twenty] + [OpenProject] | 财务开票，客户负责人推进 |

## 第一批只做哪些

优先落地：**16资料索引、18一铺一档、25文化考证、27问题归因、30定位表达、34业态组合、37设计任务书、46铺位匹配、48招商跟进、52开业就绪、54内容脚本、58活动执行、67营销归因、69履约证据。**

暂缓：自动CAD/施工图、自动招商外联、自动报价签约、黑箱商户淘汰、无运营权时的完整经营系统，以及土地征拆、投融资和重资产开发Agent。

> 许可证提示：开源仓库不代表其模型权重、插件、云服务或再分发都可无条件商用；正式部署前逐项核对许可证和数据合规。

[changedetection.io]: https://github.com/dgtlmoon/changedetection.io
[Crawlee]: https://github.com/apify/crawlee
[Twenty]: https://github.com/twentyhq/twenty
[OpenRefine]: https://github.com/OpenRefine/OpenRefine
[OPA]: https://github.com/open-policy-agent/opa
[LangGraph]: https://github.com/langchain-ai/langgraph
[PaddleOCR]: https://github.com/PaddlePaddle/PaddleOCR
[RAGFlow]: https://github.com/infiniflow/ragflow
[pgvector]: https://github.com/pgvector/pgvector
[OpenProject]: https://github.com/opf/openproject
[OR-Tools]: https://github.com/google/or-tools
[OpenContracts]: https://github.com/Open-Source-Legal/OpenContracts
[QField]: https://github.com/opengisch/QField
[QGIS]: https://github.com/qgis/QGIS
[Qwen3-VL]: https://github.com/QwenLM/Qwen3-VL
[Superset]: https://github.com/apache/superset
[PostGIS]: https://github.com/postgis/postgis
[FunASR]: https://github.com/modelscope/FunASR
[ComfyUI]: https://github.com/Comfy-Org/ComfyUI
[ezdxf]: https://github.com/mozman/ezdxf
[IfcOpenShell]: https://github.com/IfcOpenShell/IfcOpenShell
[c2pa-rs]: https://github.com/contentauth/c2pa-rs
[FFmpeg]: https://github.com/FFmpeg/FFmpeg
[PyOD]: https://github.com/yzhao062/pyod
[PostHog]: https://github.com/PostHog/posthog
[Zammad]: https://github.com/zammad/zammad
[Matomo]: https://github.com/matomo-org/matomo
[Quarto]: https://github.com/quarto-dev/quarto-cli
