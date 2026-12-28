---
type: reference
description: 릴리스 노트 작성 시 사용할 소스별 지원 요약, 제한사항, 스모크 근거 매트릭스
tags: [layer:human, topic:release]
---

# Release Notes And Support Matrix

릴리스 노트 지원 경계 스냅샷입니다. 제품 지원과 제한사항 SOT 는 [docs/product/README.md](/docs/product/README.md), [known-limitations.md](/docs/product/known-limitations.md), [query-language-support.md](/docs/product/query-language-support.md), [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md) 입니다. 릴리스 노트는 이 SOT 범위를 넘겨 주장할 수 없으며, 픽스처·프로필·호환성 표만으로 라이브 지원을 주장하지 않습니다.

## Release Note Summary

Table View 는 connect → browse → query → edit → review/commit 흐름을 다루는 local-first 데스크톱 DB 클라이언트입니다. 현재 지원 대상은 PostgreSQL, MySQL, MariaDB, SQLite, DuckDB, MongoDB, Redis, Valkey, Elasticsearch, OpenSearch, MSSQL, Oracle 입니다.

릴리스 노트에 반드시 명시할 공통 제한:

- 전체 벤더 관리자 패리티(백업/복원/import/export, 권한 관리, 서버 활동 대시보드)는 지원하지 않습니다.
- 자동완성은 에디터 보조이며 런타임 실행 지원을 넓히지 않습니다.
- 데스크톱 런타임 스모크는 Linux CI 에서 실행합니다(PR 은 `e2e/scope-map.mjs` 선택 부분집합, 전체 스위트는 `main` push·야간·`e2e:full` 후 push). macOS/Windows 런타임 스모크는 수동 근거입니다.
- Search 인덱스·설정 관리자 실행, Redis/Valkey 전체 CLI·관리자, MongoDB 임의 JS 셸, MSSQL 전체 T-SQL/SQLCMD, Oracle 고급 인증·raw DDL·전체 PL/SQL, DuckDB `COPY`/`ATTACH`/`DETACH`·확장·자동 import/export 는 범위 밖입니다(Search 라이브 `_delete_by_query` 실행은 #1076, DuckDB 네이티브 구조 DDL 은 ADR 0051 Stage 2 #1070 으로 범위 안).

## Support & Smoke Matrix

| Source | Release-note support summary | Runtime smoke & seed | Boundary pointer |
|---|---|---|---|
| PostgreSQL | 최우선 RDBMS 레인. 탐색·편집·쿼리·Explain·확장 자동완성·Safe Mode·DDL 미리보기·취소·구조 DDL·dense ERD 스모크 지원(`postgres-multi-table-edit.spec.ts` 는 수동 전용). | `e2e/smoke/postgres*.spec.ts`, `e2e/fixtures/postgresql/query/seed.sql` | [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) |
| MySQL | 연결·탐색·SELECT·좁은 `CALL`·DML 배치·행 편집·취소·히스토리·제한 DDL·카탈로그 자동완성 지원. | `e2e/smoke/mysql.spec.ts`, `e2e/fixtures/mysql/query/seed.sql` | [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) |
| MariaDB | 독립 식별자와 엔진 스모크 기준선. 공유 MySQL 패밀리 경로만 사용하며 MariaDB 전용 구문·관리자는 미확장. | `e2e/smoke/mariadb.spec.ts`, `e2e/fixtures/mariadb/query/seed.sql` | [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) |
| SQLite | 파일 열기·생성·탐색·조회·쓰기 DML·PK 행 편집·네이티브 구조 DDL(#1804)·읽기 전용 거부·내부 앱 DB 분리 지원. 테이블 재구축 필요 변경과 `sqlite-cli` 실행은 미지원. | `e2e/smoke/sqlite.spec.ts`, `e2e/fixtures/sqlite/query/seed.sql` | [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) |
| DuckDB | `.duckdb` 파일 스모크와 등록 CSV 파일 분석 스모크(전역 에디터 SELECT·`FILE` 히스토리·절대 경로 비노출) 분리 지원. | `e2e/smoke/duckdb*.spec.ts`, `e2e/fixtures/duckdb/query/seed.sql` | [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) |
| MongoDB | 화이트리스트 문서 탐색·MQL 조회·편집 미리보기·파괴적 확인·자동완성·벌크·인덱스·검증기·취소 지원. 임의 JS 셸 미지원. | `e2e/smoke/mongodb.spec.ts`, `e2e/fixtures/mongodb/document/seed.json` | [known-limitations-non-rdbms.md](/docs/product/known-limitations-non-rdbms.md) |
| Redis | 연결·키 스캔·값 미리보기/편집·TTL·정확한 키 삭제·허용 명령 실행·자동완성 지원. 클러스터·pubsub·모듈 미지원. | `e2e/smoke/redis.spec.ts`, `e2e/fixtures/redis/kv/seed.json` | [known-limitations-non-rdbms.md](/docs/product/known-limitations-non-rdbms.md) |
| Valkey | 활성 KV 런타임, 공유 `KvMutationPanel` 쓰기(#1075), 검증된 명령 자동완성 지원. 전체 Redis 호환성은 미주장. | `e2e/smoke/valkey.spec.ts`, `e2e/fixtures/valkey/kv/seed.json` | [known-limitations-non-rdbms.md](/docs/product/known-limitations-non-rdbms.md) |
| Elasticsearch | 라이브 연결·카탈로그·제한 `_search`·DSL 검증·`profile` ExplainViewer(#2153)·삭제 계획·Safe Mode 확인 뒤 라이브 `_delete_by_query` 실행(#1076) 지원. | `e2e/smoke/elasticsearch.spec.ts`, `e2e/fixtures/elasticsearch/search/seed.json` | [known-limitations-non-rdbms.md](/docs/product/known-limitations-non-rdbms.md) |
| OpenSearch | OpenSearch 전용 프로브(ES 거부)·카탈로그·제한 `_search`·매핑 자동완성·`profile` ExplainViewer(#2153)·삭제 계획·라이브 `_delete_by_query` 실행(#1076) 지원. | `e2e/smoke/opensearch.spec.ts`, `e2e/fixtures/opensearch/search/seed.json` | [known-limitations-non-rdbms.md](/docs/product/known-limitations-non-rdbms.md) |
| MSSQL | SQL 인증·카탈로그·조회·취소·표 결과·PK 행 편집·대표 스모크 지원. 구조 DDL·SQLCMD·관리자·전체 T-SQL 미지원. | `e2e/smoke/mssql.spec.ts`, `e2e/fixtures/seed.mssql.sql` | [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) |
| Oracle | 서비스명 연결(`host:port/serviceName`)·카탈로그·조회·취소·PK 행 편집·Safe Mode·대표 스모크 지원. 고급 인증·raw DDL·전체 PL/SQL 미지원. | `e2e/smoke/oracle.spec.ts`, `e2e/fixtures/seed.oracle.sql` | [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) |

## Release Note Checklist

- [docs/product/README.md](/docs/product/README.md) 와 [known-limitations.md](/docs/product/known-limitations.md) 링크를 포함합니다.
- 스모크 커버리지는 해당 release SHA 에서 실제 실행된 스펙만 기재하고, 보류·미지원 범위를 숨기지 않습니다.
- 게시 전 정확한 release SHA 에서 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md) 의 Pre-Release Verification Gate 를 재확인합니다.
