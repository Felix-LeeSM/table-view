---
type: runbook
description: minisign 업데이터 서명 키의 백업·에스크로, 브리지 릴리스 회전, 분실·유출 대응 런북
tags: [layer:human, topic:release]
---

# Updater Signing Key — Backup, Rotation, and Loss Runbook

인앱 자동 업데이터([ADR 0049](/docs/decisions/0049-auto-update-full-tauri-updater/memory.md))는 바이너리에 구워진 단일 minisign(Ed25519) **공개키**(`src-tauri/tauri.conf.json` → `plugins.updater.pubkey`)만 신뢰합니다. 업데이터 오류는 텔레메트리 없이 DEV 로그에만 남으므로([ADR 0036](/docs/decisions/0036-telemetry-zero-collection/memory.md)) 서명 키 불일치는 조용한 장애가 됩니다. 실제 개인키·암호·CI 토큰은 저장소·이슈·PR·채팅에 절대 기록하지 않습니다.

## 키 위치 및 수동 대조

| Item | Location | Note |
|---|---|---|
| Public key | `src-tauri/tauri.conf.json` (`plugins.updater.pubkey`) | 커밋됨, 빌드 시 바이너리에 포함 |
| Private key / password | GitHub Actions secret `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | 쓰기 전용(백업 아님) |
| Drift gate | 없음 (`release.yml` `UNGUARDED (#1430)`) | 키 변경 시 `.sig` 와 커밋된 pubkey 의 Key ID 를 수동 대조 필수 |

커밋된 pubkey 의 Key ID 확인 명령:

```sh
node -e 'const c=require("./src-tauri/tauri.conf.json");const b=Buffer.from(Buffer.from(c.plugins.updater.pubkey,"base64").toString().split("\n")[1],"base64");console.log(Buffer.from(b.subarray(2,10)).reverse().toString("hex").toUpperCase())'
```

## Backup / Escrow (최초 릴리스 전 필수)

1. 오프라인 머신에서 키쌍 생성: `pnpm tauri signer generate -w <MINISIGN_PRIVATE_KEY_PATH>`.
2. CI 시크릿 등록: `gh secret set TAURI_SIGNING_PRIVATE_KEY < <MINISIGN_PRIVATE_KEY_PATH>` 및 `gh secret set TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
3. 개인키 파일과 암호를 서로 다른 위치(암호화 오프라인 볼트 vs 별도 비밀번호 관리자)에 **독립 사본 2개 이상**으로 에스크로하고, 접근 권한자를 실제 릴리스 메인테이너로 제한합니다.

## Rotation (기존 키 보유 시 계획 회전)

기존 설치본은 구 공개키만 신뢰하므로, **구 개인키로 서명하되 신 공개키를 담은 브리지 릴리스**가 필수입니다.

1. 새 키쌍을 생성·에스크로하고 로컬 테스트 서명(`pnpm tauri signer sign -k <NEW_KEY> <TEST_FILE>`)으로 검증합니다.
2. **브리지 릴리스**: `plugins.updater.pubkey` 를 **신 공개키**로 커밋하되 CI 시크릿은 **구 개인키**로 유지한 채 빌드합니다. 드래프트 `.sig` 가 구 키로 서명되었는지 수동 확인 후 Publish 합니다.
3. 기존 클라이언트가 브리지를 설치할 수 있도록 수 주 이상 `latest` 로 유지하고 릴리스 노트에 안내합니다.
4. CI 시크릿 2개를 **신 개인키·암호**로 교체하고 다음 릴리스부터 신 키쌍(신==신)으로 전환합니다.
5. 전환 릴리스 검증 후에만 구 키 에스크로 사본을 폐기합니다(브리지 미설치 클라이언트는 수동 재설치 필요).

## Loss (개인키 영구 분실)

구 키가 없으면 브리지 릴리스를 서명할 수 없어 **모든 기존 설치본의 자동 업데이트가 영구 중단**됩니다.

1. 모든 에스크로 사본과 메인테이너 보유 여부를 확인해 분실을 확정합니다.
2. 새 키쌍을 생성·에스크로하고 신 공개키 + 신 CI 시크릿으로 새 릴리스를 배포합니다.
3. 릴리스 노트, [README.md](/README.md), [known-limitations.md](/docs/product/known-limitations.md) 에 기존 설치본의 수동 재설치 안내([versioning-and-artifacts.md](/docs/contributor-guide/release/versioning-and-artifacts.md), [homebrew-cask.md](/docs/contributor-guide/release/homebrew-cask.md))를 게시합니다.

## Compromise / Leak (개인키 유출)

업데이터는 이 저장소의 `releases/latest/download/latest.json` 만 읽으므로 저장소 쓰기 권한 유출이 없다면 즉시 악용되지는 않지만 반드시 회전해야 합니다.

1. 저장소 쓰기 권한 침해가 의심되면 의심 릴리스를 즉시 내리고, 계획 회전 절차로 브리지 릴리스를 배포합니다(유지 창을 단축하고 긴급 공지).
2. CI 시크릿·에스크로 접근 권한을 감사하고 연관 토큰(`RELEASE_PAT` 등)을 함께 회전합니다.

## Periodic Checks

- **매 릴리스(수동)**: `.sig` Key ID 와 `tauri.conf.json` pubkey 대조, `latest.json` 전 플랫폼 항목 완전성 확인([versioning-and-artifacts.md](/docs/contributor-guide/release/versioning-and-artifacts.md)).
- **분기별 / 메인테이너 이탈 시**: 오프라인 에스크로 2개 사본의 복호화 가능 여부와 접근 목록을 점검하고, 개인키 사본 접근자가 이탈하면 회전을 검토합니다.
