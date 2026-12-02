/*
  Andrew L.
  Simple Shot
  A Close up of a Basketball dropping through a hoop with a gentle windforce and large flag indicator
  Clicking the ball rack picks up a new ball instantly while letting your previous shot finish its bounce sequence.
*/

// Fence Image
let fenceImg;

// Fence Size
let fenceTileWidth = 250;
let fenceTileHeight = 220;
let fenceYPosition = 80;

// Rack Layout
let rackBallOffsets = [30, 90, 150, 210, 270];

// Wind Visuals
let windStreakHeights = [180, 210, 240];

// Night Sky Stars
let nightStars = [
  [80, 55, 3], [190, 95, 2], [310, 45, 4], [430, 110, 2],
  [540, 60, 3], [670, 100, 2], [780, 50, 3], [900, 115, 2],
  [1080, 60, 3], [115, 170, 2], [365, 175, 3], [620, 165, 2],
  [850, 180, 3], [1010, 155, 2]
];

// Active Ball
let ballX = 350;
let ballY = 410;
let speedX = 0;
let speedY = 0;
let ballAngle = 0;
let spinSpeed = 0.08;
let isShot = false;
let bounceCount = 0;
let hasScoredThisShot = false;

// Motion Trail
let ballTrail = [];          
const TRAIL_LENGTH = 10;     

// background legacy ball
let legacyX = -100;
let legacyY = -100;
let legacySpeedX = 0;
let legacySpeedY = 0;
let legacyAngle = 0;
let legacySpinSpeed = 0;
let legacyBounceCount = 0;
let isLegacyActive = false;

// Physics
let gravityValue = 0.4;
let scoreCount = 0;
let bestDayScore = 0;
let bestNightScore = 0;

// Windforce
const WIND_MIN = -0.025;
const WIND_MAX = 0.025;
let windForce = 0;

// Timer
let startTime;
let totalTimeLimit = 45;
let timePausedAt = 0;

// Game State
let isGameOver = false;
let gameStarted = false;
let needsNewBall = false;  
let isNightMode = false;
let playerEnded = false;

// Visuals
let rimFlash = 0;       
let clickTimeout;       
let niceTextTimer = 0; 

// Net Swish
let netSwishTimer = 0;
const NET_SWISH_DURATION = 45;
const NET_TOP_XS = [775, 795, 813, 833, 851, 871, 891, 904];
const NET_BOTTOM_XS = [788, 803, 819, 836, 851, 868, 885, 901];

// +1 Score Popup
let plusOneTimer = 0;
const PLUS_ONE_DURATION = 50;

// Score Indicator Loop
let scoreLoopTimer = 0;
const SCORE_LOOP_DURATION = 100;
const SCORE_LOOP_CYCLES = 3;
const SCORE_ORBIT_RADIUS = 52;
const SCORE_ARC_SPAN = 1.9;

// Drifting clouds 
class Cloud {
  constructor(x, y, size, speed) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.speed = speed;
  }

  // Method 1: slide across the sky and wrap around
  drift() {
    if (isNightMode) {
      this.x += this.speed + windForce * 4;
    } else {
      this.x += this.speed;
    }
    if (this.x - this.size > width) {
      this.x = -this.size;
    }
  }

  // Method 2: draw the cloud using ellipses
  display() {
    noStroke();
    fill(255, 255, 255, 215);
    ellipse(this.x, this.y, this.size, this.size * 0.42);
    ellipse(this.x - this.size * 0.28, this.y + this.size * 0.06,
            this.size * 0.58, this.size * 0.34);
    ellipse(this.x + this.size * 0.30, this.y + this.size * 0.05,
            this.size * 0.62, this.size * 0.36);
    ellipse(this.x, this.y - this.size * 0.13,
            this.size * 0.52, this.size * 0.38);
  }
}

