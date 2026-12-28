# Table View

**Table View**는 Tauri 2, React 19, TypeScript, Rust로 만드는 로컬 데스크톱 데이터베이스 클라이언트입니다.

빠른 연결, 스키마·컬렉션 탐색, 인라인 데이터 편집, 실행 전 Preview/Commit 게이트, 운영 환경 보호용 Safe Mode를 제공합니다. PostgreSQL이 가장 깊은 RDBMS 지원 축이며, MongoDB는 화이트리스트 기반 document 워크플로를 제공합니다. MySQL, MariaDB, SQLite, DuckDB, Redis, Valkey, Elasticsearch, OpenSearch, MSSQL, Oracle은 [`docs/product/README.md`](./docs/product/README.md)에 기록된 범위 안에서 지원합니다.

## 주요 기능

### 1. 다중 DBMS 및 패러다임 지원

- **PostgreSQL**: 스키마·테이블·뷰·인덱스·제약(PK/FK/CHECK/UNIQUE)·함수/트리거 조회와 테이블·컬럼·인덱스·제약 DDL UI를 지원합니다.
- **MySQL / MariaDB**: 데이터베이스 전환, 스키마 객체 조회, SQL 실행, 테이블 페이징·필터·정렬, 주요 DDL UI와 runtime smoke baseline을 지원합니다(고유 문법 클라이언트 분석은 부분 지원).
- **SQLite**: 파일 연결·생성, 테이블 탐색·미리보기, 단일·배치 쿼리 실행과 dry-run, 쓰기 가능 파일의 네이티브 구조화 DDL(테이블 생성·삭제·이름 변경, 컬럼 추가·삭제, 인덱스 생성·삭제)을 지원합니다. 기존 컬럼 정의 변경과 독립 제약 선언은 제공하지 않습니다.
- **DuckDB**: `.duckdb` 파일 연결, raw SQL, 로컬 CSV/Parquet/JSON/NDJSON 등록·미리보기, 쓰기 가능 연결의 행 편집과 네이티브 구조화 DDL(테이블·컬럼·인덱스)을 지원합니다. 제약 추가·삭제, identity 컬럼, 다중 문장 트랜잭션, COPY/ATTACH/DETACH, 확장 로드는 제한됩니다.
- **MongoDB**: 데이터베이스·컬렉션 탐색, 도큐먼트 그리드, `find`/`aggregate`/`insert`/`update`/`delete`/`bulkWrite`, 인덱스·validator 관리, 진단 명령을 지원합니다(임의 JS 실행 금지, 허용된 `db...` 구문만 dispatch).
- **Redis / Valkey**: 연결, key 탐색, 값 미리보기, selected-key stream reader, 허용 목록 기반 명령 에디터와 확인 다이얼로그를 지원합니다. Redis와 Valkey 모두 string 및 hash/list/set/zset 편집 패널을 제공하며, 전체 CLI·클러스터·pubsub·모듈·consumer-group은 범위 밖입니다.
- **Elasticsearch / OpenSearch**: live HTTP 연결, 카탈로그·인덱스 조회, bounded `_search`, Search DSL 검증·자동완성, delete-by-query 안전 계획과 Safe Mode 확인 게이트 뒤의 live `_delete_by_query` 실행, `_search` `profile` 실행 계획 뷰어를 지원합니다. index/settings admin 실행과 `_explain` 워크플로는 후속 범위입니다.
- **MSSQL**: SQL 인증 연결, 카탈로그 조회, bounded SELECT/DML/DDL, PK 행 편집, 구조화 DDL(테이블·인덱스·제약), schema-dump export, 읽기 전용 users/roles 조회, catalog-aware T-SQL 자동완성을 지원합니다.
- **Oracle**: 서비스명·SID·wallet-mTLS·TNS connect descriptor·wallet-less 1-way TCPS 연결, bounded 카탈로그·쿼리·취소·표형 결과·PK 행 편집, 구조화 DDL(테이블·인덱스·제약), 서비스명 재접속 기반 DB 전환, 읽기 전용 트리거·PL/SQL 소스 조회, schema-dump export를 지원합니다.

세부 쿼리·자동완성 범위는 [`docs/product/query-language-support.md`](./docs/product/query-language-support.md)를 확인합니다.

### 2. 워크스페이스, 편집, Safe Mode, 내보내기

