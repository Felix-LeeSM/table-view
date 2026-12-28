# Refactoring Conventions Index (L2 영역)

* [리팩토링 코드 작성 기준](memory.md) - 4카테고리(B/D/C/A) 개요, 강제 메커니즘, frontend domain strangler 규칙
* [A. 분해 boundary](decomposition/memory.md) - data/UI 분리, paradigm 훅 분리, 2-of-3 추출 임계, 5+ commit 시퀀스
* [B. Store 결합도](store-coupling/memory.md) - direct setState 금지, getState 정책, action 단위, cross-store runtime 위임
* [C. Hook API shape](hook-api/memory.md) - 객체 반환, useCallback/deps 안정성, ref 패턴, 15개 임계
* [D. lib vs hook 경계](lib-hook-boundary/memory.md) - pure lib / runtime lib / hooks / components 3-layer와 import 방향
* [God file 시퀀스](god-file/memory.md) - 700줄 임계, 주석 메타 제거·보존 분류, check-round-narrative 게이트
