const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const pino = require('pino');

// 1. Настраиваем логгер
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV !== 'production' 
    ? { target: 'pino-pretty', options: { colorize: true } } 
    : undefined
});

const app = express();
app.use(cors());
app.use(express.json());

// 2. Добавляем Middleware для логов всех запросов
app.use((req, res, next) => {
  logger.info({ method: req.method, url: req.url }, 'Входящий запрос');
  next();
});

// Подключаемся к базе
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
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
  logger.info('Таблица scores готова!');
}).catch(err => logger.error({ err }, 'Ошибка создания таблицы'));

// 1. GET /scores — отдаём лучший рекорд
app.get('/scores', (req, res) => {
  pool.query('SELECT MAX(score) AS "bestScore" FROM scores')
    .then(result => {
      const bestScore = result.rows[0].bestScore || 0;
      res.json({ bestScore });
    })
    .catch(err => {
      logger.error({ err }, 'Ошибка при получении рекорда');
      res.status(500).json({ error: err.message });
    });
});

// 2. POST /scores — сохраняем новый рекорд
app.post('/scores', (req, res) => {
  const { score } = req.body;
  if (score === undefined) {
    logger.warn('Попытка сохранить рекорд без очков');
    return res.status(400).json({ error: 'Нет очков' });
  }

  pool.query('INSERT INTO scores (score) VALUES ($1) RETURNING id', [score])
    .then(result => {
      logger.info({ score: score }, 'Новый рекорд сохранён');
      res.json({ success: true, id: result.rows[0].id });
    })
    .catch(err => {
      logger.error({ err }, 'Ошибка при сохранении рекорда');
      res.status(500).json({ error: err.message });
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`Сервер запущен на порту ${PORT}`);
});