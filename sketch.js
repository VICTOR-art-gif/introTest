let splash;
var mode = 0;

const GAME_W = 800;
const GAME_H = 600;
let scaleFactor = 1;
let offsetX = 0;
let offsetY = 0;

// ?: 如果前面存在，再安全地往后取
// ! : 取反，常读作“没有 / 不是”
// || : 前面拿不到有效值，就用后面的备用值
// => : 箭头函数，前面是输入，后面是函数要做的事
// ${} : 把结果塞进模板字符串里

let gameState = "START_MENU";
let lastState = "START_MENU";
let timer = 30, lastTimeUpdate = 0;
let currentMap = "GRASS";
let uiLang = "zh";

// 角色核心变量
let cat = { x: 60, y: 60 }, mouse = { x: 740, y: 540 };
let mouseBaseSpeed = 4.8, catBaseSpeed = 5.04;
let currentCatSpeed = 5.04, currentMouseSpeed = 4.8;
let catScale = 0.55, selCat = 'CLASSIC', selMouse = 'CLASSIC';
let catSelectionIndex = 0, mouseSelectionIndex = 0, mapSelectionIndex = 0;

let isSnowing = false, snowSlowdown = 1.0, snowflakes = [];
let snowPiles = [];

let mAbilityCD = 0, cAbilityCD = 0, mAbilityTimer = 0, isStunned = false, stunTimer = 0;

let traps = [], ghosts = [], slashes = [], lastCatDir = { dx: 1, dy: 0 };

let walls = [], hole = { x: 720, y: 520, r: 40 }, hideTimer = 5;

let catParts = {
  head: true,
  lEar: true,
  rEar: true,
  lEye: true,
  rEye: true,
  mouth: true,
  nose: true,
  whisker: true
};

let eatenCount = 0, endAnimTimer = 0, defeatParticles = [];

let sounds = {
  bgm: null,
  bgm2: null,
  skill: null,
  catch: null,
  win: null,
  lose: null
}, currentBGM = null;

const COPY = {
  zh: {
    title: "猫 鼠 大 作 战",
    start: "点击屏幕开始",
    language: "语言",
    languageValue: "中文",
    switchHint: "按 L 切换语言",
    selectCat: "选择猫咪",
    selectMouse: "选择老鼠",
    selectMap: "选择战斗地图",
    classicMapTitle: "青青草原",
    classicMapDesc: "经典稳定",
    antarcticMapTitle: "南极冰原",
    antarcticMapDesc: "暴雪 + 雪堆",
    roundGrass: "草原追逐",
    roundAntarctic: "极地挑战",
    revenge: "复仇时刻",
    victory: "VICTORY!",
    defeat: "DEFEAT",
    restart: "ENTER 重新开始",
    time: "时间",
    energy: "能量",
    mouseCooldown: "鼠技能",
    catCooldown: "猫技能",
    comingSoon: "敬请期待",
    locked: "预留位",
  },
  en: {
    title: "Cat & Mouse Showdown",
    start: "Click anywhere to start",
    language: "Language",
    languageValue: "English",
    switchHint: "Press L to switch language",
    selectCat: "Choose Your Cat",
    selectMouse: "Choose Your Mouse",
    selectMap: "Choose Arena",
    classicMapTitle: "Green Prairie",
    classicMapDesc: "Classic and steady",
    antarcticMapTitle: "Antarctic Field",
    antarcticMapDesc: "Blizzard + snowdrifts",
    roundGrass: "Prairie Chase",
    roundAntarctic: "Polar Trial",
    revenge: "Revenge Time",
    victory: "VICTORY!",
    defeat: "DEFEAT",
    restart: "Press ENTER to restart",
    time: "Time",
    energy: "Energy",
    mouseCooldown: "Mouse Skill",
    catCooldown: "Cat Skill",
    comingSoon: "Coming Soon",
    locked: "Reserved Slot",
  }
};

const CAT_OPTIONS = [
  {
    id: "CLASSIC",
    type: "cat",
    style: "CLASSIC",
    skillKey: "blink",
    names: { zh: "Mochi 麻糬", en: "Mochi" }
  },
  {
    id: "PIRATE",
    type: "cat",
    style: "PIRATE",
    skillKey: "net",
    names: { zh: "Captain Claw 爪船长", en: "Captain Claw" }
  },
  {
    id: "NINJA",
    type: "cat",
    style: "NINJA",
    skillKey: "slash",
    names: { zh: "Shinobi 影刃", en: "Shinobi" }
  }
];

const MOUSE_OPTIONS = [
  {
    id: "CLASSIC",
    type: "mouse",
    style: "CLASSIC",
    skillKey: "cloak",
    names: { zh: "Nibbles 啃啃", en: "Nibbles" }
  },
  {
    id: "MARMOT",
    type: "mouse",
    style: "MARMOT",
    skillKey: "burrow",
    names: { zh: "Diggs 掘掘", en: "Diggs" }
  }
];

const SKILL_LABELS = {
  blink: { zh: "闪现", en: "Blink" },
  net: { zh: "捕网", en: "Trap Net" },
  slash: { zh: "挥剑劈砍", en: "Sword Slash" },
  cloak: { zh: "隐身", en: "Stealth" },
  burrow: { zh: "地洞", en: "Burrow" }
};