// Three new Cloud objects
let cloud1 = new Cloud(160, 42, 120, 0.22);
let cloud2 = new Cloud(600, 28, 90, 0.15);
let cloud3 = new Cloud(980, 52, 140, 0.28);

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function loadBestScores() {
  try {
    let day = localStorage.getItem('simpleShotBestDay');
    let night = localStorage.getItem('simpleShotBestNight');
    if (day !== null) bestDayScore = max(0, int(day) || 0);
    if (night !== null) bestNightScore = max(0, int(night) || 0);
  } catch (e) {
    
  }
}

function saveBestScore() {
  let best = isNightMode ? bestNightScore : bestDayScore;
  if (scoreCount > best) {
    if (isNightMode) {
      bestNightScore = scoreCount;
    } else {
      bestDayScore = scoreCount;
    }
  }
  try {
    localStorage.setItem('simpleShotBestDay', String(bestDayScore));
    localStorage.setItem('simpleShotBestNight', String(bestNightScore));
  } catch (e) {
    
  }
}

function getBestScore() {
  return isNightMode ? bestNightScore : bestDayScore;
}

function getStartLabels() {
  return ["Day Court", "Night Court"];
}

function getStartButtons() {
  let buttonWidth = 220;
  let buttonHeight = 48;
  let gap = 28;
  let labels = getStartLabels();
  let totalWidth = labels.length * buttonWidth + (labels.length - 1) * gap;
  let startX = width / 2 - totalWidth / 2;
  let boxY = height / 2 - 135;
  let buttons = [];

  for (let i = 0; i < labels.length; i++) {
    buttons.push({
      x: startX + i * (buttonWidth + gap),
      y: boxY + 190,
      w: buttonWidth,
      h: buttonHeight
    });
  }

  return buttons;
}

function getDoneButton() {
  return { x: width - 105, y: 32, w: 90, h: 30 };
}

function getResultLabels() {
  if (isNightMode) {
    return ["Play Again", "Day Court"];
  }
  return ["Play Again", "Night Court"];
}

function getResultButtons() {
  let buttonWidth = 220;
  let buttonHeight = 48;
  let gap = 28;
  let labels = getResultLabels();
  let totalWidth = labels.length * buttonWidth + (labels.length - 1) * gap;
  let startX = width / 2 - totalWidth / 2;
  let boxY = height / 2 - 135;
  let buttons = [];

  for (let i = 0; i < labels.length; i++) {
    buttons.push({
      x: startX + i * (buttonWidth + gap),
      y: boxY + 190,
      w: buttonWidth,
      h: buttonHeight
    });
  }

  return buttons;
}

function startNewRound(night) {
  isNightMode = night;
  scoreCount = 0;
  niceTextTimer = 0;
  scoreLoopTimer = 0;
  rimFlash = 0;
  netSwishTimer = 0;
  plusOneTimer = 0;
  isGameOver = false;
  playerEnded = false;
  gameStarted = true;
  isLegacyActive = false;
  startTime = millis();
  timePausedAt = totalTimeLimit;
  if (!night) {
    windForce = 0;
  }
  resetBall();
}

function setup() {
  createCanvas(1150, 750);
  loadBestScores();
  loadImage('fence.png',
    function(img) { fenceImg = img; },
    function() { fenceImg = null; }
  );
}

