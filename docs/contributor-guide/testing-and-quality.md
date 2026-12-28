---
type: guide
description: 검증 공백, 픽스처·테스트 토폴로지, Rust 커버리지·정적 린트, 릴리스 전 검증 게이트 안내
tags: [layer:human, topic:testing]
---

# Testing And Quality Follow-Ups

개발자용 검증 공백과 품질 게이트를 정리합니다. 제품 제한사항은 [known-limitations.md](/docs/product/known-limitations.md) 가, 로드맵은 [docs/ROADMAP.md](/docs/ROADMAP.md) 가, 과거 리스크 기록은 [active-risk-register-2026-05-27.md](/docs/archives/risks/active-risk-register-2026-05-27.md) 가 소유합니다.

## Fixture And Test Topology SOT

내구 규칙은 [fixtures](/memory/engineering/conventions/testing-scenarios/fixtures/memory.md) 가, 인벤토리는 [fixture-test-topology-inventory.md](/docs/contributor-guide/fixture-test-topology-inventory.md) 가, 지원 claim 경계는 [docs/product/README.md](/docs/product/README.md) 가 소유합니다. 픽스처 존재만으로 런타임 근거가 성립하지 않으며, 소비 테스트·문서 검토·스모크 라우팅 결정이 함께 필요합니다.

| Surface | Owner | Rule |
|---|---|---|
| DBMS-first E2E seeds | `e2e/fixtures/<dbms>/<function>/...` | 활성 기능은 `query`, `document`, `kv`, `search` 입니다. 새 기능 루트는 소비 테스트와 승격 결정이 필요합니다. |
| Shared contract fixtures | `tests/fixtures/**` | 계약·부정 경계 근거 전용이며 런타임 지원을 넓히지 않습니다. |
| Backend fixture harness | `src-tauri/table-view-core/src/db/fixtures.rs`, `src-tauri/tests/fixture_harness.rs` | 현재 내장 하니스는 Search 전용이며 누락 진단은 조용한 스킵이 아니라 실패입니다. |
| Generator/profile specs | `fixtures/**` | 프로필 존재는 런타임 지원이 아닙니다. |
| Test placement | `src/**`, `src-tauri/tests`, `src-tauri/<member>/tests`, `e2e/smoke` | 프런트 테스트는 기능 근처에, Rust 통합 테스트는 각 워크스페이스 멤버 manifest 옆에 둡니다(`tvw` 는 `src-tauri/tvw/tests/query_url_live.rs`). |

## Rust Coverage Gate

`Integration Tests (Docker)` 의 `llvm-cov` 게이트는 `table-view-core` 를 제외한 앱 크레이트를 집계합니다. `table-view-core` 단독 단위 커버리지는 아래 명령으로 별도 측정합니다.

```bash
cd src-tauri
cargo llvm-cov -p table-view-core --lib --summary-only
```

GitHub Actions 로그를 원문으로 읽을 때는 `gh api --allow-escape-sequences repos/{owner}/{repo}/actions/jobs/<job-id>/logs` 를 사용합니다.

## Static Lint & Coverage Floors

- `pnpm lint` 는 `biome check .`(포매터·일반 린트)와 `eslint .`(저장소 전용 가드: `tv-local/*`, import 제한, `react-hooks`, `no-console`, `max-lines`)을 순서대로 실행합니다.
- `src/features/**` 프로덕션 모듈은 교차 feature 내부 import 를 금지하고 `src/features/<domain>/index.ts` 공개 API 만 사용합니다.
- 커버리지 하한은 `vite.config.ts`(프런트)와 `.github/workflows/ci.yml` `--fail-under-*`(Rust)에 두고, 프런트 래칫은 `coverage-baseline.json` 과 `scripts/check-coverage-ratchet.mjs` 가 강제합니다.
- 문서 마크다운은 포매터를 두지 않습니다(`biome.jsonc` 에서 `docs/` 제외). 내부 링크 검사는 `pnpm docs:links`(`scripts/docs-links.ts`)가 차단 게이트로 실행합니다.

