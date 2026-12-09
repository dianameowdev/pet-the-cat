// --- ЭЛЕМЕНТЫ ---
const cat = document.getElementById('cat') as HTMLImageElement;
const gameArea = document.getElementById('game-area') as HTMLDivElement;
const scoreValue = document.getElementById('score-value') as HTMLSpanElement;
const timeLeftValue = document.getElementById('time-left') as HTMLSpanElement;
const levelValue = document.getElementById('level-value') as HTMLSpanElement;
const gameOverScreen = document.getElementById('game-over') as HTMLDivElement;
const finalScoreValue = document.getElementById('final-score') as HTMLSpanElement;
const restartBtn = document.getElementById('restart-btn') as HTMLButtonElement;
const winScreen = document.getElementById('game-win') as HTMLDivElement;
const winScoreValue = document.getElementById('win-score') as HTMLSpanElement;
const restartBtnWin = document.getElementById('restart-btn-win') as HTMLButtonElement;
const startScreen = document.getElementById('start-screen') as HTMLDivElement;
const startBtn = document.getElementById('start-btn') as HTMLButtonElement;
const levelUpScreen = document.getElementById('level-up-screen') as HTMLDivElement;
const levelUpValue = document.getElementById('level-up-value') as HTMLSpanElement;
const continueBtn = document.getElementById('continue-btn') as HTMLButtonElement;

const API_URL: string = '/api';

// --- НАСТРОЙКИ ---
let score: number = 0;
let timeLeft: number = 50;
let isPlaying: boolean = false;
let isHappy: boolean = false;
let catTimer: ReturnType<typeof setTimeout> | null = null;
let gameTimer: ReturnType<typeof setInterval> | null = null;

const POINTS_PER_LEVEL: number = 8;
const MAX_LEVEL: number = 10;
const WIN_SCORE: number = POINTS_PER_LEVEL * (MAX_LEVEL - 1);

// --- ФУНКЦИИ ---

// Плавное ускорение: на 1 уровне 1200мс, на 10 уровне 800мс
function getCatVisibleTime(): number {
  let currentLevel = Math.floor(score / POINTS_PER_LEVEL) + 1;
  if (currentLevel > MAX_LEVEL) currentLevel = MAX_LEVEL;
  
  const base = 1200;
  const min = 800;
  const reduction = (currentLevel - 1) * ((base - min) / (MAX_LEVEL - 1));
  return Math.max(min, base - reduction);
}

function moveCat(): void {
  const areaWidth = gameArea.clientWidth;
  const areaHeight = gameArea.clientHeight;
  const catSize = 160; 
  const randomX = Math.floor(Math.random() * (areaWidth - catSize));
  const randomY = Math.floor(Math.random() * (areaHeight - catSize));
  cat.style.left = randomX + 'px';
  cat.style.top = randomY + 'px';
}

// Единая функция исчезновения (лечит дёрганье)
function hideCat(): void {
  cat.classList.remove('visible');
  if (isPlaying) {
    setTimeout(() => {
      if (isPlaying) showCat();
    }, 300); 
  }
}

function showCat(): void {
  if (!isPlaying) return; 
  
  moveCat();
  cat.src = 'cat-normal.png';
  cat.classList.add('visible');
  isHappy = false;

  const visibleTime = getCatVisibleTime();

  catTimer = setTimeout(() => {
    if (!isHappy && isPlaying) {
      endGame(); // Пропустил - проиграл
    }
  }, visibleTime);
}

