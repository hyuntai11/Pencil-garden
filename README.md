# 연필정원 (Pencil Garden)

태블릿으로 그림을 보면서 **종이 위에 연필로 직접 따라 그리는**, 광고·로그인 없는 한국어 드로잉 학습 PWA입니다.

- 쉬움 / 보통 / 어려움 각 10종 (총 30개 오리지널 도안, 452개 개별 스트로크)
- 한 번 터치할 때마다 연필 끝이 실제 경로를 따라 움직이는 애니메이션
- 다음·이전·다시 보기, 속도 3단계, 완성 그림 참고와 보조선
- 집중 모드, 전체 화면, 기기 내 학습 진행도 저장, 나의 그림
- 태블릿 가로·세로, 모바일, 데스크톱에 대응. 홈 화면 추가 및 최초 온라인 접속 후 오프라인 사용

## 실행
별도의 설치나 빌드가 없습니다. 저장소를 내려받아 `python3 -m http.server 8000`을 실행하고
`http://localhost:8000`에서 엽니다. index.html을 브라우저로 직접 열어도 학습 기능은 사용할 수 있습니다 (PWA는 HTTPS/localhost 필요).

## GitHub Pages 배포
저장소의 Settings → Pages → Build and deployment → Source에서 **Deploy from a branch**를 선택한 다음 `main` / `/ (root)`를 선택하고 Save합니다.
별도로 GitHub Actions 방식을 이용할 경우에는 Source를 GitHub Actions로 지정하고 Actions 탭의 Deploy Pencil Garden 워크플로를 수동 실행할 수 있습니다.
Pages가 배포된 뒤 표시되는 HTTPS 주소를 태블릿에서 열고, Android Chrome은 메뉴 → 앱 설치/홈 화면에 추가,
iPad Safari는 공유 → 홈 화면에 추가를 선택하세요.

## 그림 추가
`lessons.js`의 defineLesson()을 확장합니다. 각 줄은 `안내 문구|SVG path|선 유형(선택: soft 또는 dot)` 형식이며
320×320 좌표계를 쓰는 연속 경로를 한 개씩 정의합니다. 그림 경로는 모두 자체 설계했습니다.
`app.js`는 경로 길이로 선과 연필 끝의 이동을 계산합니다.

개인정보는 서버에 전송하지 않습니다. 완성 여부와 진행도는 현재 브라우저의 localStorage에 저장됩니다.
브라우저 데이터 삭제 및 다른 기기에서는 기록이 유지되지 않습니다.