- **다중 창 워크스페이스**: 런처 창에서 연결을 관리하고, 연결별 워크스페이스 창 사이에서 설정과 상태를 Tauri 이벤트와 로컬 SQLite로 동기화합니다.
- **인라인 편집 및 DDL UI**: RDB 그리드와 MongoDB 도큐먼트에서 실행 전 SQL/MQL preview를 확인한 뒤 Commit/Discard합니다.
- **Safe Mode**: 운영(Production) 환경 연결에서는 `WHERE` 없는 `UPDATE`/`DELETE`, `DROP`, `TRUNCATE`, 파괴적 Mongo/KV/Search 명령 실행 전 preview와 명시적 확인을 요구합니다.
- **내보내기 및 보안**: CSV, TSV, SQL INSERT, JSON(MongoDB Extended JSON v2 Relaxed 포함) 내보내기를 지원합니다. 연결 비밀번호는 AES-256-GCM으로 암호화해 OS keyring(Linux 최소 환경은 권한 `0600` 로컬 키 파일 fallback)으로 보호하며, 평문 비밀번호는 렌더러로 전달하지 않습니다.

## 문서 안내

- 제품 현황·지원 경계·로드맵: [`docs/product/README.md`](./docs/product/README.md) · [`docs/product/known-limitations.md`](./docs/product/known-limitations.md) · [`docs/ROADMAP.md`](./docs/ROADMAP.md)
- 기여·검증·릴리스 가이드: [`docs/contributor-guide/README.md`](./docs/contributor-guide/README.md) · [`docs/contributor-guide/testing-and-quality.md`](./docs/contributor-guide/testing-and-quality.md)
- AI 에이전트 진입점: [`AGENTS.md`](./AGENTS.md) · [`CLAUDE.md`](./CLAUDE.md)

## 개발 환경 셋업

런타임 버전은 [`.tool-versions`](./.tool-versions)에 고정되어 있습니다.

```bash
mise install          # 또는 asdf install
pnpm install          # 의존성 및 lefthook pre-push 훅 설치
```

Rust 보조 도구는 필요 시 `cargo install cargo-nextest cargo-llvm-cov cargo-deny`로 설치합니다.

### 개발용 DB 컨테이너

```bash
pnpm db:up            # PostgreSQL, MySQL, MariaDB, MongoDB, MSSQL, Oracle, Redis 기동
pnpm db:down          # 컨테이너 및 볼륨 정리
```

별도 `pnpm db:seed` CLI는 없으며 `e2e/fixtures/` 아래 seed 파일이나 `e2e/fixtures/seed-smoke.ts`를 사용합니다.

| DBMS | Host | Port | User | Password | Database / service |
|---|---|---|---|---|---|
| PostgreSQL | `localhost` | `15432` | `testuser` | `testpass` | `table_view_test` |
| MySQL | `localhost` | `13306` | `testuser` | `testpass` | `table_view_test` |
| MariaDB | `localhost` | `23306` | `testuser` | `testpass` | `table_view_test` |
| MongoDB (auth `admin`) | `localhost` | `37017` | `testuser` | `testpass` | `table_view_test` |
| MSSQL | `localhost` | `14333` | `sa` | `Testpass123!` | `table_view_test` |
| Oracle | `localhost` | `1521` | `testuser` | `testpass` | `XEPDB1` |
| Redis | `localhost` | `6379` | — | — | `0` |

### 자주 쓰는 명령어

```bash
pnpm tauri dev                                      # 데스크톱 개발 서버
pnpm build                                          # 타입 체크 + Vite 프로덕션 빌드
pnpm lint                                           # Biome + ESLint
pnpm format && pnpm format:rust                     # TS/Rust 포맷 적용
pnpm test                                           # 프론트엔드 단위 테스트
pnpm exec vitest run --coverage                     # 커버리지 측정 (`pnpm test -- --coverage` 금지)
cd src-tauri && cargo test --workspace --lib        # Rust workspace lib 테스트
cd src-tauri && cargo test --test schema_integration --test query_integration  # Docker 통합 테스트
bash scripts/check-wasm-size.sh                     # 체크인된 parser WASM 크기 확인
```

E2E smoke는 Linux 호스트(`tauri-driver`)와 원격 CI `Runtime Happy Path`에서 실행합니다([ADR 0044](./docs/decisions/0044-e2e-smoke-remote-required/memory.md)).

## 배포 및 Homebrew

배포 필수 플랫폼은 macOS arm64와 Windows x86_64입니다. 릴리스 절차는 [`docs/contributor-guide/release/versioning-and-artifacts.md`](./docs/contributor-guide/release/versioning-and-artifacts.md)와 [`docs/contributor-guide/release/homebrew-cask.md`](./docs/contributor-guide/release/homebrew-cask.md)를 확인합니다.

```bash
brew tap Felix-LeeSM/table-view
brew install --cask table-view
```
