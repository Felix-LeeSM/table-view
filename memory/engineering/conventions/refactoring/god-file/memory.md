---
title: God file 시퀀스
type: Convention
description: 700줄 임계 감지, 주석 메타 제거 및 load-bearing WHY 보존 분류, check-round-narrative CI 게이트 규칙을 정의합니다.
tags: [layer:L2, topic:god-file]
updated: 2026-11-19
task: refactor, god-file, comment-cleanup, decomposition
surface: '**/*.ts, **/*.tsx, **/*.rs'
keywords: God file, 700줄, max-lines, too_many_lines, 주석 단순화, sprint history 메타, load-bearing WHY, 5+ commit, 리뷰 라운드 서사, check-round-narrative
---

# God file 시퀀스

파일이 **700줄 이상**이면(ESLint `max-lines: 700` warn) (1) 주석 메타 단순화 → (2) 그래도 700줄 이상이면 [decomposition](../decomposition/memory.md)의 5+ commit 시퀀스로 분해합니다.

## 주석 분류

### 제거 — rot 빠른 메타

- `Sprint NNN — ...` 이력 서술, `extracted from N-line god file`, `AC-NNN-NN`, 라인 수·카테고리·테스트 카운트·caller list("N call sites").
- **리뷰 라운드 서사**: 몇 라운드에 무엇을 고쳤다는 서사는 PR/scorecard가 SOT이며 `src/`, `src-tauri/`, `e2e/`는 `scripts/check-round-narrative.sh`가 CI에서 차단합니다(#2114). 이슈·PR 번호는 회귀 앵커이므로 남기고, 리뷰가 아닌 회차는 `pass N`으로 씁니다.

### 보존 — load-bearing WHY

- 불변식(race guard, stale-response drop), 숨은 제약(OS·Radix·jsdom quirk), 비자명 근거(4px threshold, `exhaustive-deps` 사유), 사양 외 정렬 의존성(`tokio::select!`).
- 테스트 파일의 `Reason`/`Date`/`Purpose` 머리 주석은 건드리지 않습니다.

## 작업 단위 및 검증

- 디렉터리 트리 단위로 커밋하며(`docs(comments): trim sprint-history narrative in <area>`), 매 커밋 전 `pnpm tsc --noEmit && pnpm lint && pnpm vitest run <touched-tree>`를 통과시킵니다.

## 관련

- [refactoring](../memory.md) · [decomposition](../decomposition/memory.md) · [comments](../../comments/memory.md)
