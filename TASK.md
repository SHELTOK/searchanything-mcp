# searchanything-mcp 演进与待办 (TASK.md)

## 已完成
- [x] v1.0.0 Zero-dependency Remote MCP (`https://searchanything-web.vercel.app/api/mcp`) + `stdio` 桥接 + CLI（`enrich_company_domain`、`verify_email_preflight`、`check_domain_mx`）
- [x] 2026-12-20 竞品定位纠偏（commit `d38414a`）：README 明确切割通用网页搜索 MCP（Tavily/Exa/Firecrawl），锚定为 **B2B 外联发信前风控与域名丰富 MCP**（ZeroBounce/Hunter/Apollo 的零安装、Fair Metering 轻量替代/互补方案），已推送 `origin/main`

## 待办事项
- [ ] 检查 [server.json](./server.json) 中历史仓库路径（`diamondlee2015-cmd/searchanything-mcp`）是否需要同步更新为 `SHELTOK/searchanything-mcp`，并核对 Glama / Smithery 收录信息
- [ ] 录制 `npx searchanything-mcp` 实机 Demo（联合 `save-my-token` 制作 YouTube 横屏 + Shorts）
- [ ] 待 `save-my-token` 在 `hesreallyhim/awesome-claude-code` 的推荐有结果后，再提交 `searchanything-mcp` 推荐 Issue（链接见 `save-my-token/TASK.md`）
