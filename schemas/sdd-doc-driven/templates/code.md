# Code Generation Context {version}

## 输入文档

- PRD
- Supervisor
- Design
- Changelog
- Integration
- Confirm Memory
- Relaim Memory

## 生成顺序

未指定总控版本时，先读取最新存在的 `docs/supervisor/{version}/prompt_{version}.md`，并以该总控文档作为代码生成最高约束。

1. Backend
2. Frontend
3. SQL
4. Changelog Update
5. Integration Update
