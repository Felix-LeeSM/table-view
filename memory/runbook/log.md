# Directory Update Log

## 2026-11-19
* **Creation**: `claude-auto-memory`에서 이관한 L3 참조 문서 [shell-traps](/memory/runbook/shell-traps/memory.md)와 [claude-code](/memory/runbook/claude-code/memory.md)를 신설했습니다.
* **Update**: `pr-merge-gates`, `worktree`, `memory.md`를 OKF v0.2 형식(`tags: [layer:L3, ...]`)으로 정비하고 과거 측정 서술을 이 `log.md`로 분리했습니다.

## 2026-08-10
* **Update**: primary 체크아웃이 shallow(`539d05f3`)여서 `git clone --local` 시 역사가 잘리는 현상을 실측해 `worktree` 생성 소스를 GitHub HTTPS로 고정했습니다.

## 2026-07-31
* **Update**: #2035 결정 7로 linked worktree를 폐기하고 독립 clone 사본 격리로 전환했습니다. 같은 날 `Detect Change Scope`를 ruleset과 `ci.yml`에서 제거하고 `Runtime Happy Path`와 `PR Body Contract`를 실검사로 전환했습니다.

## 2026-07-10
* **Update**: `Rust Static Analysis`와 `PR Body Contract`를 `pr_to_main` ruleset required context에 등록했습니다.

## 2026-07-05
* **Update**: `Frontend Checks`, `Rust Unit And Storage Tests`, `Integration Tests (Docker)`, `Runtime Happy Path`, `Dependency Security` 5종을 `pr_to_main` ruleset required context에 1차 등록했습니다.