const MAP_CONFIGS = {
  GRASS: {
    id: "GRASS",
    titleKey: "classicMapTitle",
    descKey: "classicMapDesc",
    roundTitleKey: "roundGrass",
    previewColor: [60, 160, 80],
    wallColor: [100, 60, 50],
    walls: [
      {x: 180, y: 0, w: 25, h: 220},
      {x: 180, y: 350, w: 25, h: 250},
      {x: 400, y: 150, w: 25, h: 300},
      {x: 550, y: 100, w: 120, h: 25},
      {x: 650, y: 450, w: 80, h: 20},
      {x: 650, y: 520, w: 20, h: 80}
    ],
    drawBackground: drawGrass,
    drawGoal: drawHole,
    setupWeather() {
      isSnowing = false;
      snowSlowdown = 1.0;
      snowPiles = [];
    }
  },
  ANTARCTIC: {
    id: "ANTARCTIC",
    titleKey: "antarcticMapTitle",
    descKey: "antarcticMapDesc",
    roundTitleKey: "roundAntarctic",
    previewColor: [180, 220, 255],
    wallColor: [100, 150, 200],
    walls: [
      {x: 380, y: 0, w: 40, h: 200},
      {x: 380, y: 400, w: 40, h: 100},
      {x: 90, y: 480, w: 200, h: 40},
      {x: 550, y: 80, w: 80, h: 40},
      {x: 150, y: 100, w: 100, h: 40},
      {x: 550, y: 480, w: 40, h: 80},
      {x: 550, y: 450, w: 100, h: 40}
    ],
    drawBackground: drawIceField,
    drawGoal: drawIceCastle,
    setupWeather() {
      isSnowing = false;
      snowSlowdown = 1.0;
      snowPiles = [];
      for (let i = 0; i < 6; i++) {
        snowPiles.push({x: random(100, 700), y: random(100, 500), r: random(40, 70)});
      }
    }
  }
};

const MAP_OPTIONS = Object.keys(MAP_CONFIGS);

function preload() {
  soundFormats('mp3');
  let skip = () => {};
  sounds.bgm = loadSound('bgm.mp3', null, skip);
  sounds.bgm2 = loadSound('bgm2.mp3', null, skip);
  sounds.skill = loadSound('skill.mp3', null, skip);
  sounds.catch = loadSound('catch.mp3', null, skip);
  sounds.win = loadSound('victory.mp3', null, skip);
  sounds.lose = loadSound('lose.mp3', null, skip);
}

function updateViewport() {
  scaleFactor = min(windowWidth / GAME_W, windowHeight / GAME_H);
  offsetX = (windowWidth - GAME_W * scaleFactor) / 2;
  offsetY = (windowHeight - GAME_H * scaleFactor) / 2;
}

function toGameX(screenX) {
  return (screenX - offsetX) / scaleFactor;
}

function toGameY(screenY) {
  return (screenY - offsetY) / scaleFactor;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  updateViewport();

  if (splash && splash.info) {
    splash.info.size(
      windowWidth - splash.splashBorder * 2 - 50,
      windowHeight - splash.splashBorder * 2 - 50
    );
  }
}

function t(key) {
  return COPY[uiLang][key] || key;
}

function getLocalizedName(option) {
  return option.names?.[uiLang] || option.id;
}

function getSkillLabel(skillKey) {
  if (!skillKey) return t("comingSoon");
  return SKILL_LABELS[skillKey]?.[uiLang] || skillKey;
}

function getSelectedCatOption() {
  return CAT_OPTIONS.find(option => option.id === selCat) || CAT_OPTIONS[0];
}

function getSelectedMouseOption() {
  return MOUSE_OPTIONS.find(option => option.id === selMouse) || MOUSE_OPTIONS[0];
}

function getCurrentMapConfig() {
  return MAP_CONFIGS[currentMap] || MAP_CONFIGS.GRASS;
}

function getActiveWalls() {
  return walls.length ? walls : getCurrentMapConfig().walls;
}

function syncSelectionIndexes() {
  catSelectionIndex = Math.max(0, CAT_OPTIONS.findIndex(option => option.id === selCat));
  mouseSelectionIndex = Math.max(0, MOUSE_OPTIONS.findIndex(option => option.id === selMouse));
  mapSelectionIndex = Math.max(0, MAP_OPTIONS.indexOf(currentMap));
}

function applyMapConfig() {
  const mapConfig = getCurrentMapConfig();
  walls = mapConfig.walls.map(wall => ({ ...wall }));
  mapConfig.setupWeather();
}

function cycleLanguage() {
  uiLang = uiLang === "zh" ? "en" : "zh";
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  splash = new Splash();
  updateViewport();

  applyMapConfig();
  syncSelectionIndexes();

  for (let i = 0; i < 80; i++) {
    snowflakes.push({
      x: random(GAME_W),
      y: random(GAME_H),
      r: random(2, 4),
      spd: random(1, 2.5)
    });
  }

  cursor(ARROW);
}

function draw() {
  background(0);

  if (mode === 0) {
    // 让旧 Splash 的静态图形每帧重新画，不然 constructor 里画一次就没了
    fill(255);
    stroke(255, 0, 0);
    strokeWeight(3);
    rect(
      splash.splashBorder,
      splash.splashBorder,
      windowWidth - splash.splashBorder * 2,
      windowHeight - splash.splashBorder * 2
    );

    fill(0, 0, 222);
    strokeWeight(3);
    line(
      windowWidth - splash.splashBorder - 40,
      splash.splashBorder + 20,
      windowWidth - splash.splashBorder - 20,
      splash.splashBorder + 40
    );
    line(
      windowWidth - splash.splashBorder - 20,
      splash.splashBorder + 20,
      windowWidth - splash.splashBorder - 40,
      splash.splashBorder + 40
    );

    // 只有点中 splash 的关闭区域才进入游戏
    if (mouseIsPressed && splash.update() === true) {
      mode = 1;
      splash.hide();
    }

    return;
  }

  updateViewport();

  push();
  translate(offsetX, offsetY);
  scale(scaleFactor);

  if (gameState.includes("ROUND") || gameState.includes("WINS")) {
    getCurrentMapConfig().drawBackground();
  } else {
    background(20, 25, 35);
  }

  if (gameState === "START_MENU") drawStartMenu();
  else if (gameState === "SELECT_CAT" || gameState === "SELECT_MOUSE") drawSelectionScreen();
  else if (gameState === "SELECT_MAP") drawMapSelection();
  else if (gameState === "ROUND1") playRound1();
  else if (gameState === "ROUND2") playRound2();
  else showResult();

  if (isSnowing && gameState.includes("ROUND")) {
    drawSnowPiles();
    drawSnow();
  }

  if (getAudioContext().state !== 'running' && gameState !== "START_MENU") {
    getAudioContext().resume();
  }

  handleBGM();

  if (gameState.includes("ROUND")) {
    if (!cat || isNaN(cat.x)) cat = { x: 60, y: 60 };
    if (!mouse || isNaN(mouse.x)) mouse = { x: 740, y: 540 };
  }

  pop();
}

