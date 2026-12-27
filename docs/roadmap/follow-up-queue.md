---
type: reference
description: 열린 후속 작업 항목과 승격 조건을 영역별로 정리한 큐
tags: [layer:human, topic:roadmap]
---

# Open Follow-Up Queue

열린 리스크는 별도 active risk register 로 두지 않고 결정 소유 문서로 라우팅합니다. 제품 지원 경계와 제한사항은 [known-limitations.md](/docs/product/known-limitations.md) 및 하위 파일(`rdbms`, `non-rdbms`, `cross-cutting`)에, 검증 공백은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md) 에, 과거 리스크 스냅샷은 [active-risk-register-2026-05-27.md](/docs/archives/risks/active-risk-register-2026-05-27.md) 에 둡니다.

## 영역별 후속 큐

- **RDBMS parity**: PostgreSQL 을 최우선 패리티 레인으로 유지합니다. MySQL/MariaDB 는 현재 런타임 스모크 기준선을 유지하고 추가 UI/런타임 확장은 근거와 함께 승격합니다. SQLite 는 쓰기 가능 파일의 DML, PK 행 편집, 네이티브 DDL(#1804, #2103), raw SQL DDL 거부, 결정적 파일 스모크를 범위로 유지합니다(12-step ALTER rebuild 는 비목표로 확정). DuckDB 는 `.duckdb` 스모크와 file analytics 스모크를 분리 유지하며 `COPY`/`ATTACH`/`DETACH`, 확장 설치·로드, raw 외부 파일 함수, 자동 import/export, 관리자 패리티는 승격하지 않습니다.
- **Grid filter operators**: `SqlDialectCapabilities`(`src/lib/sql/sqlDialectProfile.ts`) 기반 `ILIKE` 는 PostgreSQL(#2430)에만 연결되어 있습니다. DuckDB·MySQL/MariaDB·SQLite·MSSQL·Oracle 은 `ilike: false` 를 유지하며, 엔진별 대소문자 무시 전략(키워드 vs collation/함수)과 인덱스 손실 고지 설계([known-limitations-cross-cutting.md](/docs/product/known-limitations-cross-cutting.md))를 갖춘 개별 슬라이스로 승격합니다.
- **Query language widening**: MySQL/MariaDB 루틴 식 확장, SQLite 확장 시맨틱, 서버 버전·배포 게이트, 확장 인식 자동완성 팩은 테스트된 슬라이스 단위로 넓힙니다. DuckDB 확장 및 PostgreSQL 확장 자동완성 팩은 설치된 확장 인벤토리 감지를 선행 조건으로 둡니다.
- **Query/result boundary**: UI 경계는 typed envelope 로 유지합니다. 향후 백엔드 RDBMS IPC 가 네이티브 `tabular` envelope 를 직접 방출하도록 개선할 수 있습니다. 또한 #2583 에서 `src-tauri/sql-parser-core/src/lexer.rs` 의 비-ASCII 보존을 고쳤으나 `src/lib/sql/wasm/sql_parser_core_bg.wasm` 을 재빌드하지 않았으므로(`package.json` `build:sql-wasm`), 재빌드 전까지 `parseSqlPreloaded`·`analyzeResultEditability`·`parseSelectInstances`·`analyzeMultiTableEditability` 의 비-ASCII 식별자 경계(#2558)를 재검증해야 합니다.
- **ERD/schema graph**: `schemaStore` 캐시와 `SchemaGraph` 공유 경로를 재사용하며 중복 카탈로그 파싱은 금지합니다. 후속 작업은 읽기 전용 row diff 기반 data compare(#1796, row cap 및 잘림 배너)입니다. #2151 의 cardinality 상한(어느 쪽이 `1` 인지 미표시, composite FK 첫 컬럼 앵커, partial unique·표현식 인덱스의 uniqueness 과대 판정, ERD uniqueness 판정 vs mermaid export nullability 판정 이원화)은 사용자 오해 신호가 있을 때 별도 설계 결정으로 승격합니다.
- **Redis/Valkey**: 1차 슬라이스(KV 기본기, 값 편집, 스트림 리더, 허용 명령 실행·자동완성, 공유 `KvMutationPanel` #1075, 스모크)에 이어, 잔여 축은 5건으로 분해해 추진합니다: Rust/WASM 파서·자동완성 이전(#1805) → allowlist 확장(#1806) → scripting/admin 쓰기(#1807) → pub/sub(#1808) → cluster(#1809). consumer-group 전용 UI, 전체 CLI/관리자 패리티, 모듈, 전체 Redis 호환성은 미소유 공백으로 남깁니다.
- **MongoDB**: 검증된 화이트리스트 문서 워크플로를 유지합니다. 임의 JavaScript/shell 동작은 새 결정 없이 지원하지 않습니다.
- **Search**: Elasticsearch/OpenSearch 라이브 연결·카탈로그·조회·DSL 검증·삭제 계획·Safe Mode 확인 뒤 라이브 `_delete_by_query` 실행(#1076)·스모크가 활성입니다. 인덱스·설정 관리자 실행, 관측성 워크플로, 전체 language-core 소유권, 제품별 델타 계약이 명시된 뒤에 라이브 HTTP 범위를 넓힙니다.
- **MSSQL/Oracle**: MSSQL 과 Oracle 의 제한된 런타임·편집·스모크(#907)를 유지합니다. Oracle 의 증명된 축(SID·wallet #1065, 구조 DDL #1072, TNS descriptor·1-way TCPS #2154) 외에 고급 인증, raw DDL/관리자, 전체 PL/SQL, `tnsnames.ora` 별칭 resolver 는 별도 근거 전까지 범위 밖입니다.
- **Wider source candidates**: Cassandra/Scylla, DynamoDB, graph, vector, stream 은 후보 전용으로 유지하며, 워크플로 가치와 [adding data source](/memory/engineering/architecture/data-source/adding/memory.md) 계약이 잠기기 전에는 활성 claim 을 추가하지 않습니다.
- **Connection TLS/SSH/Oracle**: 1차 범위(ADR 0053, #1063/#1064/#1065)와 고급 TLS 1차(`verify-ca`, `caCertPath`, 1단 엔진 sslmode 확장, ADR 0058 #1649), Oracle 1-way TCPS + TNS descriptor(#1650/#2102/#2154)가 반영되었습니다. 잔여 항목은 클라이언트 인증서, TOFU 핀, 폼 CA 파일 피커, 1단 엔진 5종의 사설 트러스트 앵커([known-limitations-cross-cutting.md](/docs/product/known-limitations-cross-cutting.md)), Oracle `tnsnames.ora` resolver 및 skip-verify 자세입니다.
- **CLI DSN parsing (`tvw`)**: `src-tauri/tvw/src/dsn.rs` 는 #1770 에서 미지원 부분을 거부하도록 닫았습니다. `tvw` 배포 시점(#1775)에 `sslmode=` 고지 경로, sqlite `?mode=ro` → `ConnectionConfig.read_only` 연결, database 이름 percent-decoding 일치, 앞 슬래시 제거 규칙 일치를 승격합니다.
- **CLI output typing (`tvw`)**: #2322 가 0행 SELECT 출력 유무를 고정했습니다. `tvw` 배포 시점(#1775)에 `--format json` 의 SQLite `INTEGER` 문자열 직렬화(ADR 0026)와 0행 SELECT 의 `columns` 배열 엔진별 차이를 정리합니다.
- **Security / ops policy**: 파괴적·관리자·보안 claim 은 위협 모델 인계 전까지 소스별로 제한합니다. 연결 저장소 백업(#2183)의 다중 세대 백업·외부 경로 지정·파싱 실패 사용자 알림·손상 파일 시 백업 자동 참조는 추가 손실 보고 시 승격합니다. `src/lib/sql/structuralSqlEdit.ts` 의 `mysqlJsonValueLiteral`/`mysqlPathLiteral` 백슬래시 이중화는 `DataRow.tsx` 에서 MySQL JSON 트리 편집기를 열 때 함께 수정합니다.
- **Quality gates**: a11y, 성능, E2E 격리, 의존성 보안 CI, macOS/Windows 스모크는 활성 레인을 막을 때 소유자·비용·triage 경로와 함께 승격합니다. 내부 마크다운 링크 검사는 `scripts/docs-links.ts`(#2125)로 차단 게이트화되었고 외부 URL 은 미검사입니다. `ci.yml` `PR Body Contract` 주석의 실행 시간 수치(#2174)는 측정 조건을 고정하거나 제거합니다.
- **Agent tooling (`repo-recon` MCP)**: #2289 가 정찰 도구 4종(`repo_grep`, `repo_show`, `repo_ls`, `repo_git`)을 추가했습니다. 실제 사용 시점에 `.claude/agents/*.md` 의 `tools:` 범위 제한, `gh` 읽기 도구, 쓰기 도구 권한 경계를 승격합니다.
- **Refactor backlog**: 코드 스멜 후보는 활성 작업과 교차하거나 유지 비용을 줄일 때만 승격합니다. 열린 고아 항목은 `home_recent_collapsed` settings key(#2440, `0001_initial.sql`·`dual_write_connections.rs` 포함)와 빈 본문으로 남은 `loadPersistedMru`(#2576, `src/App.tsx`·`src/AppRouter.tsx`·`src/stores/mruStore.ts`)입니다.
