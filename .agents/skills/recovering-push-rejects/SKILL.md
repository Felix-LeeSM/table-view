---
name: recovering-push-rejects
type: Skill
description: push가 non-fast-forward로 거부됐을 때의 4-step 회복, SHA refspec push, closed-PR stale ref 청소 절차입니다.
tags: [layer:L3, topic:push-rejects]
updated: 2026-11-19
---

# push reject 회복

금지 명령과 계약은 [`memory/workflow/git-policy/memory.md`](/memory/workflow/git-policy/memory.md)가 소유합니다. 어느 단계에서도 remote/upstream 대상 `git reset --hard`와 `git pull` 변종을 쓰지 않습니다.

## Push reject 4-step 회복

외부 race로 보이는 push reject의 대부분은 본인의 fetch+reset 또는 pull이 원인입니다.

1. 원격 SHA 확인: `git ls-remote origin <branch>`
2. 본인 직전 커밋 SHA 확인: `git reflog`
3. working tree·index·커밋을 유지한 채 ref만 복구: `git update-ref refs/heads/<branch> <local-sha>`
4. literal SHA refspec으로 push:

```bash
SHA="$(git rev-parse HEAD)"
git push origin "$SHA":refs/heads/<branch>
```

closed-PR stale ref가 원인이면 `gh api -X DELETE repos/<owner>/<repo>/git/refs/heads/<branch>` 후 재시도합니다. 그래도 안 풀리면 force/reset 없이 보고하고 멈춥니다.

## SHA refspec push 패턴 및 zsh 함정

`HEAD:branch` 대신 literal SHA를 명시해 race를 차단합니다. zsh에서는 콜론이 `:r` modifier로 해석되므로 따옴표로 감쌉니다.

```bash
git rev-parse HEAD
git push origin '<literal-sha>':'refs/heads/<branch-name>'
```

## PR close cleanup · 재spawn stale ref 검증

- PR을 닫을 때는 항상 `gh pr close <N> --delete-branch --comment "<reason>"`을 씁니다.
- 새 사본·브랜치 시작 전 `git ls-remote origin <branch>`로 stale ref 유무를 확인하고 남아 있으면 위 DELETE API로 제거합니다.
