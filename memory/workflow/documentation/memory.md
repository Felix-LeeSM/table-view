---
title: Documentation Impact Gate
type: WorkflowRule
description: 문서화 필요 트리거, 기존 SOT 라우팅, 증거 이식성, 산문·수치 제약을 정의합니다.
tags: [layer:L1, task:documentation]
updated: 2026-11-19
task: documentation, docs, pr, review, delivery
keywords: 문서화, documentation impact, Reviewer 판정, SOT 라우팅, evidence portability, repo-relative, 결정만 적는다, 개수 서술, 가변 상태, 조회 명령, 앵커, merge-base, 원문자 금지, ADR 동결, 시그니처 참조, 줄 번호 참조 금지, line-ref-pattern, docs:refs
---

# Documentation Impact Gate

모든 PR은 문서화 필요 여부와 갱신한 기존 SOT 경로를 PR body의 「문서화 impact」 절에 적습니다. 새 문서 생성은 마지막 선택지이며 기존 체계를 우회하지 않습니다.

## 문서화 필요 트리거

- 사용자 가시 동작 변경(UI 흐름, 단축키, 경고/확인, 기본값)
- contract 변경(IPC payload, store/hook API, enum, SQL kind/severity)
- workflow·rule·safety·security·운영/검증·architecture 불변식 변경
- deferred risk 또는 follow-up 발생

트리거가 없으면 "작아서"가 아니라 "test-only, public behavior 0"처럼 근거를 적습니다.

## 기존 SOT 라우팅

| 내용 | SOT |
|---|---|
| 반복 적용 규칙(workflow, engineering, product, runbook) | `memory/**/memory.md` |
| 현재 사용자 가시 제한·제품 상태 | `docs/product/**` (per-source는 `known-limitations-{rdbms,non-rdbms,cross-cutting}.md`) |
| 미래 목표·승격 순서·follow-up | `docs/ROADMAP.md` · `docs/roadmap/follow-up-queue.md` |
| 개발·릴리스·검증 절차(사람용) | `docs/contributor-guide/**` |
| 살아 있는 아키텍처 결정 | `docs/decisions/` (본문은 첫 커밋 시점 동결. 기계 집행은 ADR frontmatter 외 없음) |
| 과거 사건·retired 기록 | `docs/archives/**` |

임시 `docs/<new-area>/`는 SOT가 아니므로 생성 전 PR body에 owner SOT, retire 조건, 흡수 계획을 적고 사용자 승인을 받습니다.

## Evidence portability

PR body, 리뷰 코멘트, scorecard, handoff, `.md` 문서와 코드 주석에는 GitHub에서 열리는 repo-relative `경로#시그니처`와 GitHub URL만 씁니다. `/Users/...`, `/tmp/...`, `file://...`, `worktrees/...`, `clones/...` 경로는 금지합니다.

- **표기**: `<경로>#<시그니처>`다. 시그니처는 대상 파일에 바이트 그대로 있는 문자열이고, 공백이 들면 코드 스팬으로 감쌉니다(`scripts/check-signature-refs.ts#export function collectSources`). 대상이 `.md`면 시그니처 대신 heading anchor를 씁니다(`memory/workflow/documentation/memory.md#evidence-portability`). 코드 스팬 없는 bare 참조는 시그니처가 공백 없이 한 토큰일 때만 쓰고, 뒤에 공백과 낱말이 오면 걸립니다.
- **여는 법**: `grep -nF '<시그니처>' <경로>`로 연다. 경로 뒤에 콜론이나 `#L`로 줄 번호를 붙이는 참조는 쓰지 않습니다 — 파일이 바뀌면 조용히 거짓이 되고 `grep`으로 열리지 않습니다. 동결 커밋을 가리키는 permalink의 줄 번호도 같은 이유로 쓰지 않습니다.
- **집행**: 판정 패턴은 `scripts/line-ref-pattern.txt`의 ERE 한 줄입니다. `scripts/check-signature-refs.ts`가 코드 주석과 문서의 인라인 코드·링크 대상을 보고(`pnpm docs:refs`), `PR Body Contract`와 `review-gate`가 같은 패턴을 PR body와 scorecard에 `grep -E -f`로 돌립니다. 문서 쪽은 펜스 코드 블록과 산문을 보지 않습니다.
- **harness 기본 지시**: harness가 코드 위치를 파일 경로 뒤에 콜론과 줄 번호를 붙여 적도록 기본 지시를 내려도 이 저장소에서는 따르지 않습니다. 위 표기가 우선합니다.

## 결정만 적는다

- **남길 것**: 판정과 사유, 안 고치기로 한 항목과 사유, 판단이 뒤집히는 조건, 못 잰 축과 사유, 게이트·수용 기준 통과 여부, 결론 수치와 그 수치를 만든 명령 한 줄.
- **뺄 것**: 재현 서사, 판정이 안 바뀐 확인 나열, 코드 동작을 옮겨 적은 산문(대신 `경로#시그니처` 지목), 같은 사실의 중복 사본.
- 검사가 없는 조건 산문이 세 라운드 연속 blocking을 만들면 그 서술을 제거합니다.
- 닫힌 목록을 새로 적을 때 기존 필수 절까지 닫아 버리지 않도록 대체가 아니라 병존으로 명시합니다.
- 번호 매기기에 원문자(①②③)를 쓰지 않고 ASCII `1.` 형식을 씁니다.

## 개수 서술 대신 자리를 나열한다

PR body, 커밋 메시지, 소스 주석, scorecard, 이슈 본문, squash body 어디서든 "N개뿐", "넷이다" 같은 닫힌 개수 서술 대신 자리를 나열합니다. 수 자체가 결론이면 그 수를 만든 명령을 붙입니다([implementation](../implementation/memory.md) §5).

## 가변 상태는 값이 아니라 조회 명령으로 쓴다

내 diff 밖의 산출물을 열어야 나오고 앵커(`git show <rev>:<path>`, `$(git merge-base origin/main HEAD)`, 머지된 PR의 `mergeCommit`·`base.sha`)에 걸려 있지 않은 값(열린 이슈/PR 상태, 움직이는 ref의 head SHA, 다른 노드 보고에서 옮겨 적은 값)은 값 대신 조회 명령을 적습니다.

## Reviewer 판정

리뷰어는 다음을 blocking으로 판정합니다([review](../review/memory.md) 「행동 계약」).

- 문서화 트리거가 있는데 어떤 SOT도 갱신하지 않음
- 기존 SOT 대신 새 backlog/plan 디렉터리를 만들고 retire 조건을 적지 않음
- workflow·rule 변경인데 `memory/workflow/**` 갱신이 없음
- PR에서 열리지 않는 로컬 절대 경로를 근거로 사용(`PR Body Contract` 잡이 PR body의 리터럴 패턴을 검사하며, 나머지 채널과 body 편집 후 변경은 이 게이트가 판정)

## 관련

- [delivery](../delivery/memory.md) · [review](../review/memory.md) · [pr-artifacts](../pr-artifacts/memory.md) · [git-policy](../git-policy/memory.md)
