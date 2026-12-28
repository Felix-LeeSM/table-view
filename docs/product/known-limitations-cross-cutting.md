---
type: ProductReference
title: "Known Limitations: Cross-Cutting Data Source Boundaries"
description: 자격증명, 백업·복구, Safe Mode·read-only·TLS sslMode, E2E smoke 범위, 어댑터·결과·ERD·필터 공통 경계를 정리합니다.
tags: [layer:L3, topic:product-limitations]
updated: 2026-11-19
---

# Known Limitations: Cross-Cutting Data Source Boundaries

단일 엔진에 속하지 않는 공통 제품 경계입니다. 인덱스는 [`known-limitations.md`](known-limitations.md)를 봅니다.

## 자격증명 · 백업 및 복구

- **Import/Export 프라이버시**: 암호화 JSON 봉투에 연결 비밀번호와 DuckDB 세션 파일 등록 정보는 포함하지 않습니다(가져오기 후 재입력·재등록 필요).
- **백업(`connections.json.bak`, #2183)**: 앱 데이터 디렉터리에 1세대 백업만 유지하며 `connections.json`이 사라졌을 때만 복구합니다. 파싱 실패(corrupt) 경로는 백업을 참조하지 않고 `connections.json.corrupt-<timestamp>`로 격리한 뒤 빈 상태로 부팅합니다.

## 보안 · Safe Mode · Read-Only · TLS (`sslMode`)

- **백엔드 Safe Mode 및 Read-Only Chokepoint**: RDB Safe Mode와 연결별 `read_only`(#1529, dry-run 포함)는 Rust IPC chokepoint가 SQLite 저장 값을 다시 읽어 강제합니다. 미설정 `environment`는 비-운영(allow)으로 처리하며(#1114), raw SQL/MQL 에디터는 info 초과 모든 tier에서 preview 다이얼로그를 엽니다(#2375). Redis 콘솔은 `DEL`, `HDEL`, `LREM`, `SREM`, `ZREM`, `XDEL`, `XTRIM`에 대해 모든 Safe Mode tier에서 `ConfirmDestructiveDialog`를 엽니다(#2421, #2513). RDB SQL 분류기는 미인식 구문을 `other`/info(fail-open)로, Oracle은 범위 밖을 fail-closed로 처리합니다.
- **통일 TLS `sslMode` (ADR 0058, #1649)**: `disable`/`prefer`/`require`/`verify-ca`/`verify-full` + 선택 `caCertPath`를 저장합니다. `verify-ca`는 PG/MySQL/MariaDB(rustls)·MSSQL(native-tls)에서는 기본 root에 CA를 추가하고, Oracle에서는 번들 root를 대체합니다. MongoDB/Redis/Valkey/ES/OpenSearch는 아직 `caCertPath`를 무시하고 기본 public root로 검증합니다. Oracle은 `require`를 거부하며 wallet과 TLS posture 동시 지정을 거부합니다(#2154). `caCertPath`는 export 시 제거되며, 알 수 없는 `sslMode` 문자열은 전체 `connections.json`을 corrupt 격리합니다. 클라이언트 인증서·TOFU pinning·CA 파일 피커 UI는 후속입니다.

## Runtime E2E Smoke Coverage

GitHub Runtime Happy Path는 Ubuntu에서 PostgreSQL, MySQL, MariaDB, SQLite, DuckDB, DuckDB file analytics, MongoDB, Redis, Valkey, Elasticsearch, OpenSearch, MSSQL, Oracle smoke spec을 실행합니다.

- PostgreSQL smoke covers connect/browse/edit/query, Explain, extension completion, Safe Mode, and table-plus-index DDL; it does not widen roles/users, extension management, profiler, import/export, broader admin, or broader structured DDL parity.
- SQLite smoke covers deterministic file create/open, table browse, read query, writable DML, row edit, bounded structured table creation with schema refresh proof, read-only write rejection, and internal app-state DB rejection.
- MySQL/MariaDB, DuckDB, MSSQL, Oracle, MongoDB, Redis, Valkey, Elasticsearch/OpenSearch smoke는 각 엔진의 대표 bounded 경로만 검증하며 macOS/Windows host-native smoke는 보류입니다.

## 어댑터 · 결과 · ERD/SchemaGraph · 필터 연산자

- **어댑터·워크스페이스**: `AppState::active_adapter`가 짧은 lock으로 `Arc`를 복제하므로, 쿼리 실행 직전 동시 DB 전환 시 `expected_database` 가드는 best-effort입니다.
- **쿼리 결과**: `tabular`/`document`는 `QueryResultGrid`, Search는 전용 typed 렌더러를 쓰며 범용 KV/stream/metrics 그리드 투영은 없습니다.
- **ERD / SchemaGraph**: `@xyflow/react` + `elkjs` `layered` 레이아웃, 3단계 시맨틱 줌, 카탈로그 FK cardinality(1:1/1:N/N:M), cached schema diff 배지·테두리, 가상 FK(`erd_virtual_fk:<conn>:<db>`, ADR 0055, 점선·리셋만 지원·창 간 리셋 수렴 미지원)를 제공합니다. 노드 위치 영속, 가상 FK 개별 편집·undo, data compare는 후속입니다.
- **CHECK 및 그리드 필터**: CHECK 식은 raw SQL로 표시합니다. `ILIKE` 등 방언별 연산자는 `SqlDialectCapabilities`로 숨기며(`LOWER` 재작성 미수행), 지원하지 않는 연산자가 어댑터에 도달하면 해당 조건을 제외합니다.

## Related

- [`known-limitations.md`](known-limitations.md) · [`current-support-snapshot.md`](current-support-snapshot.md) · [`../ROADMAP.md`](../ROADMAP.md)
