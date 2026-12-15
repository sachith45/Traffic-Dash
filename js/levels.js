const LEVELS = [
  {
    level: 1,
    name: 'Beginner Highway',
    roadSpeed: 220,
    levelDistance: 3500,
    timeLimit: 40,
    trafficSpawnMin: 1.2,
    trafficSpawnMax: 2.0,
    trafficBaseSpeed: 120,
    trafficSpeedVariance: 60,
    obstacleSpawnMin: 2.4,
    obstacleSpawnMax: 4.0,
    barrierChance: 0.2,
  },
];

function getLevelConfig(levelNumber) {
  return LEVELS.find((cfg) => cfg.level === levelNumber) || LEVELS[0];
}
