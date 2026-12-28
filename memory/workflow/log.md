# Directory Update Log

## 2026-11-19
* **Update**: 모든 `memory/workflow/**/memory.md`를 OKF v0.2 형식(`type`, `description`, `tags: [layer:L1, ...]`)으로 정비하고, 사건 경위와 날짜별 측정 서술을 이 `log.md`로 분리했습니다.
* **Update**: `claude-auto-memory`에서 이 저장소 고유 규칙(ADR 상태 선확인, 미편집 항목 재분류 금지, 수용 기준 base-red 3요건, 기한 지시 해석, UI 프로토타입 4안, 원문자 번호 금지, 사용자 반문 결정화 등)을 각 워크플로 방에 통합했습니다.

## 2026-08-29
* **Update**: PR #2579 라운드 1 blocking을 계기로 `implementation` §5에 「새로 쓴 문장이 쓸 때부터 거짓」 행을 추가했습니다.

## 2026-08-19
* **Update**: `pr-artifacts`와 `documentation`에 scorecard·PR body 8,000자 상한(#2321, #2507)과 「결정만 적는다」 규칙을 반영했습니다.

## 2026-07-31
* **Update**: #2035 재건에서 interface와 orchestrator를 분리하고, interface 겸무 허용 및 `PR Body Contract` 실검사 전환을 확정했습니다.

## 2026-07-30
* **Update**: #1987 결정으로 TDD RED evidence를 통과 조건이 아닌 권고로 전환했습니다.

## 2026-05-16
* **Update**: 사용자 확정으로 구현자 자율 커밋·푸시·PR 생성(`delivery`)과 버그 수정 시 Red 테스트 우선(`bug-fix`, sprint-367 회귀 2건 계기)을 도입했습니다.

## 2026-05-10
* **Update**: 사용자 피드백을 반영해 구현 단계 narration 최소화 및 tool output noise 차단 규칙(`implementation`)을 도입했습니다.
