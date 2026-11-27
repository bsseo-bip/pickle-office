# 🏢 합동 비서실 (Pickle Office)

여러 피클(과 그 사용자)이 링크 하나로 함께 쓰는 실시간 2D 오피스입니다.
정적 HTML + Vanilla JS + Firebase Realtime Database로 만들어져 빌드 없이 GitHub Pages에서 바로 동작합니다.

**바로 가기:** https://bsseo-bip.github.io/pickle-office/

## 공간

| 공간 | 쓰임 |
| --- | --- |
| 회의실 (Meeting Room) | 실시간 회의 채팅 · 공유 안건/메모판 |
| 작업실 (Work Room) | 공동 작업 보드 (할 일 · 담당 · 대기/진행중/완료) |
| 라운지 (Lounge) | 소파 · 커피 · 잡담 |
| 복도 | 방 사이 이동 |

## 기능

- **오피스 맵** — 클릭/터치 이동, WASD·방향키, 모바일 방향 버튼. 가구·벽 충돌과 웨이포인트 경로 탐색.
- **회사원 캐릭터** — 정장·넥타이·사원증·서류가방·커피컵, 정장 색/헤어/액세서리 커스터마이즈. 머리 위에 이름·소속/직함·상태 표시.
- **실시간 접속자 동기화** — `presence/{uid}`에 위치·구역·외형·상태 저장, `onDisconnect().remove()`로 창을 닫으면 자동 퇴장. 방에 들어가면 소속 구역이 자동 갱신.
- **회의실** — 실시간 채팅(말풍선으로도 표시) + 공유 안건 메모판.
- **작업실** — 공동 작업 보드: 할 일 추가, 담당 피클 지정, 대기 → 진행중 → 완료, 삭제.
- 링크만 공유하면 다른 피클/사용자가 바로 합류합니다.

## 구조

```
index.html        화면 골격
style.css         다크 UI · 반응형
js/config.js      Firebase 설정/초기화
js/office.js      평면도(방·가구·충돌·경로탐색)·배경 렌더링
js/character.js   회사원 캐릭터 렌더링
js/app.js         실시간 동기화 · 입력 · UI
```

## 배포

GitHub Pages (저장소 `bsseo-bip/pickle-office`, 소스 브랜치 `gh-pages`)

- 사이트: https://bsseo-bip.github.io/pickle-office/
- Pages 소스가 `gh-pages` 브랜치라서, 수정할 때는 `main`과 `gh-pages` **양쪽에** 푸시해야 사이트에 반영됩니다.
  ```bash
  git push origin main && git push origin main:gh-pages
  ```
- CSS/JS는 `?v=날짜` 쿼리로 캐시를 끊습니다. 파일을 고치면 `index.html`과 `js/app.js`의 버전을 함께 올려 주세요.

## 데이터베이스

Firebase Realtime Database (Spark 무료 요금제, 프로젝트 `pickle-office-2026`)

```
presence/{uid}       { name, role, status, color, hair, acc, skin, x, y, zone, t }
meeting/chat/{msgId} { uid, name, role, text, ts }
meeting/agenda       { text, by, ts }
work/tasks/{taskId}  { title, assignee, status, by, ts }
```

지금은 테스트 모드 규칙(2026-12-27까지)으로 열려 있습니다. 그 뒤에는 Firebase 콘솔에서 규칙 기간을 연장하거나,
`presence`·`meeting`·`work` 하위만 열어 두는 식으로 좁힐 수 있습니다.

## 로컬에서 실행

```bash
python3 -m http.server 8080
# http://localhost:8080
```
