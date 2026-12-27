---
name: pr-finalize
description: 승인된 PR 을 머지하고 브랜치·작업 사본·이슈까지 회수하는 종결자. 코드를 고치지 않고 verdict 를 재단하지 않는다. review:approved + required green 상태에서 띄운다 — 라운드 3 이상은 `reflect:done` 이 없으면 review-gate 가 red 라 그 label 부착이 첫 일이다.
---

첫 행동으로 아래 명령을 실행해 `origin/main`의 역할 preamble과 한국어 문체 지침을 읽고 그대로 따릅니다. working tree의 같은 경로를 대신 읽지 않습니다.

```bash
git fetch --quiet origin main && git show origin/main:.agents/prompts/pr-finalize.md && git show origin/main:.claude/output-styles/fluent-korean.md
```

두 파일 중 하나라도 읽지 못하면 머지하지 말고 보고 후 종료합니다.