function draw() {
  if (isNightMode) {
    background(12, 18, 38);

    // Night sky with the same court and clouds
    noStroke();
    for (let i = 0; i < nightStars.length; i++) {
      let twinkle = 150 + sin(frameCount * 0.08 + i) * 70;
      fill(255, 255, 220, twinkle);
      ellipse(nightStars[i][0], nightStars[i][1], nightStars[i][2]);
    }
  } else {
    background(220, 240, 255);
  }

  // Drifting clouds only appear on the day court
  if (!isNightMode) {
    cloud1.drift();
    cloud1.display();
    cloud2.drift();
    cloud2.display();
    cloud3.drift();
    cloud3.display();
  }

  // Park Court
  fill(255, 225, 120);
  noStroke();
  rect(0, 290, width, 15);

  // Court Gradient 
  noStroke();
  for (let y = 300; y < 750; y += 2) {
    let t = (y - 300) / 450;             
    fill(lerp(110, 50, t),            
         lerp(116, 53, t),               
         lerp(128, 60, t));              
    rect(0, y, width, 2);
  }

  fill(70, 175, 90);
  rect(0, 300, width, 12);
  rect(0, 735, width, 15);

  // Fence Image Fixing
  if (fenceImg) {
    for (let x = 0; x < width; x += fenceTileWidth) {
      image(fenceImg, x, fenceYPosition, fenceTileWidth, fenceTileHeight);
    }
  }

  // Court Lines
  stroke(255);
  strokeWeight(5);
  noFill();

  line(10, 312, 10, 735);
  line(1140, 312, 1140, 735);

  rect(560, 435, 580, 160);
  arc(560, 515, 140, 160, HALF_PI, -HALF_PI);

  stroke(255, 255, 255, 100);
  arc(560, 515, 140, 160, -HALF_PI, HALF_PI);
  stroke(255);

  arc(1140, 523.5, 1750, 423, HALF_PI, -HALF_PI);

  // Basketball Rack
  let rackTopY = 345;
  let rackBotY = 705;

  // Rack Base
  stroke(20);
  strokeWeight(9);
  line(12, rackBotY, 88, rackBotY);
  stroke(80);
  strokeWeight(4);
  ellipse(20, rackBotY + 4, 10, 10);
  ellipse(80, rackBotY + 4, 10, 10);

  // Outer Frame
  stroke(40);
  strokeWeight(7);
  line(25, rackTopY, 25, rackBotY);
  line(75, rackTopY, 75, rackBotY);

  // Guide Rails
  stroke(160);
  strokeWeight(3.5);
  line(34, rackTopY, 34, rackBotY - 15);
  line(66, rackTopY, 66, rackBotY - 15);

  // Support Bars
  stroke(50);
  strokeWeight(4);
  line(25, rackTopY + 125, 75, rackTopY + 125);
  line(25, rackTopY + 250, 75, rackTopY + 250);
  line(25, rackBotY - 45, 75, rackBotY - 45);

  // Cross Brace
  stroke(40);
  strokeWeight(6);
  line(25, rackTopY, 75, rackTopY);

  // Basketball in the Rack
  let drawVerticalRackBall = function(bx, by) {
    noStroke();
    fill(0, 0, 0, 40);
    ellipse(bx + 2, by + 2, 38, 38);

    stroke(0);
    strokeWeight(1.8);
    fill(240, 105, 25);
    ellipse(bx, by, 36, 36);

    stroke(30);
    strokeWeight(1.5);
    noFill();
    line(bx - 18, by, bx + 18, by);
    line(bx, by - 18, bx, by + 18);
    bezier(bx - 15, by - 9, bx - 8, by - 4, bx + 8, by - 4, bx + 15, by - 9);
    bezier(bx - 15, by + 9, bx - 8, by + 4, bx + 8, by + 4, bx + 15, by + 9);
  };

  // Stack 5 Basketballs in the rack
  for (let i = 0; i < rackBallOffsets.length; i++) {
    drawVerticalRackBall(50, rackTopY + rackBallOffsets[i]);
  }

  // Text HUD
  fill(isNightMode ? 255 : 40);
  noStroke();
  textSize(24);
  textFont('sans-serif');
  textAlign(LEFT);
  text("Shots Made: " + scoreCount, 40, 45);

  // Draining timer bar for both courts
  let timeLeft = totalTimeLimit;
  if (!isGameOver && gameStarted) {
    let elapsedTime = (millis() - startTime) / 1000;
    timeLeft = totalTimeLimit - elapsedTime;

    if (timeLeft <= 0) {
      timeLeft = 0;
      isGameOver = true;
    }
    timePausedAt = timeLeft;
  } else if (!gameStarted) {
    timeLeft = totalTimeLimit;
  } else {
    timeLeft = timePausedAt;
  }

  if (gameStarted || isGameOver) {
    let barWidth = 190;
    let barHeight = 18;
    let barX = width / 2 - barWidth / 2;
    let barY = 12;
    let timeRatio = constrain(timeLeft / totalTimeLimit, 0, 1);

    noStroke();
    fill(255, 255, 255, 55);
    rect(barX, barY, barWidth, barHeight, 9);

    fill(timeRatio > 0.35 ? color(46, 204, 113) : color(231, 76, 60));
    rect(barX, barY, barWidth * timeRatio, barHeight, 9);

    fill(255);
    textAlign(CENTER, CENTER);
    textSize(13);
    text("TIMER", barX + barWidth / 2, barY + barHeight / 2);
  }

  // Nice! Text
  if (niceTextTimer > 0 && !isGameOver && gameStarted) {
    push();
    textAlign(RIGHT, TOP);
    textSize(26);
    textFont('sans-serif');
    // Fade out 
    let textAlpha = map(niceTextTimer, 0, 90, 0, 255);
    fill(46, 204, 113, textAlpha); 
    text("Nice!", width - 40, 74);
    pop();
    niceTextTimer--; 
  }

  // Wind Strength is only used on the night court.
  if (isNightMode) {
    let windRatio = windForce / WIND_MAX;

    // Ambient Wind Particles
    stroke(255, 255, 255, 80);
    strokeWeight(2);
    for (let i = 0; i < windStreakHeights.length; i++) {
      let y = windStreakHeights[i];
      let xStart = 450 + (frameCount * 2) % 400;
      let particleLength = windRatio * 90;
      line(xStart, y, xStart + particleLength, y);
    }

    // Wind Flag
    let flagPoleX = 350;
    let flagPoleY = 150;

    stroke(100);
    strokeWeight(6);
    line(flagPoleX, flagPoleY, flagPoleX, flagPoleY + 140);
    fill(60);
    noStroke();
    ellipse(flagPoleX, flagPoleY, 10, 10);

    // Flag Cloth
    stroke(40);
    strokeWeight(2);
    fill(231, 76, 60);

    // Flag reading wind speed strength
    let flagStretchWidth = windRatio * 45;

    beginShape();
    vertex(flagPoleX, flagPoleY + 10);
    vertex(flagPoleX + flagStretchWidth, flagPoleY + 30 + sin(frameCount * 0.15) * 6);
    vertex(flagPoleX, flagPoleY + 60);
    endShape(CLOSE);
  }

  // Rear Wall
  stroke(100);
  strokeWeight(4);
  fill(160);
  rect(1120, 150, 30, 120);
  ellipse(1120, 170, 8, 8);
  ellipse(1120, 240, 8, 8);

  // Backboard Design
  stroke(60);
  strokeWeight(5);
  fill(isNightMode ? 150 : 255);
  rect(930, 70, 190, 260);

  stroke(40);
  strokeWeight(3);
  noFill();

  line(931, 113, 1119, 113);
  line(931, 143, 1119, 143);
  line(931, 270, 1119, 270);
  line(931, 300, 1119, 300);

  stroke(40);
  strokeWeight(4);
  rect(982, 178, 86, 65);

  stroke(210);
  strokeWeight(2);
  rect(939, 79, 172, 242);

  // Hoop
  fill(40);
  noStroke();
  rect(908, 230, 22, 18);

  // Net with a swish that ripples after a made basket
  stroke(255);
  strokeWeight(2.5);
  noFill();

  let swishShift = 0;
  let swishDrop = 0;
  if (netSwishTimer > 0) {
    let swing = sin((NET_SWISH_DURATION - netSwishTimer) * 0.5);
    let strength = netSwishTimer / NET_SWISH_DURATION;
    swishShift = swing * 14 * strength;
    swishDrop = abs(swing) * 10 * strength;
  }

  for (let i = 0; i < NET_TOP_XS.length; i++) {
    line(NET_TOP_XS[i], 239, NET_BOTTOM_XS[i] + swishShift, 300 + swishDrop);
  }

  line(775, 239, 901 + swishShift, 300 + swishDrop);
  line(911, 239, 788 + swishShift, 300 + swishDrop);

  arc(843, 261 + swishDrop * 0.25, 100, 13, 0, PI);
  arc(847, 283 + swishDrop * 0.6, 68, 10, 0, PI);
  arc(847, 299 + swishDrop, 46, 7, 0, PI);

  if (netSwishTimer > 0) {
    netSwishTimer--;
  }

  // Physics Ball
  if (isShot == true && !isGameOver && gameStarted) {
    speedY = speedY + gravityValue;
    if (isNightMode) {
      speedX = speedX + windForce;
    }
    ballX = ballX + speedX;
    ballY = ballY + speedY;
    ballAngle += spinSpeed;

    // Motion Trail
    ballTrail.push({ x: ballX, y: ballY });
    if (ballTrail.length > TRAIL_LENGTH) {
      ballTrail.shift();
    }

    // Backboard Collision
    if (ballX + 35 > 930 && ballY > 70 && ballY < 330) {
      ballX = 930 - 35;
      speedX = -speedX * 0.6;
      spinSpeed = -spinSpeed * 0.5;
    }

    // Ground Bounce
    if (ballY + 35 >= 735 && speedY > 0) {
      bounceCount++;
      if (bounceCount > 1) {
        endShot();
      } else {
        ballY = 735 - 35;
        speedY = -speedY * 0.55;
        speedX = speedX * 0.8;
        spinSpeed *= 0.6;
      }
    }
  }

  // Physics background ball
  if (isLegacyActive) {
    legacySpeedY = legacySpeedY + gravityValue;
    if (isNightMode) {
      legacySpeedX = legacySpeedX + windForce;
    }
    legacyX = legacyX + legacySpeedX;
    legacyY = legacyY + legacySpeedY;
    legacyAngle += legacySpinSpeed;

    // Backboard collision for background legacy ball
    if (legacyX + 35 > 930 && legacyY > 70 && legacyY < 330) {
      legacyX = 930 - 35;
      legacySpeedX = -legacySpeedX * 0.6;
      legacySpinSpeed = -legacySpinSpeed * 0.5;
    }

    // Ground bounce for background legacy ball
    if (legacyY + 35 >= 735 && legacySpeedY > 0) {
      legacyBounceCount++;
      if (legacyBounceCount > 1) {
        isLegacyActive = false;
      } else {
        legacyY = 735 - 35;
        legacySpeedY = -legacySpeedY * 0.55;
        legacySpeedX = legacySpeedX * 0.8;
        legacySpinSpeed *= 0.6;
      }
    }

    // Despawn if out of bounds
    if (legacyY > 850 || legacyX < -50 || legacyX > width + 50) {
      isLegacyActive = false;
    }
  }

  // Aiming Indicator 
  if (!isGameOver && gameStarted && !needsNewBall) {
    noStroke();
    fill(100, 150, 255, 120);
    ellipse(mouseX, mouseY, 20, 20);
  }

  // Pickup text after a shot ends
  if (needsNewBall && gameStarted && !isGameOver) {
    let pulse = 140 + sin(frameCount * 0.12) * 70;

    noFill();
    stroke(46, 204, 113, pulse);
    strokeWeight(3);
    rect(10, 335, 80, 380, 10);
  }

  // Rim Trigger 
  if (isShot && speedY > 0 && ballX > 783 && ballX < 903 && ballY > 213 && ballY < 248) {
    if (hasScoredThisShot == false) {
      scoreCount = scoreCount + 1;
      hasScoredThisShot = true;
      saveBestScore();
      rimFlash = 255;
      niceTextTimer = 90; 
      scoreLoopTimer = SCORE_LOOP_DURATION; 
      netSwishTimer = NET_SWISH_DURATION;
      plusOneTimer = PLUS_ONE_DURATION;
    }
    speedX = speedX * 0.1;
    speedY = 5;
  }

  // Reset if active ball goes out of bounds 
  if (isShot && (ballY > 850 || ballX < -50 || ballX > width + 50)) {
    endShot();
  }

  // Draw Legacy Ball if active
  if (isLegacyActive) {
    push();
    translate(legacyX, legacyY);
    rotate(legacyAngle);
    stroke(0);
    strokeWeight(2.5);
    fill(245, 110, 30);
    ellipse(0, 0, 70, 70);
    noFill();
    strokeWeight(2);
    line(-35, 0, 35, 0);
    line(0, -35, 0, 35);
    bezier(-30, -18, -16, -8, 16, -8, 30, -18);
    bezier(-30, 18, -16, 8, 16, 8, 30, 18);
    pop();
  }

  // Ball Motion Trail 
  if (ballTrail.length > 0) {
    push();
    noStroke();
    for (let i = 0; i < ballTrail.length; i++) {
      let t = (i + 1) / ballTrail.length;  
      let size = 70 * (0.55 + 0.35 * t);
      fill(245, 110, 30, 90 * t);
      ellipse(ballTrail[i].x, ballTrail[i].y, size, size);
    }
    pop();
  }

  // Primary Ball
  if (!needsNewBall || scoreLoopTimer > 0) {
    push();
    translate(ballX, ballY);
    rotate(ballAngle);
    stroke(0);
    strokeWeight(2.5);
    fill(245, 110, 30);
    ellipse(0, 0, 70, 70);
    noFill();
    strokeWeight(2);
    line(-35, 0, 35, 0);
    line(0, -35, 0, 35);
    bezier(-30, -18, -16, -8, 16, -8, 30, -18);
    bezier(-30, 18, -16, 8, 16, 8, 30, 18);
    pop();
  }

  // Rim
  stroke(240, 60, 40);
  strokeWeight(9);
  noFill();
  line(775, 239, 911, 239);

  // Swish Glow Effect 
  if (rimFlash > 0) {
    stroke(255, 255, 0, rimFlash);
    strokeWeight(12);
    line(775, 239, 911, 239);
    rimFlash -= 15;
  }

  // Score Indicator Loop 
  drawScoreIndicator();
  drawPlusOne();

  // Done button for when the player wants to stop
  if (gameStarted && !isGameOver) {
    let doneButton = getDoneButton();
    let hovered = pointInRect(mouseX, mouseY, doneButton);

    fill(hovered ? color(231, 76, 60) : color(255, 255, 255, 210));
    stroke(0);
    strokeWeight(2);
    rect(doneButton.x, doneButton.y, doneButton.w, doneButton.h, 8);

    noStroke();
    fill(hovered ? 255 : 0);
    textAlign(CENTER, CENTER);
    textSize(14);
    textFont('sans-serif');
    text("Done", doneButton.x + doneButton.w / 2, doneButton.y + doneButton.h / 2);
  }

  // Start Game / Game Over Overlays
  if (!gameStarted || isGameOver) {
    fill(0, 0, 0, 160);
    noStroke();
    rect(0, 0, width, height);

    // Box Layout
    let boxWidth = 650;
    let boxHeight = 270;
    let boxX = width / 2 - boxWidth / 2;
    let boxY = height / 2 - boxHeight / 2;

    // White Box
    fill(255);
    stroke(0);
    strokeWeight(3);
    rect(boxX, boxY, boxWidth, boxHeight);

    // Reset settings 
    textAlign(CENTER, CENTER);
    textFont('sans-serif');
    noStroke();

    if (!gameStarted) {
      fill(0);
      textSize(36);
      text("SIMPLE SHOT", width / 2, boxY + 50);

      textSize(18);
      fill(60);
      text("Choose a court to play", width / 2, boxY + 98);

      textSize(15);
      fill(80);
      text("Both courts: 45s timer   |   Night adds wind", width / 2, boxY + 128);

      let buttons = getStartButtons();
      let labels = getStartLabels();
      for (let i = 0; i < buttons.length; i++) {
        let button = buttons[i];
        let hovered = pointInRect(mouseX, mouseY, button);

        fill(hovered ? color(46, 204, 113) : color(230));
        stroke(0);
        strokeWeight(2);
        rect(button.x, button.y, button.w, button.h, 10);

        noStroke();
        fill(hovered ? 255 : 0);
        textSize(18);
        text(labels[i], button.x + button.w / 2, button.y + button.h / 2);
      }
    } else if (isGameOver) {
      textSize(40);
      if (playerEnded) {
        fill(40, 90, 160);
        text("DONE PLAYING", width / 2, boxY + 45);
      } else {
        fill(200, 0, 0);
        text("TIME'S UP", width / 2, boxY + 45);
      }

      textSize(20);
      fill(0);
      text("Final Score: " + scoreCount + " baskets", width / 2, boxY + 100);

      textSize(18);
      fill(46, 120, 70);
      text("Best Score (" + (isNightMode ? "Night" : "Day") + "): " + getBestScore(), width / 2, boxY + 132);

      let buttons = getResultButtons();
      let labels = getResultLabels();
      for (let i = 0; i < buttons.length; i++) {
        let button = buttons[i];
        let hovered = pointInRect(mouseX, mouseY, button);

        fill(hovered ? color(46, 204, 113) : color(230));
        stroke(0);
        strokeWeight(2);
        rect(button.x, button.y, button.w, button.h, 10);

        noStroke();
        fill(hovered ? 255 : 0);
        textSize(18);
        text(labels[i], button.x + button.w / 2, button.y + button.h / 2);
      }
    }
  }
}