// =========================
// 绘图函数
// =========================

function drawMouseBody(type, isDizzy = false) {
  noStroke();

  if (type === 'CLASSIC') {
    fill(isDizzy ? 140 : 160);
    ellipse(-15, -12, 22, 22);
    ellipse(15, -12, 22, 22);

    fill(isDizzy ? 200 : 255, 150, 150);
    ellipse(-15, -12, 12, 12);
    ellipse(15, -12, 12, 12);
  } else {
    fill(180, 130, 70);
    ellipse(-12, -15, 18, 18);
    ellipse(12, -15, 18, 18);
  }

  if (type === 'CLASSIC') {
    fill(isDizzy ? 140 : 180);
  } else {
    if (isDizzy) fill(160, 120, 80);
    else fill(210, 160, 100);
  }
  ellipse(0, 0, type === 'CLASSIC' ? 36 : 45, type === 'CLASSIC' ? 30 : 40);

  if (isDizzy) {
    fill(40);
    textAlign(CENTER, CENTER);
    textSize(14);
    text("X  X", 0, -2);

    push();
    rotate(frameCount * 0.1);
    fill(255, 255, 0);
    for (let i = 0; i < 3; i++) {
      let ang = TWO_PI / 3 * i;
      ellipse(cos(ang) * 25, sin(ang) * 10 - 30, 6, 6);
    }
    pop();

    if (type === 'MARMOT') {
      fill(220);
      rect(-4, 12, 4, 6);
      rect(1, 12, 4, 6);
    }
  } else {
    fill(30);
    if (type === 'CLASSIC') {
      ellipse(-8, -2, 10, 10);
      ellipse(8, -2, 10, 10);
    } else {
      circle(-10, -5, 8);
      circle(10, -5, 8);
    }

    fill(255);
    if (type === 'CLASSIC') {
      ellipse(-10, -4, 4, 4);
      ellipse(6, -4, 4, 4);
    } else {
      circle(-11, -7, 3);
      circle(9, -7, 3);
    }

    if (type === 'CLASSIC') {
      fill(255, 150, 150);
      ellipse(0, 4, 7, 5);
    } else {
      fill(100, 50, 20);
      ellipse(0, 5, 10, 6);
    }

    if (type === 'MARMOT') {
      fill(255);
      rect(-4, 12, 4, 6);
      rect(1, 12, 4, 6);
    }
  }
}

function drawCatParts(style, isCrying = false) {
  if (style === "NINJA") {
    drawNinjaCatParts(isCrying);
    return;
  }

  let isPirate = style === "PIRATE";

  noStroke();

  if (catParts.lEar) {
    fill(255, 180, 100);
    triangle(-40, -110, -130, -10, -150, -180);
  }
  if (catParts.rEar) {
    fill(255, 180, 100);
    triangle(40, -110, 130, -10, 150, -180);
  }

  if (catParts.head) {
    fill(255, 210, 140);
    circle(0, 0, 300);
    fill(255, 160, 160, 120);
    ellipse(-85, 50, 55, 35);
    ellipse(85, 50, 55, 35);
  }

  if (isCrying) {
    stroke(40);
    strokeWeight(5);
    noFill();
    arc(-70, -30, 40, 40, PI, TWO_PI);
    arc(70, -30, 40, 40, PI, TWO_PI);
    noStroke();
    fill(255, 80, 80);
    circle(0, 70, 45);
    fill(100, 0, 0);
    circle(0, 70, 30);
    fill(255, 100, 100);
    ellipse(0, 25, 25, 18);
    stroke(40);
    strokeWeight(2);
    line(-120, 20, -160, 50);
    line(-120, 35, -165, 65);
    line(120, 20, 160, 50);
    line(120, 35, 165, 65);
    noStroke();
    return;
  }

  if (isPirate && catParts.head) {
    fill(40);
    rect(-150, -45, 300, 20);
    if (catParts.lEye) circle(-70, -30, 65);
  } else if (catParts.lEye) {
    fill(40);
    circle(-70, -30, 45);
    fill(255);
    circle(-80, -40, 12);
  }

  if (catParts.rEye) {
    fill(40);
    circle(70, -30, 45);
    fill(255);
    circle(60, -40, 12);
  }

  if (catParts.mouth) {
    stroke(150, 50, 0);
    strokeWeight(4);
    noFill();
    arc(-20, 60, 40, 30, 0, PI);
    arc(20, 60, 40, 30, 0, PI);
    noStroke();
  }

  if (catParts.nose) {
    fill(255, 120, 120);
    ellipse(0, 25, 25, 18);
  }

  if (catParts.whisker) {
    stroke(40);
    strokeWeight(2);
    line(-120, 20, -180, 10);
    line(-120, 35, -185, 40);
    line(120, 20, 180, 10);
    line(120, 35, 185, 40);
    noStroke();
  }
}

