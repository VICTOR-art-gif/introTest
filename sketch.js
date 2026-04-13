let gameState = "START_MENU";
let lastState = "START_MENU";
let timer = 30, lastTimeUpdate = 0;
let currentMap = "GRASS"; 

// 角色核心变量 (初始化时直接给定坐标，防止开局消失)
let cat = { x: 60, y: 60 }, mouse = { x: 740, y: 540 };
let mouseBaseSpeed = 4.8, catBaseSpeed = 5.04; 
let currentCatSpeed = 5.04, currentMouseSpeed = 4.8;
let catScale = 0.55, selCat = 'CLASSIC', selMouse = 'CLASSIC';

let isSnowing = false, snowSlowdown = 1.0, snowflakes = [];
let snowPiles = []; 

let mAbilityCD = 0, cAbilityCD = 0, mAbilityTimer = 0, isStunned = false, stunTimer = 0;
let traps = [], ghosts = [], lastCatDir = { dx: 1, dy: 0 };
let walls = [], hole = { x: 720, y: 520, r: 40 }, hideTimer = 5;

// 部件状态
let catParts = { head: true, lEar: true, rEar: true, lEye: true, rEye: true, mouth: true, nose: true, whisker: true };
let eatenCount = 0, endAnimTimer = 0, defeatParticles = [];
let sounds = { bgm: null, bgm2: null, skill: null, catch: null, win: null, lose: null }, currentBGM = null;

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

function setup() {
  createCanvas(800, 600);
  initGrassWalls();
  // 确保开局就有雪花数组，防止报错
  for(let i=0; i<80; i++) snowflakes.push({x: random(width), y: random(height), r: random(2,4), spd: random(1,2.5)});
  noCursor();
}

function draw() {
  // 1. 绘制背景与地图
  if (gameState.includes("ROUND") || gameState.includes("WINS")) {
    if (currentMap === "GRASS") drawGrass(); else drawIceField();
  } else { 
    background(20, 25, 35); 
  }

  // 2. 状态机分流
  if (gameState === "START_MENU") drawStartMenu();
  else if (gameState === "SELECT_CAT" || gameState === "SELECT_MOUSE") drawSelectionScreen();
  else if (gameState === "SELECT_MAP") drawMapSelection();
  else if (gameState === "ROUND1") playRound1();
  else if (gameState === "ROUND2") playRound2();
  else showResult();

  // 3. 全局特效
  if (isSnowing && gameState.includes("ROUND")) { 
    drawSnowPiles(); 
    drawSnow(); 
  }

  // 4. 音频与坐标守护
  if (getAudioContext().state !== 'running' && gameState !== "START_MENU") getAudioContext().resume();
  handleBGM();
  
  // 强制防消失：每一帧检查坐标有效性
  if (gameState.includes("ROUND")) {
    if (!cat || isNaN(cat.x)) cat = { x: 60, y: 60 };
    if (!mouse || isNaN(mouse.x)) mouse = { x: 740, y: 540 };
  }
}

// ---------------- 修复核心：绘图函数 ----------------

function drawMouseBody(type, isDizzy = false) {
  noStroke();
  
  // 耳朵层
  if (type === 'CLASSIC') {
    fill(isDizzy ? 140 : 160); ellipse(-15, -12, 22, 22); ellipse(15, -12, 22, 22);
    fill(isDizzy ? 200 : 255, 150, 150); ellipse(-15, -12, 12, 12); ellipse(15, -12, 12, 12);
  } else { // MARMOT
    fill(180, 130, 70); ellipse(-12, -15, 18, 18); ellipse(12, -15, 18, 18);
  }

  // 身体层 (修复了颜色写法)1
  if (type === 'CLASSIC') {
    fill(isDizzy ? 140 : 180); 
  } else {
    // 土拨鼠颜色：正常是棕色(210,160,100)，晕倒是暗色
    if(isDizzy) fill(160, 120, 80); 
    else fill(210, 160, 100);
  }
  ellipse(0, 0, type === 'CLASSIC' ? 36 : 45, type === 'CLASSIC' ? 30 : 40);

  // 表情层
  if (isDizzy) {
    fill(40); textAlign(CENTER, CENTER); textSize(14); text("X  X", 0, -2);
    push(); rotate(frameCount * 0.1); fill(255, 255, 0);
    for(let i=0; i<3; i++) { let ang = TWO_PI / 3 * i; ellipse(cos(ang)*25, sin(ang)*10 - 30, 6, 6); }
    pop();
    if (type === 'MARMOT') { fill(220); rect(-4, 12, 4, 6); rect(1, 12, 4, 6); }
  } else {
    fill(30); 
    if(type === 'CLASSIC') { ellipse(-8, -2, 10, 10); ellipse(8, -2, 10, 10); } 
    else { circle(-10, -5, 8); circle(10, -5, 8); }
    
    fill(255); 
    if(type === 'CLASSIC') { ellipse(-10, -4, 4, 4); ellipse(6, -4, 4, 4); }
    else { circle(-11, -7, 3); circle(9, -7, 3); }

    if (type === 'CLASSIC') { fill(255, 150, 150); ellipse(0, 4, 7, 5); }
    else { fill(100, 50, 20); ellipse(0, 5, 10, 6); }

    if (type === 'MARMOT') { fill(255); rect(-4, 12, 4, 6); rect(1, 12, 4, 6); }
  }
}

