---
type: PlanningSnapshot
title: "Phase 32: Query/Workbench Parity Ladder (Historical)"
description: DBMS lane별 query/workbench parity gate와 extension capability pack opt-in 원칙을 보존하는 사람용 역사 스냅샷입니다.
tags: [layer:human, topic:phases]
updated: 2026-11-19
---

# Phase 32: Query/Workbench Parity Ladder

> **상태: historical strategy snapshot.** 현재 지원 범위는 [`docs/product/README.md`](../product/README.md), 미래 우선순위는 [`docs/ROADMAP.md`](../ROADMAP.md)가 소유합니다.

## 목표 및 Historical Lane 순서

새 `DatabaseType` 승격 전 기존 DBMS의 query/workbench parity(connect/browse/query/edit/safe commit, parser/Safe Mode, installed extension completion, fixture/E2E smoke, 경량 EXPLAIN)를 닫습니다. Full admin parity는 별도 선택 전까지 범위 밖입니다.

- Historical lane 순서: PostgreSQL → MySQL/MariaDB → SQLite/DuckDB → MongoDB → Elasticsearch/OpenSearch → MSSQL/Oracle.

## Extension Capability Pack 원칙

1. DBMS에서 설치된 capability를 감지합니다.
2. 알려진 capability에 한해 curated completion pack(`pgcrypto`, `uuid-ossp`, `postgis`, `pgvector`, `citext`, `hstore`, `pg_trgm` 등)을 활성화합니다.
3. 미지 capability는 `detected-but-unpacked`로 표시하고, 미설치 pack은 제안하지 않습니다.
