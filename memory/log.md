# Directory Update Log

## 2026-11-19
* **Update**: OKF v0.2 구조를 도입하여 디렉터리별 `index.md`와 `log.md`를 추가하고, `memory/` 문서를 읽기 계층(L1/L2/L3)별로 분리했습니다.
* **Update**: `claude-auto-memory`의 저장소 고유 교훈을 `memory/workflow/`, `memory/runbook/claude-code/memory.md`, `memory/runbook/shell-traps/memory.md` 등으로 통합했습니다.
* **Update**: `memory/memory.md`의 「팔레스 규칙」을 `index.md`와 `log.md`를 허용하는 새 구조에 맞게 개정했습니다.

## 2026-08-27
* **Update**: `memory/**/memory.md` 크기 상한(270줄, 14,000자 `wc -m`)을 CI(`scripts/check-memory-doc-size.sh`, #2128)에 연결했습니다.
