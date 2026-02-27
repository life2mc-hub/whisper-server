// server.js
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const app = express();
app.use(cors()); // ✅ 모든 도메인 허용
const upload = multer();

// 간단히 Whisper CLI를 사용하는 방식
// whisper 가 설치되어 있어야 하고, node 환경에서 접근 가능해야 함
app.post('/transcribe', upload.single('audio'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No audio file' });

  // 임시 파일로 저장
  const tempFile = path.join(__dirname, 'temp.wav');
  fs.writeFileSync(tempFile, req.file.buffer);

  try {
    // whisper CLI 호출 (설정: 영어만)
    const whisper = spawn('whisper', [tempFile, '--language', 'en', '--model', 'small', '--output_format', 'txt']);

    let output = '';
    whisper.stdout.on('data', data => {
      output += data.toString();
    });

    whisper.stderr.on('data', data => {
      console.error('Whisper error:', data.toString());
    });

    whisper.on('close', code => {
      // 텍스트 파일 읽기
      const txtFile = tempFile.replace('.wav', '.txt');
      let text = '';
      try {
        text = fs.readFileSync(txtFile, 'utf8').trim();
        if (!text) text = output.trim();
      } catch (err) {
        console.error(err);
      }

      // 임시 파일 삭제
      fs.unlinkSync(tempFile);
      try { fs.unlinkSync(txtFile); } catch(e) {}

      res.json({ text });
    });
  } catch (err) {
    fs.unlinkSync(tempFile);
    res.status(500).json({ error: err.message });
  }
});

// Render에서 PORT 환경 변수 사용
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Whisper server running on port ${PORT}`));
