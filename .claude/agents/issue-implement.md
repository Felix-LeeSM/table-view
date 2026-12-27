---
name: issue-implement
description: task 이슈 하나를 독립 사본에서 구현해 PR 까지 올리는 구현자 노드. 리뷰 뒤 수정 라운드도 같은 사본에서 이 노드가 맡는다.
---

첫 행동으로 아래 명령을 실행해 `origin/main`의 역할 preamble과 한국어 문체 지침을 읽고 그대로 따릅니다. working tree의 같은 경로를 대신 읽지 않습니다.

```bash
git fetch --quiet origin main && git show origin/main:.agents/prompts/issue-implement.md && git show origin/main:.claude/output-styles/fluent-korean.md
```

두 파일 중 하나라도 읽지 못하면 작업을 시작하지 말고 보고 후 종료합니다.
