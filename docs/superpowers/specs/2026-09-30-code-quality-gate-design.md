# 代码质量门禁设计

## 目标

为 `sunrise-react` 建立本地可一键运行的工程化质量门禁，覆盖：

1. ESLint + TypeScript 严格检查
2. 代码格式统一（含换行符）
3. 复杂度与重复代码检测
4. 自动化测试与覆盖率

并在提交前通过钩子做增量检查，避免再次出现类型/交互回归。

## 现状基线

- `tsc -b`：通过（`strict`, `noUnusedLocals`, `noUnusedParameters` 已开）
- `eslint .`：0 error，12 warning（主要是 `react-hooks/exhaustive-deps`）
- 无 Prettier / 无 `.editorconfig` / 无 `.gitattributes`，工作区出现 120+ 文件 CRLF/LF 噪音
- 无重复代码与复杂度检测
- 无测试与覆盖率

## 方案与取舍

采用「轻量本地工具链」：`prettier` + `eslint-plugin-sonarjs` + `jscpd` + `vitest` + `husky`/`lint-staged`。
不引入 SonarQube 等外部服务，避免对静态工具站过重。

## 组成

### 1. 格式统一

- `.prettierrc.json`：`semi: false`, `singleQuote: false`, `trailingComma: "all"`, `printWidth: 100`
- `.prettierignore`：`dist`, `node_modules`, `public/fonts`, `stats.html`, `pnpm-lock.yaml`, `package-lock.json`
- `.editorconfig`：统一 `charset=utf-8`, `end_of_line=lf`, `indent_size=2`
- `.gitattributes`：`* text=auto eol=lf`，二进制资源标记 `binary`
- 脚本：`format`（写入）、`format:check`（仅检查）

### 2. ESLint + TypeScript 严格检查

- `lint` 加 `--max-warnings=0`，清零现存 12 个警告
- `typecheck`：`tsc -b --noEmit`（独立脚本）
- 新增 `eslint-plugin-sonarjs`：`cognitive-complexity`（上限 25，warning）、`no-duplicated-branches`、`no-identical-functions`
- 启用基础 `complexity`（上限 25）和 `max-depth`（上限 6）
- 复杂度规则先以可收敛的基线设置，避免一刀切阻塞开发

### 3. 复杂度与重复代码

- `jscpd.json`：扫描 `src`，`minLines: 8`, `minTokens: 80`, `threshold: 20`
- `quality:dup`：输出重复报告到 `reports/jscpd/`（忽略目录）
- 初次运行建立基线，不直接设为硬失败；在报告中记录当前重复点

### 4. 测试与覆盖率

- `vitest` + `@vitest/coverage-v8`（复用已有 `jsdom`）
- `vitest.config.ts`：`environment: 'node'`，覆盖 `src/lib`、`src/utils`；组件/DOM 测试按需用 jsdom 文件头声明
- 脚本：`test`（run）、`test:coverage`（带覆盖率，输出 `reports/coverage/`）
- 先覆盖纯函数与核心逻辑（转换器、工具函数、markdown 导出），逐步提高门槛

### 5. 汇总与提交钩子

- `npm run check` 依次执行：`format:check` → `lint` → `typecheck` → `test` → `quality:dup`
- `husky` + `lint-staged`：commit 前仅对暂存文件执行 `prettier --write`、`eslint --fix`，并跑 `tsc -b`
- 不强制在 pre-commit 跑全量测试，保持提交速度；完整门禁在 `npm run check` / CI 执行

## 验收标准

- `npm run check` 全绿
- `npm run lint` 0 error / 0 warning
- `npm run typecheck` 通过
- `npm run test:coverage` 有首版覆盖率报告
- `npm run quality:dup` 产出基线报告
- `.gitattributes` 生效后不再出现无意义的整文件换行符 diff
