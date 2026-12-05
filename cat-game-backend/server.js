const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Подключаемся к базе (пароли из docker-compose.yml)
const db = mysql.createPool({
  host: '127.0.0.1',
  user: 'diana',
  password: 'catpassword',
  database: 'catgame',
  allowPublicKeyRetrieval: true,
});

// Создаём таблицу для рекордов
db.query(`
  CREATE TABLE IF NOT EXISTS scores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    player_name VARCHAR(50) DEFAULT 'Diana',
    score INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) console.error('Ошибка создания таблицы:', err);
  else console.log('Таблица scores готова!');
});

// 1. GET /scores — отдаём лучший рекорд
app.get('/scores', (req, res) => {
  db.query('SELECT MAX(score) AS bestScore FROM scores', (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    const bestScore = results[0].bestScore || 0;
    res.json({ bestScore });
  });
});

// 2. POST /scores — сохраняем новый рекорд
app.post('/scores', (req, res) => {
  const { score } = req.body;
  if (score === undefined) return res.status(400).json({ error: 'Нет очков' });

  db.query('INSERT INTO scores (score) VALUES (?)', [score], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, id: results.insertId });
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