function drawCatParts(isP, isCrying = false) {
  noStroke();
  
  if (catParts.lEar) { fill(255, 180, 100); triangle(-40, -110, -130, -10, -150, -180); }
  if (catParts.rEar) { fill(255, 180, 100); triangle(40, -110, 130, -10, 150, -180); }
  
  if (catParts.head) {
    fill(255, 210, 140); circle(0, 0, 300);
    fill(255, 160, 160, 120); ellipse(-85, 50, 55, 35); ellipse(85, 50, 55, 35);
  }

  if (isCrying) {
    stroke(40); strokeWeight(5); noFill();
    arc(-70, -30, 40, 40, PI, TWO_PI); arc(70, -30, 40, 40, PI, TWO_PI);
    noStroke(); fill(255, 80, 80); circle(0, 70, 45); fill(100, 0, 0); circle(0, 70, 30);
    fill(255, 100, 100); ellipse(0, 25, 25, 18);
    stroke(40); strokeWeight(2);
    line(-120, 20, -160, 50); line(-120, 35, -165, 65);
    line(120, 20, 160, 50); line(120, 35, 165, 65);
  } else {
    noStroke();
    if (isP && catParts.head) { fill(40); rect(-150, -45, 300, 20); if (catParts.lEye) circle(-70, -30, 65); }
    else if (catParts.lEye) { fill(40); circle(-70, -30, 45); fill(255); circle(-80, -40, 12); }
    if (catParts.rEye) { fill(40); circle(70, -30, 45); fill(255); circle(60, -40, 12); }
    
    if (catParts.mouth) { stroke(150, 50, 0); strokeWeight(4); noFill(); arc(-20, 60, 40, 30, 0, PI); arc(20, 60, 40, 30, 0, PI); }
    
    noStroke(); 
    if (catParts.nose) { fill(255, 120, 120); ellipse(0, 25, 25, 18); }
    if (catParts.whisker) { 
      stroke(40); strokeWeight(2); 
      line(-120, 20, -180, 10); line(-120, 35, -185, 40); 
      line(120, 20, 180, 10); line(120, 35, 185, 40); 
    }
  }
}

// ---------------- 游戏逻辑 ----------------

function playRound1() {
  drawWalls();
  if (currentMap === "ANTARCTIC") drawIceCastle(); else drawHole();
  updateGameTimer(30, startRound2);
  handleTraps(); 
  handleMouseSkills(); 
  moveMouse(); 
  moveCat(true); 
  updateGhosts();
  
  if (cat && mouse) {
    let dCat = dist(mouse.x, mouse.y, cat.x, cat.y);
    let isHid = (dist(mouse.x, mouse.y, hole.x, hole.y) < hole.r && hideTimer > 0);
    if (!isHid && mAbilityTimer <= 0 && dCat < 38) { playSnd(sounds.catch); triggerEnd("CAT_WINS"); }
    
    drawCat(cat.x, cat.y, 0.25, selCat === 'PIRATE');
    if (!isHid) drawMouseVisual(mouse.x, mouse.y, mAbilityTimer > 0);
  }
  
  drawUI(currentMap === "ANTARCTIC" ? `极地挑战` : `草原追逐`, true);
}