function drawNinjaCatParts(isCrying = false) {
  noStroke();

  if (catParts.lEar) {
    fill(40);
    triangle(-40, -110, -130, -10, -150, -180);
  }
  if (catParts.rEar) {
    fill(40);
    triangle(40, -110, 130, -10, 150, -180);
  }

  if (catParts.head) {
    push();
    rotate(-0.55);
    fill(150);
    rect(95, 65, 110, 16, 5);
    fill(90, 60, 30);
    rect(65, 65, 32, 18, 5);
    pop();
  }

  if (catParts.head) {
    fill(55, 55, 65);
    circle(0, 0, 300);

    fill(20);
    rect(-140, -55, 280, 55, 12);
  }

  if (isCrying) {
    if (catParts.lEye) {
      stroke(255);
      strokeWeight(5);
      noFill();
      arc(-70, -30, 40, 40, PI, TWO_PI);
      noStroke();
    }

    if (catParts.rEye) {
      stroke(255);
      strokeWeight(5);
      noFill();
      arc(70, -30, 40, 40, PI, TWO_PI);
      noStroke();
    }

    if (catParts.nose) {
      fill(255, 80, 80);
      ellipse(0, 25, 25, 18);
    }

    if (catParts.mouth) {
      stroke(255);
      strokeWeight(4);
      line(-25, 65, 25, 65);
      noStroke();
    }

    return;
  }

  if (catParts.lEye) {
    fill(255);
    ellipse(-70, -28, 30, 12);
  }
  if (catParts.rEye) {
    fill(255);
    ellipse(70, -28, 30, 12);
  }

  if (catParts.nose) {
    fill(255, 120, 120);
    ellipse(0, 25, 22, 16);
  }

  if (catParts.mouth) {
    stroke(220);
    strokeWeight(3);
    line(-18, 62, 18, 62);
    noStroke();
  }

  if (catParts.whisker) {
    stroke(220);
    strokeWeight(2);
    line(-120, 20, -175, 8);
    line(-120, 35, -180, 38);
    line(120, 20, 175, 8);
    line(120, 35, 180, 38);
    noStroke();
  }
}

// =========================
// 游戏逻辑
// =========================

function playRound1() {
  const currentCat = getSelectedCatOption();

  drawWalls();
  getCurrentMapConfig().drawGoal();

  updateGameTimer(30, startRound2);

  handleTraps();
  handleSlashes();
  handleMouseSkills();
  moveMouse();
  moveCat(true);
  updateGhosts();

  if (cat && mouse) {
    let dCat = dist(mouse.x, mouse.y, cat.x, cat.y);
    let isHid = (dist(mouse.x, mouse.y, hole.x, hole.y) < hole.r && hideTimer > 0);

    if (!isHid && mAbilityTimer <= 0 && dCat < 38) {
      playSnd(sounds.catch);
      triggerEnd("CAT_WINS");
    }

    drawCat(cat.x, cat.y, 0.25, currentCat.style);
    if (!isHid) drawMouseVisual(mouse.x, mouse.y, mAbilityTimer > 0);
  }

  drawUI(t(getCurrentMapConfig().roundTitleKey), true);
}

function playRound2() {
  const currentCat = getSelectedCatOption();

  updateGameTimer(60, () => {
    if (gameState === "ROUND2") triggerEnd("CAT_WINS");
  });

  moveCat(true);
  handleSlashes();
  updateGhosts();

  if (!allCatPartsGone()) {
    drawCat(cat.x, cat.y, catScale, currentCat.style);
  } else {
    spawnParticles(cat.x, cat.y, color(255, 200, 0));
    triggerEnd("MOUSE_WINS");
  }

  let gx = toGameX(mouseX);
  let gy = toGameY(mouseY);

  push();
  translate(gx, gy);
  scale(0.4);
  drawMouseBody(selMouse);
  pop();

  drawUI(t("revenge"), false);
}

function allCatPartsGone() {
  return !catParts.head &&
         !catParts.lEar &&
         !catParts.rEar &&
         !catParts.lEye &&
         !catParts.rEye &&
         !catParts.mouth &&
         !catParts.nose &&
         !catParts.whisker;
}

function moveMouse() {
  if (isStunned) {
    stunTimer--;
    if (stunTimer <= 0) isStunned = false;
    return;
  }

  let spd = currentMouseSpeed * snowSlowdown;
  let dx = (keyIsDown(68) ? 1 : 0) - (keyIsDown(65) ? 1 : 0);
  let dy = (keyIsDown(83) ? 1 : 0) - (keyIsDown(87) ? 1 : 0);

  if (dx !== 0 && dy !== 0) {
    dx *= 0.707;
    dy *= 0.707;
  }

  moveWithSliding(mouse, dx, dy, spd, 15, true);
}

function moveCat(chk) {
  let dx = (keyIsDown(RIGHT_ARROW) ? 1 : 0) - (keyIsDown(LEFT_ARROW) ? 1 : 0);
  let dy = (keyIsDown(DOWN_ARROW) ? 1 : 0) - (keyIsDown(UP_ARROW) ? 1 : 0);

  if (dx !== 0 || dy !== 0) lastCatDir = { dx, dy };

  let spd = ((gameState === "ROUND1") ? currentCatSpeed : currentCatSpeed * 1.5) * snowSlowdown;

  if (dx !== 0 && dy !== 0) {
    dx *= 0.707;
    dy *= 0.707;
  }

  moveWithSliding(cat, dx, dy, spd, 30, chk);

  if (cAbilityCD > 0) cAbilityCD--;

  if (keyIsDown(SHIFT) && cAbilityCD <= 0) {
    playSnd(sounds.skill, 0.8);

    if (selCat === 'CLASSIC') {
      let fx = cat.x + (dx !== 0 ? dx : lastCatDir.dx) * 140;
      let fy = cat.y + (dy !== 0 ? dy : lastCatDir.dy) * 140;

      if (!chk || !checkWall(fx, fy, 30)) {
        cat.x = constrain(fx, 30, GAME_W - 30);
        cat.y = constrain(fy, 30, GAME_H - 30);
        cAbilityCD = 360;
      }

    } else if (selCat === 'PIRATE') {
      traps.push({
        x: cat.x,
        y: cat.y,
        currentR: 0,
        targetR: 100,
        life: 255,
        triggered: false
      });
      cAbilityCD = 420;

    } else if (selCat === 'NINJA') {
      let dirX = dx !== 0 ? dx : lastCatDir.dx;
      let dirY = dy !== 0 ? dy : lastCatDir.dy;

      if (dirX === 0 && dirY === 0) dirX = 1;

      let slashAngle = atan2(dirY, dirX);

      slashes.push({
        x: cat.x + dirX * 45,
        y: cat.y + dirY * 45,
        angle: slashAngle,
        radius: 140,
        life: 8,
        hitOnce: false
      });

      cAbilityCD = 900;
    }
  }
}

