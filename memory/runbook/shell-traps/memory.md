---
title: 셸·Git·GitHub CLI·테스트 도구 함정
type: Runbook
description: 이 저장소에서 zsh, git, grep, gh, jq, 테스트·Docker 실행 시 발생하는 오류 문자열별 함정과 회복법을 정리합니다.
tags: [layer:L3, topic:shell-traps]
updated: 2026-11-19
keywords: zsh, pathspec, :(glob), git show, 2>/dev/null, grep -P, git grep -E, [^\n], gh --jq, --arg, gh edit, --body, gh run view --log, gh issue list --limit, jq empty array, grep -E '^-' , empty var, rm -rf, cp -p, touch, FAIL, apt timeout, 330min, docker rm, ps -r, uptime, hw.ncpu, wdio retry, inline markup
---

# 셸·Git·GitHub CLI·테스트 도구 함정

막혔을 때 에러 문자열로 검색해 찾는 L3 참조 문서입니다.

## zsh · git · grep 함정

- **zsh 변수 pathspec 0건**: zsh는 변수 전개 시 단어 분리를 하지 않아 `git grep ... -- $P`가 조용히 0건(rc=1)을 냅니다. pathspec은 리터럴이나 배열(`"${PATHS[@]}"`)로 넘기고, `git show "$REV":<path>`처럼 콜론 앞에서 따옴표를 닫아 `:s`·`:c` modifier 해석을 막습니다.
- **git pathspec `**` 누락**: `dir/**/FILE`은 `:(glob)` magic 없이 `dir/FILE`을 조용히 제외합니다. 실행 전 `git ls-files -- ':(glob)dir/**/FILE'`로 대조합니다.
- **`git show` 객체 누락 은폐**: `2>/dev/null`을 붙이면 누락된 객체가 빈 출력으로 숨습니다. 먼저 `git fetch`를 실행하고 stderr를 숨기지 않습니다.
- **`git grep -E`와 ERE 함정**: `grep -P`는 대화형 환경에만 의존하므로 스크립트에 쓰지 않습니다. `git grep -E`는 `\s`, `\b`를 리터럴로 읽고, 괄호식 `[^\n]`은 개행이 아니라 문자 `n`과 `\`를 제외합니다(`.*` 사용).
- **마크다운 인라인 마크업과 줄바꿈**: 리터럴 grep은 백틱·볼드·줄바꿈에 끊기므로 원문 바이트 그대로 줄바꿈 안쪽 조각으로 검색합니다.
- **diff 삭제 줄 필터**: `grep '^-'`는 `--- a/...` 헤더와 마크다운 목록 `- `를 섞습니다. `grep -E '^-' | grep -v '^--- '`로 필터링합니다.
- **빈 변수 정리 명령**: 변수가 비어 있으면 `rm -rf`·정리 루프가 rc=0으로 아무 일도 안 하고 통과합니다. 실행 전 `test -n`으로 확인하고 삭제 후 부재를 검증합니다.
- **`set -uo pipefail` 파이프 `grep -q`/`head -` EPIPE 함정 (#2314, #2319, #2330)**: 앞쪽 일치 후 `grep -q`·`head -`가 먼저 종료하면 왼쪽 writer가 EPIPE/SIGPIPE(141 또는 rc=1)를 맞아 `pipefail`이 파이프라인을 실패로 올립니다(부정 단언에서는 조용한 거짓 green). 리터럴 판정은 `case "$1" in *"$2"*)`로, 정규식은 here-string(`grep -qE -- "$2" <<<"$1"`)으로 바꾸며 `set -o pipefail`을 끄지 않습니다.
- **`case [0-9]` 로케일 함정 (#2330, #2356)**: `case` 패턴의 `[0-9]`는 로케일 collation 범위여서 아랍어·페르시아어 로케일에서 `٣`을 통과시킵니다. 숫자·날짜 형식 검사는 `grep -qE '^[0-9]+$' <<<"$1"`을 쓰고, 회귀 가드는 `locale -a`에서 갈리는 로케일을 동적으로 골라 검증합니다. 파이프 버퍼(64KiB) 경계 회귀 payload는 128KiB 이상으로 잡고 크기를 단언합니다.

## GitHub CLI(`gh`) · `jq` 함정

- **`gh --jq`는 `--arg` 거부**: `gh api`/`gh pr view`의 `--jq`에 `--arg`를 넘기면 `accepts at most 1 arg(s)`로 실패하며, 루프 안에서는 0건처럼 보입니다. 값은 필터 문자열 안에 직접 넣습니다.
- **`gh edit` 빈 변수 본문 삭제**: `sed` 실패 등으로 변수가 비면 `gh issue/pr edit --body ""`가 rc=0으로 본문을 지웁니다. 넘기기 전 `test -n "$BODY"`를 강제합니다.
- **`gh run view --log` 완료 전 차단**: 실행 중인 run에서는 로그 조회가 막히며, 재실행은 성공해도 출력이 0바이트일 수 있습니다. 판정은 job conclusion으로 합니다.
- **`gh issue list --limit` 절단**: 기본 limit이 오래된 task를 잘라냅니다. 모집단을 닫을 때는 `--label`·마일스톤과 충분히 큰 `--limit`을 함께 씁니다.
- **`jq` 빈 배열 보간 행 탈락**: `"\(.comments[])"`처럼 빈 배열을 문자열 보간에 넣으면 해당 이슈 행 자체가 출력에서 사라집니다. 배열 순회는 보간 밖에서 처리합니다.

## 테스트·빌드·Docker·CI 함정

- **통과 테스트 로그의 에러 문자열**: 테스트 출력에 에러 문구가 나와도 통과 테스트의 예상 로그일 수 있습니다. 실패 집합은 `FAIL <name>` 마커로 닫습니다.
- **mutation 복원 후 재빌드 생략**: `cp -p`로 원본 파일을 복원하면 mtime이 유지되어 증분 빌드가 재컴파일을 건너뜁니다. 복원 뒤 `touch`합니다.
- **wdio 재시도는 독립 시행이 아님**: wdio retry는 앞 시행의 창·저장소 상태를 물려받으므로 독립 재현 근거로 쓰지 않습니다.
- **CI apt hang과 E2E 330분 timeout**: apt 스텝이 멈추면 E2E 잡이 330분을 소진하므로 직접 취소합니다(`scripts/check-apt-timeout.mjs`로 timeout 누락 방지).
- **고아 테스트 프로세스와 CPU 부하**: 동시 실행 조절 기준은 정책이 아니라 CPU 부하(`uptime`과 `hw.ncpu` 배수)입니다. 슬롯을 줄이기 전에 `ps -r`로 고아 테스트 프로세스를 확인합니다.
- **죽은 노드의 Docker 컨테이너**: 직접 띄운 컨테이너는 `docker rm -f -v`, compose는 `-p <이름>`과 `down -v`로 정리합니다. pause는 정리가 아니며, 사망 확인 시 interface가 정리합니다.