function playRound2() {
  updateGameTimer(60, () => { if(gameState === "ROUND2") triggerEnd("CAT_WINS"); });
  moveCat(false); 
  updateGhosts();
  
  if (eatenCount < 8) {
    drawCat(cat.x, cat.y, catScale, selCat === 'PIRATE');
  } else {
    spawnParticles(cat.x, cat.y, color(255, 200, 0)); 
    triggerEnd("MOUSE_WINS");
  }
  
  push(); translate(mouseX, mouseY); scale(0.4); drawMouseBody(selMouse); pop();
  drawUI(`复仇时刻`, false);
}

function moveMouse() {
  if (isStunned) { stunTimer--; if (stunTimer <= 0) isStunned = false; return; }
  let spd = currentMouseSpeed * snowSlowdown;
  let dx = (keyIsDown(68)?1:0) - (keyIsDown(65)?1:0);
  let dy = (keyIsDown(83)?1:0) - (keyIsDown(87)?1:0);
  if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }
  moveWithSliding(mouse, dx, dy, spd, 15, true);
}

function moveCat(chk) {
  let dx = (keyIsDown(RIGHT_ARROW)?1:0) - (keyIsDown(LEFT_ARROW)?1:0);
  let dy = (keyIsDown(DOWN_ARROW)?1:0) - (keyIsDown(UP_ARROW)?1:0);
  if (dx !== 0 || dy !== 0) lastCatDir = { dx, dy };
  let spd = ((gameState === "ROUND1") ? currentCatSpeed : currentCatSpeed * 1.5) * snowSlowdown;
  if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }
  moveWithSliding(cat, dx, dy, spd, 30, chk);

  if (cAbilityCD > 0) cAbilityCD--;
  if (keyIsDown(SHIFT) && cAbilityCD <= 0) {
    playSnd(sounds.skill, 0.8);
    if (selCat === 'CLASSIC') {
      let fx = cat.x + (dx!==0?dx:lastCatDir.dx)*140, fy = cat.y + (dy!==0?dy:lastCatDir.dy)*140;
      if (!chk || !checkWall(fx, fy, 30)) { cat.x = constrain(fx,30,width-30); cat.y = constrain(fy,30,height-30); cAbilityCD = 360; }
    } else {
      traps.push({x: cat.x, y: cat.y, currentR: 0, targetR: 100, life: 255, triggered: false});
      cAbilityCD = 420;
    }
  }
}

function handleTraps() {
  for (let i = traps.length - 1; i >= 0; i--) {
    let t = traps[i]; t.life -= 1.5; t.currentR = lerp(t.currentR, t.targetR, 0.15);
    push(); translate(t.x, t.y); let pulse = 1.0 + sin(frameCount*0.2)*0.05; scale(pulse);
    noFill(); stroke(0, 180, 255, t.life); strokeWeight(3); ellipse(0, 0, t.currentR * 2);
    stroke(100, 220, 255, t.life * 0.8); strokeWeight(1.5); let step = 15;
    for (let pos = -t.currentR; pos <= t.currentR; pos += step) {
      let limit = sqrt(max(0, t.currentR * t.currentR - pos * pos)); line(pos, -limit, pos, limit); line(-limit, pos, limit, pos);
    }
    fill(255, t.life); noStroke(); circle(0,0,6);
    pop();
    if (mouse && dist(mouse.x, mouse.y, t.x, t.y) < t.currentR && mAbilityTimer <= 0) {
      currentMouseSpeed *= 0.5; if (!t.triggered && random(1) < 0.1) { isStunned = true; stunTimer = 60; t.triggered = true; }
    }
    if (t.life <= 0) traps.splice(i, 1);
  }
}

function startRound2() {
  gameState = "ROUND2"; timer = 60;
  cat.x = 400; cat.y = 300;
  lastTimeUpdate = millis();
  isSnowing = false; snowSlowdown = 1.0; snowPiles = []; // 清除雪天
}

