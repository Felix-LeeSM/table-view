---
title: "SSH 터널 지원 (#1064): Threat-Model Handoff"
type: threat-model-handoff
description: SSH 터널(#1064)의 자산·위협 분석과 ADR 0052 이후 잔여 축 2026-07-17 확정 결정 기록
issue: "#1064"
updated: 2026-07-17
status: stable
decisions_locked: 2026-07-17
tags: [layer:human, topic:threat-model]
---

# SSH 터널 지원 (#1064): Threat-Model Handoff

[ADR 0052](/docs/decisions/0052-ssh-tunnel-connection-scoped-tofu/memory.md) 가 이미 확정한 6개 축(Q1~Q6)의 위협 근거를 보강하고, 미결로 남은 잔여 축을 2026-07-17 소유자 grill 로 확정한 기록입니다(관련: #1064, #1453, #1056, ADR 0005/0021/0036/0040).

## 1. ADR 0052 선행 확정 축 (Q1~Q6)

| 축 | 확정된 결정 |
|---|---|
| Q1 인증 범위 | 1차 password + key file(+passphrase). `ssh-agent` 후속 이월 |
| Q2 라이프사이클 | 연결별 터널(#1100 원자 대칭 위). 공유 bastion refcount 후속 |
| Q3 라이브러리 | `russh` 계열 순수 Rust(C FFI `ssh2` 및 외부 `ssh` 프로세스 배제) |
| Q4 host key | TOFU + 앱 관리 SQLite `known_hosts` 핀 + 불일치 hard-fail(blind-accept 배제) |
| Q5 secret 저장 | 기존 keyring/master-key 봉투 재사용(ADR 0040/0005). key 파일은 경로만 참조하고 export 시 strip |
| Q6 에러 표면 | `AppError::SshTunnel` 분리 + redact + hint SSH 카테고리(#1453 병행) |

## 2. 자산·위협 및 인프라 분석

- **보호 자산**: SSH password·passphrase(신규 secret), 외부 SSH private key 파일 및 경로, bastion 경유 내부망 도달권, `known_hosts` 핀, 터널 통과 DB 트래픽.
- **주요 위협**: host key 미검증 MITM(TOFU 최초 연결 한계는 수용), Terrapin(CVE-2023-48795) 다운그레이드, `127.0.0.1` 로컬 포트 리스너 편승(다중 사용자 머신 노출면), `russh` 에러 문자열의 key 경로·fingerprint 누출(`driverErrorHints.ts` fail-open 보완 필요), TLS-over-tunnel 의 `127.0.0.1` hostname 검증 충돌.
- **재사용 인프라**: `storage/crypto.rs` AES-256-GCM + keyring 봉투, `crud.rs`/`useConnectionDraftForm.ts` 3-state secret 갱신(`Some`/`None`/`Some("")`), `trimDraft`(host·key-path 만 trim, passphrase verbatim), #1100 `connection_guard` 원자 대칭, `cargo-deny` RUSTSEC 게이트.
- **엔진 연결 제약**: `tiberius` 만 커스텀 stream 주입이 가능하고 `sqlx`·`mongodb`·`redis`·`reqwest`·`oracle-rs` 는 host/port·URL 기반이므로 전 엔진 균일 배선은 로컬 listener 뿐입니다.

## 3. 잔여 축 결정 (2026-07-17 grill)

1. **TLS-over-tunnel**: 드라이버가 `127.0.0.1` 로 접속하더라도 원래 호스트명 기준으로 인증서를 검증(hostname override)하며, override 를 지원하지 않는 엔진은 경고 표시 후 trust 로 fallback 합니다.
2. **host key 핀 export**: 1차에서 `known_hosts` 핀은 export envelope 에 포함하지 않습니다(새 머신에서 TOFU 재확인).
3. **파생 결정**:
   - 전 엔진에 균일한 `127.0.0.1` ephemeral listener 를 사용합니다(mssql 예외 없음). 연결 active 동안만 listen 하고 pool max accept 상한을 두며 disconnect 시 즉시 닫습니다.
   - `russh` 버전은 Terrapin(CVE-2023-48795) strict-kex 대응 릴리스 이상이면서 `cargo-deny` advisory clean 인 것으로 채택합니다.
   - 키 포맷은 OpenSSH(신형)와 PEM(Ed25519/ECDSA/RSA)으로 한정하고 PuTTY PPK 는 명시 제외합니다.
   - fingerprint 는 OpenSSH 동형 SHA-256 base64 단일 표기를 사용하며, 불일치 hard-fail 후 「핀 삭제 후 재확인」 액션을 제공합니다.
   - mid-session drop 은 기존 keep-alive/재연결 경로를 재사용하고, connect 타임아웃은 기존 clamp(mssql 선례)를 재사용합니다.
   - 다단 hop(ProxyJump chain)은 1차에서 명시 제외하고 [known-limitations-cross-cutting.md](/docs/product/known-limitations-cross-cutting.md) 에 기록합니다.
