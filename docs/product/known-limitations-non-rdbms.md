---
type: ProductReference
title: "Known Limitations: Non-RDBMS And Search Sources"
description: Redis, Valkey, MongoDB, Elasticsearch/OpenSearch 및 candidate-only 소스의 현재 제한과 지원 경계를 정리합니다.
tags: [layer:L3, topic:product-limitations]
updated: 2026-11-19
---

# Known Limitations: Non-RDBMS And Search Sources

KV, Document, Search 엔진 및 candidate-only 소스의 지원 경계입니다. 인덱스는 [`known-limitations.md`](known-limitations.md)를 봅니다.

## Redis

연결, key scan, 타입별 값 미리보기, bounded stream reader, string/hash/list/set/zset 편집 제어(HSET/HDEL, LPUSH/RPUSH/LSET/LREM, SADD/SREM, ZADD/ZREM — 삭제는 Safe Mode ConfirmDestructiveDialog 경유), allowlist 기반 명령 실행·자동완성, Runtime Happy Path smoke를 지원합니다. JSON string/ReJSON 단일 값과 hash field/list element JSON 값은 인라인 트리 편집(`SET`/`JSON.SET`/`HSET`/`LSET` 전체 덮어쓰기, last-writer-wins, JSON 정규화 및 `.`/`[`/`]` 키 한계)을 지원합니다. Stream은 `XADD`, `XDEL`, `XTRIM MAXLEN`(exact count만 허용, `.arg()` 개별 인코딩) 및 copy-to-form(#1683)을 지원합니다. 전체 Redis CLI/admin, language-core 파서, consumer-group UI, multi-key 파괴 명령, cluster/pubsub/modules는 범위 밖입니다.

## Valkey

Redis와 동일한 string/hash/list/set/zset `KvMutationPanel` 쓰기 표면(#1075), JSON 트리 인라인 편집, stream 쓰기(`XADD`/`XDEL`/`XTRIM MAXLEN`, #1683), proven-row 명령 자동완성, Runtime Happy Path smoke(`e2e/fixtures/valkey/kv/seed.json`)를 지원합니다. Full Redis compatibility, CLI/admin parity, cluster/pubsub/modules, and consumer-group flows remain out of scope. `e2e/fixtures/valkey.redis-compatibility.json`은 검증된 행과 거부된 명령군을 구분합니다.

## MongoDB

검증된 whitelisted document 워크플로(catalog, catalog-aware 자동완성, row-edit MQL preview, bulk delete/update preview, destructive 확인, read-only `runCommand` allowlist, transaction-helper 차단)와 Runtime Happy Path smoke를 지원합니다. Grid bulk commit은 순차 비-트랜잭션이며 부분 실패 시 적용된 항목만 pending에서 제거합니다(#1440). Arbitrary JavaScript shell execution, shell helpers, unsupported cursor helpers, multiple statements, cross-db shell navigation, server-version feature promotion gates, native document-first result panels, and full-support parity remain out of scope.

## Elasticsearch / OpenSearch

두 제품 모두 URL/auth/TLS live HTTP 연결, product/version 감지(OpenSearch는 ES 엔드포인트 거부), index-catalog-first 사이드바(mappings/settings/analyzers/templates/samples는 선택 인덱스 lazy 로드), bounded live `_search`, `_search` `profile` ExplainViewer(#2153/#2198), delete-by-query preview와 Safe Mode confirm gate 뒤의 live `_delete_by_query` 실행(#1076, wildcard/`_all` 거부), bounded Search DSL 자동완성, Runtime Happy Path smoke를 지원합니다. Search fixture files are contract evidence and do not promote unwired Search paths to live runtime support. Full language-core parser/completion ownership, `_explain` 엔드포인트, index/settings admin API, global audit/admin/security dashboards는 미지원입니다.

## Wider source candidates

Cassandra/Scylla(`wide-column`), DynamoDB(`cloud-document` + `cloud-api`), Graph(`graph`), Vector(`vector`), Stream(`stream`)은 active `DatabaseType`/runtime/smoke claim이 없는 candidate-only 상태입니다. 클라우드 자격증명·보안 결정 전 threat-model handoff가 필요합니다.

## Related

- [`known-limitations.md`](known-limitations.md) · [`current-support-snapshot.md`](current-support-snapshot.md) · [`../ROADMAP.md`](../ROADMAP.md)
