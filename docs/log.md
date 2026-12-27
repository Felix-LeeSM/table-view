# Directory Update Log

## 2026-11-19
* **Update**: `docs/` 아래 비-아카이브 문서에 OKF v0.2 frontmatter(`type`, `description`, `tags`)와 디렉터리별 `index.md`를 적용하고, 모든 편집 대상 문서를 240줄/12,000자 이하로 정비했습니다.
* **Update**: `docs/README.md`에서 과거 `scripts/hooks/check-doc-size.sh` 및 `scripts/hooks/policy/` 이력 서술과 날짜별 실측 기록(`47eb7e00`, `46b3d26c`, `f41e0a10`)을 이 `log.md`로 분리했습니다.

## 2026-08-10
* **Update**: `docs/README.md`에 Claude Code 셸 스냅샷의 `grep` 함수(`ugrep -G --ignore-files --hidden -I`)와 `rg`의 집합 차이 및 binary `-I` 함정 실측 결과를 기록했습니다.

## 2026-08-07
* **Update**: zsh에서 변수 pathspec이 단어 분리되지 않아 `git grep -- $P`가 조용히 0건을 내는 현상을 실측해 `docs/README.md`에 기록했습니다.

## 2026-07-30
* **Update**: `6cced3ab`(#2033)으로 과거 `scripts/hooks/policy/check-doc-size.sh`를 철거하고, 이후 파일당 크기 규율을 수동 규칙으로 유지했습니다.
