# 일기장 (Express + MongoDB + Vercel)

## 로컬 실행
1. `.env.example`을 복사해 `.env`를 만들고 `MONGODB_URI` 입력
2. `npm install`
3. `npm start` 후 http://localhost:3000

## API
| 메서드 | 경로 | 기능 |
|---|---|---|
| GET | /api/diaries | 목록 |
| POST | /api/diaries | 쓰기 |
| PUT | /api/diaries/:id | 수정 |
| DELETE | /api/diaries/:id | 삭제 |
