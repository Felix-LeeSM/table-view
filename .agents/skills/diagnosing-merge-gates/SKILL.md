---
name: diagnosing-merge-gates
type: Skill
description: PR이 BLOCKED이거나 머지가 거부될 때의 진단 순서, review-gate run 고착 해소, 라운드 게이트, 직전 head check 조회 절차입니다.
tags: [layer:L3, topic:merge-gates]
updated: 2026-11-19
---

# PR merge 게이트 진단

required context 목록과 계약은 [`memory/runbook/pr-merge-gates/memory.md`](/memory/runbook/pr-merge-gates/memory.md)가 소유합니다. 이 문서는 막힌 PR을 푸는 L3 진단 절차입니다.

## 먼저 배제할 오해

1. protection API에는 `review-gate`만 보이며, ruleset 7종은 별도 계층으로 docs-only PR에도 요구됩니다.
2. `Runtime Happy Path`가 red이면 로그의 `selected N specs`를 봅니다. `N=0`이면 spec 실패가 아니라 앞 두 스텝(`Self-test the scope map`, `Select specs for this change`) 실패이고, `N>0`이면 `FAIL <key>` spec이 원인입니다.

## 잘못된 대응이 만드는 함정

- **트리거 반복 금지**: `gh run rerun`(review-gate), label 반복 토글, `gh pr update-branch`를 섞으면 check-run이 뒤섞여 BLOCKED가 고착됩니다. required 판정은 이름별 **최신 생성 check suite**를 따르므로 옛 suite의 rerun은 판정을 바꾸지 못합니다.
- **auto-merge 해제**: 수정 커밋을 더할 때 auto-merge가 켜져 있으면 push 전 머지될 수 있으므로 먼저 끕니다.
- **체크 0개**: 워크플로보다 `mergeStateStatus`를 먼저 봅니다(`DIRTY`면 CI 미실행).
- **base 이동 직후 `UNKNOWN` / close·reopen 경주**: 남의 머지 직후 `mergeStateStatus`가 `UNKNOWN`이면 재계산 중이므로 다시 조회합니다. base 이동 직후 close/reopen은 merge ref 재계산과 경주해 옛 워크플로로 돌 수 있으므로 job labels/steps를 확인합니다.
- **`update-branch` 불필요**: `strict=false`이므로 behind여도 머지되며, `update-branch`는 verdict와 `reflect:done`만 날립니다.
- **`UNSTABLE`은 머지 가능**: required가 전부 pass하고 non-required만 fail한 상태입니다(`Dependency Security`는 required).

## review-gate run 상태 함정

- **synchronize run**: 새 push마다 verdict label을 지우고 의도적으로 exit 1 하므로 rerun해도 영원히 fail입니다.
- **CANCELLED 고착 및 재발화**: `labeled` run이 concurrency로 취소돼 BLOCKED가 고착되면 `gh pr edit <pr> --remove-label "review:approved"` → **그 run 완료 대기** → `--add-label "review:approved"` 순서로 새 suite를 만듭니다.
- **단건 코멘트 API 지연**: `review-gate`는 코멘트 단건 API에 의존하므로 일시 지연 시 트리거를 섞지 말고 대기합니다.
- **라운드 3 이상(`Stop at review round 3`)**: head OID 기준 라운드 3 이상이면 `reflect:done`이 없으면 `labeled`도 fail합니다. green verdict는 종결자가 붙이고, red는 회고 모드 리뷰어 → interface를 거쳐 사용자에게 받습니다(`synchronize`마다 자동 해제).
- **신규 게이트 스텝 도입 직후**: 열린 PR은 merge ref 갱신 전까지 옛 워크플로 정의로 돌 수 있으므로 `gh run view <id> --json jobs`로 스텝 목록을 확인합니다.

## 올바른 순서

1. 리뷰 green 확보 후 CI가 자연히 완료되도록 둡니다.
2. 맨 마지막에 `review:approved`를 붙입니다(라운드 3 이상이면 `reflect:done` 선행).
3. E2E flake는 run 완료 후 최신 suite에 한해 `gh run rerun <id> --failed` 1회 실행.
4. `mergeStateStatus`가 `CLEAN` 또는 `UNSTABLE`이면 `gh pr merge` 실행(`--admin` 우회 불가).

## 안 끝난 check를 직전 head에서 읽는 법

```bash
SHAS="$(gh api --paginate "repos/Felix-LeeSM/table-view/pulls/<N>/commits" -q '.[].sha')" \
  || { echo "ABORT: PR 커밋 조회 실패 — 지나간 head 목록을 못 얻었다" >&2; exit 1; }
printf '%s\n' "$SHAS" | while read -r sha; do
  printf '%s ' "$sha"
  gh api "repos/Felix-LeeSM/table-view/commits/$sha/check-runs?per_page=100" \
    -q '[.check_runs[] | select(.name=="<check 이름>")] | sort_by(.completed_at) | last | "\(.status) \(.conclusion) \(.completed_at)"'
done
```

`null null null`은 해당 head에 run이 없다는 뜻입니다. `gh --jq`에 `--arg`는 쓸 수 없으므로 check 이름을 필터에 직접 적습니다.

## 진단 명령

- `gh pr view <n> --json mergeable,mergeStateStatus`
- `gh pr checks <n>` (최신 run만 표시하므로 쌓인 CANCELLED 확인은 아래 API 사용)
- `gh api repos/Felix-LeeSM/table-view/commits/<headSha>/check-runs`
