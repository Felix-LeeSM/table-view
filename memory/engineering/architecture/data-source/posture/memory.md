---
title: Data Source Runtime Posture
type: Architecture
description: MSSQL, Oracle, Redis/Valkey, Elasticsearch/OpenSearch 및 미지원 후보 DBMS의 아키텍처 경계 요약을 정의합니다.
tags: [layer:L2, topic:data-source-posture]
updated: 2026-11-19
surface: src-tauri/table-view-core/src/db/**
task: data-source, posture, support-claim, capability
keywords: Runtime Posture, separate contracts, MSSQL, T-SQL, Oracle, PL/SQL, Redis, Valkey, Elasticsearch/OpenSearch, _delete_by_query, Safe Mode confirm gate, Runtime Happy Path
---

# Data Source Runtime Posture

아키텍처 경계 요약입니다. 제품 지원 문구와 세부 증거는 [docs/product/README.md](../../../../../docs/product/README.md)가 소유합니다.

- **MSSQL**: lifecycle, bounded query/result, PK row edit, bounded structured table/index/constraint DDL, catalog/workbench metadata, Runtime Happy Path smoke, cached catalog completion, bounded static parser/Safe Mode 활성. TLS-required 워크플로, SQLCMD/admin/security/backup/jobs/users/roles, instance discovery, 전체 T-SQL parity는 별도 계약입니다.
- **Oracle**: service-name·SID·wallet-mTLS·TNS connect descriptor·wallet-less 1-way TCPS(`connect_config` 단일 신뢰 경계), bounded catalog/query/cancel/tabular, key-projected `editRows`, bounded structured DDL, service-name database switching(SID·TNS 프로필 fail-closed, `CDB$ROOT`/`PDB$SEED` 제외), read-only trigger/PL/SQL source, Runtime Happy Path smoke 활성. `tnsnames.ora` alias, skip-verify TLS(드라이버 미지원), raw DDL/admin, trigger/PL/SQL 작성, 전체 parser/completion은 별도 계약입니다.
- **Redis / Valkey**: bounded 연결, key browse, value preview, command-query 활성. Redis는 지원 패널 경로의 직접 key mutation 제어 활성. Valkey는 별도 증거 전까지 직접 mutation 제어와 전체 Redis 호환을 주장하지 않습니다.
- **Elasticsearch / OpenSearch**: live HTTP 연결, catalog/index detail, bounded live `_search`, backend Search DSL 검증, Runtime Happy Path smoke, delete-by-query safety plan 및 Safe Mode confirm gate 뒤의 live `_delete_by_query` 활성. index/settings admin API와 wildcard/`_all` 삭제는 보류입니다.
- **미래 후보**: Cassandra/Scylla, DynamoDB, graph, vector, stream은 필수 계약 확정 전까지 active `DatabaseType`/runtime에 추가하지 않습니다.

## 관련

- [data-source](../memory.md) · [adding](../adding/memory.md)
