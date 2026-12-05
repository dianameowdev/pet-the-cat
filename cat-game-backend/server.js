const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Подключаемся к базе (URL берётся из переменной окружения на Render)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Нужно для Render (безопасное соединение)
  }
});

// Создаём таблицу для рекордов
pool.query(`
  CREATE TABLE IF NOT EXISTS scores (
    id SERIAL PRIMARY KEY,
    player_name VARCHAR(50) DEFAULT 'Diana',
    score INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).then(() => {
  console.log('Таблица scores готова!');
}).catch(err => console.error('Ошибка создания таблицы:', err));

// 1. GET /scores — отдаём лучший рекорд
app.get('/scores', (req, res) => {
  pool.query('SELECT MAX(score) AS "bestScore" FROM scores')
    .then(result => {
      const bestScore = result.rows[0].bestScore || 0;
      res.json({ bestScore });
    })
    .catch(err => res.status(500).json({ error: err.message }));
});

// 2. POST /scores — сохраняем новый рекорд
app.post('/scores', (req, res) => {
  const { score } = req.body;
  if (score === undefined) return res.status(400).json({ error: 'Нет очков' });

  pool.query('INSERT INTO scores (score) VALUES ($1) RETURNING id', [score])
    .then(result => {
      res.json({ success: true, id: result.rows[0].id });
    })
    .catch(err => res.status(500).json({ error: err.message }));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});