function handleTraps() {
  for (let i = traps.length - 1; i >= 0; i--) {
    let t = traps[i];
    t.life -= 1.5;
    t.currentR = lerp(t.currentR, t.targetR, 0.15);

    push();
    translate(t.x, t.y);
    let pulse = 1.0 + sin(frameCount * 0.2) * 0.05;
    scale(pulse);

    noFill();
    stroke(0, 180, 255, t.life);
    strokeWeight(3);
    ellipse(0, 0, t.currentR * 2);

    stroke(100, 220, 255, t.life * 0.8);
    strokeWeight(1.5);
    let step = 15;

    for (let pos = -t.currentR; pos <= t.currentR; pos += step) {
      let limit = sqrt(max(0, t.currentR * t.currentR - pos * pos));
      line(pos, -limit, pos, limit);
      line(-limit, pos, limit, pos);
    }

    fill(255, t.life);
    noStroke();
    circle(0, 0, 6);
    pop();

    if (mouse && dist(mouse.x, mouse.y, t.x, t.y) < t.currentR && mAbilityTimer <= 0) {
      currentMouseSpeed *= 0.5;

      if (!t.triggered && random(1) < 0.1) {
        isStunned = true;
        stunTimer = 60;
        t.triggered = true;
      }
    }

    if (t.life <= 0) traps.splice(i, 1);
  }
}

function handleSlashes() {
  for (let i = slashes.length - 1; i >= 0; i--) {
    let s = slashes[i];
    s.life--;

    push();
    translate(s.x, s.y);
    rotate(s.angle);

    noFill();
    stroke(255, 255, 180, 180);
    strokeWeight(10);
    arc(0, 0, s.radius * 2, s.radius * 2, -0.5, 0.5);

    stroke(180, 240, 255, 220);
    strokeWeight(4);
    arc(0, 0, s.radius * 1.6, s.radius * 1.6, -0.45, 0.45);
    pop();

    if (mouse && mAbilityTimer <= 0 && !s.hitOnce) {
      let d = dist(mouse.x, mouse.y, s.x, s.y);

      if (d <= s.radius + 10) {
        let angToMouse = atan2(mouse.y - s.y, mouse.x - s.x);
        let diff = atan2(sin(angToMouse - s.angle), cos(angToMouse - s.angle));

        if (abs(diff) < 0.55) {
          s.hitOnce = true;
          playSnd(sounds.catch, 0.9);
          triggerEnd("CAT_WINS");
        }
      }
    }

    if (s.life <= 0) {
      slashes.splice(i, 1);
    }
  }
}

function startRound2() {
  gameState = "ROUND2";
  timer = 60;
  cat.x = 400;
  cat.y = 300;
  lastTimeUpdate = millis();

  isSnowing = false;
  snowSlowdown = 1.0;
  snowPiles = [];
  slashes = [];
}

// =========================
// 辅助函数
// =========================

function resetGame() {
  cat = { x: 60, y: 60 };
  mouse = { x: 740, y: 540 };
  applyMapConfig();

  timer = 30;
  hideTimer = 5;
  cAbilityCD = 0;
  mAbilityCD = 0;
  eatenCount = 0;

  traps = [];
  ghosts = [];
  slashes = [];
  endAnimTimer = 0;
  defeatParticles = [];

  for (let k in catParts) catParts[k] = true;

  if (currentBGM) currentBGM.stop();
  currentBGM = null;
}

function moveWithSliding(obj, dx, dy, speed, radius, useWall) {
  let finalSpeed = speed;

  if (isSnowing) {
    for (let p of snowPiles) {
      if (dist(obj.x, obj.y, p.x, p.y) < p.r) {
        finalSpeed *= 0.5;
        break;
      }
    }
  }

  const stepSize = Math.max(1, radius * 0.25);
  const totalDistance = max(abs(dx * finalSpeed), abs(dy * finalSpeed));
  const steps = max(1, ceil(totalDistance / stepSize));
  const stepX = (dx * finalSpeed) / steps;
  const stepY = (dy * finalSpeed) / steps;

  for (let i = 0; i < steps; i++) {
    const prevX = obj.x;
    const prevY = obj.y;

    const nx = obj.x + stepX;
    if (!useWall || !checkWall(nx, obj.y, radius + 2)) {
      obj.x = constrain(nx, radius, GAME_W - radius);
    }

    const ny = obj.y + stepY;
    if (!useWall || !checkWall(obj.x, ny, radius + 2)) {
      obj.y = constrain(ny, radius, GAME_H - radius);
    }

    if (useWall) {
      resolveWallOverlap(obj, radius + 2, prevX, prevY);
    }
  }
}

