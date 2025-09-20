// Node.js + Express サーバー（XP風フォルダー用ファイル共有API）
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');


const app = express();
const upload = multer({ dest: 'uploads/' });
app.use(cors());
// 静的ファイル（index.html等）配信
app.use(express.static(__dirname));

// ファイルアップロードAPI
// チャット履歴保存ファイル
const chatStorePath = path.join(__dirname, 'chatStore.json');

// チャット履歴取得API
app.get('/chat', (req, res) => {
    if (!fs.existsSync(chatStorePath)) return res.json([]);
    const data = fs.readFileSync(chatStorePath, 'utf8');
    try {
        res.json(JSON.parse(data));
    } catch {
        res.json([]);
    }
});

// チャット送信API
app.post('/chat', express.json(), (req, res) => {
    const { user, message } = req.body;
    if (!user || !message) return res.status(400).send('Invalid');
    let messages = [];
    if (fs.existsSync(chatStorePath)) {
        try {
            messages = JSON.parse(fs.readFileSync(chatStorePath, 'utf8'));
        } catch {}
    }
    messages.push({ user, message });
    fs.writeFileSync(chatStorePath, JSON.stringify(messages));
    res.json({ ok: true });
});
app.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).send('No file uploaded');
    res.json({ filename: req.file.filename, originalname: req.file.originalname });
});

// ファイル一覧取得API
app.get('/files', (req, res) => {
    fs.readdir('uploads', (err, files) => {
        if (err) return res.status(500).send('Server error');
        // ファイル名と元の名前を返す
        const fileList = files.map(f => {
            const metaPath = path.join('uploads', f + '.meta');
            let originalname = f;
            if (fs.existsSync(metaPath)) {
                originalname = fs.readFileSync(metaPath, 'utf8');
            }
            return { filename: f, originalname };
        });
        res.json(fileList);
    });
});

// ファイルダウンロードAPI
app.get('/files/:filename', (req, res) => {
    const filePath = path.join('uploads', req.params.filename);
    if (!fs.existsSync(filePath)) return res.status(404).send('Not found');
    res.sendFile(path.resolve(filePath));
});

// アップロード時に元ファイル名を保存
app.use('/upload', upload.single('file'), (req, res, next) => {
    if (req.file) {
        fs.writeFileSync(path.join('uploads', req.file.filename + '.meta'), req.file.originalname);
    }
    next();
});

app.listen(3000, () => {
    console.log('XP Folder API running on http://localhost:3000');
});