// ---------------- 辅助函数 ----------------
function resetGame() {
  cat = { x: 60, y: 60 }; mouse = { x: 740, y: 540 };
  isSnowing = false; snowSlowdown = 1.0; snowPiles = [];
  if (currentMap === "GRASS") initGrassWalls();
  else { initIceWalls(); for(let i=0; i<6; i++) snowPiles.push({x: random(100, 700), y: random(100, 500), r: random(40, 70)}); }
  timer = 30; hideTimer = 5; cAbilityCD = 0; mAbilityCD = 0; eatenCount = 0;
  traps = []; ghosts = []; endAnimTimer = 0; defeatParticles = [];
  for (let k in catParts) catParts[k] = true;
  if (currentBGM) currentBGM.stop(); currentBGM = null;
}
function moveWithSliding(obj, dx, dy, speed, radius, useWall) { let finalSpeed = speed; if (isSnowing) { for (let p of snowPiles) { if (dist(obj.x, obj.y, p.x, p.y) < p.r) { finalSpeed *= 0.5; break; } } } let nx = obj.x + dx * finalSpeed; if (!useWall || !checkWall(nx, obj.y, radius + 2)) obj.x = constrain(nx, radius, width - radius); let ny = obj.y + dy * finalSpeed; if (!useWall || !checkWall(obj.x, ny, radius + 2)) obj.y = constrain(ny, radius, height - radius); }
function showResult() { endAnimTimer += 1.5; fill(0, 0, 0, 180); rect(0, 0, width, height); push(); translate(width/2, height/2); if (gameState === "MOUSE_WINS") { let s = max(0, 1-endAnimTimer/120); rotate(endAnimTimer*0.05); scale(catScale*s); drawCatParts(selCat==='PIRATE',true); } else { translate(0, -abs(sin(endAnimTimer*0.1))*30+20); drawMouseBody(selMouse, true); } pop(); drawParticles(); textAlign(CENTER, CENTER); fill(255); textSize(48); if (endAnimTimer > 40) { text(gameState === "MOUSE_WINS" ? "VICTORY!" : "DEFEAT", width/2, height/2 + 130); textSize(18); text("ENTER 重新开始", width/2, height/2 + 190); } }
function drawStartMenu() { background(20, 25, 40); textAlign(CENTER); fill(255); textSize(50); text("猫 鼠 大 作 战", width/2, height/2-40); textSize(20); text("点击屏幕开始", width/2, height/2+60); }
function drawSelectionScreen() { background(30, 40, 55); textAlign(CENTER); fill(255); if (gameState === "SELECT_CAT") { textSize(32); text("选择猫咪", width/2, 80); drawCard(width/2-160, 150, "经典萌猫", "闪现", selCat==='CLASSIC', 'CAT_C'); drawCard(width/2+160, 150, "海盗萌猫", "捕网", selCat==='PIRATE', 'CAT_P'); } else { textSize(32); text("选择老鼠", width/2, 80); drawCard(width/2-160, 150, "经典萌鼠", "隐身", selMouse==='CLASSIC', 'MOUSE_C'); drawCard(width/2+160, 150, "土拨大鼠", "地洞", selMouse==='MARMOT', 'MOUSE_M'); } }
function drawCard(x,y,n,s,is,t) { push(); translate(x,y); stroke(is?color(255,200,0):100); fill(25,35,50,240); rect(-130,0,260,350,15); noStroke(); fill(255); textSize(22); text(n,0,45); fill(180); textSize(14); text(s,0,80); translate(0,190); scale(0.45); if(t.startsWith('CAT')) drawCatParts(t==='CAT_P'); else drawMouseBody(t==='MOUSE_M'?'MARMOT':'CLASSIC'); pop(); }
function drawMapSelection() { textAlign(CENTER); fill(255); textSize(32); text("选择战斗地图", width/2, 80); drawMapCard(width/2-160, 150, "青青草原", "经典稳定", currentMap==='GRASS', color(60,160,80)); drawMapCard(width/2+160, 150, "南极冰原", "暴雪+雪堆", currentMap==='ANTARCTIC', color(180,220,255)); }
function drawMapCard(x,y,n,d,is,col) { push(); translate(x,y); stroke(is?color(255,200,0):100); strokeWeight(is?4:2); fill(col.levels[0],col.levels[1],col.levels[2],180); rect(-130,0,260,300,15); noStroke(); fill(255); textSize(24); text(n,0,140); textSize(14); text(d,0,180); pop(); }
function keyPressed() { if (gameState === "SELECT_CAT") { if (keyCode === LEFT_ARROW) selCat = 'CLASSIC'; if (keyCode === RIGHT_ARROW) selCat = 'PIRATE'; if (keyCode === ENTER) gameState = "SELECT_MOUSE"; } else if (gameState === "SELECT_MOUSE") { if (keyCode === LEFT_ARROW) selMouse = 'CLASSIC'; if (keyCode === RIGHT_ARROW) selMouse = 'MARMOT'; if (keyCode === ENTER) gameState = "SELECT_MAP"; } else if (gameState === "SELECT_MAP") { if (keyCode === LEFT_ARROW) currentMap = 'GRASS'; if (keyCode === RIGHT_ARROW) currentMap = 'ANTARCTIC'; if (keyCode === ENTER) { resetGame(); gameState = "ROUND1"; lastTimeUpdate = millis(); } } else if (gameState.includes("WINS") && keyCode === ENTER) { gameState = "SELECT_CAT"; resetGame(); } }
function mousePressed() { if (gameState === "START_MENU") { userStartAudio(); gameState = "SELECT_CAT"; } else if (gameState === "ROUND2") { let rx = (mouseX - cat.x)/catScale, ry = (mouseY - cat.y)/catScale; let hit = false; if (catParts.lEar && rx < -40 && ry < -80) { catParts.lEar = false; hit = true; } else if (catParts.rEar && rx > 40 && ry < -80) { catParts.rEar = false; hit = true; } else if (catParts.whisker && abs(rx) > 100 && abs(rx) < 200) { catParts.whisker = false; hit = true; } else if (catParts.lEye && dist(rx, ry, -70, -30) < 50) { catParts.lEye = false; hit = true; } else if (catParts.rEye && dist(rx, ry, 70, -30) < 50) { catParts.rEye = false; hit = true; } else if (catParts.nose && dist(rx, ry, 0, 25) < 30) { catParts.nose = false; hit = true; } else if (catParts.mouth && dist(rx, ry, 0, 65) < 40) { catParts.mouth = false; hit = true; } else if (catParts.head && dist(rx, ry, 0, 0) < 150) { catParts.head = false; hit = true; } if (hit) { eatenCount++; playSnd(sounds.skill, 0.6); spawnParticles(mouseX, mouseY, color(255)); } } }
function handleBGM() { let t = (gameState === "ROUND1")?sounds.bgm : (gameState === "ROUND2"?sounds.bgm2:null); if(t !== currentBGM){ if(currentBGM) currentBGM.stop(); currentBGM = t; if(currentBGM && currentBGM.isLoaded()){ currentBGM.setVolume(0.4); currentBGM.loop(); } } }
function playSnd(s, vol = 1.0) { if (s && s.isLoaded()) { s.setVolume(vol); s.play(); } }
function drawGrass() { background(60, 160, 80); stroke(80, 180, 100); for(let i=0; i<width; i+=40) for(let j=0; j<height; j+=40) line(i, j, i+4, j-4); }
function drawIceField() { background(220, 240, 255); stroke(180, 220, 255); for(let i=0; i<width; i+=60) line(i, 0, i+30, height); }
function drawSnow() { noStroke(); fill(255, 200); for(let s of snowflakes) { ellipse(s.x, s.y, s.r); s.y += s.spd; if(s.y > height) s.y = -10; } }
function drawSnowPiles() { for(let p of snowPiles) { fill(255, 255, 255, 180); ellipse(p.x, p.y, p.r * 2); fill(240, 245, 255, 200); ellipse(p.x - 5, p.y - 5, p.r * 1.2); } }
function drawWalls() { fill(currentMap === "GRASS" ? color(100, 60, 50) : color(100, 150, 200)); for (let w of walls) rect(w.x, w.y, w.w, w.h, 5); }
function drawHole() { fill(0, 180); ellipse(hole.x, hole.y, hole.r*2); stroke(255, 255, 0); noFill(); ellipse(hole.x, hole.y, hole.r*2+8); }
function drawIceCastle() { fill(200, 230, 255); rect(hole.x - 40, hole.y - 40, 80, 80, 10); fill(100, 180, 255); ellipse(hole.x, hole.y, hole.r * 1.5); }
function drawCat(x, y, s, p) { push(); translate(x, y); scale(s); drawCatParts(p); pop(); }
function drawMouseVisual(x, y, inv) { push(); translate(x, y); if(inv){drawingContext.shadowBlur=15; drawingContext.shadowColor='cyan';} drawMouseBody(selMouse); pop(); }
function checkWall(x, y, r) { for (let w of walls) if (x+r > w.x && x-r < w.x+w.w && y+r > w.y && y-r < w.y+w.h) return true; return false; }
function drawUI(msg, cd) { fill(0, 150); rect(0, height-70, width, 70); fill(255); textAlign(LEFT); textSize(16); text(msg, 20, height-40); text(`时间: ${timer}s | 能量: ${hideTimer.toFixed(1)}s`, 20, height-15); if (cd) { fill(50); rect(width-160, height-50, 140, 8); fill(0, 255, 100); rect(width-160, height-50, map(mAbilityCD, 0, 420, 140, 0), 8); fill(50); rect(width-160, height-25, 140, 8); fill(255, 100, 255); rect(width-160, height-25, map(cAbilityCD, 0, 420, 140, 0), 8); } }
function updateGameTimer(v, end) { if (millis() - lastTimeUpdate > 1000) { timer--; lastTimeUpdate = millis(); if (currentMap === "ANTARCTIC" && timer <= 20) { isSnowing = true; snowSlowdown = 0.65; } if (gameState === "ROUND1" && cat && mouse && dist(mouse.x, mouse.y, hole.x, hole.y) < hole.r) hideTimer = max(0, hideTimer - 1); if (timer <= 0) end(); } }
function triggerEnd(type) { if (currentBGM) currentBGM.stop(); gameState = type; if (type === "CAT_WINS") playSnd(sounds.lose); else playSnd(sounds.win); endAnimTimer = 0; }
function spawnParticles(x, y, col) { for (let i = 0; i < 20; i++) defeatParticles.push({ x, y, vx: random(-3,3), vy: random(-3,3), life: 255, col }); }
function drawParticles() { for (let i = defeatParticles.length-1; i>=0; i--) { let p = defeatParticles[i]; p.x+=p.vx; p.y+=p.vy; p.life-=5; fill(p.col.levels[0],p.col.levels[1],p.col.levels[2],p.life); ellipse(p.x,p.y,8); if(p.life<=0) defeatParticles.splice(i,1); } }
function updateGhosts() { for (let i = ghosts.length - 1; i >= 0; i--) { ghosts[i].alpha -= 8; if (ghosts[i].alpha <= 0) ghosts.splice(i, 1); else { push(); translate(ghosts[i].x, ghosts[i].y); fill(255, ghosts[i].alpha); circle(0, 0, 20); pop(); } } }
function handleMouseSkills() { if (mAbilityCD > 0) mAbilityCD--; if (keyIsDown(32) && mAbilityCD <= 0) { playSnd(sounds.skill, 0.8); if (selMouse === 'CLASSIC') { mAbilityTimer = 60; mAbilityCD = 420; } else if (selMouse === 'MARMOT') { let tx = random(100,700), ty = random(100,500); if(!checkWall(tx,ty,20)){ mouse.x = tx; mouse.y = ty; mAbilityCD = 300; ghosts.push({x:tx,y:ty,alpha:255}); } } } currentMouseSpeed = (selMouse === 'CLASSIC' && mAbilityTimer > 0) ? mouseBaseSpeed * 2.2 : mouseBaseSpeed; if (mAbilityTimer > 0) mAbilityTimer--; }
function initGrassWalls() { walls = [{x: 180, y: 0, w: 25, h: 220}, {x: 180, y: 350, w: 25, h: 250}, {x: 400, y: 150, w: 25, h: 300}, {x: 550, y: 100, w: 120, h: 25}, {x: 650, y: 450, w: 80, h: 20}, {x: 650, y: 520, w: 20, h: 80}]; }
function initIceWalls() { walls = [{x: 380, y: 0, w: 40, h: 200}, {x: 380, y: 400, w: 40, h: 200}, {x: 0, y: 280, w: 250, h: 40}, {x: 550, y: 280, w: 250, h: 40}, {x: 150, y: 100, w: 100, h: 40}, {x: 550, y: 450, w: 100, h: 40}]; }