function showResult() {
  noStroke();
drawingContext.shadowBlur = 0;
drawingContext.shadowColor = 'transparent';
  endAnimTimer += 1.5;

  fill(0, 0, 0, 180);
  rect(0, 0, GAME_W, GAME_H);

  push();
  translate(GAME_W / 2, GAME_H / 2);

  if (gameState === "MOUSE_WINS") {
    let s = max(0, 1 - endAnimTimer / 120);
    rotate(endAnimTimer * 0.05);
    scale(catScale * s);
    drawCatParts(getSelectedCatOption().style, true);
  } else {
    translate(0, -abs(sin(endAnimTimer * 0.1)) * 30 + 20);
    drawMouseBody(selMouse, true);
  }
  pop();

  drawParticles();

  textAlign(CENTER, CENTER);
  fill(255);
  textSize(48);

  if (endAnimTimer > 40) {
    text(gameState === "MOUSE_WINS" ? t("victory") : t("defeat"), GAME_W / 2, GAME_H / 2 + 130);
    textSize(18);
    text(t("restart"), GAME_W / 2, GAME_H / 2 + 190);
  }
}

function drawStartMenu() {
  noStroke();
drawingContext.shadowBlur = 0;
drawingContext.shadowColor = 'transparent';
  background(20, 25, 40);
  textAlign(CENTER);
  fill(255);
  textSize(50);
  text(t("title"), GAME_W / 2, GAME_H / 2 - 40);
  textSize(20);
  text(t("start"), GAME_W / 2, GAME_H / 2 + 60);
  textSize(16);
  fill(200);
  text(t("switchHint"), GAME_W / 2, GAME_H / 2 + 95);
  drawLanguageToggle(GAME_W - 120, 24);
}

function drawSelectionScreen() {
  background(30, 40, 55);

  textAlign(CENTER);
  fill(255);
  drawLanguageToggle(GAME_W - 120, 24);

  noStroke();
  drawingContext.shadowBlur = 0;
  drawingContext.shadowColor = 'transparent';

  if (gameState === "SELECT_CAT") {
    textSize(32);
    text(t("selectCat"), GAME_W / 2, 80);

    const spacing = 280;
    for (let i = 0; i < CAT_OPTIONS.length; i++) {
      drawCharacterCard(
        GAME_W / 2 + (i - (CAT_OPTIONS.length - 1) / 2) * spacing,
        150,
        CAT_OPTIONS[i],
        i === catSelectionIndex
      );
    }
  } else {
    textSize(32);
    text(t("selectMouse"), GAME_W / 2, 80);
    drawCharacterCard(GAME_W / 2 - 160, 150, MOUSE_OPTIONS[0], mouseSelectionIndex === 0);
    drawCharacterCard(GAME_W / 2 + 160, 150, MOUSE_OPTIONS[1], mouseSelectionIndex === 1);
  }
}

function drawCharacterCard(x, y, option, isSelected) {
  push();
  translate(x, y);

  stroke(isSelected ? color(255, 200, 0) : 100);
  strokeWeight(isSelected ? 4 : 2);
  fill(option.placeholder ? color(45, 50, 70, 220) : color(25, 35, 50, 240));
  rect(-130, 0, 260, 350, 15);

  noStroke();
  fill(255);
  textSize(22);
  text(getLocalizedName(option), 0, 45);

  fill(180);
  textSize(14);
  text(option.placeholder ? t("comingSoon") : getSkillLabel(option.skillKey), 0, 80);

  if (option.placeholder) {
    fill(130);
    textSize(18);
    text(t("locked"), 0, 190);
  } else {
    translate(0, 190);
    scale(0.45);

    if (option.type === "cat") {
      drawCatParts(option.style);
    } else {
      drawMouseBody(option.style);
    }
  }
  pop();
}

function drawMapSelection() {
  textAlign(CENTER);
  fill(255);
   noStroke();

  drawingContext.shadowBlur = 0;

  drawingContext.shadowColor = 'transparent';
  textSize(32);
  text(t("selectMap"), GAME_W / 2, 80);
  drawLanguageToggle(GAME_W - 120, 24);

  for (let i = 0; i < MAP_OPTIONS.length; i++) {
    const mapConfig = MAP_CONFIGS[MAP_OPTIONS[i]];
    drawMapCard(
      GAME_W / 2 + (i - (MAP_OPTIONS.length - 1) / 2) * 320,
      150,
      mapConfig,
      i === mapSelectionIndex
    );
  }
}

function drawMapCard(x, y, mapConfig, isSelected) {
  const [r, g, b] = mapConfig.previewColor;

  push();
  translate(x, y);
  stroke(isSelected ? color(255, 200, 0) : 100);
  strokeWeight(isSelected ? 4 : 2);
  fill(r, g, b, 180);
  rect(-130, 0, 260, 300, 15);

  noStroke();
  fill(255);
  textSize(24);
  text(t(mapConfig.titleKey), 0, 140);
  textSize(14);
  text(t(mapConfig.descKey), 0, 180);
  pop();
}

function drawLanguageToggle(x, y) {
  push();
  translate(x, y);
  rectMode(CENTER);

  stroke(255, 210);
  fill(15, 20, 30, 180);
  rect(0, 0, 110, 34, 10);

  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(13);
  text(`${t("language")}: ${t("languageValue")}`, 0, 1);
  pop();
}

