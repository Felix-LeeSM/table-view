---
title: PR Artifacts — PR 산출물 작성 규칙
type: WorkflowRule
description: PR body 제약, squash 제목·본문 교정 기전, scorecard 8,000자 상한을 정의합니다.
tags: [layer:L1, task:pr-artifacts]
updated: 2026-11-19
task: pr, commit, squash, scorecard
keywords: PR body, PR body 틀, 이식성, portability, 8,000, cap, 전칭, ±6, merge-base, 앵커, squash, squash body, squash 제목, --body-file, --subject, NEEDLE, LC_ALL=C, GNU tr, grep -o, wc -l, messageHeadline, PR Body Contract
---

# PR Artifacts — PR 산출물 작성 규칙

PR body, squash 커밋 메시지, scorecard의 제약을 소유합니다. 형식 틀은 `.agents/prompts/issue-implement.md` 「PR body 틀」과 `.agents/prompts/pr-review.md` 「반환 형식」이 갖습니다.

## PR body

- **이식성**: repo-relative 경로와 GitHub URL만 씁니다. `PR Body Contract` 잡이 로컬 경로 패턴을 검사하며(인용만 해도 걸림), 해소는 새 commit뿐입니다(body 편집은 재검사 안 됨).
- **분량**: PR body 한 벌은 **8,000자 이하**(`scripts/check-review-size-cap.sh`)입니다.
- **전칭**: 트리거 낱말이 든 줄 ±6줄 안에 반증 명령이 있어야 합니다(`scripts/check-pr-body-universals.sh`, 규칙 SOT: [implementation](../implementation/memory.md) §5).
- **merge-base 앵커**: `--stat`, `--name-only`, 삽입/삭제 줄 수 같은 diff 명령은 `origin/main`이 아니라 `"$(git merge-base origin/main HEAD)"`에 앵커합니다.
- **수정 라운드 정리**: 낡거나 거짓이 된 주장은 고쳐 쓰기보다 지우는 것이 기본입니다. 다시 쓸 때에는 명령 출력으로 쓰고 fix commit과 함께 push합니다.

## squash 커밋 교정 — 표면은 제목과 body 둘이다

PR body는 squash 커밋으로 넘어가지 않습니다. main 히스토리에 남는 표면은 다음 둘이며, 리뷰가 뒤집은 주장(수치·산문·철회문)이 남아 있으면 종결자가 교정합니다.

| 표면 | 출처 | 저자 수정 가능 여부 | 종결자 교정 플래그 |
|---|---|---|---|
| 제목 | 커밋 1개면 커밋 제목, 2개 이상이면 PR 제목 (`COMMIT_OR_PR_TITLE`) | 커밋 1개면 불가, 2개 이상이면 `gh pr edit --title` | `--subject` |
| body | 브랜치 커밋 메시지 합본 (`COMMIT_MESSAGES`) | 불가(force-push 금지) | `--body-file` |

커밋 메시지에 뒤집힌 문구가 남아 있는지 대조할 때는 아래 명령을 씁니다.

```bash
NEEDLE="$(printf '%s' '<문구>' | LC_ALL=C tr -s '[:space:]' ' ')"
MSGS="$(gh api --paginate repos/Felix-LeeSM/table-view/pulls/<N>/commits \
            --jq '.[].commit.message')" || { echo "ABORT: 커밋 메시지 조회 실패" >&2; exit 1; }
printf '%s\n' "$MSGS" | LC_ALL=C tr -s '[:space:]' ' ' \
  | grep -o -F -- "$NEEDLE" | wc -l
```

- `LC_ALL=C`는 필수입니다. UTF-8 로케일에서 GNU `tr`은 한글 바이트 `0xA0`을 공백으로 접어 거짓 0을 냅니다.
- `grep -c` 대신 `grep -o -F | wc -l`을 씁니다(`tr`이 한 줄로 접어 `grep -c`는 0/1만 반환). 결과값은 자리 수이므로 N이면 N곳을 모두 교정합니다.
- `gh pr view --json commits`는 `messageHeadline`이 69자에서 잘리고 100건 상한이 있으므로 쓰지 않습니다.
- hit 0은 부재 증명이 아니므로 저자 쪽으로 적되 scorecard에서 지우지 않습니다. 커밋이 1개여도 라운드 1 scorecard 대조를 건너뛰지 않습니다.
- 종결자는 리뷰어가 지목한 것만 교정하며 새로 판정하지 않습니다.

## scorecard 분량 cap

scorecard 한 장은 **8,000자 이하**(`scripts/check-review-size-cap.sh`)입니다. 초과하면 코멘트를 줄이고 `review-gate` 잡을 re-run합니다(새 commit 불필요). 잘라내기로 맞추지 말고 [documentation](../documentation/memory.md) 「결정만 적는다」를 따릅니다.

## 관련

- [delivery](../delivery/memory.md) · [review](../review/memory.md) · [documentation](../documentation/memory.md) · [pr-finalize](../../../.agents/prompts/pr-finalize.md)
