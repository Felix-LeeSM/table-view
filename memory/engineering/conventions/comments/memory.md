---
title: 코드 주석 원칙
type: Convention
description: 영어 주석 통일, 메타·서사 금지, 출처 포인터 규칙, 테스트 머리 주석 날짜 보존 기준을 정의합니다.
tags: [layer:L2, topic:comments]
updated: 2026-11-19
task: comments, 주석, comment-style, comment-sweep, tsdoc, doc-comment
surface: '**/*.ts, **/*.tsx, **/*.rs, e2e/**'
keywords: 주석, comment, TSDoc, doc comment, sprint 서사, 리뷰 라운드 서사, caller count, 메타 주석, 출처 포인터, TODO, FIXME, 영어 주석, 테스트 머리 주석, 날짜
---

# 코드 주석 원칙

코드 주석 작성과 다듬기 스윕의 L2 계약입니다. 제거·보존 분류의 세부 기준은 [god-file](../refactoring/god-file/memory.md)가 소유합니다.

## 원칙

1. **영어 통일·간결 유지**: 주석은 영어로 쓰며 두 언어 이중 서술을 금지합니다. 한 줄 설명 주석은 유지하고 정보 없는 장황함만 제거합니다.
2. **내용은 코드가 말하지 않는 것**: why, 외부 제약(DBMS 방언·드라이버·OS 차이), 불변식·호출자 의무(`MUST`/`NEVER`), 경고를 적습니다.
3. **외부 사실은 검증 가능한 포인터**: `#NNNN`, `ADR NNNN`, `경로#시그니처`(의존성 소스는 lock 버전 포함), 설계 문서 절을 붙입니다. 표기와 이유는 [documentation](../../../workflow/documentation/memory.md) 「Evidence portability」가 소유하고, `scripts/check-signature-refs.ts`가 집행합니다.
4. **메타·서사 금지**: sprint 번호 서사, 리뷰 라운드 서사(`scripts/check-round-narrative.sh`), caller count, 라인 수는 쓰지 않습니다. 이슈/PR 번호는 회귀 앵커이므로 남깁니다. **테스트 파일과 테스트 블록(E2E 포함)의 머리 주석 `YYYY-MM-DD` 날짜**는 [testing-scenarios](../testing-scenarios/memory.md) P7의 작성 기록이므로 떼지 않습니다.
5. **미완·한계 표기**: `TODO`/`FIXME`/`HACK`를 새로 쓰지 않고 이슈 번호와 남은 항목 한 문장으로 적습니다. 자세한 한계는 `docs/product/known-limitations-*.md`로 보냅니다.
6. **반복 금지·형식 유지**: 같은 지식은 가장 가까운 공통 자리 한 곳에 쓰고 나머지는 참조합니다. 테스트 파일 헤더(`Purpose`/`Reason`), 파일 내 통일된 구획선, `eslint-disable` 사유 주석은 유지합니다.

## 다듬기 스윕 범위

- 포함: 메타 접두사·서사 제거(load-bearing 본문 보존), 중복 주석 단일화, 한국어·혼용 주석의 영어 전환.
- 제외: 한 줄 설명 주석 삭제.

## 관련

- [god-file](../refactoring/god-file/memory.md) · [conventions](../memory.md)