function keyPressed() {
  if (mode === 0) return;

  if (key === 'l' || key === 'L') {
    cycleLanguage();
    return;
  }

  if (gameState === "SELECT_CAT") {
    if (keyCode === LEFT_ARROW) catSelectionIndex = max(0, catSelectionIndex - 1);
    if (keyCode === RIGHT_ARROW) catSelectionIndex = min(CAT_OPTIONS.length - 1, catSelectionIndex + 1);

    if (!CAT_OPTIONS[catSelectionIndex].placeholder) {
      selCat = CAT_OPTIONS[catSelectionIndex].id;
    }

    if (keyCode === ENTER) {
      if (!CAT_OPTIONS[catSelectionIndex].placeholder) gameState = "SELECT_MOUSE";
    }

  } else if (gameState === "SELECT_MOUSE") {
    if (keyCode === LEFT_ARROW) mouseSelectionIndex = max(0, mouseSelectionIndex - 1);
    if (keyCode === RIGHT_ARROW) mouseSelectionIndex = min(MOUSE_OPTIONS.length - 1, mouseSelectionIndex + 1);
    selMouse = MOUSE_OPTIONS[mouseSelectionIndex].id;

    if (keyCode === ENTER) gameState = "SELECT_MAP";

  } else if (gameState === "SELECT_MAP") {
    if (keyCode === LEFT_ARROW) mapSelectionIndex = max(0, mapSelectionIndex - 1);
    if (keyCode === RIGHT_ARROW) mapSelectionIndex = min(MAP_OPTIONS.length - 1, mapSelectionIndex + 1);
    currentMap = MAP_OPTIONS[mapSelectionIndex];

    if (keyCode === ENTER) {
      resetGame();
      gameState = "ROUND1";
      lastTimeUpdate = millis();
    }

  } else if (gameState.includes("WINS") && keyCode === ENTER) {
    gameState = "SELECT_CAT";
    resetGame();
  }
}

function isPointInLanguageToggle(px, py) {
  return px >= GAME_W - 175 && px <= GAME_W - 65 && py >= 7 && py <= 41;
}

function mousePressed() {
  if (mode === 0) return;

  let gx = toGameX(mouseX);
  let gy = toGameY(mouseY);

  if (gx < 0 || gx > GAME_W || gy < 0 || gy > GAME_H) return;

  if (isPointInLanguageToggle(gx, gy)) {
    cycleLanguage();
    return;
  }

  if (gameState === "START_MENU") {
    userStartAudio();
    gameState = "SELECT_CAT";

  } else if (gameState === "ROUND2") {
    let rx = (gx - cat.x) / catScale;
    let ry = (gy - cat.y) / catScale;
    let hit = false;

    if (catParts.lEar && rx < -40 && ry < -80) {
      catParts.lEar = false; hit = true;
    } else if (catParts.rEar && rx > 40 && ry < -80) {
      catParts.rEar = false; hit = true;
    } else if (catParts.whisker && abs(rx) > 100 && abs(rx) < 200) {
      catParts.whisker = false; hit = true;
    } else if (catParts.lEye && dist(rx, ry, -70, -30) < 50) {
      catParts.lEye = false; hit = true;
    } else if (catParts.rEye && dist(rx, ry, 70, -30) < 50) {
      catParts.rEye = false; hit = true;
    } else if (catParts.nose && dist(rx, ry, 0, 25) < 30) {
      catParts.nose = false; hit = true;
    } else if (catParts.mouth && dist(rx, ry, 0, 65) < 40) {
      catParts.mouth = false; hit = true;
    } else if (catParts.head && dist(rx, ry, 0, 0) < 150) {
      catParts.head = false; hit = true;
    }

    if (hit) {
      eatenCount++;
      playSnd(sounds.skill, 0.6);
      spawnParticles(gx, gy, color(255));
    }
  }
}

function handleBGM() {
  let t = (gameState === "ROUND1") ? sounds.bgm : (gameState === "ROUND2" ? sounds.bgm2 : null);

  if (t !== currentBGM) {
    if (currentBGM) currentBGM.stop();
    currentBGM = t;

    if (currentBGM && currentBGM.isLoaded()) {
      currentBGM.setVolume(0.4);
      currentBGM.loop();
    }
  }
}

function playSnd(s, vol = 1.0) {
  if (s && s.isLoaded()) {
    s.setVolume(vol);
    s.play();
  }
}

function drawGrass() {
  background(60, 160, 80);
  stroke(80, 180, 100);

  for (let i = 0; i < GAME_W; i += 40) {
    for (let j = 0; j < GAME_H; j += 40) {
      line(i, j, i + 4, j - 4);
    }
  }
}

function drawIceField() {
  background(220, 240, 255);
  stroke(180, 220, 255);

  for (let i = 0; i < GAME_W; i += 60) {
    line(i, 0, i + 30, GAME_H);
  }
}

function drawSnow() {
  noStroke();
  fill(255, 200);

  for (let s of snowflakes) {
    ellipse(s.x, s.y, s.r);
    s.y += s.spd;
    if (s.y > GAME_H) s.y = -10;
  }
}

function drawSnowPiles() {
  for (let p of snowPiles) {
    fill(255, 255, 255, 180);
    ellipse(p.x, p.y, p.r * 2);
    fill(240, 245, 255, 200);
    ellipse(p.x - 5, p.y - 5, p.r * 1.2);
  }
}

function drawWalls() {
  const [r, g, b] = getCurrentMapConfig().wallColor;
  fill(r, g, b);

  for (let w of getActiveWalls()) {
    rect(w.x, w.y, w.w, w.h, 5);
  }
}

function drawHole() {
  fill(0, 180);
  ellipse(hole.x, hole.y, hole.r * 2);
  stroke(255, 255, 0);
  noFill();
  ellipse(hole.x, hole.y, hole.r * 2 + 8);
}

function drawIceCastle() {
  fill(200, 230, 255);
  rect(hole.x - 40, hole.y - 40, 80, 80, 10);
  fill(100, 180, 255);
  ellipse(hole.x, hole.y, hole.r * 1.5);
}

function drawCat(x, y, s, style) {
  push();
  translate(x, y);
  scale(s);
  drawCatParts(style);
  pop();
}

