# Directory Update Log

## 2026-11-19
* **Update**: `memory/engineering/` 하위 아키텍처와 컨벤션 문서를 OKF v0.2 형식(`type`, `description`, `tags: [layer:L2, ...]`)으로 정비하고, 일반론·중복·과거 사건 서술을 정리했습니다.
* **Update**: `claude-auto-memory`에서 `driver-config-field-may-be-write-only.md`를 `backend/memory.md`에, `mutation-needs-a-wiring-axis.md`를 `testing-scenarios/memory.md`에 통합했습니다.
* **Update**: `e2e-scenarios/memory.md`의 낡은 `e2e/cuj/` 경로 서술을 정리했습니다.

## 2026-08-29
* **Update**: #2554·#2581로 SQL 문장 분리기와 `analyzeStatement`에 연결 방언(`SqlDialect`) 전달 규칙을 `query-language/memory.md`에 반영했습니다.

## 2026-08-01
* **Update**: #2161 Cargo workspace 전환(`src-tauri` workspace root, `table-view-core` Tauri 비의존 계약)을 `architecture/memory.md`와 `rust/memory.md`에 반영했습니다.

## 2026-05-29
* **Update**: god file 임계를 500줄에서 700줄로 완화했습니다.
