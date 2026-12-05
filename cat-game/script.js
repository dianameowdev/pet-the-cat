// --- ЭЛЕМЕНТЫ ---
const cat = document.getElementById('cat');
const gameArea = document.getElementById('game-area');
const scoreValue = document.getElementById('score-value');
const timeLeftValue = document.getElementById('time-left');
const levelValue = document.getElementById('level-value');
const gameOverScreen = document.getElementById('game-over');
const finalScoreValue = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');
const winScreen = document.getElementById('game-win');
const winScoreValue = document.getElementById('win-score');
const restartBtnWin = document.getElementById('restart-btn-win');
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const levelUpScreen = document.getElementById('level-up-screen');
const levelUpValue = document.getElementById('level-up-value');
const continueBtn = document.getElementById('continue-btn');
const API_URL = 'https://cat-game-backend-17fv.onrender.com';

// --- НАСТРОЙКИ ---
let score = 0;
let timeLeft = 50;
let isPlaying = false;
let isHappy = false;
let catTimer = null;
let gameTimer = null;

const POINTS_PER_LEVEL = 8; // 8 очков на уровень
const MAX_LEVEL = 10;
const WIN_SCORE = POINTS_PER_LEVEL * (MAX_LEVEL - 1); // 72 очка для победы

// --- ФУНКЦИИ ---

// Плавное ускорение: на 1 уровне 1200мс, на 10 уровне 800мс
function getCatVisibleTime() {
  // Вычисляем текущий уровень честно от очков
  let currentLevel = Math.floor(score / POINTS_PER_LEVEL) + 1;
  if (currentLevel > MAX_LEVEL) currentLevel = MAX_LEVEL;
  
  const base = 1200;
  const min = 800;
  // Шаг уменьшения за каждый уровень
  const reduction = (currentLevel - 1) * ((base - min) / (MAX_LEVEL - 1));
  return Math.max(min, base - reduction);
}

function moveCat() {
  const areaWidth = gameArea.clientWidth;
  const areaHeight = gameArea.clientHeight;
  const catSize = 160; 
  const randomX = Math.floor(Math.random() * (areaWidth - catSize));
  const randomY = Math.floor(Math.random() * (areaHeight - catSize));
  cat.style.left = randomX + 'px';
  cat.style.top = randomY + 'px';
}

// Единая функция исчезновения (лечит дёрганье)
function hideCat() {
  cat.classList.remove('visible');
  if (isPlaying) {
    setTimeout(() => {
      if (isPlaying) showCat();
    }, 300); // Пауза 300мс для плавности
  }
}

function showCat() {
  if (!isPlaying) return; 
  
  moveCat();
  cat.src = 'cat-normal.png';
  cat.classList.add('visible');
  isHappy = false;

  const visibleTime = getCatVisibleTime();

  // Таймер на пропуск (ШТРАФ = GAME OVER)
  catTimer = setTimeout(() => {
    if (!isHappy && isPlaying) {
      endGame(); // Пропустил - проиграл
    }
  }, visibleTime);
}

function updateUI() {
  scoreValue.textContent = score;
  timeLeftValue.textContent = timeLeft;
  
  // Честный уровень для HUD
  let displayLevel = Math.floor(score / POINTS_PER_LEVEL) + 1;
  if (displayLevel > MAX_LEVEL) displayLevel = MAX_LEVEL;
  levelValue.textContent = displayLevel;

  if (timeLeft <= 5) {
    timeLeftValue.style.color = 'red';
  } else {
    timeLeftValue.style.color = '#d87093';
  }
}

// --- КЛИК ПО КОТИКУ ---
cat.addEventListener('click', () => {
  if (!isPlaying || isHappy) return; 

  isHappy = true;
  clearTimeout(catTimer); 
  
  cat.src = 'cat-happy.png';
  cat.classList.add('squish'); 
  setTimeout(() => cat.classList.remove('squish'), 200); 

  score++;
  updateUI();
  
  // Проверяем на победу (набрали 72 очка = 10 уровень)
  if (score >= WIN_SCORE) {
    winGame();
    return;
  }

  // Проверяем на плашку уровня (каждые 8 очков)
  if (score > 0 && score % POINTS_PER_LEVEL === 0) {
    let newLevel = (score / POINTS_PER_LEVEL) + 1;
    timeLeft += 5; // Бонус 5 секунд за уровень
    updateUI();
    showLevelUpScreen(newLevel);
    return; 
  }

  hideCat();
});

