/*
  Andrew L.
  Simple Shot
  This is my basketball game.
  You can pick day court or night court and try to score before time runs out.
*/

// Fence image
let fenceImg;

// Sounds
let swishSound;
let bounceSound;

// Fence size and place
let fenceTileWidth = 250;
let fenceTileHeight = 220;
let fenceYPosition = 80;

// Rack ball
let rackBallOffsets = [30, 90, 150, 210, 270];

// Stars for the night court
let nightStars = [
  [80, 55, 3], [190, 95, 2], [310, 45, 4], [430, 110, 2],
  [540, 60, 3], [670, 100, 2], [780, 50, 3], [900, 115, 2],
  [1080, 60, 3], [115, 170, 2], [365, 175, 3], [620, 165, 2],
  [850, 180, 3], [1010, 155, 2]
];

// Main ball
let ballX = 350;
let ballY = 410;
let speedX = 0;
let speedY = 0;
let ballAngle = 0;
let spinSpeed = 0.08;
let isShot = false;
let bounceCount = 0;
let hasScoredThisShot = false;

// Ball trail
let ballTrail = [];
let trailLength = 10;

// Old ball 
let legacyX = -100;
let legacyY = -100;
let legacySpeedX = 0;
let legacySpeedY = 0;
let legacyAngle = 0;
let legacySpinSpeed = 0;
let legacyBounceCount = 0;
let isLegacyActive = false;

// Score and gravity
let gravityValue = 0.4;
let scoreCount = 0;
let bestDayScore = 0;
let bestNightScore = 0;

// Wind for night court
let windMin = -0.025;
let windMax = 0.025;
let windForce = 0;

// Timer
let startTime;
let totalTimeLimit = 45;
let timePausedAt = 0;

// Game states
let isGameOver = false;
let gameStarted = false;
let needsNewBall = false;
let isNightMode = false;
let playerEnded = false;

//  Effects
let rimFlash = 0;
let clickTimeout;

// Net swish
let netSwishTimer = 0;
let netSwishDuration = 45;



// Drifting clouds 
class Cloud {
  constructor(x, y, size, speed) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.speed = speed;
  }

  // Method 1: this moves the cloud across the screen
  drift() {
    if (isNightMode) {
      this.x = this.x + this.speed + windForce * 4;
    } else {
      this.x = this.x + this.speed;
    }

    if (this.x - this.size > width) {
      this.x = -this.size;
    }
  }

  // Method 2: this draws the cloud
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

// Three new cloud objects
let cloud1 = new Cloud(160, 42, 120, 0.22);
let cloud2 = new Cloud(600, 28, 90, 0.15);
let cloud3 = new Cloud(980, 52, 140, 0.28);

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function loadBestScores() {
  let savedDay = localStorage.getItem('simpleShotBestDay');
  let savedNight = localStorage.getItem('simpleShotBestNight');

  if (savedDay != null) {
    bestDayScore = int(savedDay);
  }

  if (savedNight != null) {
    bestNightScore = int(savedNight);
  }
}

function saveBestScore() {
  // Save the best score for the court you are on
  if (isNightMode == true) {
    if (scoreCount > bestNightScore) {
      bestNightScore = scoreCount;
    }
  } else {
    if (scoreCount > bestDayScore) {
      bestDayScore = scoreCount;
    }
  }

  localStorage.setItem('simpleShotBestDay', String(bestDayScore));
  localStorage.setItem('simpleShotBestNight', String(bestNightScore));
}

function getBestScore() {
  if (isNightMode == true) {
    return bestNightScore;
  } else {
    return bestDayScore;
  }
}

function getStartLabels() {
  return ["Day Court", "Night Court"];
}

