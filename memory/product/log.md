# Directory Update Log

## 2026-11-19
* **Update**: `memory/product/memory.md`와 `ui-parity/memory.md`를 OKF v0.2 형식(`tags: [layer:L2, ...]`)으로 정비하고, 과거 감사 경위와 완료된 부채 해소 기록을 이 `log.md`로 분리했습니다.
* **Update**: `claude-auto-memory`의 `tier-promotion-removes-the-dev-dialog.md` 교훈을 `memory/product/memory.md` §2에 통합했습니다.

## 2026-08-28
* **Update**: #2513으로 Redis `RedisCommandEffect::Destructive` verb 집합을 `KV_CONFIRM_COMMANDS`에 mirror하도록 §2를 갱신했습니다.

## 2026-08-03
* **Update**: #1734로 RDB Quick Look 상시 편집 예외를 `ui-parity` §3에 등록하고, 선택 행 표시 클래스를 `SELECTED_ROW_FILL` 상수로 통일했습니다.

## 2026-07-17
* **Update**: #1051로 KV 값 편집(`KvMutationPanel`) 예외를 `ui-parity` §3에 등록하고, KV db scope 이중 진입점을 해소했습니다.

## 2026-07-16
* **Update**: wave 28 감사 이후 원격 텔레메트리 금지(ADR 0036)를 재확정했습니다.

## 2026-07-10
* **Update**: Unsupported 표현 규약을 「정적 미지원 숨김 + 상태성 불가 disabled+툴팁」으로 확정해 기존 노출 원칙을 대체했습니다.

## 2026-07-02
* **Update**: #1120으로 Safe Mode severity 배정 축을 「영향 범위 × 손실성」으로 확정하고, #1217로 접힘 목록 첫 항목만 펼침 기본값을 확정했습니다.

## 2026-05-16
* **Update**: 영속 UI 상태의 reset-to-default UI 필수 머지 기준을 도입했습니다.
