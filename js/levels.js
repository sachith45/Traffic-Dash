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
    movingBarrierChance: 0,
    laneShiftChance: 0,
  },
  {
    level: 2,
    name: 'Advanced Rush Hour',
    roadSpeed: 290,
    levelDistance: 5000,
    timeLimit: 28,
    trafficSpawnMin: 0.55,
    trafficSpawnMax: 1.05,
    trafficBaseSpeed: 190,
    trafficSpeedVariance: 130,
    obstacleSpawnMin: 1.2,
    obstacleSpawnMax: 2.2,
    barrierChance: 0.6,
    movingBarrierChance: 0.5,
    laneShiftChance: 0.35,
  },
];

function getLevelConfig(levelNumber) {
  return LEVELS.find((cfg) => cfg.level === levelNumber) || LEVELS[0];
}
