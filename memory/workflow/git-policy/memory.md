---
title: Git 정책
type: WorkflowRule
description: commit·push 금지 명령(hard block), 검증 우회 금지, stash·push 결과 확인 계약을 정의합니다.
tags: [layer:L1, task:git-policy]
updated: 2026-11-19
task: commit, push, signing, push-reject, pr-close, race-trace
keywords: non-fast-forward, push reject, force-push, --no-verify, --no-gpg-sign, FETCH_HEAD, ORIG_HEAD, update-ref, ls-remote, stale ref, pinentry, gpg failed, exit code, 파이프, stash, stash pop
---

# Git 정책

집행 훅이 없으므로 아래 금지와 계약은 agent가 스스로 지킵니다. push reject 회복 명령 시퀀스는 [recovering-push-rejects](../../../.agents/skills/recovering-push-rejects/SKILL.md)가 소유합니다.

## Hard block — 승인으로도 우회 불가

- `git commit --no-verify`, `git push --no-verify`
- `--no-gpg-sign`, `commit.gpgsign=false` 등 서명 우회
- `git push --force`, `--force-with-lease` 등 모든 force-push 변종
- `git reset --hard`의 remote-upstream 대상(`FETCH_HEAD`, `ORIG_HEAD`, `@{u}`, `origin/<branch>`, `refs/remotes/...`)
- `git pull`의 모든 변종(`--rebase`, `origin <branch>` 포함)
- 추적 중인 소스·앱 자산을 지우는 파괴 명령(`rm -rf` 등)

시퀀스로 쓰거나 단계를 쪼개도 동일하게 금지합니다. GPG pinentry timeout이 발생하면 unsigned 커밋으로 진행하지 말고 즉시 중단합니다.

## 검증 및 실패 대응

- pre-commit 훅은 없고, `lefthook.yml`의 pre-push 훅(`biome check`, 변경 파일 `eslint --quiet`, `src-tauri`의 `cargo fmt --all --check`)만 로컬에서 실행됩니다. 훅 설치는 `pnpm install`의 `prepare`가 `core.hooksPath`를 unset한 뒤 `lefthook install`을 실행합니다.
- 포맷 실패는 `pnpm format`과 `pnpm format:rust`로 고칩니다(루트에는 `Cargo.toml`이 없어 맨 `cargo` 호출은 실패합니다). 린트 억제는 일반 규칙에 `biome-ignore`, 저장소 가드에 `eslint-disable`과 사유 주석을 함께 씁니다.

## push · PR close · stash 계약

- push reject가 나면 즉시 중단하지 말고 [recovering-push-rejects](../../../.agents/skills/recovering-push-rejects/SKILL.md)의 4-step을 먼저 수행합니다. 그래도 안 풀리면 force나 reset 대신 보고하고 멈춥니다.
- push는 항상 literal SHA refspec으로 하고, 파이프가 exit code를 가릴 수 있으므로 보고 전에 `git ls-remote origin <branch>`로 원격 SHA를 대조합니다.
- `gh pr close`에는 항상 `--delete-branch`를 붙여 stale ref 충돌을 막습니다.
- `git stash push`는 저장할 변경이 없어도 exit 0을 내므로, 전후 `git stash list | wc -l`을 대조하고 복원할 때는 `stash@{N}`을 명시합니다.

## 관련

- 절차(L3): [recovering-push-rejects](../../../.agents/skills/recovering-push-rejects/SKILL.md) · [worktree](../../runbook/worktree/memory.md)
- 계약(L1): [delivery](../delivery/memory.md)