function drawMouseVisual(x, y, inv) {
  push();
  translate(x, y);

  if (inv) {
    drawingContext.shadowBlur = 15;
    drawingContext.shadowColor = 'cyan';
  } else {
    drawingContext.shadowBlur = 0;
  }

  drawMouseBody(selMouse);
  pop();

  drawingContext.shadowBlur = 0;
  drawingContext.shadowColor = 'transparent';
}

function checkWall(x, y, r) {
  for (let w of getActiveWalls()) {
    if (isInsideExpandedWall(x, y, r, w)) return true;
  }
  return false;
}

function isInsideExpandedWall(x, y, r, wall) {
  return x > wall.x - r &&
         x < wall.x + wall.w + r &&
         y > wall.y - r &&
         y < wall.y + wall.h + r;
}

function resolveWallOverlap(obj, radius, prevX, prevY) {
  for (let i = 0; i < 3; i++) {
    let adjusted = false;

    for (let wall of getActiveWalls()) {
      if (!isInsideExpandedWall(obj.x, obj.y, radius, wall)) continue;

      const left = wall.x - radius;
      const right = wall.x + wall.w + radius;
      const top = wall.y - radius;
      const bottom = wall.y + wall.h + radius;

      const options = [
        { axis: "x", value: left, dist: abs(obj.x - left), preferred: prevX <= left },
        { axis: "x", value: right, dist: abs(right - obj.x), preferred: prevX >= right },
        { axis: "y", value: top, dist: abs(obj.y - top), preferred: prevY <= top },
        { axis: "y", value: bottom, dist: abs(bottom - obj.y), preferred: prevY >= bottom }
      ];

      options.sort((a, b) => {
        if (a.preferred !== b.preferred) return a.preferred ? -1 : 1;
        return a.dist - b.dist;
      });

      const best = options[0];
      if (best.axis === "x") obj.x = constrain(best.value, radius, GAME_W - radius);
      else obj.y = constrain(best.value, radius, GAME_H - radius);

      adjusted = true;
    }

    if (!adjusted) break;
  }
}

function drawUI(msg, cd) {
  noStroke();
drawingContext.shadowBlur = 0;
drawingContext.shadowColor = 'transparent';
  fill(0, 150);
  rect(0, GAME_H - 70, GAME_W, 70);

  fill(255);
  textAlign(LEFT);
  textSize(16);
  text(msg, 20, GAME_H - 40);
  text(`${t("time")}: ${timer}s | ${t("energy")}: ${hideTimer.toFixed(1)}s`, 20, GAME_H - 15);

  if (cd) {
    fill(50);
    rect(GAME_W - 160, GAME_H - 50, 140, 8);
    fill(0, 255, 100);
    rect(GAME_W - 160, GAME_H - 50, map(mAbilityCD, 0, 420, 140, 0), 8);

    let catCdMax = 420;
    if (selCat === "CLASSIC") catCdMax = 360;
    else if (selCat === "PIRATE") catCdMax = 420;
    else if (selCat === "NINJA") catCdMax = 900;

    fill(50);
    rect(GAME_W - 160, GAME_H - 25, 140, 8);
    fill(255, 100, 255);
    rect(GAME_W - 160, GAME_H - 25, map(cAbilityCD, 0, catCdMax, 140, 0), 8);
  }
}

function updateGameTimer(v, end) {
  if (millis() - lastTimeUpdate > 1000) {
    timer--;
    lastTimeUpdate = millis();

    if (currentMap === "ANTARCTIC" && timer <= 20) {
      isSnowing = true;
      snowSlowdown = 0.65;
    }

    if (gameState === "ROUND1" && cat && mouse && dist(mouse.x, mouse.y, hole.x, hole.y) < hole.r) {
      hideTimer = max(0, hideTimer - 1);
    }

    if (timer <= 0) end();
  }
}

function triggerEnd(type) {
  if (currentBGM) currentBGM.stop();
  gameState = type;

  if (type === "CAT_WINS") playSnd(sounds.lose);
  else playSnd(sounds.win);

  endAnimTimer = 0;
}

function spawnParticles(x, y, col) {
  for (let i = 0; i < 20; i++) {
    defeatParticles.push({
      x, y,
      vx: random(-3, 3),
      vy: random(-3, 3),
      life: 255,
      col
    });
  }
}

function drawParticles() {
  for (let i = defeatParticles.length - 1; i >= 0; i--) {
    let p = defeatParticles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 5;
    fill(p.col.levels[0], p.col.levels[1], p.col.levels[2], p.life);
    ellipse(p.x, p.y, 8);
    if (p.life <= 0) defeatParticles.splice(i, 1);
  }
}

function updateGhosts() {
  for (let i = ghosts.length - 1; i >= 0; i--) {
    ghosts[i].alpha -= 8;

    if (ghosts[i].alpha <= 0) {
      ghosts.splice(i, 1);
    } else {
      push();
      translate(ghosts[i].x, ghosts[i].y);
      fill(255, ghosts[i].alpha);
      circle(0, 0, 20);
      pop();
    }
  }
}

function handleMouseSkills() {
  if (mAbilityCD > 0) mAbilityCD--;

  if (keyIsDown(32) && mAbilityCD <= 0) {
    playSnd(sounds.skill, 0.8);

    if (selMouse === 'CLASSIC') {
      mAbilityTimer = 60;
      mAbilityCD = 420;

    } else if (selMouse === 'MARMOT') {
      let tx = random(100, 700), ty = random(100, 500);

      if (!checkWall(tx, ty, 20)) {
        mouse.x = tx;
        mouse.y = ty;
        mAbilityCD = 300;
        ghosts.push({ x: tx, y: ty, alpha: 255 });
      }
    }
  }

  currentMouseSpeed = (selMouse === 'CLASSIC' && mAbilityTimer > 0)
    ? mouseBaseSpeed * 2.2
    : mouseBaseSpeed;

  if (mAbilityTimer > 0) mAbilityTimer--;
}