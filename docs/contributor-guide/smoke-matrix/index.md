# docs/contributor-guide/smoke-matrix

영역별(H1~H7, PostgreSQL, SQLite) 스모크 및 검증 근거 매트릭스 모음입니다.

* [h1-data-source.md](/docs/contributor-guide/smoke-matrix/h1-data-source.md) - H1 공통 어댑터 계약 및 소스별 연결→조회 스모크 경계
* [h2-rdbms-parity.md](/docs/contributor-guide/smoke-matrix/h2-rdbms-parity.md) - H2 RDBMS(PostgreSQL·MySQL·MariaDB·SQLite·DuckDB) 패리티 스모크
* [postgresql-query-workbench.md](/docs/contributor-guide/smoke-matrix/postgresql-query-workbench.md) - PostgreSQL 쿼리·카탈로그·Safe Mode·자동완성·Explain·취소
* [sqlite-file-dbms.md](/docs/contributor-guide/smoke-matrix/sqlite-file-dbms.md) - SQLite 로컬 파일 생명주기·DML·행 편집·DDL 경계
* [h3-duckdb-file-analytics.md](/docs/contributor-guide/smoke-matrix/h3-duckdb-file-analytics.md) - H3 DuckDB 및 등록 파일 분석·프라이버시·차단 목록
* [h4-rdbms-intelligence.md](/docs/contributor-guide/smoke-matrix/h4-rdbms-intelligence.md) - H4 스키마 캐시·ERD·의존성·마이그레이션 영향·스키마 비교
* [h5-non-rdbms.md](/docs/contributor-guide/smoke-matrix/h5-non-rdbms.md) - H5 MongoDB·Redis·Valkey·Elasticsearch·OpenSearch 스모크
* [h6-wider-source-candidates.md](/docs/contributor-guide/smoke-matrix/h6-wider-source-candidates.md) - H6 MSSQL·Oracle 가드레일 및 후보 소스 스모크 인벤토리
* [h7-ops-security-reliability.md](/docs/contributor-guide/smoke-matrix/h7-ops-security-reliability.md) - H7 CI·보안·프라이버시·의존성·플랫폼 스모크 경계
