// ===== 설정 =====
var COLS = 30;
var ROWS = 30;
var CELL_SIZE = 20;
var INITIAL_LENGTH = 3;
var MAX_LEVEL = 10;
var LEVEL_UP_EVERY = 5;
var WIN_LENGTH = INITIAL_LENGTH + LEVEL_UP_EVERY * MAX_LEVEL; // 53
var BASE_SPEED = 500; // ms (레벨1)
var MAX_SPEED = 100;  // ms (레벨10)

// ===== 캔버스 설정 =====
var canvas = document.getElementById('game-canvas');
var ctx = canvas.getContext('2d');
canvas.width = COLS * CELL_SIZE;
canvas.height = ROWS * CELL_SIZE;

// ===== DOM =====
var overlay = document.getElementById('overlay');
var overlayTitle = document.getElementById('overlay-title');
var overlayMsg = document.getElementById('overlay-msg');
var btnStart = document.getElementById('btn-start');
var scoreEl = document.getElementById('score');
var levelEl = document.getElementById('level');
var lengthEl = document.getElementById('length');
var speedEl = document.getElementById('speed');

// ===== 게임 상태 =====
var snake = [];
var direction = { x: 1, y: 0 };
var nextDirection = { x: 1, y: 0 };
var food = null;
var score = 0;
var level = 1;
var gameSpeed = BASE_SPEED;
var gameLoop = null;
var running = false;

// ===== 초기화 =====
function initGame() {
  snake = [];
  // 중앙에서 왼쪽으로 3칸 배치
  var startX = Math.floor(COLS / 2);
  var startY = Math.floor(ROWS / 2);
  for (var i = 0; i < INITIAL_LENGTH; i++) {
    snake.push({ x: startX - i, y: startY });
  }

  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  level = 1;
  gameSpeed = BASE_SPEED;

  spawnFood();
  updateUI();
}

// ===== 먹이 생성 =====
function spawnFood() {
  var empty = [];
  for (var y = 0; y < ROWS; y++) {
    for (var x = 0; x < COLS; x++) {
      var occupied = false;
      for (var i = 0; i < snake.length; i++) {
        if (snake[i].x === x && snake[i].y === y) {
          occupied = true;
          break;
        }
      }
      if (!occupied) {
        empty.push({ x: x, y: y });
      }
    }
  }
  if (empty.length > 0) {
    food = empty[Math.floor(Math.random() * empty.length)];
  }
}

// ===== 그리기 =====
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 격자 배경
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 격자선
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 0.5;
  for (var x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * CELL_SIZE, 0);
    ctx.lineTo(x * CELL_SIZE, canvas.height);
    ctx.stroke();
  }
  for (var y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * CELL_SIZE);
    ctx.lineTo(canvas.width, y * CELL_SIZE);
    ctx.stroke();
  }

  // 먹이
  if (food) {
    ctx.fillStyle = '#ef4444';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      CELL_SIZE / 2 - 1,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // 지렁이
  for (var i = 0; i < snake.length; i++) {
    var seg = snake[i];
    var ratio = 1 - (i / snake.length) * 0.5;

    if (i === 0) {
      // 머리
      ctx.fillStyle = '#22c55e';
      ctx.shadowColor = '#22c55e';
      ctx.shadowBlur = 6;
    } else {
      // 몸통: 점점 어두워짐
      var g = Math.floor(180 * ratio);
      ctx.fillStyle = 'rgb(34, ' + g + ', 34)';
      ctx.shadowBlur = 0;
    }

    ctx.fillRect(
      seg.x * CELL_SIZE + 1,
      seg.y * CELL_SIZE + 1,
      CELL_SIZE - 2,
      CELL_SIZE - 2
    );
  }
  ctx.shadowBlur = 0;
}