## Open Quality Follow-Ups

- **Backend / Docker**: 비동기 연결 커맨드 목 커버리지, query/schema 통합 테스트 스킵 정책 통일, 로컬 DB 포트 결정화, MariaDB `RETURNING`·루틴·트리거 델타 분리 유지.
- **E2E / Platform**: macOS E2E(`tauri-driver` WKWebView 제약) 및 우클릭 W3C Actions 보류, `specFileRetries: 1` 이 가리는 `no such window` 플레이크 수동 확인(`grep "no such window"`), 재시도 시 파괴된 DB 시드 복원(`redis.spec.ts` 패턴 확산).
- **Dependency security**: `mongodb 3.6.0`(`hickory-proto`), `oracle-rs 0.1.7`(`rustls-pemfile`), `plist 1.8.0`(`quick-xml` RUSTSEC-2026-0194/0195) 업스트림 갱신 시 `cargo-deny` ignore 제거.
- **Frontend tests**: CSS 클래스·SVG 모양 단언 대신 role/label/동작 단언, `MainArea` 과도한 모킹 축소, 프로덕션 타입 빌더 재사용, DnD 동작 커버리지 보강.
- **Shell test harness (`set -uo pipefail`)**: 파이프 `grep -q`/`head -` 의 EPIPE/SIGPIPE 함정, `case [0-9]` 로케일 함정, 64KiB 이상 회귀 payload 규율은 [shell-traps](/memory/runbook/shell-traps/memory.md) 에 단일화했습니다.

## Smoke Matrix Bands

영역별 스모크 매트릭스는 [smoke-matrix/index.md](/docs/contributor-guide/smoke-matrix/index.md) 에서 필요한 밴드만 열어 확인합니다.

## Pre-Release Verification Gate

`v*.*.*` 태그 푸시나 릴리스 배포 전, 정확한 단일 커밋 SHA 에서 아래 근거를 확보합니다(SHA 가 바뀌면 재실행).

- **Source & commit**: `git status --short --branch` 로 작업 트리 청결 확인, 서명 커밋 유지(우회 플래그 금지).
- **Frontend**: `pnpm lint`, `pnpm exec vitest run --coverage --coverage.reporter=text-summary`, `pnpm build`(참고: `pnpm test -- --run --coverage` 형태는 pnpm 10 이 `--` 를 전달해 커버리지를 측정하지 않음).
- **Rust unit/storage**: `cd src-tauri && cargo test --workspace --lib --test storage_integration --test parse_sql_backend --test keyring_migration --test keyring_new_user --test keyring_linux_fallback`. 새 통합 테스트 바이너리 누락은 `scripts/check-ci-test-calls.sh` 와 `ci-uncalled-tests.txt` 가 검사합니다.
- **Docker integration**: `cd src-tauri && cargo test --test schema_integration --test query_integration --test mongo_integration --test fixture_loading --test redis_integration`, 그리고 `tvw` 라이브 테스트(`PGHOST=127.0.0.1 MYSQL_HOST=127.0.0.1 MARIADB_HOST=127.0.0.1 cargo test -p tvw --test query_url_live -- --nocapture`).
- **Docs**: `git diff --check` 및 `pnpm docs:links`.
- **Remote CI & smoke**: [pr-merge-gates](/memory/runbook/pr-merge-gates/memory.md) 의 필수 컨텍스트 통과 확인(GitHub ruleset `15755265` 기준). PR 스모크는 `e2e/scope-map.mjs` 가 선택한 부분집합만 실행하므로, 전체 런타임 근거가 필요하면 `main` push 스모크나 수동 실행(`TABLE_VIEW_TEST_DATA_DIR=/tmp/table-view-smoke pnpm test:e2e:smoke`)으로 확인합니다(변수 누락 시 실제 사용자 연결 저장소를 사용함).
- **Advisory / non-blocking**: 테마 대비 검사, `WASM Size Budget (non-blocking)`(`scripts/check-wasm-size.sh`), macOS/Windows 런타임 스모크, 전체 a11y·성능 예산은 현재 비차단입니다.
