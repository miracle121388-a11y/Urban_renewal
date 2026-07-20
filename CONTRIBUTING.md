# 贡献指南

感谢你愿意改进 UrbanTwin。项目当前聚焦城市更新前期调研、问题梳理、方案评估和报告导出，不接受与这一主线无关的大型功能堆叠。

> [!IMPORTANT]
> 仓库所有者尚未选定开源许可证。在 `LICENSE` 落地前，请先通过 Issue 与维护者确认贡献安排；维护者也不应在许可证未明确时接收外部代码贡献。

## 开始之前

1. 搜索已有 Issue，避免重复工作。
2. 缺陷可直接提交 Bug 报告；较大的功能或架构变化请先创建功能建议。
3. 不要上传 API Key、居民身份信息、原始访谈数据、未脱敏图片或生产数据库。
4. 自动生成的分析结论必须保留人工复核环节，不应被描述为规划、法律或工程专业意见。

## 本地开发

建议环境：Python 3.11+、Node.js 20+、npm 10+。

```bash
# 后端
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
python main.py

# 前端（新终端）
cd frontend
npm ci
npm run dev
```

也可以在仓库根目录执行 `docker compose up --build` 启动完整环境。

## 分支与提交

- 从最新的 `main` 创建短生命周期分支，例如 `feat/map-filter`、`fix/report-export`。
- 一个 Pull Request 解决一个明确问题，避免混入无关重构。
- 提交信息使用简洁的动词开头；推荐 Conventional Commits，如 `feat: add issue filter`。
- 提交前检查差异中是否包含密钥、个人数据、构建产物或本地数据库。

## 质量检查

```bash
cd backend
python -m unittest discover -s tests -v
python -m compileall -q app main.py

cd ../frontend
npm run typecheck
npm run build
```

Pull Request 必须通过 GitHub Actions。改变接口行为时，请同步更新测试、README 和 `/docs`；改变界面时，请附截图。

## 评审标准

维护者会重点检查：实际业务价值、范围是否聚焦、失败路径、数据安全、向后兼容性、可测试性和文档完整度。使用 AI 辅助编码没有问题，但提交者应理解并负责所有提交内容。
