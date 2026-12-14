require('dotenv').config();
const path = require('path');
const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
app.use(express.json());
// 로컬 실행용 (Vercel은 public 폴더를 CDN으로 자동 제공)
app.use(express.static(path.join(__dirname, 'public')));

// DB 연결은 한 번만 만들고 재사용 (서버리스 환경 대비)
let clientPromise;
async function diaries() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI 환경변수가 없습니다.');
  if (!clientPromise) {
    clientPromise = new MongoClient(process.env.MONGODB_URI).connect().catch((err) => {
      clientPromise = undefined; // 실패하면 다음 요청에서 재시도
      throw err;
    });
  }
  const client = await clientPromise;
  return client.db(process.env.DB_NAME || 'diary').collection('diaries');
}

// 입력값 검사: 문자열만 허용
function readBody(body = {}) {
  const { title, content, date } = body;
  const ok = [title, content, date].every((v) => typeof v === 'string' && v.trim());
  if (!ok || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { title: title.trim(), content, date };
}

// /:id 요청은 ObjectId 형식부터 확인
app.param('id', (req, res, next, id) => {
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: '잘못된 ID입니다.' });
  next();
});

// Read: 목록
app.get('/api/diaries', async (req, res) => {
  const col = await diaries();
  res.json(await col.find().sort({ date: -1, createdAt: -1 }).toArray());
});

// Create: 쓰기
app.post('/api/diaries', async (req, res) => {
  const data = readBody(req.body);
  if (!data) return res.status(400).json({ message: '날짜, 제목, 내용을 모두 입력하세요.' });
  const col = await diaries();
  const doc = { ...data, createdAt: new Date() };
  const { insertedId } = await col.insertOne(doc);
  res.status(201).json({ ...doc, _id: insertedId });
});

// Update: 수정
app.put('/api/diaries/:id', async (req, res) => {
  const data = readBody(req.body);
  if (!data) return res.status(400).json({ message: '날짜, 제목, 내용을 모두 입력하세요.' });
  const col = await diaries();
  const result = await col.updateOne(
    { _id: new ObjectId(req.params.id) },
    { $set: { ...data, updatedAt: new Date() } }
  );
  if (!result.matchedCount) return res.status(404).json({ message: '일기를 찾을 수 없습니다.' });
  res.json({ message: '수정했습니다.' });
});

// Delete: 삭제
app.delete('/api/diaries/:id', async (req, res) => {
  const col = await diaries();
  const result = await col.deleteOne({ _id: new ObjectId(req.params.id) });
  if (!result.deletedCount) return res.status(404).json({ message: '일기를 찾을 수 없습니다.' });
  res.json({ message: '삭제했습니다.' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: '서버 오류가 발생했습니다.' });
});

if (!process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`http://localhost:${port}`));
}

module.exports = app;