// ===== 게임 로직 =====
function update() {
  direction = { x: nextDirection.x, y: nextDirection.y };

  var head = snake[0];
  var newHead = {
    x: head.x + direction.x,
    y: head.y + direction.y
  };

  // 벽 충돌 체크
  if (newHead.x < 0 || newHead.x >= COLS || newHead.y < 0 || newHead.y >= ROWS) {
    gameOver('벽에 부딪혔습니다!');
    return;
  }

  // 자기 자신 충돌 체크
  for (var i = 0; i < snake.length; i++) {
    if (snake[i].x === newHead.x && snake[i].y === newHead.y) {
      gameOver('자기 몸에 부딪혔습니다!');
      return;
    }
  }

  snake.unshift(newHead);

  // 먹이 먹기
  if (food && newHead.x === food.x && newHead.y === food.y) {
    score += 10 * level;

    // 클리어 체크
    if (snake.length >= WIN_LENGTH) {
      running = false;
      clearInterval(gameLoop);
      draw();
      updateUI();
      gameClear();
      return;
    }

    // 레벨 업 (5개마다, 최대 10레벨)
    var newLevel = Math.min(MAX_LEVEL, Math.floor((snake.length - INITIAL_LENGTH) / LEVEL_UP_EVERY) + 1);
    if (newLevel > level) {
      level = newLevel;
      // 레벨1=500ms → 레벨10=100ms 선형 보간
      gameSpeed = Math.round(BASE_SPEED - (level - 1) * ((BASE_SPEED - MAX_SPEED) / (MAX_LEVEL - 1)));
      clearInterval(gameLoop);
      gameLoop = setInterval(tick, gameSpeed);
    }

    spawnFood();
  } else {
    // 안 먹었으면 꼬리 제거
    snake.pop();
  }

  draw();
  updateUI();
}

function tick() {
  if (!running) return;
  update();
}

// ===== UI 업데이트 =====
function updateUI() {
  scoreEl.textContent = score;
  levelEl.textContent = level;
  lengthEl.textContent = snake.length;
  speedEl.textContent = gameSpeed;
}

// ===== 게임 오버 =====
function gameOver(reason) {
  running = false;
  clearInterval(gameLoop);
  draw();

  overlayTitle.textContent = 'Game Over';
  overlayTitle.className = 'game-over';
  overlayMsg.innerHTML = reason + '<br>점수: ' + score + ' | 길이: ' + snake.length;
  btnStart.textContent = '다시 시작';
  overlay.classList.remove('hidden');
}

// ===== 게임 클리어 =====
function gameClear() {
  overlayTitle.textContent = 'Game Clear!';
  overlayTitle.className = 'game-clear';
  overlayMsg.innerHTML = '축하합니다! 레벨 ' + MAX_LEVEL + ' 클리어!<br>길이: ' + snake.length + ' | 최종 점수: ' + score;
  btnStart.textContent = '다시 시작';
  overlay.classList.remove('hidden');
}

// ===== 게임 시작 =====
function startGame() {
  initGame();
  draw();
  overlay.classList.add('hidden');
  running = true;
  gameLoop = setInterval(tick, gameSpeed);
}

// ===== 키 입력 =====
document.addEventListener('keydown', function (e) {
  if (!running) return;

  switch (e.key) {
    case 'ArrowUp':
      if (direction.y !== 1) {
        nextDirection = { x: 0, y: -1 };
      }
      break;
    case 'ArrowDown':
      if (direction.y !== -1) {
        nextDirection = { x: 0, y: 1 };
      }
      break;
    case 'ArrowLeft':
      if (direction.x !== 1) {
        nextDirection = { x: -1, y: 0 };
      }
      break;
    case 'ArrowRight':
      if (direction.x !== -1) {
        nextDirection = { x: 1, y: 0 };
      }
      break;
  }

  // 방향키 기본 스크롤 방지
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.key) !== -1) {
    e.preventDefault();
  }
});

// ===== 버튼 이벤트 =====
btnStart.addEventListener('click', startGame);

// ===== 초기 렌더 =====
initGame();
draw();
