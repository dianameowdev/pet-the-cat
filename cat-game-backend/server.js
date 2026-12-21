require('dotenv').config();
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

// 2. Middleware для логов всех запросов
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

// Создаём таблицы
pool.query(`
  CREATE TABLE IF NOT EXISTS scores (
    id SERIAL PRIMARY KEY,
    player_name VARCHAR(50) DEFAULT 'Diana',
    score INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).then(() => {
  logger.info('Таблица scores готова!');
}).catch(err => logger.error({ err }, 'Ошибка создания таблицы scores'));

pool.query(`
  CREATE TABLE IF NOT EXISTS errors (
    id SERIAL PRIMARY KEY,
    message TEXT NOT NULL,
    stack TEXT,
    url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).then(() => {
  logger.info('Таблица errors готова!');
}).catch(err => logger.error({ err }, 'Ошибка создания таблицы errors'));

// ==========================================
// --- РОУТЫ ДЛЯ РЕКОРДОВ (ИГРА) ---
// ==========================================

// 1. GET /scores — отдаём лучший рекорд (для игры)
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

// 2. POST /scores — сохраняем новый рекорд (из игры)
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

// 5. GET /scores/all — получаем ВСЕ рекорды (для админки)
app.get('/scores/all', (req, res) => {
  pool.query('SELECT * FROM scores ORDER BY created_at DESC LIMIT 100')
    .then(result => res.json(result.rows))
    .catch(err => {
      logger.error({ err }, 'Ошибка получения всех рекордов');
      res.status(500).json({ error: err.message });
    });
});

// 6. DELETE /scores/:id — удаляем рекорд по ID (для админки)
app.delete('/scores/:id', (req, res) => {
  const { id } = req.params;
  pool.query('DELETE FROM scores WHERE id = $1', [id])
    .then(() => {
      logger.info({ id }, 'Рекорд удалён');
      res.json({ success: true });
    })
    .catch(err => {
      logger.error({ err }, 'Ошибка удаления рекорда');
      res.status(500).json({ error: err.message });
    });
});

// ==========================================
// --- РОУТЫ ДЛЯ ОШИБОК (МОНИТОРИНГ) ---
// ==========================================

// 3. POST /errors — сохраняем ошибку с фронтенда
app.post('/errors', (req, res) => {
  const { message, stack, url } = req.body;
  
  logger.warn({ message, url }, 'Получена ошибка с фронтенда');

  pool.query(
    'INSERT INTO errors (message, stack, url) VALUES ($1, $2, $3) RETURNING id', 
    [message, stack, url]
  )
  .then(result => res.json({ success: true, id: result.rows[0].id }))
  .catch(err => {
    logger.error({ err }, 'Ошибка сохранения ошибки');
    res.status(500).json({ error: err.message });
  });
});

// 4. GET /errors — получаем список ошибок (для админки)
app.get('/errors', (req, res) => {
  pool.query('SELECT * FROM errors ORDER BY created_at DESC LIMIT 50')
    .then(result => res.json(result.rows))
    .catch(err => res.status(500).json({ error: err.message }));
});

// 7. DELETE /errors/:id — удаляем ошибку по ID (для админки)
app.delete('/errors/:id', (req, res) => {
  const { id } = req.params;
  pool.query('DELETE FROM errors WHERE id = $1', [id])
    .then(() => {
      logger.info({ id }, 'Ошибка удалена');
      res.json({ success: true });
    })
    .catch(err => {
      logger.error({ err }, 'Ошибка удаления ошибки');
      res.status(500).json({ error: err.message });
    });
});

// ==========================================
// --- ГЛОБАЛЬНЫЙ ОБРАБОТЧИК ОШИБОК EXPRESS ---
// ==========================================
// Должен быть ПОСЛЕДНИМ middleware перед app.listen!
app.use((err, req, res, next) => {
  logger.error({ err }, 'Необработанная ошибка на сервере');
  
  pool.query(
    'INSERT INTO errors (message, stack, url) VALUES ($1, $2, $3)',
    [err.message, err.stack, req.url]
  ).catch(dbErr => logger.error({ err: dbErr }, 'Не удалось сохранить ошибку'));

  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`Сервер запущен на порту ${PORT}`);
});