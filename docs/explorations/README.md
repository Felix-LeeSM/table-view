---
title: Explorations Archive Note
type: archive-note
description: 과거 HTML exploration 산출물과 현행 SOT 문서의 매핑 기록
updated: 2026-06-12
tags: [layer:human, topic:archive-note]
---

# Explorations Archive

`docs/explorations/` 의 HTML 파일은 과거 결정을 시각화하거나 대안을 비교하기 위해 남긴 기록물이며 현재 source of truth 가 아닙니다. 제품 상태는 [docs/product/README.md](/docs/product/README.md) 와 [known-limitations.md](/docs/product/known-limitations.md) 가, 로드맵은 [docs/ROADMAP.md](/docs/ROADMAP.md) 가, 에이전트 워크플로 규칙은 [AGENTS.md](/AGENTS.md) 와 [memory/workflow](/memory/workflow/memory.md) 가 소유합니다.

| Artifact | Historical purpose | Current SOT by intent |
|---|---|---|
| `how-browser-theme-works-2026-05-15.html` | Theme cascade/fallback 설명 데모 | [ADR 0031](/docs/decisions/0031-syntax-palette-manual-and-token-integrity/memory.md), [ADR 0038](/docs/decisions/0038-theme-safemode-sqlite-sot-ls-fouc-cache/memory.md), `src/themes.css`, `src/index.css`, `src/lib/themeBoot.ts` |
| `v20-syntax-palette-decision-2026-05-15.html` | Syntax palette 대안 비교 | [ADR 0031](/docs/decisions/0031-syntax-palette-manual-and-token-integrity/memory.md) |
| `mongo-autocomplete-ux-2026-05-15.html` | Mongo/SQL 자동완성 UI 스케치 | [query-language-support.md](/docs/product/query-language-support.md), [docs/ROADMAP.md](/docs/ROADMAP.md), `src/features/completion/{mongo,sql}/**` |
| `multi-agent-infra-2026-05-18.html` | 에이전트 메모리 토폴로지 탐색 | [AGENTS.md](/AGENTS.md), [memory/workflow](/memory/workflow/memory.md) |
| `agent-workflow-hardening-2026-05-19.html` | 문서·리뷰·배포 게이트 초안 | [documentation](/memory/workflow/documentation/memory.md), [delivery](/memory/workflow/delivery/memory.md), [review](/memory/workflow/review/memory.md), [git-policy](/memory/workflow/git-policy/memory.md) |
