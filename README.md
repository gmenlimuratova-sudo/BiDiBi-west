# BiDiBi BIO 홈페이지

`index.html`은 선택한 `고른 시안.html`의 배포용 사본입니다. 원본 시안 파일은 이 저장소에 포함하지 않습니다.

## 로컬 빌드

Node.js에서 `node scripts/build.mjs`를 실행하면 `dist/index.html`이 생성됩니다. Vercel은 `vercel.json`에 따라 같은 명령을 실행하고 `dist`를 배포합니다.

문의 양식은 내용을 클립보드에 복사할 뿐 실제로 전송하지 않습니다.

## AI 상담

오른쪽 아래의 AI 상담 창은 Vercel 함수 `/api/consultation`을 사용합니다. 답변 기준은 `content/상담 자료.md`입니다. 환경 변수는 `GEMINI_API_KEY`를 권장하며, 기존에 등록한 `Ge_Key`도 읽습니다. 열쇠는 HTML이나 JavaScript에 넣지 않습니다. 환경 변수를 추가하거나 변경한 뒤에는 새로 배포해야 적용됩니다.
