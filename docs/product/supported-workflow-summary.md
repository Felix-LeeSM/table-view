---
type: ProductReference
title: Supported Workflow Summary
description: 지원 DBMS 12종의 현재 사용자 가시 워크플로 요약과 지원 경계를 정리합니다.
tags: [layer:L3, topic:product]
updated: 2026-11-19
---

# Supported Workflow Summary

active connection profile, runtime adapter, parser/safety 경계, fixture/live evidence가 함께 갖춰진 현재 지원 범위입니다.

- **Active 12종**: PostgreSQL, MySQL, MariaDB, SQLite, DuckDB, MSSQL, Oracle, MongoDB, Redis, Valkey, Elasticsearch, OpenSearch.
- **RDBMS workbench**: catalog/tree browse, tabular result, raw query, bounded DML/row edit, Safe Mode confirm. PostgreSQL이 주 parity lane이며, MySQL·MariaDB·SQLite·DuckDB(`.duckdb`와 registered local file analytics 분리)가 각각 Runtime Happy Path smoke를 갖습니다.
- **SQLite / DuckDB 파일 워크플로**: SQLite는 writable-file DML, PK row edit, 네이티브 구조 DDL(테이블·컬럼·인덱스)을 지원합니다. DuckDB는 `.duckdb` 쿼리와 등록된 로컬 CSV/Parquet/JSON/NDJSON preview·SELECT를 지원합니다.
- **MongoDB**: whitelisted mongosh/MQL document query/edit/admin 슬라이스와 Safe Mode를 지원합니다(임의 JavaScript shell 미지원).
- **Redis / Valkey**: key scan, 값 미리보기, selected-key bounded stream reader, string/hash/list/set/zset `KvMutationPanel` 쓰기 제어(#1075), 허용 목록 기반 명령 실행·자동완성, Runtime Happy Path smoke를 지원합니다. 전체 CLI/admin, cluster/pubsub/modules, consumer-group, Valkey 전체 호환은 후속입니다.
- **Elasticsearch / OpenSearch**: Search uses an index-catalog-first workbench boundary: initial sidebar loads index/alias/data-stream summaries while mappings/settings/analyzers/templates/samples load lazily per selected index. Both products support live HTTP root-probe connect, live catalog, bounded live `_search`, backend Search DSL validator, `_search` `profile` ExplainViewer, delete-by-query preview plans, and live `_delete_by_query` execution behind the Safe Mode confirm gate (#1076). Elasticsearch/OpenSearch Runtime Happy Path smoke provides live runtime evidence, while Search fixture files are contract evidence. Index/settings admin execution remains deferred.
- **MSSQL**: MSSQL: runtime catalog/query/edit-row support is active for issue #903. Includes SQL-auth/TDS connect, catalog browse, multi-statement execution, cancellation, tabular result, PK-projected editRows, and #907 Runtime Happy Path smoke. Admin/security/jobs, DB-level import/export, full profiler/activity admin parity, full T-SQL parity, and SQLCMD scripting stay out of scope.
- **Oracle**: Oracle: bounded catalog/query/cancel/tabular/edit-row runtime support is active for issues #905/#906. Includes service-name lifecycle, catalog browse, SELECT/DML batch, cooperative cancel, PK-projected editRows, bounded Safe Mode/editor assistance, and #907 Runtime Happy Path smoke. Raw DDL/admin, full parser/completion promotion, PL/SQL authoring, trigger DDL, DB-level import/export, and full workbench parity stay unsupported or unclaimed.