// Floating +1 shown beside the rim after a made basket
function drawPlusOne() {
  if (plusOneTimer <= 0) return;

  let progress = 1 - plusOneTimer / PLUS_ONE_DURATION;
  let alpha = map(plusOneTimer, 0, PLUS_ONE_DURATION, 0, 255);

  push();
  textAlign(CENTER, CENTER);
  textFont('sans-serif');
  textSize(30);
  noStroke();
  fill(46, 204, 113, alpha);
  text("+1", 843, 205 - progress * 34);
  pop();

  plusOneTimer--;
}

// Looping green arc that rotates the scored ball
function drawScoreIndicator() {
  if (scoreLoopTimer <= 0) return;

  let progress = 1 - scoreLoopTimer / SCORE_LOOP_DURATION; 
  let fadeIn = constrain(progress * 8, 0, 1);
  let fadeOut = scoreLoopTimer < 20 ? scoreLoopTimer / 20 : 1;
  let alpha = 255 * fadeIn * fadeOut;

  // Arc rotation
  let rotation = progress * TWO_PI * SCORE_LOOP_CYCLES;

  push();
  translate(ballX, ballY);
  noFill();

  // Faint full ring around the ball
  stroke(46, 204, 113, alpha * 0.2);
  strokeWeight(8);
  ellipse(0, 0, SCORE_ORBIT_RADIUS * 2, SCORE_ORBIT_RADIUS * 2);

  // Main green arc
  stroke(46, 204, 113, alpha * 0.85);
  strokeWeight(5);
  arc(0, 0, SCORE_ORBIT_RADIUS * 2, SCORE_ORBIT_RADIUS * 2, rotation, rotation + SCORE_ARC_SPAN);

  // Bright leading edge
  stroke(130, 255, 175, alpha);
  strokeWeight(7);
  arc(0, 0, SCORE_ORBIT_RADIUS * 2, SCORE_ORBIT_RADIUS * 2, rotation, rotation + 0.6);

  // Head dot at the leading edge
  let headX = cos(rotation + 0.6) * SCORE_ORBIT_RADIUS;
  let headY = sin(rotation + 0.6) * SCORE_ORBIT_RADIUS;
  noStroke();
  fill(130, 255, 175, alpha);
  ellipse(headX, headY, 10, 10);

  pop();

  scoreLoopTimer--;
}

