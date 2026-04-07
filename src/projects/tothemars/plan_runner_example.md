# 通用 Runner 示例计划

这个文件演示 `plan_task_runner.py` 期望的最小格式。

## 阶段 1：骨架

- [ ] 创建一个新的 demo 目录
  参考现有 demo 结构，先搭出最小可运行入口。
  runner.context: src/projects/tothemars/readme.md
  runner.verify: npm run build

- [ ] 把 demo 注册到项目系统
  确保它能在宿主页面中出现并可访问。
  runner.context: src/projects/registry.ts
  runner.verify: npm run build

## 阶段 2：内容

- [ ] 实现第一组页面内容
  先做完整闭环，不要同时铺太多半成品。
  runner.context: src/projects/tothemars/res/script-f设计建议.md
  runner.verify: npm run build

- [ ] 补全交互和结果页
  如果有占位文案，完成后要移除“待实现”之类提示。
  runner.verify: npm run build

## 说明

- 普通备注直接写在任务下方缩进段落里。
- `runner.context:` 用来给该任务附加上下文文件。
- `runner.verify:` 用来给该任务附加本地验证命令。
- 脚本会把真正完成的任务从 `- [ ]` 自动改成 `- [x]`。
