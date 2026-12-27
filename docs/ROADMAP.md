---
type: Roadmap
title: Table View 장기 로드맵
description: 미래 목표, 지평 순서(H1~H7), 순서 규칙, 결정 게이트, 승격 후보를 관리하는 사람용 전략 문서입니다.
tags: [layer:human, topic:roadmap]
updated: 2026-11-19
---

# Table View 장기 로드맵

미래 목표와 승격 후보를 관리하는 사람용 전략 문서입니다. 현재 제품 상태는 [`docs/product/README.md`](product/README.md)가 소유하고, 실행 상태는 live GitHub milestones/issues가 소유합니다.

## 북극성과 전략 제약

기존 데스크톱 DB 클라이언트 사용자가 연결 → 탐색 → 조회/쿼리 → 편집 → 안전한 검토/커밋 → 서버 상태 확인의 핵심 워크플로를 잃지 않고 Table View로 전환할 수 있게 합니다.

- **Local-first**: 자격증명·히스토리·설정·앱 상태는 명시적 export 없이 로컬에 남깁니다.
- **RDBMS parity 우선**: PostgreSQL → MySQL/MariaDB → SQLite → DuckDB/file analytics 순으로 깊이를 닫습니다.
- **Runtime promotion freeze (ADR 0060)**: 새 `DatabaseType` 추가(Cassandra/Scylla, DynamoDB, graph, vector, stream)는 기존 지원 DBMS 하나가 query/workbench parity에 도달하고 [`adding/memory.md`](/memory/engineering/architecture/data-source/adding/memory.md) 필수 계약을 잠그기 전까지 시작하지 않습니다. 이미 active인 `DatabaseType`의 capability 확장은 freeze 대상이 아닙니다.
- **엔진별 경계**: live `_delete_by_query` 실행은 #1076으로 Safe Mode confirm gate 뒤에서 승격되었으며, Search index/settings admin 실행과 broader Search smoke는 각자의 promotion gate 때문에 deferred입니다. MSSQL과 Oracle은 각각 bounded catalog/query/cancel/tabular runtime 및 edit-row slice를 유지하며 source-specific evidence 없이 claim을 넓히지 않습니다.
- **언어 코어·안전**: SQL/mongosh 파서·자동완성 어휘는 Rust/WASM이 소유하며, 위험한 write는 preview와 Safe Mode 확인을 통과합니다.

## 지평 순서 (H1~H7)

| 지평 | 목표 | 종료 신호 | 상세 |
|---:|---|---|---|
| H1 | Data-source architecture 정렬 | profile·capability·queryLanguage·result envelope 기반 라우팅 완료 | [`h1.md`](roadmap/h1.md) |
| H2 | RDBMS parity | 지원 DBMS 1개 이상 query/workbench parity gate 통과 | [`h2.md`](roadmap/h2.md) |
| H3 | DuckDB + file analytics | `.duckdb` raw SQL, 로컬 CSV/Parquet/JSON/NDJSON preview, SELECT smoke, privacy 경계 green | [`h3.md`](roadmap/h3.md) |
| H4 | RDBMS intelligence | 공유 `SchemaGraph` 기반 ERD, 의존성 뷰, migration impact, cached schema diff | [`h4.md`](roadmap/h4.md) |
| H5 | First-class non-RDBMS | MongoDB, Redis/Valkey, Elasticsearch/OpenSearch bounded 지원과 live `_delete_by_query`(#1076) 정렬 | [`h5.md`](roadmap/h5.md) |
| H6 | 더 넓은 paradigm | MSSQL/Oracle bounded runtime 유지, wider candidate 5종은 계약 확정 전 candidate-only | [`h6.md`](roadmap/h6.md) |
| H7 | 운영·보안·신뢰성 | CI/E2E/security/a11y/perf 게이트와 실제 설정 정렬 | [`h7.md`](roadmap/h7.md) |

후속 실행 대기열은 [`Open Follow-Up Queue`](roadmap/follow-up-queue.md)를 확인합니다. (Refactor 01~05 마일스톤 #572~#576은 모두 종료되었으며 상세 감사 기록은 `docs/archives/audits/`에 보존되어 있습니다.)

## 순서 규칙 및 결정 게이트

1. 새 partial workflow 추가보다 기존 미완성 workflow와 기존 runtime 깊이를 우선합니다.
2. Query/workbench parity는 실행·파서/Safe Mode·자동완성·편집·fixture·E2E·경량 EXPLAIN까지이며 full admin은 별도 선택입니다.
3. Extension/plugin 자동완성은 감지된 known capability pack만 활성화합니다.
4. 새 long-lived state는 SOT, durability, privacy/export, reset-to-default, cross-window sync를 함께 정의합니다.
5. 공유 UI 변경은 해당 표면을 공유하는 모든 패러다임의 회귀 범위를 포함합니다.
6. CLI surface(`tvw`, ADR 0061)는 새 `DatabaseType`을 추가하지 않으므로 runtime freeze와 독립이며, CLI claim은 항상 앱 claim의 부분집합입니다.

승격 전 게이트: 사용자 scope 합의 → `docs/product/**`·`memory/engineering/**` SOT 갱신 확인 → 수용 기준과 검증 명령 확정 → 필요 시 ADR 작성.

## 열린 질문 기본값

- **MariaDB**: 증거가 분리를 요구할 때까지 dialect flag로 MySQL adapter 재사용.
- **DuckDB**: RDBMS + `file` connection kind 유지.
- **Redis/Search**: Search는 `_search` `profile` 뷰어(#2153) 외 `_explain`·observability·admin destructive 정책이 선행 조건.
- **CLI(`tvw`)**: v0.1 SQL 코어 4종 배포 후 REPL·확장·`tvw mcp` 검토.

## 승격 후보 순서 (깊이 우선 권고)

1. One-DBMS query/workbench parity ladder(PostgreSQL → MySQL/MariaDB → SQLite/DuckDB → MongoDB)
2. PostgreSQL · MySQL/MariaDB · SQLite/DuckDB · MongoDB parity hardening
3. RDBMS ERD / `SchemaGraph`
4. Redis/Valkey parity hardening · Search admin HTTP 및 OpenSearch smoke 확장
5. MSSQL·Oracle 잔여 enterprise RDBMS 확장
6. `tvw` CLI v0.1 one-shot surface(ADR 0061, milestone 33.00)
