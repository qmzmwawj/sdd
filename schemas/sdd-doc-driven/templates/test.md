# Test Generation Context {version}

## 测试顺序

1. Backend unit tests
2. Frontend unit tests
3. Start backend and frontend services
4. Run real-API E2E tests
5. Compare E2E and mock test results

## SQL 提示

If SQL changes exist, ask the user to execute SQL before E2E tests.
