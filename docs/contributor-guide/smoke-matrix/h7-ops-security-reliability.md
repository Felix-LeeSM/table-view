---
type: reference
description: H7 CI 게이트, 파괴적 작업 안전, 자격 증명·프라이버시, 의존성 보안, a11y·성능·링크·플랫폼 스모크 매트릭스
tags: [layer:human, topic:smoke-matrix]
---

# H7 Ops, Security, And Reliability Smoke Matrix

상위 색인은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md), 로드맵은 [h7.md](/docs/roadmap/h7.md), 제한사항은 [known-limitations-cross-cutting.md](/docs/product/known-limitations-cross-cutting.md) 입니다.

| Surface | Current evidence | Gap / routing |
|---|---|---|
| PR/main CI gates | `.github/workflows/ci.yml`, `.github/workflows/e2e-smoke.yml`, [pr-merge-gates](/memory/runbook/pr-merge-gates/memory.md) | 머지 차단 목록은 [pr-merge-gates](/memory/runbook/pr-merge-gates/memory.md) 한 곳에만 둡니다. `Frontend Checks`, `Dependency Security`(`bans licenses sources`), `Rust Static Analysis`(`fmt --all`, `clippy --workspace`), `Integration Tests (Docker)`(`llvm-cov`), `PR Body Contract`(절대 경로·전칭 주장·`CLAUDE.md`·`memory/` 크기·`check-ci-test-calls.sh`·`check-round-narrative.sh`·`check-non-blocking-jobs.sh`), `Runtime Happy Path` 모두 실제 실패 가능한 검사입니다. |
| Runtime Happy Path E2E | `.github/workflows/e2e-smoke.yml`, `e2e/scope-map.mjs`, `e2e/smoke/*.spec.ts` | PR 은 변경 경로가 선택한 부분집합만, `main` push·야간·`workflow_dispatch` 는 전체를 실행합니다. 수동 실행 시 `TABLE_VIEW_TEST_DATA_DIR=/tmp/table-view-smoke` 를 지정해야 실제 연결 저장소를 건드리지 않습니다. `e2e/reset-to-default-audit.e2e.ts` 는 미실행 시나리오 인벤토리입니다. |
| Destructive/admin safety | `src-tauri/src/commands/rdb/ddl.rs`, `src-tauri/src/commands/document/**`, `src-tauri/table-view-core/src/db/{kv_trait,search_destructive,search_live_destructive}.rs` | 소스별 확인·Safe Mode·타이핑 확인·`safe_mode::enforce_search_danger`(#1076)만 지원합니다. 범용 dry-run·권한 UI·전역 감사 로그는 미지원입니다. |
| Credential & local-first privacy | `src-tauri/src/commands/connection/crud.rs`, `src-tauri/src/commands/connection/io.rs`, `src-tauri/tests/keyring_new_user.rs`, `src-tauri/tests/keyring_linux_fallback.rs`, `src/features/connection/components/ImportExportDialog.ac149.test.tsx` | 저장 3-state, 목록 마스킹, export 비밀번호 제외, import 재입력, DuckDB 절대 경로 제거를 덮습니다. 보안 아키텍처 변경은 위협 모델 선행이 필수입니다. |
| Dependency security | `.github/workflows/ci.yml`, `src-tauri/deny.toml` | `Dependency Security`(차단)와 `Dependency Advisories`(`continue-on-error`, 비차단)로 분리했습니다(`cargo-deny 0.19.9`). 추적 ignore: `hickory-proto`, `rustls-pemfile`, `rsa 0.9`, `quick-xml`. |
| A11y & Performance | `src/components/{schema,datagrid}/*.{a11y-smoke,virtualization}.test.tsx`, `src/features/connection/components/*.a11y-smoke.test.tsx`, `src-tauri/tests/snapshot_perf.rs` | 핵심 컴포넌트 role/label 스모크, 부팅 스냅샷 p95, 가상화 DOM 상한과 자문형 타이밍만 덮습니다. 상시 스크린리더·FPS·81테마 WCAG 게이트는 미연결입니다. |
| Link checking | `scripts/docs-links.ts`, `scripts/__tests__/docs-links.test.ts`, `tests/fixtures/docs-links/` | `Frontend Checks` 안에서 추적 `.md` 내부 링크·앵커를 차단 검사합니다(`docs/archives` 와 fixture, 동결 ADR allowlist 제외; 외부 URL 미검사). |
| Platform smoke & E2E isolation | `.github/workflows/platform-smoke-canary.yml`, `wdio.smoke.conf.ts`, `e2e/support/smoke-data-dir.ts` | 런타임 스모크 차단 게이트는 `ubuntu-24.04` 전용입니다. macOS/Windows 카나리는 수동 `workflow_dispatch` 빌드 근거 전용입니다. `beforeSession` 은 앱 데이터 디렉터리만 비우며 외부 DB 시드는 `seed-smoke.ts` 로 재주입합니다. |
