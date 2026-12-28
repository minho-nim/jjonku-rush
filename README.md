# 쫀쿠러쉬 by MINO

**[바로 플레이하기](https://minho-nim.github.io/jjonku-rush/)**

60초 동안 두바이 쫀득 쿠키를 몇 개나 팔 수 있을까요? 손님이 고른 굽기와 가루에 맞춰 두쫀쿠를 만드세요. 천천히 익히고 싶다면 연습하기를 고르세요.

![쫀쿠러쉬 게임 화면](docs/share.png)

## 게임 방법

|순서|손가락 또는 마우스|키보드|
|---|---|---|
|카다이프 볶기|바늘이 초록 구간에 들어오면 불 끄기|스페이스바|
|속 만들기|그릇 안을 빙글빙글 젓기|스페이스바 3번|
|마시멜로 녹이기|초록 구간에서 불 끄기|스페이스바|
|감싸기|노란 화살표부터 차례로 누르기|방향키|
|코팅|주문한 가루를 고르고 좌우로 굴리기|숫자 1~3, 스페이스바 3번|

- 한 개를 팔면 100점. 금색 구간에서 불을 끌 때마다 20점이 더해집니다. 연속 무실수 주문은 두 번째부터 20점씩 최대 100점까지 추가됩니다. 실수하면 콤보가 끊깁니다.
- 제한 시간이 끝나면 완성한 주문만 계산합니다. 일시 정지는 Esc 또는 화면 왼쪽 위 버튼입니다.
- 연습에서는 가루를 고르지 않습니다. 각 단계를 끝까지 익히고 별 세 개에 도전하세요.
- 기록과 효과음 설정은 현재 브라우저에 저장합니다. 계정은 필요 없습니다.

## 개발과 배포

Python 3과 fonttools가 필요합니다. 프로젝트 루트에서 아래 명령을 실행하세요.

```sh
python3 -m pip install fonttools
python3 build.py
python3 -m http.server 3000 --directory docs
```

원본은 `src/`, 기획서는 `design/`에 있습니다. `version.json`에서 버전을 정한 뒤 빌드하고 `docs/`까지 함께 커밋하세요. GitHub Actions가 main 브랜치의 `docs/` 폴더를 GitHub Pages에 자동으로 배포합니다. 게임 파일인 `docs/index.html`에는 그림과 글꼴이 포함되어 있습니다.

## 시험

Chromium과 Python용 Playwright, Pillow가 필요합니다. 로컬 서버를 켠 상태에서 실행합니다.

```sh
python3 tests/play.py
python3 tests/rush.py
python3 tests/rush.py http://127.0.0.1:3000/ --mobile
```

## 새 소식

v0.1.0 · 주문 러쉬와 시간 제한 없는 연습 모드를 담은 첫 버전입니다.

## 자료

게임 그림은 SVG, 효과음은 Web Audio로 만들었습니다. [Jua](https://github.com/google/fonts/tree/main/ofl/jua) 글꼴의 저작권과 SIL Open Font License 원문은 [OFL.txt](OFL.txt)와 배포 HTML에 포함했습니다.
