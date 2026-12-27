---
type: ProductReference
title: KV And Search Source Support Breakdowns
description: Redis, Valkey, Elasticsearch/OpenSearch의 runtime, parser/safety, completion, fixture/live 증거 분리 기준을 정리합니다.
tags: [layer:L3, topic:query-language]
updated: 2026-11-19
---

# KV And Search Source Support Breakdowns

[`query-language-support.md`](query-language-support.md)의 하위 페이지입니다.

## Redis Command

- **Runtime**: connection, DB/key scan, 값 미리보기, `KvMutationPanel`, `useQueryExecution -> executeKvCommand` dispatch 활성.
- **Parser / safety**: 백엔드 allowlist로 read/write/TTL/stream/destructive 분류, 단일 키 `DEL`/`PERSIST`는 exact `confirmKey` 필수, 미지원 명령군 거부.
- **Completion**: Rust/WASM(`redis-command-core`) 허용 목록 어휘 + 현재 DB 첫 페이지 scan-cache 기반 타입별 키 제안(캐시 실패 시 비차단 fallback).
- **Evidence**: `e2e/fixtures/redis/kv/seed.json`을 쓰는 Runtime Happy Path가 connect/scan/preview/`GET`/guarded string write/TTL/exact-key delete 검증.

## Valkey Redis Compatibility Boundary

- **Runtime & Compatibility**: connection, key scan, 값 미리보기, bounded stream reader, Redis 호환 allowlist 명령 실행, Redis와 동일한 string/hash/list/set/zset `KvMutationPanel` 쓰기(#1075), proven-row 자동완성 활성. `e2e/fixtures/valkey.redis-compatibility.json`이 proven/candidate/rejected 행을 구분하며, Valkey collection-write smoke와 전체 Redis 호환은 미청구.
- **Rejected**: admin/server-control, 광범위 destructive, cluster, pub/sub, modules, scripting, consumer-group은 범위 밖.

## Search DSL

- **Runtime**: Elasticsearch/OpenSearch live HTTP 연결, index-catalog-first 사이드바, lazy detail 조회, bounded `_search`, `_search` `profile` ExplainViewer(#2153/#2198), delete-by-query preview + Safe Mode confirm 뒤 live `_delete_by_query` 실행(#1076), Runtime Happy Path smoke 활성.
- **Parser / safety**: 백엔드 요청 검증기가 허용된 query/filter/aggs와 boolean `profile` 플래그만 통과시키고 미지원 키·raw/admin 타깃·wildcard 삭제를 사전 거부.
- **Completion**: product-scoped catalog/mapping 기반 bounded TS 자동완성(language-core 소유권·`_explain`·index/settings admin API·observability는 보류).
- **Fixture / live evidence**: `e2e/fixtures/{elasticsearch,opensearch}/search/seed.json`은 계약 증거이며, wired smoke가 live 런타임 증거.
