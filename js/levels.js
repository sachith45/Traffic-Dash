const LEVELS = [
  {
    id: 1,
    name: 'Beginner Highway',
    roadSpeed: 220,
    timeLimit: 40,
    levelDistance: 3500,
    trafficDensity: { min: 1.2, max: 2.0 },
    trafficSpeedMin: 120,
    trafficSpeedMax: 180,
    obstacleDensity: { min: 2.4, max: 4.0, barrierChance: 0.2 },
    movingBarriers: false,
    laneShift: false,
    bonusFrequency: { min: 2.0, max: 3.5 },
    theme: {
      road: '#262a33',
      grass: '#1b2b22',
      sky: '#0d0f14',
    },
  },
  {
    id: 2,
    name: 'Advanced Rush Hour',
    roadSpeed: 290,
    timeLimit: 28,
    levelDistance: 5000,
    trafficDensity: { min: 0.55, max: 1.05 },
    trafficSpeedMin: 190,
    trafficSpeedMax: 320,
    obstacleDensity: { min: 1.2, max: 2.2, barrierChance: 0.6 },
    movingBarriers: true,
    laneShift: true,
    bonusFrequency: { min: 2.0, max: 3.5 },
    theme: {
      road: '#262a33',
      grass: '#1b2b22',
      sky: '#0d0f14',
    },
  },
];

function getLevelConfig(levelId) {
  return LEVELS.find((cfg) => cfg.id === levelId) || LEVELS[0];
}