function updateUI(): void {
  scoreValue.textContent = score.toString();
  timeLeftValue.textContent = timeLeft.toString();
  
  let displayLevel = Math.floor(score / POINTS_PER_LEVEL) + 1;
  if (displayLevel > MAX_LEVEL) displayLevel = MAX_LEVEL;
  levelValue.textContent = displayLevel.toString();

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
  if (catTimer) clearTimeout(catTimer); 
  
  cat.src = 'cat-happy.png';
  cat.classList.add('squish'); 
  setTimeout(() => cat.classList.remove('squish'), 200); 

  score++;
  updateUI();
  
  if (score >= WIN_SCORE) {
    winGame();
    return;
  }

  if (score > 0 && score % POINTS_PER_LEVEL === 0) {
    let newLevel = (score / POINTS_PER_LEVEL) + 1;
    timeLeft += 5; 
    updateUI();
    showLevelUpScreen(newLevel);
    return; 
  }

  hideCat();
});

// --- ПЛАШКА УРОВНЯ ---
function showLevelUpScreen(newLevel: number): void {
  isPlaying = false; 
  if (gameTimer) clearInterval(gameTimer); 
  if (catTimer) clearTimeout(catTimer);
  cat.classList.remove('visible'); 
  
  levelUpValue.textContent = newLevel.toString();
  levelUpScreen.classList.remove('hidden');
}

continueBtn.addEventListener('click', () => {
  levelUpScreen.classList.add('hidden');
  isPlaying = true;
  showCat(); 
  
  if (gameTimer) clearInterval(gameTimer);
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

function startGame(): void {
  score = 0;
  timeLeft = 50;
  isPlaying = true;

  fetch(`${API_URL}/scores`)
    .then(res => res.json())
    .then(data => {
      console.log('Лучший рекорд:', data.bestScore);
    })
    .catch(err => console.error('Ошибка загрузки рекорда:', err));
  
  gameOverScreen.classList.add('hidden');
  winScreen.classList.add('hidden'); 
  levelUpScreen.classList.add('hidden');
  startScreen.classList.add('hidden');
  
  if (gameTimer) clearInterval(gameTimer);
  if (catTimer) clearTimeout(catTimer);
  
  updateUI();
  showCat();

  gameTimer = setInterval(() => {
    timeLeft--;
    updateUI();
    if (timeLeft <= 0) endGame();
  }, 1000);
}

function endGame(): void {
  if (!isPlaying) return; 
  isPlaying = false;
  
  if (gameTimer) clearInterval(gameTimer);
  if (catTimer) clearTimeout(catTimer);
  cat.classList.remove('visible');
  
  fetch(`${API_URL}/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ score: score })
  })
  .then(() => {
    console.log('Рекорд отправлен:', score);
    return fetch(`${API_URL}/scores`);
  })
  .then(res => res.json())
  .then(data => {
    console.log('Новый лучший рекорд в базе:', data.bestScore);
  })
  .catch(err => console.error('Ошибка сохранения рекорда:', err));

  finalScoreValue.textContent = score.toString();
  gameOverScreen.classList.remove('hidden');
}

function winGame(): void {
  if (!isPlaying) return;
  isPlaying = false;
  
  if (gameTimer) clearInterval(gameTimer);
  if (catTimer) clearTimeout(catTimer);
  cat.classList.remove('visible');
  
  fetch(`${API_URL}/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ score: score })
  })
  .then(() => {
    console.log('Победный рекорд отправлен:', score);
    return fetch(`${API_URL}/scores`);
  })
  .then(res => res.json())
  .then(data => {
    console.log('Новый лучший рекорд в базе:', data.bestScore);
  })
  .catch(err => console.error('Ошибка сохранения рекорда:', err));

  winScoreValue.textContent = score.toString();
  winScreen.classList.remove('hidden');
}

restartBtn.addEventListener('click', startGame);
restartBtnWin.addEventListener('click', startGame);

updateUI();

// Глобальный перехватчик ошибок на фронтенде
window.addEventListener('error', (event) => {
  const errorData = {
    message: event.message,
    stack: event.error?.stack || '',
    url: window.location.href
  };

  fetch(`${API_URL}/errors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(errorData)
  }).catch(() => {
    // Если не удалось отправить ошибку — молчим
  });
});