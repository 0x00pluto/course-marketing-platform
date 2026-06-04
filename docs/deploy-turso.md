# Turso Cloud 上线手册

本文档描述从**本地嵌入式数据库**切换到 **Turso Cloud** 的步骤。开发阶段无需执行；部署前按需操作。

## 前提

- 已在 [Turso](https://turso.tech) 注册账号
- 已安装 [Turso CLI](https://docs.turso.tech/cli)

## 1. 创建云端数据库

建议分 dev / prod 两个库，避免 seed 污染生产：

```bash
turso auth login

# 预览 / 联调
turso db create course-marketing-dev

# 生产
turso db create course-marketing-prod
```

获取连接信息：

```bash
turso db show course-marketing-prod --url
turso db tokens create course-marketing-prod
```

## 2. 配置部署环境变量

在 Vercel、自有服务器或 CI 中设置：

```env
TURSO_DATABASE_URL=libsql://course-marketing-prod-xxxxx.turso.io
TURSO_AUTH_TOKEN=your-auth-token
AUTH_SECRET=至少-32-字符的强随机字符串
AI_PROVIDER=mock
```

**注意**：Serverless（Vercel 等）不能使用 `file:` URL，必须使用 Turso Cloud URL + token。

## 3. 对云端库执行迁移

本地临时指向云端（勿提交 token 到 git）：

```bash
export TURSO_DATABASE_URL=libsql://course-marketing-prod-xxxxx.turso.io
export TURSO_AUTH_TOKEN=your-auth-token

pnpm exec drizzle-kit migrate
```

或在 `.env.local` 临时改为云端 URL 后执行 `pnpm db:migrate`。

## 4. 种子数据

- **dev / staging**：可执行 `pnpm db:seed` 写入演示账号
- **production**：不要跑 seed；改用手动导入或业务初始化流程

## 5. 从本地数据迁移到云端

若本地 `data/local.db` 已有业务数据需保留：

### 方式 A：SQL dump 导入

```bash
sqlite3 data/local.db .dump > /tmp/local.sql
turso db shell course-marketing-prod < /tmp/local.sql
```

确保 schema 与 drizzle 迁移一致后再导入。

### 方式 B：重新 migrate + 手工迁移

1. 对空云端库 `pnpm db:migrate`
2. 按业务需要导出/导入关键表数据

## 6. Vercel 部署检查清单

- [ ] `TURSO_DATABASE_URL` 与 `TURSO_AUTH_TOKEN` 已写入 Vercel Environment Variables
- [ ] `AUTH_SECRET` 为生产强随机值
- [ ] 已对 prod 库执行 migrate
- [ ] 未对 prod 执行 seed
- [ ] 登录与核心页面 smoke test 通过

## 7. 与 Supabase 的关系

- **Turso**：当前 SQLite/libSQL 轨道，适合快速上线与边缘部署
- **Supabase PG**：[`supabase/migrations/`](../supabase/migrations/) 为未来 PostgreSQL 轨道，迁移需独立规划

两者可并行存在；从 Turso 迁 Supabase 需 PG schema 转换与数据迁移，不在本文范围。
