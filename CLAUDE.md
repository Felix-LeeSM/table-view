# Claude Code Entry

Table View는 Tauri 2.0, React, Rust 기반의 멀티 DBMS 로컬 데스크톱 클라이언트입니다. 규칙의 단일 출처는 [`AGENTS.md`](AGENTS.md)이며, 충돌하면 `AGENTS.md`가 우선합니다.

@AGENTS.md

위 `@AGENTS.md` 줄은 모든 harness와 subagent spawn에 공통으로 전달되는 import이므로 지우지 않습니다.

- [`memory/index/by-surface.md`](memory/index/by-surface.md): 코드나 문서를 수정하기 전에 해당 surface의 활성 규칙을 확인합니다.
- [`docs/README.md`](docs/README.md): 문서 인덱스와 검색 요령(`git grep` 전수 기준 및 `.ignore`·`grep` 차이)을 확인합니다.
- [`memory/runbook/claude-code/memory.md`](memory/runbook/claude-code/memory.md): Claude Code 전용 운영 제약과 함정을 확인합니다.
