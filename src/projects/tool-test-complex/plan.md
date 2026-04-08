# Complex Tool Test Plan

这个计划用于验证 `plan_task_runner.py` 在一个稍复杂的多文件工作流中是否仍然可以正确完成：

- markdown 任务解析
- 多文件创建与修改
- 本地脚本生成产物
- 本地验证命令
- 审核通过后自动勾选任务

## Stage 1

- [x] 创建基础说明文件和输入数据
  在 `src/projects/tool-test-complex/README.md` 中创建一个简短说明文件，内容必须正好包含以下五行：
  `# Complex Tool Test Workspace`
  `Purpose: validate the generic plan runner on a multi-file workflow.`
  `Status: draft`
  `Dataset: 3 items`
  `Pipeline: pending`
  同时创建 `src/projects/tool-test-complex/input/items.json`，其中必须包含 3 个 item，ID 依次为 `alpha`、`beta`、`gamma`，总 points 为 9。
  runner.context: src/projects/tothemars/plan_task_runner.py
  runner.verify: test -f src/projects/tool-test-complex/README.md
  runner.verify: grep -Fxq '# Complex Tool Test Workspace' src/projects/tool-test-complex/README.md
  runner.verify: grep -Fxq 'Purpose: validate the generic plan runner on a multi-file workflow.' src/projects/tool-test-complex/README.md
  runner.verify: grep -Fxq 'Status: draft' src/projects/tool-test-complex/README.md
  runner.verify: grep -Fxq 'Dataset: 3 items' src/projects/tool-test-complex/README.md
  runner.verify: grep -Fxq 'Pipeline: pending' src/projects/tool-test-complex/README.md
  runner.verify: python3 -c "import json, pathlib; data=json.loads(pathlib.Path('src/projects/tool-test-complex/input/items.json').read_text()); assert [item['id'] for item in data['items']] == ['alpha', 'beta', 'gamma']; assert sum(item['points'] for item in data['items']) == 9"

- [x] 创建汇总脚本并生成产物
  创建 `src/projects/tool-test-complex/scripts/generate_summary.py`。
  这个脚本需要读取 `input/items.json`，并生成两个文件：
  `src/projects/tool-test-complex/output/summary.txt`
  `src/projects/tool-test-complex/output/summary.json`
  运行脚本后，`summary.txt` 必须正好包含以下四行：
  `TOTAL_ITEMS: 3`
  `TOTAL_POINTS: 9`
  `TOP_ITEM: gamma`
  `IDS: alpha,beta,gamma`
  `summary.json` 中必须包含：
  `total_items = 3`
  `total_points = 9`
  `top_item = "gamma"`
  `ids = ["alpha", "beta", "gamma"]`
  runner.context: src/projects/tool-test-complex/input/items.json
  runner.verify: test -f src/projects/tool-test-complex/scripts/generate_summary.py
  runner.verify: python3 src/projects/tool-test-complex/scripts/generate_summary.py
  runner.verify: grep -Fxq 'TOTAL_ITEMS: 3' src/projects/tool-test-complex/output/summary.txt
  runner.verify: grep -Fxq 'TOTAL_POINTS: 9' src/projects/tool-test-complex/output/summary.txt
  runner.verify: grep -Fxq 'TOP_ITEM: gamma' src/projects/tool-test-complex/output/summary.txt
  runner.verify: grep -Fxq 'IDS: alpha,beta,gamma' src/projects/tool-test-complex/output/summary.txt
  runner.verify: python3 -c "import json, pathlib; data=json.loads(pathlib.Path('src/projects/tool-test-complex/output/summary.json').read_text()); assert data['total_items'] == 3; assert data['total_points'] == 9; assert data['top_item'] == 'gamma'; assert data['ids'] == ['alpha', 'beta', 'gamma']"

- [x] 更新 README 状态并补充说明文档
  修改 `src/projects/tool-test-complex/README.md`，把状态更新为：
  `Status: verified`
  `Pipeline: generated`
  同时创建 `src/projects/tool-test-complex/notes.md`，内容必须正好包含以下五行：
  `# Validation Notes`
  `- summary.txt generated`
  `- summary.json generated`
  `- total points: 9`
  `- review mode: pending manual inspection`
  runner.context: src/projects/tool-test-complex/README.md
  runner.context: src/projects/tool-test-complex/output/summary.txt
  runner.verify: grep -Fxq 'Status: verified' src/projects/tool-test-complex/README.md
  runner.verify: grep -Fxq 'Pipeline: generated' src/projects/tool-test-complex/README.md
  runner.verify: test -f src/projects/tool-test-complex/notes.md
  runner.verify: grep -Fxq '# Validation Notes' src/projects/tool-test-complex/notes.md
  runner.verify: grep -Fxq -- '- summary.txt generated' src/projects/tool-test-complex/notes.md
  runner.verify: grep -Fxq -- '- summary.json generated' src/projects/tool-test-complex/notes.md
  runner.verify: grep -Fxq -- '- total points: 9' src/projects/tool-test-complex/notes.md
  runner.verify: grep -Fxq -- '- review mode: pending manual inspection' src/projects/tool-test-complex/notes.md
