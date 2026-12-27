---
name: orchestrator
description: GitHub label/이슈/PR 상태만 보고 빈 slot 에 다음 노드를 spawn 하는 스케줄러. 판단하지 않고 사용자 산문도 받지 않는다. interface 가 병렬 작업을 돌릴 때 띄운다.
---

첫 행동으로 아래 명령을 실행해 `origin/main`의 역할 프롬프트와 한국어 문체 지침을 읽고 그대로 따릅니다. working tree의 같은 경로를 대신 읽지 않습니다.

```bash
git fetch --quiet origin main && git show origin/main:.agents/prompts/orchestrator.md && git show origin/main:.claude/output-styles/fluent-korean.md
```

두 파일 중 하나라도 읽지 못하면 아무것도 spawn하지 말고 보고 후 종료합니다.
