// Константы игры
export const POINTS_PER_LEVEL = 8;
export const MAX_LEVEL = 10;
export const WIN_SCORE = POINTS_PER_LEVEL * (MAX_LEVEL - 1);

// Вычисляет время жизни котика в зависимости от уровня
export function getCatVisibleTime(score: number): number {
  let currentLevel = Math.floor(score / POINTS_PER_LEVEL) + 1;
  if (currentLevel > MAX_LEVEL) currentLevel = MAX_LEVEL;
  
  const base = 1200;
  const min = 800;
  const reduction = (currentLevel - 1) * ((base - min) / (MAX_LEVEL - 1));
  return Math.max(min, base - reduction);
}

// Вычисляет уровень по очкам
export function getLevel(score: number): number {
  let level = Math.floor(score / POINTS_PER_LEVEL) + 1;
  if (level > MAX_LEVEL) level = MAX_LEVEL;
  return level;
}

// Проверяет, набрал ли игрок победное количество очков
export function isWin(score: number): boolean {
  return score >= WIN_SCORE;
}