function mousePressed() {
  if (isGameOver) {
    let buttons = getResultButtons();
    let labels = getResultLabels();
    for (let i = 0; i < buttons.length; i++) {
      if (pointInRect(mouseX, mouseY, buttons[i])) {
        if (labels[i] === "Day Court") {
          startNewRound(false);
        } else if (labels[i] === "Night Court") {
          startNewRound(true);
        } else {
          startNewRound(isNightMode);
        }
        return;
      }
    }
    return;
  }

  if (!gameStarted) {
    let buttons = getStartButtons();
    let labels = getStartLabels();
    for (let i = 0; i < buttons.length; i++) {
      if (pointInRect(mouseX, mouseY, buttons[i])) {
        startNewRound(labels[i] === "Night Court");
        return;
      }
    }
    return;
  }

  let doneButton = getDoneButton();
  if (pointInRect(mouseX, mouseY, doneButton)) {
    saveBestScore();
    playerEnded = true;
    isGameOver = true;
    return;
  }

  if (mouseX >= 0 && mouseX <= 100 && mouseY >= 330 && mouseY <= 720) {
    clearTimeout(clickTimeout);

    if (isShot) {
      legacyX = ballX;
      legacyY = ballY;
      legacySpeedX = speedX;
      legacySpeedY = speedY;
      legacyAngle = ballAngle;
      legacySpinSpeed = spinSpeed;
      legacyBounceCount = bounceCount;
      isLegacyActive = true;
    }

    resetBall();
    return;
  }

  clearTimeout(clickTimeout);
  clickTimeout = setTimeout(function() {
    if (!isShot) {
      handleInput(false);
    }
  }, 200);
}

