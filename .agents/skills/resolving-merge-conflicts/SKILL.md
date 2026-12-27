---
name: resolving-merge-conflicts
type: Skill
description: git merge 충돌을 hunk 단위로 해소하고 자동 검사와 트리 동일성을 확인하는 절차입니다.
tags: [layer:L3, topic:merge-conflicts]
updated: 2026-11-19
---

# 머지 충돌 해소

rebase(force-push 필요)와 `git pull`은 금지이므로 최신 base는 `git fetch origin && git merge origin/main`으로 들입니다([git-policy](/memory/workflow/git-policy/memory.md)).

## 1. 상태 확인 및 1차 출처 파악

```bash
git status
git log --oneline -5 HEAD MERGE_HEAD
git diff --name-only --diff-filter=U
git log --merge -p -- <path>
```

양쪽 변경의 의도를 커밋·PR·이슈에서 확인하기 전에는 충돌 표시만 지우고 한쪽을 고르지 않습니다.

## 2. hunk 단위 해소

- 가능하면 양쪽 의도를 모두 보존하고, 양립 불가하면 목표에 맞는 쪽을 고른 뒤 버린 트레이드오프를 merge commit 메시지에 기록합니다.
- 새 동작을 발명하지 않으며, 문서 충돌은 현재 참인 주장을 고르고 `git grep`으로 복제본을 확인합니다.
- `git merge --abort` 하지 않습니다.

## 3. 자동 검사 및 마무리

```bash
pnpm lint
pnpm test
pnpm build
(cd src-tauri && cargo fmt --all --check)
```

- Rust 충돌 시 `cd src-tauri && cargo clippy --workspace --all-targets --all-features -- -D warnings` 실행.
- 파서 코어 충돌 시 `pnpm build:sql-wasm` 또는 `pnpm build:mongosh-wasm` 재빌드.
- `git add -A && git commit` 후 결과 트리가 의도한 트리와 같은지 `git diff <merge-commit> <의도한 트리>`로 확인하고, push는 [`memory/workflow/delivery/memory.md`](/memory/workflow/delivery/memory.md)를 따릅니다.