// --- ПЛАШКА УРОВНЯ ---
function showLevelUpScreen(newLevel) {
  isPlaying = false; // Пауза
  clearInterval(gameTimer); 
  clearTimeout(catTimer);
  cat.classList.remove('visible'); 
  
  levelUpValue.textContent = newLevel;
  levelUpScreen.classList.remove('hidden');
}

continueBtn.addEventListener('click', () => {
  levelUpScreen.classList.add('hidden');
  isPlaying = true;
  showCat(); 
  
  // Возобновляем таймер игры
  clearInterval(gameTimer);
  gameTimer = setInterval(() => {
    timeLeft--;
    updateUI();
    if (timeLeft <= 0) endGame();
  }, 1000);
});

// --- СТАРТ / КОНЕЦ ИГРЫ ---
startBtn.addEventListener('click', () => {
  startScreen.classList.add('hidden');
  startGame();
});

function startGame() {
  score = 0;
  timeLeft = 50;
  isPlaying = true;

    // Загружаем лучший рекорд с сервера
  fetch('${API_URL}/scores')
    .then(res => res.json())
    .then(data => {
      console.log('Лучший рекорд:', data.bestScore);
      // Можно показать в HUD, но пока просто в консоль
    })
    .catch(err => console.error('Ошибка загрузки рекорда:', err));
  
  // Скрываем все экраны
  gameOverScreen.classList.add('hidden');
  winScreen.classList.add('hidden'); 
  levelUpScreen.classList.add('hidden');
  startScreen.classList.add('hidden');
  
  clearInterval(gameTimer);
  clearTimeout(catTimer);
  
  updateUI();
  showCat();

  gameTimer = setInterval(() => {
    timeLeft--;
    updateUI();
    if (timeLeft <= 0) endGame();
  }, 1000);
}

function endGame() {
  if (!isPlaying) return; // Защита от двойного вызова
  isPlaying = false;
  
  clearInterval(gameTimer);
  clearTimeout(catTimer);
  cat.classList.remove('visible');
  
  // 1. Отправляем рекорд на сервер
  fetch('${API_URL}/scores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ score: score })
  })
  .then(() => {
    console.log('Рекорд отправлен:', score);
    // 2. Сразу запрашиваем обновлённый лучший рекорд из базы
    return fetch('${API_URL}/scores');
  })
  .then(res => res.json())
  .then(data => {
    console.log('Новый лучший рекорд в базе:', data.bestScore);
  })
  .catch(err => console.error('Ошибка сохранения рекорда:', err));

  // 3. Показываем экран Game Over
  finalScoreValue.textContent = score;
  gameOverScreen.classList.remove('hidden');
}

function winGame() {
  if (!isPlaying) return;
  isPlaying = false;
  
  clearInterval(gameTimer);
  clearTimeout(catTimer);
  cat.classList.remove('visible');
  
  // 1. Отправляем рекорд на сервер
  fetch('${API_URL}/scores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ score: score })
  })
  .then(() => {
    console.log('Победный рекорд отправлен:', score);
    // 2. Запрашиваем обновлённый лучший рекорд
    return fetch('${API_URL}/scores');
  })
  .then(res => res.json())
  .then(data => {
    console.log('Новый лучший рекорд в базе:', data.bestScore);
  })
  .catch(err => console.error('Ошибка сохранения рекорда:', err));

  // 3. Показываем экран победы
  winScoreValue.textContent = score;
  winScreen.classList.remove('hidden');
}

restartBtn.addEventListener('click', startGame);
restartBtnWin.addEventListener('click', startGame);

// При загрузке просто показываем HUD с нулями и ждём Start
updateUI();