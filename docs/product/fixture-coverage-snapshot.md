---
type: ProductReference
title: Fixture Coverage Snapshot
description: 지원 DBMS 12종과 candidate 소스의 로컬 fixture 자산 및 현재 런타임 증거 범위를 정리합니다.
tags: [layer:L3, topic:product]
updated: 2026-11-19
---

# Fixture Coverage Snapshot

Fixture 파일 존재만으로는 support claim이 넓어지지 않으며, CI wiring과 runtime smoke가 연결된 범위만 제품 증거로 인정합니다. 토폴로지 SOT는 [`docs/contributor-guide/fixture-test-topology-inventory.md`](../contributor-guide/fixture-test-topology-inventory.md)와 [`memory/engineering/conventions/testing-scenarios/fixtures/memory.md`](/memory/engineering/conventions/testing-scenarios/fixtures/memory.md)입니다.

| Source | Fixture 자산 | 현재 의미 |
|---|---|---|
| PostgreSQL | `e2e/fixtures/postgresql/query/seed.sql` | GitHub Runtime Happy Path 주 RDBMS smoke seed |
| MySQL | `e2e/fixtures/mysql/query/seed.sql` | connect/browse/query/edit/cancel + Structure table/index/FK DDL smoke seed |
| MariaDB | `e2e/fixtures/mariadb/query/seed.sql` | MariaDB 엔진 connect/browse/query/edit/cancel + catalog/DDL smoke seed |
| SQLite | `e2e/fixtures/sqlite/query/seed.sql` | 파일 생성·열기, DML, row edit, read-only·내부 DB 거부 smoke seed |
| DuckDB | `e2e/fixtures/duckdb/query/seed.sql`, `e2e/fixtures/duckdb/file-analytics/sales.csv` | `.duckdb` smoke와 등록 CSV `FILE` analytics smoke 분리 seed |
| MongoDB | `e2e/fixtures/mongodb/document/seed.json` | whitelisted document smoke seed |
| Redis | `e2e/fixtures/redis/kv/seed.json` | DB 2 connect/scan/preview/`GET`/guarded write/TTL/delete smoke seed |
| Valkey | `e2e/fixtures/valkey/kv/seed.json`, `e2e/fixtures/valkey.redis-compatibility.json` | DB 2 smoke seed 및 proven/candidate/rejected 호환성 매트릭스 |
| Elasticsearch | `e2e/fixtures/elasticsearch/search/seed.json`, `e2e/smoke/elasticsearch.spec.ts` | 임베디드 계약 fixture + live HTTP/catalog/`_search`/delete-by-query smoke |
| OpenSearch | `e2e/fixtures/opensearch/search/seed.json`, `e2e/smoke/opensearch.spec.ts` | 임베디드 계약 fixture + live HTTP/catalog/`_search`/delete-by-query smoke |
| MSSQL | `e2e/fixtures/seed.mssql.sql`, `e2e/smoke/mssql.spec.ts` | #903/#907 bounded catalog/query/cancel/tabular/edit-row smoke |
| Oracle | `e2e/fixtures/seed.oracle.sql`, `e2e/smoke/oracle.spec.ts` | #905/#906/#907 `host:port/XEPDB1` bounded runtime smoke |
| Wider candidates | 없음 | active fixture/live 증거 없음 |