function getStartButtons() {
  // Make the two start buttons
  let buttonWidth = 220;
  let buttonHeight = 48;
  let gap = 28;
  let labels = getStartLabels();
  let totalWidth = labels.length * buttonWidth + (labels.length - 1) * gap;
  let startX = width / 2 - totalWidth / 2;
  let boxY = height / 2 - 135;
  let buttons = [];

  for (let i = 0; i < labels.length; i++) {
    let buttonX = startX + i * (buttonWidth + gap);
    let buttonY = boxY + 190;
    buttons.push({
      x: buttonX,
      y: buttonY,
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
  if (isNightMode == true) {
    return ["Play Again", "Day Court"];
  } else {
    return ["Play Again", "Night Court"];
  }
}

function getResultButtons() {
  // Make the buttons on the end screen
  let buttonWidth = 220;
  let buttonHeight = 48;
  let gap = 28;
  let labels = getResultLabels();
  let totalWidth = labels.length * buttonWidth + (labels.length - 1) * gap;
  let startX = width / 2 - totalWidth / 2;
  let boxY = height / 2 - 135;
  let buttons = [];

  for (let i = 0; i < labels.length; i++) {
    let buttonX = startX + i * (buttonWidth + gap);
    let buttonY = boxY + 190;
    buttons.push({
      x: buttonX,
      y: buttonY,
      w: buttonWidth,
      h: buttonHeight
    });
  }

  return buttons;
}

function startNewRound(night) {
  // Start a new game round
  isNightMode = night;
  scoreCount = 0;
  rimFlash = 0;
  netSwishTimer = 0;
  isGameOver = false;
  playerEnded = false;
  gameStarted = true;
  isLegacyActive = false;
  startTime = millis();
  timePausedAt = totalTimeLimit;

  if (night == false) {
    windForce = 0;
  }

  resetBall();
}

function setup() {
  createCanvas(1150, 750);
  loadBestScores();
  swishSound = new Audio('basketball swish.mp3');
  swishSound.preload = 'auto';
  bounceSound = new Audio('basketball bounce.mp3');
  bounceSound.preload = 'auto';
  loadImage('fence.png',
    function(img) { fenceImg = img; },
    function() { fenceImg = null; }
  );
}

function draw() {
  if (isNightMode) {
    background(12, 18, 38);

    // Draw the stars at night
    noStroke();
    for (let i = 0; i < nightStars.length; i++) {
      let twinkle = 150 + sin(frameCount * 0.08 + i) * 70;
      fill(255, 255, 220, twinkle);
      ellipse(nightStars[i][0], nightStars[i][1], nightStars[i][2]);
    }
  } else {
    background(220, 240, 255);
  }

  // Day clouds
  if (isNightMode == false) {
    cloud1.drift();
    cloud1.display();
    cloud2.drift();
    cloud2.display();
    cloud3.drift();
    cloud3.display();
  }

  // Court floor 
  fill(255, 225, 120);
  noStroke();
  rect(0, 290, width, 15);

  // Court floor color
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

  // Draw the fence
  if (fenceImg) {
    for (let x = 0; x < width; x += fenceTileWidth) {
      image(fenceImg, x, fenceYPosition, fenceTileWidth, fenceTileHeight);
    }
  }

  // Court lines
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

  // Ball rack
  let rackTopY = 345;
  let rackBotY = 705;

  // Bottom of rack
  stroke(20);
  strokeWeight(9);
  line(12, rackBotY, 88, rackBotY);
  stroke(80);
  strokeWeight(4);
  ellipse(20, rackBotY + 4, 10, 10);
  ellipse(80, rackBotY + 4, 10, 10);

  // Rack sides
  stroke(40);
  strokeWeight(7);
  line(25, rackTopY, 25, rackBotY);
  line(75, rackTopY, 75, rackBotY);

  // Inside rails
  stroke(160);
  strokeWeight(3.5);
  line(34, rackTopY, 34, rackBotY - 15);
  line(66, rackTopY, 66, rackBotY - 15);

  // Rack bars
  stroke(50);
  strokeWeight(4);
  line(25, rackTopY + 125, 75, rackTopY + 125);
  line(25, rackTopY + 250, 75, rackTopY + 250);
  line(25, rackBotY - 45, 75, rackBotY - 45);

  // Top bar
  stroke(40);
  strokeWeight(6);
  line(25, rackTopY, 75, rackTopY);

  // Ball on the rack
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

  // 5 balls on the rack
  for (let i = 0; i < rackBallOffsets.length; i++) {
    drawVerticalRackBall(50, rackTopY + rackBallOffsets[i]);
  }

  // Score text
  if (isNightMode == true) {
    fill(255);
  } else {
    fill(40);
  }
  noStroke();
  textSize(24);
  textFont('sans-serif');
  textAlign(LEFT);
  text("Shots Made: " + scoreCount, 40, 45);

  // Timer bar
  let timeLeft = totalTimeLimit;
  if (isGameOver == false && gameStarted == true) {
    let elapsedTime = (millis() - startTime) / 1000;
    timeLeft = totalTimeLimit - elapsedTime;

    if (timeLeft <= 0) {
      timeLeft = 0;
      isGameOver = true;
    }
    timePausedAt = timeLeft;
  } else if (gameStarted == false) {
    timeLeft = totalTimeLimit;
  } else {
    timeLeft = timePausedAt;
  }

  if (gameStarted == true || isGameOver == true) {
    let barWidth = 190;
    let barHeight = 18;
    let barX = width / 2 - barWidth / 2;
    let barY = 12;
    let timeRatio = constrain(timeLeft / totalTimeLimit, 0, 1);

    noStroke();
    fill(255, 255, 255, 55);
    rect(barX, barY, barWidth, barHeight, 9);

    if (timeRatio > 0.35) {
      fill(46, 204, 113);
    } else {
      fill(231, 76, 60);
    }
    rect(barX, barY, barWidth * timeRatio, barHeight, 9);

    fill(255);
    textAlign(CENTER, CENTER);
    textSize(13);
    text("TIMER", barX + barWidth / 2, barY + barHeight / 2);
  }

  // Wind stuff only shows on the night court
  if (isNightMode) {
    let windRatio = windForce / windMax;

    // Wind flag
    let flagPoleX = 350;
    let flagPoleY = 150;

    stroke(100);
    strokeWeight(6);
    line(flagPoleX, flagPoleY, flagPoleX, flagPoleY + 140);
    fill(60);
    noStroke();
    ellipse(flagPoleX, flagPoleY, 10, 10);

    // Flag cloth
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

  // Wall behind the hoop
  stroke(100);
  strokeWeight(4);
  fill(160);
  rect(1120, 150, 30, 120);
  ellipse(1120, 170, 8, 8);
  ellipse(1120, 240, 8, 8);

  // Backboard
  stroke(60);
  strokeWeight(5);
  if (isNightMode == true) {
    fill(150);
  } else {
    fill(255);
  }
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

  // Net swish
  stroke(255);
  strokeWeight(2.5);
  noFill();

  let swishShift = 0;
  let swishDrop = 0;
  if (netSwishTimer > 0) {
    let swing = sin((netSwishDuration - netSwishTimer) * 0.5);
    let strength = netSwishTimer / netSwishDuration;
    swishShift = swing * 14 * strength;
    swishDrop = abs(swing) * 10 * strength;
  }

  let netTopXs = [775, 795, 813, 833, 851, 871, 891, 904];
  let netBottomXs = [788, 803, 819, 836, 851, 868, 885, 901];
  for (let i = 0; i < netTopXs.length; i++) {
    line(netTopXs[i], 239, netBottomXs[i] + swishShift, 300 + swishDrop);
  }

  line(775, 239, 901 + swishShift, 300 + swishDrop);
  line(911, 239, 788 + swishShift, 300 + swishDrop);

  arc(843, 261 + swishDrop * 0.25, 100, 13, 0, PI);
  arc(847, 283 + swishDrop * 0.6, 68, 10, 0, PI);
  arc(847, 299 + swishDrop, 46, 7, 0, PI);

  if (netSwishTimer > 0) {
    netSwishTimer--;
  }

  // Move the ball when it is shot
  if (isShot == true && isGameOver == false && gameStarted == true) {
    speedY = speedY + gravityValue;

    if (isNightMode == true) {
      speedX = speedX + windForce;
    }

    ballX = ballX + speedX;
    ballY = ballY + speedY;
    ballAngle = ballAngle + spinSpeed;

    // Save ball trail
    ballTrail.push({ x: ballX, y: ballY });
    if (ballTrail.length > trailLength) {
      ballTrail.shift();
    }

    // Hit the backboard
    if (ballX + 35 > 930 && ballY > 70 && ballY < 330) {
      ballX = 930 - 35;
      speedX = -speedX * 0.6;
      spinSpeed = -spinSpeed * 0.5;
    }

    // Bounce on the ground
    if (ballY + 35 >= 735 && speedY > 0) {
      bounceCount = bounceCount + 1;
      if (bounceSound) {
        bounceSound.currentTime = 0;
        bounceSound.play().catch(function() {});
      }

      if (bounceCount > 1) {
        endShot();
      } else {
        ballY = 735 - 35;
        speedY = -speedY * 0.55;
        speedX = speedX * 0.8;
        spinSpeed = spinSpeed * 0.6;
      }
    }
  }

  // Move the old ball in the background
  if (isLegacyActive == true) {
    legacySpeedY = legacySpeedY + gravityValue;
    if (isNightMode == true) {
      legacySpeedX = legacySpeedX + windForce;
    }
    legacyX = legacyX + legacySpeedX;
    legacyY = legacyY + legacySpeedY;
    legacyAngle = legacyAngle + legacySpinSpeed;

    // Old ball hits the backboard
    if (legacyX + 35 > 930 && legacyY > 70 && legacyY < 330) {
      legacyX = 930 - 35;
      legacySpeedX = -legacySpeedX * 0.6;
      legacySpinSpeed = -legacySpinSpeed * 0.5;
    }

    // Old ball bounces on the ground
    if (legacyY + 35 >= 735 && legacySpeedY > 0) {
      legacyBounceCount = legacyBounceCount + 1;
      if (bounceSound) {
        bounceSound.currentTime = 0;
        bounceSound.play().catch(function() {});
      }

      if (legacyBounceCount > 1) {
        isLegacyActive = false;
      } else {
        legacyY = 735 - 35;
        legacySpeedY = -legacySpeedY * 0.55;
        legacySpeedX = legacySpeedX * 0.8;
        legacySpinSpeed = legacySpinSpeed * 0.6;
      }
    }

    // Stop the old ball if it goes off screen
    if (legacyY > 850 || legacyX < -50 || legacyX > width + 50) {
      isLegacyActive = false;
    }
  }

  //  If the ball goes in
  if (isShot == true && speedY > 0) {
    if (ballX > 783 && ballX < 903 && ballY > 213 && ballY < 248) {
      if (hasScoredThisShot == false) {
        scoreCount = scoreCount + 1;
        hasScoredThisShot = true;
        saveBestScore();
        rimFlash = 255;
        netSwishTimer = netSwishDuration;

        if (swishSound) {
          swishSound.currentTime = 0;
          swishSound.play().catch(function() {});
        }
      }

      speedX = speedX * 0.1;
      speedY = 5;
    }
  }

  // If the ball goes off screen then reset the shot
  if (isShot == true) {
    if (ballY > 850 || ballX < -50 || ballX > width + 50) {
      endShot();
    }
  }

  // Old ball
  if (isLegacyActive == true) {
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

  //  Ball trail
  if (ballTrail.length > 0) {
    push();
    noStroke();
    for (let i = 0; i < ballTrail.length; i++) {
      let trailFade = (i + 1) / ballTrail.length;
      let trailSize = 70 * (0.55 + 0.35 * trailFade);
      fill(245, 110, 30, 90 * trailFade);
      ellipse(ballTrail[i].x, ballTrail[i].y, trailSize, trailSize);
    }
    pop();
  }

  // Main ball
  if (needsNewBall == false) {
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

  // Yellow glow when you score
  if (rimFlash > 0) {
    stroke(255, 255, 0, rimFlash);
    strokeWeight(12);
    line(775, 239, 911, 239);
    rimFlash = rimFlash - 15;
  }

  // Done button
  if (gameStarted == true && isGameOver == false) {
    let doneButton = getDoneButton();
    let hovered = pointInRect(mouseX, mouseY, doneButton);

    if (hovered == true) {
      fill(231, 76, 60);
    } else {
      fill(255, 255, 255, 210);
    }
    stroke(0);
    strokeWeight(2);
    rect(doneButton.x, doneButton.y, doneButton.w, doneButton.h, 8);

    noStroke();
    if (hovered == true) {
      fill(255);
    } else {
      fill(0);
    }
    textAlign(CENTER, CENTER);
    textSize(14);
    textFont('sans-serif');
    text("Done", doneButton.x + doneButton.w / 2, doneButton.y + doneButton.h / 2);
  }

  // Start screen and game over screen
  if (gameStarted == false || isGameOver == true) {
    fill(0, 0, 0, 160);
    noStroke();
    rect(0, 0, width, height);

    // White box
    let boxWidth = 650;
    let boxHeight = 270;
    let boxX = width / 2 - boxWidth / 2;
    let boxY = height / 2 - boxHeight / 2;

    fill(255);
    stroke(0);
    strokeWeight(3);
    rect(boxX, boxY, boxWidth, boxHeight);

    textAlign(CENTER, CENTER);
    textFont('sans-serif');
    noStroke();

    if (gameStarted == false) {
      fill(0);
      textSize(36);
      text("SIMPLE SHOT", width / 2, boxY + 50);

      textSize(18);
      fill(60);
      text("Choose a court to play", width / 2, boxY + 95);

      textSize(15);
      fill(80);
      text("Pick up a ball from the rack after shooting", width / 2, boxY + 125);

      let startButtons = getStartButtons();
      let startLabels = getStartLabels();
      for (let i = 0; i < startButtons.length; i++) {
        let button = startButtons[i];
        let hovered = pointInRect(mouseX, mouseY, button);

        if (hovered == true) {
          fill(46, 204, 113);
        } else {
          fill(230);
        }
        stroke(0);
        strokeWeight(2);
        rect(button.x, button.y, button.w, button.h, 10);

        noStroke();
        if (hovered == true) {
          fill(255);
        } else {
          fill(0);
        }
        textSize(18);
        text(startLabels[i], button.x + button.w / 2, button.y + button.h / 2);
      }
    } else if (isGameOver == true) {
      textSize(40);
      if (playerEnded == true) {
        fill(40, 90, 160);
        text("DONE PLAYING", width / 2, boxY + 45);
      } else {
        fill(200, 0, 0);
        text("TIME'S UP", width / 2, boxY + 45);
      }

      let courtName = "Day";
      if (isNightMode == true) {
        courtName = "Night";
      }

      textSize(20);
      fill(46, 120, 70);
      text("Best Score (" + courtName + "): " + getBestScore(), width / 2, boxY + 110);

      let resultButtons = getResultButtons();
      let resultLabels = getResultLabels();
      for (let i = 0; i < resultButtons.length; i++) {
        let button = resultButtons[i];
        let hovered = pointInRect(mouseX, mouseY, button);

        if (hovered == true) {
          fill(46, 204, 113);
        } else {
          fill(230);
        }
        stroke(0);
        strokeWeight(2);
        rect(button.x, button.y, button.w, button.h, 10);

        noStroke();
        if (hovered == true) {
          fill(255);
        } else {
          fill(0);
        }
        textSize(18);
        text(resultLabels[i], button.x + button.w / 2, button.y + button.h / 2);
      }
    }
  }
}


function mousePressed() {
  // Click buttons on the game over screen
  if (isGameOver == true) {
    let resultButtons = getResultButtons();
    let resultLabels = getResultLabels();

    for (let i = 0; i < resultButtons.length; i++) {
      if (pointInRect(mouseX, mouseY, resultButtons[i])) {
        if (resultLabels[i] == "Day Court") {
          startNewRound(false);
        } else if (resultLabels[i] == "Night Court") {
          startNewRound(true);
        } else {
          startNewRound(isNightMode);
        }
        return;
      }
    }
    return;
  }

  // Click buttons on the start screen
  if (gameStarted == false) {
    let startButtons = getStartButtons();
    let startLabels = getStartLabels();

    for (let i = 0; i < startButtons.length; i++) {
      if (pointInRect(mouseX, mouseY, startButtons[i])) {
        if (startLabels[i] == "Night Court") {
          startNewRound(true);
        } else {
          startNewRound(false);
        }
        return;
      }
    }
    return;
  }

  // Done button
  let doneButton = getDoneButton();
  if (pointInRect(mouseX, mouseY, doneButton)) {
    saveBestScore();
    playerEnded = true;
    isGameOver = true;
    return;
  }

  // Click the rack to get a new ball
  if (mouseX >= 0 && mouseX <= 100 && mouseY >= 330 && mouseY <= 720) {
    clearTimeout(clickTimeout);

    if (isShot == true) {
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

  // Delay so the shot doesn't mess up 
  clearTimeout(clickTimeout);
  clickTimeout = setTimeout(function() {
    if (isShot == false) {
      handleInput(false);
    }
  }, 200);
}

function doubleClicked() {
  // Double click makes a harder shot
  if (gameStarted == true && isGameOver == false && isShot == false && needsNewBall == false) {
    if (mouseX >= 0 && mouseX <= 100 && mouseY >= 330 && mouseY <= 720) {
      return;
    }
    clearTimeout(clickTimeout);
    handleInput(true);
  }
}

function keyPressed() {
  // Press any key to start or play again
  if (gameStarted == false || isGameOver == true) {
    handleInput(false);
  }
}

function handleInput(isHardShot) {
  if (gameStarted == false) {
    startNewRound(false);
  } else if (isGameOver == true) {
    startNewRound(isNightMode);
  } else if (isShot == false && needsNewBall == false) {
    isShot = true;
    bounceCount = 0;
    hasScoredThisShot = false;

    let powerMultiplier = 0.06;
    if (isHardShot == true) {
      powerMultiplier = 0.12;
    }

    speedX = (mouseX - ballX) * powerMultiplier;
    speedY = (mouseY - ballY) * powerMultiplier;

    if (isHardShot == true) {
      spinSpeed = 0.18;
    } else {
      spinSpeed = 0.08;
    }
  }
}

function resetBall() {
  // Put the ball back in the start spot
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
  ballTrail = [];

  // Wind only works on night court
  if (isNightMode == true) {
    windForce = randomWind();
  }
}

// Hide the ball after the shot so you can pick a new one
function endShot() {
  isShot = false;
  needsNewBall = true;
  ballTrail = [];
}

// Pick a random wind number
function randomWind() {
  return random(windMin, windMax);
}
