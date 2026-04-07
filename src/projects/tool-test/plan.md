# Tool Test Plan

这个计划专门用于验证 `plan_task_runner.py` 是否能在一个独立目录中完成：
- 解析 markdown 任务
- 调用实施者 provider 修改文件
- 调用审核者 provider 复核结果
- 执行本地验证命令
- 自动把完成任务从 `- [ ]` 更新为 `- [x]`

## Stage 1

- [x] 创建 README 测试文件
  在 `src/projects/tool-test/README.md` 中创建一个简短说明文件。
  文件必须包含以下三行文字：
  `# Tool Test Workspace`
  `Purpose: validate the generic plan runner.`
  `Status: placeholder`
  runner.context: src/projects/tothemars/plan_task_runner.py
  runner.verify: test -f src/projects/tool-test/README.md
  runner.verify: grep -Fxq '# Tool Test Workspace' src/projects/tool-test/README.md
  runner.verify: grep -Fxq 'Purpose: validate the generic plan runner.' src/projects/tool-test/README.md
  runner.verify: grep -Fxq 'Status: placeholder' src/projects/tool-test/README.md

- [ ] 将 README 从 placeholder 更新为 verified，并创建产物文件
  修改 `src/projects/tool-test/README.md`，把 `Status: placeholder` 替换成 `Status: verified`。
  另外创建 `src/projects/tool-test/artifact.txt`，内容必须正好是：
  `artifact: runner-reviewed`
  runner.context: src/projects/tool-test/README.md
  runner.verify: grep -Fxq 'Status: verified' src/projects/tool-test/README.md
  runner.verify: test -f src/projects/tool-test/artifact.txt
  runner.verify: grep -Fxq 'artifact: runner-reviewed' src/projects/tool-test/artifact.txt
