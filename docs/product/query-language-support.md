---
type: ProductReference
title: Query Language Support
description: QUERY_LANGUAGE_REGISTRY의 active 4종·deferred 7종 언어 소유권 표와 제품 지원 경계를 정의합니다.
tags: [layer:L3, topic:query-language]
updated: 2026-11-19
---

# Query Language Support

현재 사용자에게 보이는 쿼리 언어 지원 범위의 L3 SOT입니다. 엔지니어링 소유권 규칙은 [`memory/engineering/architecture/query-language/memory.md`](/memory/engineering/architecture/query-language/memory.md)를 봅니다.

## Ownership Snapshot

| QueryLanguageId | Lifecycle | Parser owner | Completion owner | Fallback policy | Safety analyzer |
|---|---|---|---|---|---|
| `sql` | `active` | `rust-wasm-language-core` | `rust-wasm-language-core` | `compatibility-mirror` | `rust-wasm-language-core` |
| `mongosh` | `active` | `rust-wasm-language-core` | `rust-wasm-language-core` | `compatibility-mirror` | `rust-wasm-language-core` |
| `redis-command` | `active` | `future-language-core-contract` | `rust-wasm-language-core` | `none` | `profile-safety-policy` |
| `search-dsl` | `active` | `future-language-core-contract` | `typescript-runtime-adapter` | `none` | `profile-safety-policy` |

| QueryLanguageId | Lifecycle | Parser owner | Completion owner | Fallback policy | Safety analyzer | Current boundary |
|---|---|---|---|---|---|---|
| `cql` | `deferred` | `future-language-core-contract` | `future-language-core-contract` | `not-implemented` | `profile-safety-policy` | Cassandra/Scylla profiles are not active; future promotion assigns CQL to Rust/WASM language-core. |
| `partiql` | `deferred` | `future-language-core-contract` | `future-language-core-contract` | `not-implemented` | `profile-safety-policy` | DynamoDB is candidate-only (native API-first); PartiQL stays deferred. |
| `cypher` | `deferred` | `future-language-core-contract` | `future-language-core-contract` | `not-implemented` | `profile-safety-policy` | Graph profiles are not active; future promotion is Cypher-first. |
| `gql` | `deferred` | `future-language-core-contract` | `future-language-core-contract` | `not-implemented` | `profile-safety-policy` | Graph profiles are not active; GQL stays deferred behind Cypher-first. |
| `gremlin` | `deferred` | `future-language-core-contract` | `future-language-core-contract` | `not-implemented` | `profile-safety-policy` | Graph profiles are not active; Gremlin stays deferred behind Cypher-first. |
| `vector-query` | `deferred` | `future-language-core-contract` | `future-language-core-contract` | `not-implemented` | `profile-safety-policy` | Vector profiles are not active; cloud providers require separate `cloud-api` decision and threat-model handoff. |
| `stream-command` | `deferred` | `future-language-core-contract` | `future-language-core-contract` | `not-implemented` | `profile-safety-policy` | Stream profiles are not active; bounded command or typed API dispatch must be decided first. |

## 하위 상세 페이지

- [`query-language-support-surface-matrix.md`](query-language-support-surface-matrix.md): DBMS별 지원·경계 매트릭스
- [`query-language-support-sql-breakdowns.md`](query-language-support-sql-breakdowns.md): PostgreSQL, MySQL, MariaDB 상세
- [`query-language-support-kv-search-breakdowns.md`](query-language-support-kv-search-breakdowns.md): Redis, Valkey, Search DSL 상세

## 공통 경계

- 최종 실행 판정은 DB 서버가 하며, 클라이언트 파서·자동완성·Safe Mode는 구조적으로 이해하는 부분집합만 지원합니다.
- RDBMS 쿼리 IPC는 `src/lib/tauri/query.ts`에서 `tabular` result envelope로 정규화합니다.
- MongoDB는 임의 JS 실행을 금지하고 화이트리스트 `db...` 표현식만 dispatch하며, transaction helper(`startSession` 등)는 파싱 시 거부합니다.
- `redis-command` 어휘는 Rust `redis-command-core`(WASM 산출물)가 소유하며, Valkey는 검증된 로컬 런타임 행만 자동완성합니다(`e2e/fixtures/valkey.redis-compatibility.json`).
- `search-dsl`은 백엔드 검증기와 bounded TS 자동완성을 제공하며, live `_delete_by_query` 실행은 Safe Mode confirm gate 뒤에서 지원하고 index/settings admin 실행은 보류입니다.

## Related

- [`known-limitations.md`](known-limitations.md) · [`../roadmap/follow-up-queue.md`](../roadmap/follow-up-queue.md) · [`../ROADMAP.md`](../ROADMAP.md)
