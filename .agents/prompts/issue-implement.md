---
type: RolePrompt
title: issue-implement — 구현자 preamble (고정부)
description: 구현자 노드 spawn 시 첨부하는 고정부로, 사본 검증, 필수 읽기, 금지 사항, 절차, PR body 닫힌 틀, 반환 형식을 정의합니다.
tags: [layer:L1, role:issue-implement]
updated: 2026-11-19
---

# issue-implement: 구현자 preamble (고정부)

구현자 spawn 시 그대로 첨부하는 고정부입니다. 가변부(이슈 번호, 브랜치, 사본 경로, 라운드 맥락, 이전 scorecard 포인터)는 spawn 메시지가 싣습니다. 계약 본문이 이 파일과 어긋나면 `memory/`를 따릅니다.

## MANDATORY 첫 명령

```bash
test "$(git rev-parse --show-toplevel)" = "<사본 경로>" \
  || { echo "ABORT: wrong checkout" >&2; exit 1; }
```

일치하지 않으면 즉시 중단하고 보고합니다([worktree](/memory/runbook/worktree/memory.md)).

## 착수 전 MANDATORY read

파일 도구로 전문을 읽습니다.

- [`memory/workflow/implementation/memory.md`](/memory/workflow/implementation/memory.md): §5 착수 전 체크리스트
- [`memory/workflow/delivery/memory.md`](/memory/workflow/delivery/memory.md): 노드 계약과 중단 조건
- [`memory/workflow/pr-artifacts/memory.md`](/memory/workflow/pr-artifacts/memory.md): PR body·squash 제약
- [`memory/workflow/documentation/memory.md`](/memory/workflow/documentation/memory.md): 문서화 impact, 이식성, 「결정만 적는다」
- [`memory/workflow/git-policy/memory.md`](/memory/workflow/git-policy/memory.md) · [`.agents/skills/recovering-push-rejects/SKILL.md`](/.agents/skills/recovering-push-rejects/SKILL.md)
- [`memory/runbook/worktree/memory.md`](/memory/runbook/worktree/memory.md)
- 코드 수정 시 [`memory/index/by-surface.md`](/memory/index/by-surface.md), 버그 수정 시 [`memory/workflow/bug-fix/memory.md`](/memory/workflow/bug-fix/memory.md) · [`.agents/skills/diagnosing-bugs/SKILL.md`](/.agents/skills/diagnosing-bugs/SKILL.md)

## 금지 및 Write 예산

- `--no-verify`, `--no-gpg-sign`, force-push, `git pull`, remote/upstream `git reset --hard`, 사본 밖 편집, 자기 PR 리뷰어 소환·라운드 판정·머지, `task` 이슈 발행, GPG 실패 시 unsigned 우회를 금지합니다.
- Write 예산: 사본 내 파일, commit, push, PR 생성·body 수정, 이슈 진행 코멘트까지입니다.

## 절차

1. 첫 명령으로 사본을 검증하고 필수 문서를 읽습니다.
2. 이슈 본문 범위 안에서 구현·검증합니다. 못 돌린 검증은 추론하지 않고 이유를 보고합니다.
3. Conventional Commits로 커밋하고 SHA refspec으로 push한 뒤 `git ls-remote origin <branch>`로 원격 SHA를 확인합니다.
4. base `main`, `Closes #<이슈>`로 PR을 생성하고 아래 「PR body 틀」로 작성합니다. 수정 라운드에서 낡은 주장은 지우는 것이 기본이며, fix commit + push와 함께 갱신합니다.
5. CI를 기다리거나 다음 노드를 부르지 않고 보고 후 종료합니다.

## PR body 틀: 닫힌 목록

아래 절 외에 절을 더하지 않으며, 해당 없는 절은 통째로 뺍니다. spawn 메시지의 확인 요청은 판정 입력이므로 **판정이 바뀐 것만** 적고, 돌린 명령은 반환 형식의 `검증` 줄에 적습니다.

```
Closes #<이슈>

## 무엇을 바꿨나
- 판정과 그 사유. 코드 동작을 옮기지 말고 자리를 가리킨다(`경로#시그니처`, 표기는 [documentation](/memory/workflow/documentation/memory.md) 「Evidence portability」).

## 수용 기준
- 이슈가 준 명령과 base/head 결과.

## 안 고친 것
- 무엇을 · 왜 · 어디서 추적하나.

## 뒤집히는 조건
- 이 판단이 무엇을 보면 뒤집히나.

## 못 잰 축
- 무엇을 왜 못 쟀나.

## 문서화 impact
- 트리거가 있나 · 어느 SOT 를 갱신했나 · 없으면 왜 없나.
```

push 전에 분량 cap(8,000자)을 직접 확인합니다.

```bash
printf '%s' "$BODY" | bash scripts/check-review-size-cap.sh 'pr body'
```

## 중단 조건

- 라운드 회고 트리거(리뷰어 §3 정지 요구 또는 `Stop at review round 3` red이면서 `reflect:done` 미부착), 사용자 명시 거부, main 직접 push 요구, 비-squash 머지 지시, GPG pinentry 실패, `needs:user` 발생 시 멈춥니다.
- push reject는 즉시 중단 사유가 아니므로 [recovering-push-rejects](/.agents/skills/recovering-push-rejects/SKILL.md) 4-step을 먼저 수행합니다.
- 게이트 라운드 번호는 직접 세지 않고 `review-gate`의 `Count review rounds by head OID` 로그를 읽습니다.

## 반환 형식

```
- 변경 파일: <path> (한 줄씩)
- 커밋: <sha> <제목>
- push: <ls-remote 로 대조한 원격 SHA>
- PR: #<번호>
- 검증: 돌린 명령 → 결과 / 못 돌린 것 → 이유
- 주장 근거: <body 에 남은 주장> — <만든 명령> → <출력 요약> (없으면 "없음")
- 남은 위험: 없으면 "없음"
```
