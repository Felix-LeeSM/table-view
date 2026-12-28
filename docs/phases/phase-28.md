---
type: PlanningSnapshot
title: "Phase 28: MongoDB Full Support (Historical)"
description: 2026-05-14 grill 결정과 2026-05-22 re-baseline 기준 MongoDB full-support 13개 slice 계획을 보존하는 사람용 문서입니다.
tags: [layer:human, topic:phases]
updated: 2026-11-19
---

# Phase 28: MongoDB Full Support

> **상태: historical planning inventory (2026-05-22 re-baseline).** 현재 MongoDB 지원 범위는 [`docs/product/README.md`](../product/README.md)와 [`docs/product/known-limitations-non-rdbms.md`](../product/known-limitations-non-rdbms.md)가 소유합니다. grill 결정 원문은 [`docs/archives/roadmaps/memory-roadmap/phase-28-mongo-full-support/memory.md`](../archives/roadmaps/memory-roadmap/phase-28-mongo-full-support/memory.md)에 보존되어 있습니다.

## Re-baseline 핵심 원칙

- Rust/WASM completion SOT는 `src-tauri/mongosh-parser-core/src/completion.rs`이며 TS 어휘는 로딩 전 fallback 전용입니다(ADR 0045).
- 임의 JavaScript 실행은 금지하고 화이트리스트 `db.coll.method(args)`만 typed dispatch합니다.

## Historical Slice 분해 (A~M)

| Slice | 범위 | 핵심 |
|---|---|---|
| A (A1~A5) | Unified mongosh editor | Find/Aggregate 토글 제거, Rust/WASM 라우팅, `+ Insert` 4섹션 dropdown |
| B · C | DataGrid Filter(13 operators) · Multi-column Sort | RDB와 레이아웃·정렬 헤더 통합 |
| D · E · F | Hide column · Schema accumulator · Nested 1-depth expand | `(connId,db,coll)` 영속, `_id` 우선 컬럼 누적, dot-notation `$set` 편집 |
| G · H | BSON type editor(ObjectId/ISODate/Decimal128/BinData) · Field projection | ISODate는 RDB TIMESTAMP와 공유, `Fields` 다이얼로그로 transport 제외 |
| I | bulkWrite + transaction 토글 + `_id` 차단 + `$set`/advanced 연산자 | DataGrid Commit 및 QuickLook 편집 흐름 |
| J · K | Indexes(`$indexStats` Ops/Since) · Validator(`$jsonSchema`) · Views | StructurePanel·사이드바 패러다임 분기 |
| L · M | Collection DDL(Standard/Capped/Time-series) · DB create/drop | 생성·이름 변경·삭제 확인 모달 |

## Out of Scope

Sample preview(Q22), Change streams `watch()`(Q23), Multi-doc transaction(Q25), `mongodump`/`mongorestore`(Q33), GridFS(Q34), User/Role·추가 Auth(Q30/Q31, 별도 threat-model 선행), U1~U5 통합 후속([`unified-followups/memory.md`](../archives/roadmaps/memory-roadmap/unified-followups/memory.md)).
