---
title: 감사 wave 이력 및 후보
type: History
description: 사람용 참고 기록으로, 과거 breadth-first 감사 wave의 완료 이력과 다음 후보 메모를 보존합니다.
tags: [layer:human, topic:audit-waves]
updated: 2026-11-19
task: audit, wave, roadmap, milestone
keywords: 감사 wave, breadth-first, 완료 이력, 다음 wave 후보, milestone, wave 28
---

# 감사 wave 이력 (사람용)

agent가 일반 구현·리뷰 작업에서 읽을 규칙 문서가 아니며, 사람이 새 감사 wave를 기획할 때 중복을 피하기 위해 참고하는 이력입니다.

## 완료 이력

| 시기 | 영역 | 산출 |
|---|---|---|
| 2026-06~07 | a11y/design(25.x), agent 보조도구·Safe Mode(21.x/24.x), DBMS parity/UX(wave 22), 4-영역 감사(wave 23) | #1007~#1142 |
| 2026-07-03~04 | CI/hook·캐시, CI flake 전수 조사 | #1167~#1179, #1293, #1341~#1342 |
| 2026-07-05 | 코드 퀄리티(wave 26) | milestone 26.00~26.40, #1350~#1370 |
| 2026-07-10 | 4축 통합(wave 27: 무결성·릴리스·대용량·보안 2차) | milestone 27.00~27.30, #1429~#1455 |
| 2026-07-16 | workflow 감사 4축(wave 28) 및 feature-discovery | milestone 28.00~28.40, #1525~#1529, #1549~#1584 |

## 다음 후보 메모 (미확정)

- corrupt_recovery 심화, 윈도우 수명주기 listen/unlisten 누수 점검, i18n 잔여 실측(#1581, #1582).