function doubleClicked() {
  if (gameStarted && !isGameOver && !isShot && !needsNewBall) {
    if (mouseX >= 0 && mouseX <= 100 && mouseY >= 330 && mouseY <= 720) {
      return;
    }
    clearTimeout(clickTimeout);
    handleInput(true);
  }
}

function keyPressed() {
  if (!gameStarted || isGameOver) {
    handleInput(false);
  }
}

function handleInput(isHardShot) {
  if (!gameStarted) {
    startNewRound(false);
  } else if (isGameOver) {
    startNewRound(isNightMode);
  } else if (!isShot && !needsNewBall) {
    isShot = true;
    bounceCount = 0;
    hasScoredThisShot = false;

    let powerMultiplier = isHardShot ? 0.12 : 0.06;
    speedX = (mouseX - ballX) * powerMultiplier;
    speedY = (mouseY - ballY) * powerMultiplier;
    spinSpeed = isHardShot ? 0.18 : 0.08;
  }
}

function resetBall() {
  ballX = 350;
  ballY = 410;
  speedX = 0;
  speedY = 0;
  spinSpeed = 0.08;
  ballAngle = 0;
  isShot = false;
  bounceCount = 0;
  hasScoredThisShot = false;
  needsNewBall = false;
  scoreLoopTimer = 0;
  ballTrail = [];

  // Wind only applies on the night court.
  if (isNightMode) {
    windForce = randomWind();
  }
}

// Hide the ball after shot ends to pick a new from the rack
function endShot() {
  isShot = false;
  needsNewBall = true;
  ballTrail = [];
}

// Random wind value
function randomWind() {
  return random(WIND_MIN, WIND_MAX);
}
