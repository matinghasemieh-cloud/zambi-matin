
"use strict";

// =====================================================
// ZOMBIE ONSLAUGHT
// 100 STAGES - MISSION SYSTEM - HORROR ENVIRONMENT
// =====================================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const $ = id => document.getElementById(id);

let width = innerWidth;
let height = innerHeight;

let running = false;
let paused = false;
let gameOver = false;
let selectedCharacter = "male";

let player;
let zombies = [];
let bullets = [];
let particles = [];
let decorations = [];
let keys = {};

let stage = 1;
let coins = 0;
let totalKills = 0;
let stageKills = 0;
let spawnedThisStage = 0;
let stageQuota = 0;
let spawnTimer = 0;
let stageDelay = 0;
let stageStarting = false;
let weaponIndex = 0;
let lastShot = 0;
let shake = 0;
let lastTime = 0;

let missionType = 0;
let missionTime = 0;
let missionComplete = false;
let stageBossCreated = false;

let mouse = { x: width / 2, y: height / 2, down: false };

// =====================================================
// تنظیمات سلاح‌ها
// =====================================================

const weapons = [
    { name: "کلت کمری", price: 0, damage: 2, delay: 330, speed: 760, spread: 0.035, color: "#f6d58a", owned: true },
    { name: "شاتگان", price: 80, damage: 5, delay: 800, speed: 650, spread: 0.22, pellets: 5, color: "#ffbc70" },
    { name: "کلاشینکف", price: 150, damage: 2, delay: 115, speed: 850, spread: 0.075, color: "#e8d18c" },
    { name: "اسنایپر", price: 250, damage: 9, delay: 950, speed: 1200, spread: 0.005, color: "#9bd5ff" },
    { name: "مینی‌گان", price: 400, damage: 1, delay: 65, speed: 900, spread: 0.13, color: "#ffdf85" }
];

// =====================================================
// انواع زامبی
// =====================================================

const zombieTypes = [
    {
        name: "زامبی معمولی",
        hp: 2,
        speed: 58,
        damage: 8,
        radius: 17,
        color: "#89936b",
        reward: 5
    },
    {
        name: "زامبی جهنده",
        hp: 3,
        speed: 105,
        damage: 12,
        radius: 16,
        color: "#8c8a68",
        reward: 9
    },
    {
        name: "زامبی غول‌پیکر",
        hp: 7,
        speed: 36,
        damage: 20,
        radius: 26,
        color: "#777d55",
        reward: 15
    },
    {
        name: "رئیس زامبی‌ها",
        hp: 20,
        speed: 85,
        damage: 25,
        radius: 35,
        color: "#843c40",
        reward: 50
    }
];

// =====================================================
// آماده‌سازی صفحه
// =====================================================

const missionPanel = document.createElement("div");
missionPanel.style.cssText = `
position:absolute;
top:76px;
left:50%;
transform:translateX(-50%);
z-index:5;
min-width:220px;
max-width:90%;
padding:10px 18px;
border:1px solid rgba(197,166,107,.45);
border-radius:9px;
background:rgba(5,9,10,.82);
color:#f0d7a4;
font-size:12px;
text-align:center;
pointer-events:none;
`;
missionPanel.classList.add("hidden");
$("game").appendChild(missionPanel);

const stageProgress = document.createElement("div");
stageProgress.style.cssText = `
width:100%;
height:5px;
margin-top:8px;
border-radius:10px;
overflow:hidden;
background:#40352a;
`;
const stageProgressFill = document.createElement("div");
stageProgressFill.style.cssText = `
width:0%;
height:100%;
background:#d9b66f;
transition:width .2s;
`;
stageProgress.appendChild(stageProgressFill);
missionPanel.appendChild(stageProgress);

function resizeCanvas() {
    const dpr = Math.min(devicePixelRatio || 1, 2);

    width = innerWidth;
    height = innerHeight;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    canvas.style.width = width + "px";
    canvas.style.height = height + "px";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (player) {
        player.x = Math.max(30, Math.min(width - 30, player.x));
        player.y = Math.max(30, Math.min(height - 30, player.y));
    }

    createDecorations();
}

window.addEventListener("resize", resizeCanvas);

// =====================================================
// محیط و تزئینات ثابت
// =====================================================

function createDecorations() {
    decorations = [];

    let seed = 1245;
    function random() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    }

    for (let i = 0; i < 95; i++) {
        decorations.push({
            x: random() * width,
            y: random() * height,
            size: 5 + random() * 22,
            rotation: random() * Math.PI,
            type: Math.floor(random() * 5)
        });
    }
}

resizeCanvas();

function drawBackground() {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#202b25");
    bg.addColorStop(0.5, "#111a18");
    bg.addColorStop(1, "#080d10");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // خطوط زمین و خیابان‌های شکسته
    ctx.strokeStyle = "rgba(190,190,160,0.07)";
    ctx.lineWidth = 2;

    for (let x = -width; x < width * 2; x += 65) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 80, height);
        ctx.stroke();
    }

    for (let y = 0; y < height; y += 65) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
    }

    // تزئینات محیطی
    for (const d of decorations) {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rotation);

        if (d.type === 0) {
            // سنگ و آوار
            ctx.fillStyle = "#303832";
            ctx.fillRect(-d.size / 2, -d.size / 3, d.size, d.size * 0.65);
        } else if (d.type === 1) {
            // لکه خون
            ctx.fillStyle = "rgba(93,20,22,.55)";
            ctx.beginPath();
            ctx.ellipse(0, 0, d.size, d.size * .42, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (d.type === 2) {
            // تکه چوب
            ctx.fillStyle = "#504333";
            ctx.fillRect(-d.size, -2, d.size * 2, 4);
        } else if (d.type === 3) {
            // شکاف زمین
            ctx.strokeStyle = "rgba(0,0,0,.4)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-d.size, 0);
            ctx.lineTo(0, -d.size / 2);
            ctx.lineTo(d.size, d.size);
            ctx.stroke();
        } else {
            // علف خشک
            ctx.strokeStyle = "#515b3e";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-5, -d.size);
            ctx.moveTo(0, 0);
            ctx.lineTo(5, -d.size * .7);
            ctx.stroke();
        }

        ctx.restore();
    }

    // مه
    const fog = ctx.createRadialGradient(
        width / 2, height / 2, 30,
        width / 2, height / 2, Math.max(width, height) * .75
    );

    fog.addColorStop(0, "rgba(112,130,113,.04)");
    fog.addColorStop(1, "rgba(0,0,0,.65)");

    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, width, height);

    // نور ماه
    const moon = ctx.createRadialGradient(
        width * .8, height * .12, 5,
        width * .8, height * .12, 160
    );
    moon.addColorStop(0, "rgba(170,190,190,.12)");
    moon.addColorStop(1, "rgba(170,190,190,0)");

    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, width, height);
}

// =====================================================
// موسیقی و افکت صوتی
// =====================================================

let audioContext = null;
let musicMaster = null;
let musicTimer = null;
let musicEnabled = true;

function startAudio() {
    if (audioContext) {
        if (audioContext.state === "suspended") audioContext.resume();
        return;
    }

    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();

        musicMaster = audioContext.createGain();
        musicMaster.gain.value = 0.12;
        musicMaster.connect(audioContext.destination);

        // صدای بم و دلهره‌آور پس‌زمینه
        const drone1 = audioContext.createOscillator();
        const drone2 = audioContext.createOscillator();

        const droneGain = audioContext.createGain();
        droneGain.gain.value = 0.18;

        drone1.type = "sawtooth";
        drone1.frequency.value = 45;

        drone2.type = "sine";
        drone2.frequency.value = 54;

        drone1.connect(droneGain);
        drone2.connect(droneGain);
        droneGain.connect(musicMaster);

        drone1.start();
        drone2.start();

        // نت‌های ترسناک متغیر
        const notes = [55, 65.4, 73.4, 49, 82.4, 58.3];

        musicTimer = setInterval(() => {
            if (!audioContext || !musicEnabled || paused || !running) return;

            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();

            osc.type = "triangle";
            osc.frequency.value = notes[Math.floor(Math.random() * notes.length)];

            gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.055, audioContext.currentTime + 0.2);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 2.4);

            osc.connect(gain);
            gain.connect(musicMaster);

            osc.start();
            osc.stop(audioContext.currentTime + 2.5);
        }, 2400);

    } catch (error) {
        console.warn("Audio unavailable:", error);
    }
}

function playSound(frequency, duration, volume, type = "sine") {
    if (!audioContext || !musicEnabled) return;

    try {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(frequency, audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(
            Math.max(20, frequency * 0.45),
            audioContext.currentTime + duration
        );

        gain.gain.setValueAtTime(volume, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        osc.connect(gain);
        gain.connect(audioContext.destination);

        osc.start();
        osc.stop(audioContext.currentTime + duration);
    } catch (error) {
        // جلوگیری از توقف بازی در صورت خطای صدا
    }
}

function zombieGrowl() {
    if (!audioContext || Math.random() > 0.025) return;
    playSound(75 + Math.random() * 35, .35, .045, "sawtooth");
}

// =====================================================
// انتخاب شخصیت
// =====================================================

document.querySelectorAll(".character-btn").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".character-btn").forEach(item => {
            item.classList.remove("selected");
        });

        button.classList.add("selected");
        selectedCharacter = button.dataset.character;
    });
});

// =====================================================
// شروع بازی
// =====================================================

$("startButton").addEventListener("click", startGame);
$("restartButton").addEventListener("click", startGame);

function startGame() {
    startAudio();

    stage = 1;
    coins = 0;
    totalKills = 0;
    weaponIndex = 0;

    weapons.forEach((weapon, index) => {
        weapon.owned = index === 0;
    });

    player = {
        x: width / 2,
        y: height / 2,
        radius: 17,
        speed: 245,
        health: 100,
        maxHealth: 100,
        angle: 0,
        character: selectedCharacter,
        invulnerable: 0
    };

    zombies = [];
    bullets = [];
    particles = [];

    gameOver = false;
    paused = false;
    running = true;
    mouse.down = false;

    mainMenu.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    shopScreen.classList.add("hidden");
    pauseMessage.classList.add("hidden");
    hud.classList.remove("hidden");
    missionPanel.classList.remove("hidden");

    prepareStage();

    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

// =====================================================
// سیستم 100 مرحله و مأموریت
// =====================================================

const missionNames = [
    "پاکسازی منطقه: تمام زامبی‌ها را نابود کن",
    "شکارچی: زامبی‌های ویژه را از بین ببر",
    "بقای شب: تا پایان زمان زنده بمان",
    "نبرد رئیس: رئیس زامبی‌ها را شکست بده",
    "حمله گسترده: موج دشمنان را نابود کن"
];

function prepareStage() {
    zombies = [];
    bullets = [];
    particles = [];

    stageKills = 0;
    spawnedThisStage = 0;
    spawnTimer = 1.5;
    stageDelay = 0;
    stageStarting = true;
    stageBossCreated = false;
    missionComplete = false;

    // هر 10 مرحله یک نبرد رئیس
    if (stage % 10 === 0 || stage === 100) {
        missionType = 3;
        stageQuota = 1 + Math.floor(stage / 20);
    } else {
        missionType = (stage - 1) % 5;

        if (missionType === 3) missionType = 4;

        stageQuota = 6 + Math.floor(stage * 0.8);
    }

    // مرحله‌های بقا
    if (missionType === 2) {
        missionTime = 25 + Math.min(stage * 1.5, 65);
    } else {
        missionTime = 0;
    }

    announceStage();
    updateMission();
}

function announceStage() {
    stageMessage.textContent = "مرحله " + stage + " از 100";
    stageMessage.classList.remove("hidden");

    setTimeout(() => {
        stageMessage.classList.add("hidden");
    }, 2200);
}

function updateMission() {
    let description = missionNames[missionType];

    if (missionType === 3) {
        description = "رئیس مرحله " + stage + " را شکست بده!";
    }

    if (missionType === 2) {
        description = "زنده بمان: " + Math.ceil(missionTime) + " ثانیه";
    }

    missionPanel.firstChild.textContent =
        "مرحله " + stage + " / 100 | " + description;

    let progress = 0;

    if (missionType === 2) {
        const totalTime = 25 + Math.min(stage * 1.5, 65);
        progress = (1 - missionTime / totalTime) * 100;
    } else if (missionType === 3) {
        progress = stageBossCreated && zombies.length === 0 ? 100 : 0;
    } else {
        progress = Math.min(100, stageKills / stageQuota * 100);
    }

    stageProgressFill.style.width = progress + "%";
}

// =====================================================
// ساخت زامبی
// =====================================================

function spawnZombie(typeOverride = null) {
    let x, y;

    const side = Math.floor(Math.random() * 4);

    if (side === 0) {
        x = Math.random() * width;
        y = -45;
    } else if (side === 1) {
        x = width + 45;
        y = Math.random() * height;
    } else if (side === 2) {
        x = Math.random() * width;
        y = height + 45;
    } else {
        x = -45;
        y = Math.random() * height;
    }

    let typeIndex = typeOverride;

    if (typeIndex === null) {
        const roll = Math.random();

        if (stage >= 5 && roll > .70) typeIndex = 1;
        else if (stage >= 8 && roll > .87) typeIndex = 2;
        else typeIndex = 0;
    }

    const type = zombieTypes[typeIndex];
    const bossMultiplier = typeIndex === 3 ? 1 + stage / 15 : 1;

    zombies.push({
        x,
        y,
        type: typeIndex,
        hp: Math.ceil(type.hp * bossMultiplier + stage * .12),
        maxHp: Math.ceil(type.hp * bossMultiplier + stage * .12),
        speed: type.speed + Math.min(stage * 1.2, 90),
        damage: type.damage + Math.floor(stage / 15),
        radius: type.radius,
        color: type.color,
        attackTimer: 0,
        jumpTimer: 0,
        phase: Math.random() * 10,
        dead: false
    });

    if (typeIndex === 3) {
        stageBossCreated = true;
        playSound(42, 1.2, .15, "sawtooth");
        stageMessage.textContent = "رئیس زامبی‌ها وارد شد!";
        stageMessage.classList.remove("hidden");

        setTimeout(() => stageMessage.classList.add("hidden"), 2500);
    }
}

// =====================================================
// کنترل‌ها
// =====================================================

window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    keys[key] = true;

    if (key === "b" && running && !gameOver) {
        toggleShop();
    }

    if (key === "escape" && running && !gameOver) {
        if (!shopScreen.classList.contains("hidden")) {
            closeShop();
        } else {
            paused = !paused;
            pauseMessage.classList.toggle("hidden", !paused);
        }
    }

    if (key >= "1" && key <= "5" && running) {
        const index = Number(key) - 1;

        if (weapons[index] && weapons[index].owned) {
            weaponIndex = index;
            updateHUD();
        }
    }
});

window.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});

canvas.addEventListener("mousemove", event => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
});

canvas.addEventListener("mousedown", event => {
    if (event.button === 0) mouse.down = true;
});

window.addEventListener("mouseup", event => {
    if (event.button === 0) mouse.down = false;
});

canvas.addEventListener("contextmenu", event => event.preventDefault());

// =====================================================
// فروشگاه
// =====================================================

function toggleShop() {
    if (!shopScreen.classList.contains("hidden")) {
        closeShop();
    } else {
        openShop();
    }
}

function openShop() {
    paused = true;
    mouse.down = false;
    shopScreen.classList.remove("hidden");
    $("shopCoins").textContent = coins;
    renderShop();
}

function closeShop() {
    shopScreen.classList.add("hidden");
    paused = false;
    lastTime = performance.now();
}

$("closeShopButton").addEventListener("click", closeShop);

function renderShop() {
    const list = $("weaponList");
    list.innerHTML = "";

    weapons.forEach((weapon, index) => {
        const card = document.createElement("div");
        card.className = "weapon-card";

        const info = document.createElement("div");
        const title = document.createElement("strong");
        const description = document.createElement("small");

        title.textContent = weapon.name;
        description.textContent =
            "قدرت: " + weapon.damage + " | قیمت: " + weapon.price + " سکه";

        info.appendChild(title);
        info.appendChild(description);

        const button = document.createElement("button");

        if (weapon.owned) {
            button.textContent = weaponIndex === index ? "فعال" : "انتخاب";
            button.disabled = weaponIndex === index;

            button.addEventListener("click", () => {
                weaponIndex = index;
                updateHUD();
                renderShop();
            });
        } else {
            button.textContent = "خرید";

            button.addEventListener("click", () => {
                if (coins >= weapon.price) {
                    coins -= weapon.price;
                    weapon.owned = true;
                    weaponIndex = index;

                    $("shopCoins").textContent = coins;
                    updateHUD();
                    renderShop();
                } else {
                    button.textContent = "سکه کافی نیست";
                    setTimeout(renderShop, 900);
                }
            });
        }

        card.appendChild(info);
        card.appendChild(button);
        list.appendChild(card);
    });
}

// =====================================================
// تیراندازی
// =====================================================

function shoot(now) {
    const weapon = weapons[weaponIndex];

    if (now - lastShot < weapon.delay) return;

    lastShot = now;

    const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    player.angle = angle;

    const count = weapon.pellets || 1;

    for (let i = 0; i < count; i++) {
        const spread = (Math.random() - .5) * weapon.spread;
        const finalAngle = angle + spread;

        bullets.push({
            x: player.x + Math.cos(finalAngle) * 25,
            y: player.y + Math.sin(finalAngle) * 25,
            vx: Math.cos(finalAngle) * weapon.speed,
            vy: Math.sin(finalAngle) * weapon.speed,
            damage: weapon.damage,
            life: 1.2,
            color: weapon.color
        });
    }

    playSound(
        weaponIndex === 3 ? 100 : weaponIndex === 1 ? 80 : 135,
        .12,
        .06,
        "square"
    );

    createParticles(
        player.x + Math.cos(angle) * 30,
        player.y + Math.sin(angle) * 30,
        "#ffce72",
        3
    );

    shake = Math.max(shake, weaponIndex === 3 ? 5 : 2);
}

// =====================================================
// ذرات
// =====================================================

function createParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 35 + Math.random() * 150;

        particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: .25 + Math.random() * .5,
            maxLife: .75,
            size: 2 + Math.random() * 4,
            color
        });
    }
}

// =====================================================
// منطق بازی
// =====================================================

function update(dt, now) {
    if (!player) return;

    // حرکت بازیکن
    let dx = 0;
    let dy = 0;

    if (keys["w"] || keys["arrowup"]) dy--;
    if (keys["s"] || keys["arrowdown"]) dy++;
    if (keys["a"] || keys["arrowleft"]) dx--;
    if (keys["d"] || keys["arrowright"]) dx++;

    const length = Math.hypot(dx, dy);

    if (length > 0) {
        dx /= length;
        dy /= length;
    }

    player.x += dx * player.speed * dt;
    player.y += dy * player.speed * dt;

    player.x = Math.max(player.radius, Math.min(width - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(height - player.radius, player.y));

    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    if (player.invulnerable > 0) player.invulnerable -= dt;

    if (mouse.down) shoot(now);

    // آغاز موج
    if (stageStarting) {
        stageStarting = false;
        stageDelay = 1.5;
    }

    if (stageDelay > 0) {
        stageDelay -= dt;
    } else {
        if (missionType === 2) {
            missionTime -= dt;

            if (spawnedThisStage < stageQuota) {
                spawnTimer -= dt;

                if (spawnTimer <= 0) {
                    spawnZombie();
                    spawnedThisStage++;
                    spawnTimer = Math.max(.45, 1.5 - stage * .008);
                }
            }
        } else if (missionType === 3) {
            if (!stageBossCreated) {
                spawnZombie(3);
                spawnedThisStage++;
            } else if (spawnedThisStage < stageQuota + 5) {
                spawnTimer -= dt;

                if (spawnTimer <= 0) {
                    spawnZombie();
                    spawnedThisStage++;
                    spawnTimer = 2.1;
                }
            }
        } else {
            if (spawnedThisStage < stageQuota) {
                spawnTimer -= dt;

                if (spawnTimer <= 0) {
                    spawnZombie();
                    spawnedThisStage++;
                    spawnTimer = Math.max(.35, 1.55 - stage * .009);
                }
            }
        }
    }

    // حرکت و حمله زامبی‌ها
    for (const zombie of zombies) {
        const angle = Math.atan2(player.y - zombie.y, player.x - zombie.x);
        const distance = Math.hypot(player.x - zombie.x, player.y - zombie.y);

        zombie.phase += dt * 5;

        let speed = zombie.speed;

        if (zombie.type === 1) {
            zombie.jumpTimer += dt;

            if (zombie.jumpTimer > 2.2 && distance > 100) {
                speed *= 2.5;
                zombie.jumpTimer = 0;
            }
        }

        if (distance > zombie.radius + player.radius) {
            zombie.x += Math.cos(angle) * speed * dt;
            zombie.y += Math.sin(angle) * speed * dt;
        } else {
            zombie.attackTimer -= dt;

            if (zombie.attackTimer <= 0 && player.invulnerable <= 0) {
                player.health -= zombie.damage;
                player.invulnerable = .65;
                zombie.attackTimer = .9;

                shake = 9;
                createParticles(player.x, player.y, "#c83e3e", 10);
                playSound(60, .25, .08, "sawtooth");

                if (player.health <= 0) {
                    player.health = 0;
                    endGame(false);
                    return;
                }
            }
        }
    }

    // تیرها
    for (const bullet of bullets) {
        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;
        bullet.life -= dt;

        for (const zombie of zombies) {
            if (zombie.dead) continue;

            const distance = Math.hypot(bullet.x - zombie.x, bullet.y - zombie.y);

            if (distance < zombie.radius + 5) {
                zombie.hp -= bullet.damage;
                bullet.life = 0;

                createParticles(bullet.x, bullet.y, "#a83232", 5);

                if (zombie.hp <= 0) {
                    zombie.dead = true;
                    stageKills++;
                    totalKills++;

                    coins += zombieTypes[zombie.type].reward;

                    createParticles(zombie.x, zombie.y, "#9d3e3e", 20);
                    playSound(45, .2, .06, "sawtooth");
                }

                break;
            }
        }
    }

    bullets = bullets.filter(b =>
        b.life > 0 &&
        b.x > -50 && b.x < width + 50 &&
        b.y > -50 && b.y < height + 50
    );

    zombies = zombies.filter(z => !z.dead);

    // ذرات
    for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        p.vx *= .96;
        p.vy *= .96;
    }

    particles = particles.filter(p => p.life > 0);

    zombieGrowl();

    // بررسی اتمام مأموریت
    let completed = false;

    if (missionType === 2) {
        completed = missionTime <= 0 && spawnedThisStage >= stageQuota && zombies.length === 0;
    } else if (missionType === 3) {
        completed = stageBossCreated && zombies.length === 0 && spawnedThisStage >= stageQuota;
    } else {
        completed = stageKills >= stageQuota && spawnedThisStage >= stageQuota && zombies.length === 0;
    }

    if (completed && !missionComplete) {
        missionComplete = true;
        finishStage();
    }

    updateHUD();
    updateMission();

    shake = Math.max(0, shake - 25 * dt);
}

// =====================================================
// پایان مرحله
// =====================================================

function finishStage() {
    if (stage >= 100) {
        endGame(true);
        return;
    }

    coins += 25 + stage * 2;
    stage++;

    stageMessage.textContent = "مأموریت با موفقیت انجام شد!";
    stageMessage.classList.remove("hidden");

    setTimeout(() => {
        stageMessage.classList.add("hidden");

        if (running) {
            prepareStage();
        }
    }, 1800);
}

// =====================================================
// طراحی بازیکن
// =====================================================

function drawPlayer() {
    if (!player) return;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    if (player.invulnerable > 0 && Math.floor(performance.now() / 90) % 2 === 0) {
        ctx.globalAlpha = .4;
    }

    // سایه
    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.beginPath();
    ctx.ellipse(0, 9, 25, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // پاها
    ctx.fillStyle = "#182321";
    ctx.fillRect(-12, -14, 12, 28);

    // بدن
    ctx.fillStyle = player.character === "male" ? "#344b48" : "#4b4142";
    ctx.beginPath();
    ctx.roundRect(-14, -15, 29, 30, 7);
    ctx.fill();

    // جلیقه
    ctx.fillStyle = "#1c2929";
    ctx.fillRect(-9, -11, 19, 22);

    ctx.fillStyle = "#b59a62";
    ctx.fillRect(-5, -8, 4, 6);
    ctx.fillRect(2, -8, 4, 6);

    // سر
    ctx.fillStyle = "#c69b78";
    ctx.beginPath();
    ctx.arc(5, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    // مو
    ctx.fillStyle = "#272323";
    ctx.beginPath();
    ctx.arc(7, -2, 10, Math.PI, Math.PI * 2);
    ctx.fill();

    if (player.character === "male") {
        ctx.fillStyle = "#342c29";
        ctx.beginPath();
        ctx.arc(9, 4, 6, 0, Math.PI);
        ctx.fill();
    }

    // دست
    ctx.fillStyle = "#c69b78";
    ctx.fillRect(0, -19, 19, 7);

    // اسلحه
    ctx.fillStyle = "#111719";
    ctx.fillRect(13, -5, 28, 8);

    ctx.fillStyle = "#777d78";
    ctx.fillRect(25, -4, 12, 3);

    ctx.restore();
}

// =====================================================
// طراحی زامبی‌های ترسناک
// =====================================================

function drawZombie(z) {
    ctx.save();
    ctx.translate(z.x, z.y);

    const pulse = Math.sin(z.phase) * 2;
    const isBoss = z.type === 3;
    const isBrute = z.type === 2;
    const radius = z.radius;

    // سایه
    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.beginPath();
    ctx.ellipse(0, 9, radius + 10, radius * .65, 0, 0, Math.PI * 2);
    ctx.fill();

    // دست‌های بلند
    ctx.strokeStyle = z.color;
    ctx.lineWidth = isBrute ? 14 : 9;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(-5, -5);
    ctx.lineTo(-radius - 14, -14 + pulse);
    ctx.moveTo(5, -5);
    ctx.lineTo(radius + 14, -14 - pulse);
    ctx.stroke();

    // خون روی دست
    ctx.strokeStyle = "rgba(110,15,20,.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-radius, -12);
    ctx.lineTo(-radius - 8, -15);
    ctx.moveTo(radius, -12);
    ctx.lineTo(radius + 8, -15);
    ctx.stroke();

    // بدن
    ctx.fillStyle = z.color;
    ctx.beginPath();
    ctx.ellipse(0, 5, radius * .82, radius, pulse * .025, 0, Math.PI * 2);
    ctx.fill();

    // زخم روی بدن
    ctx.strokeStyle = "#4d2423";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(4, 8);
    ctx.lineTo(10, -1);
    ctx.stroke();

    // سر
    ctx.fillStyle = isBoss ? "#a64b4b" : "#a1a77b";
    ctx.beginPath();
    ctx.arc(0, -radius * .65, radius * .64, 0, Math.PI * 2);
    ctx.fill();

    // موهای نامرتب
    ctx.strokeStyle = "#252322";
    ctx.lineWidth = 3;

    for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 5, -radius * 1.1);
        ctx.lineTo(i * 6 + pulse, -radius * 1.5);
        ctx.stroke();
    }

    // چشم‌های درخشان
    const eyeSize = isBoss ? 5 : isBrute ? 4 : 3;

    ctx.shadowColor = "#ff1e16";
    ctx.shadowBlur = isBoss ? 22 : 13;
    ctx.fillStyle = "#ff2118";

    ctx.beginPath();
    ctx.arc(-5, -radius * .7, eyeSize, 0, Math.PI * 2);
    ctx.arc(5, -radius * .7, eyeSize, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    // دهان باز و دندان‌ها
    ctx.fillStyle = "#240e10";
    ctx.beginPath();
    ctx.ellipse(0, -radius * .37, radius * .3, radius * .19, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#eee1ce";

    for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 3, -radius * .5);
        ctx.lineTo(i * 3 + 2, -radius * .34);
        ctx.lineTo(i * 3 - 2, -radius * .34);
        ctx.fill();
    }

    // خون اطراف دهان
    ctx.strokeStyle = "#6b171a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius * .35, -radius * .3);
    ctx.lineTo(-radius * .45, -radius * .12);
    ctx.moveTo(radius * .35, -radius * .3);
    ctx.lineTo(radius * .45, -radius * .12);
    ctx.stroke();

    // شاخ یا برجستگی رئیس
    if (isBoss) {
        ctx.fillStyle = "#3e2225";
        ctx.beginPath();
        ctx.moveTo(-13, -radius);
        ctx.lineTo(-18, -radius - 18);
        ctx.lineTo(-5, -radius - 9);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(13, -radius);
        ctx.lineTo(18, -radius - 18);
        ctx.lineTo(5, -radius - 9);
        ctx.fill();
    }

    // نوار سلامتی
    if (z.maxHp > 2) {
        const barWidth = radius * 2.2;
        const percent = Math.max(0, z.hp / z.maxHp);

        ctx.fillStyle = "#261819";
        ctx.fillRect(-barWidth / 2, -radius - 24, barWidth, 5);

        ctx.fillStyle = isBoss ? "#f03d36" : "#d94c43";
        ctx.fillRect(-barWidth / 2, -radius - 24, barWidth * percent, 5);
    }

    ctx.restore();
}

// =====================================================
// رسم گلوله‌ها و ذرات
// =====================================================

function drawBullets() {
    for (const b of bullets) {
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 12;

        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.shadowBlur = 0;
}

function drawParticles() {
    for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalAlpha = 1;
}

// =====================================================
// نشانه‌گیر
// =====================================================

function drawCrosshair() {
    ctx.save();
    ctx.translate(mouse.x, mouse.y);

    ctx.strokeStyle = "#f4d18c";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.moveTo(-15, 0);
    ctx.lineTo(-5, 0);
    ctx.moveTo(15, 0);
    ctx.lineTo(5, 0);
    ctx.moveTo(0, -15);
    ctx.lineTo(0, -5);
    ctx.moveTo(0, 15);
    ctx.lineTo(0, 5);
    ctx.stroke();

    ctx.restore();
}

// =====================================================
// HUD
// =====================================================

function updateHUD() {
    if (!player) return;

    $("stageValue").textContent = stage;
    $("zombieValue").textContent = zombies.length;
    $("coinValue").textContent = coins;

    $("healthValue").textContent = Math.ceil(player.health);
    $("healthFill").style.width =
        (player.health / player.maxHealth * 100) + "%";

    $("weaponName").textContent = weapons[weaponIndex].name;
    $("ammoValue").textContent = "آماده شلیک";
}

// =====================================================
// پایان بازی و پایان مرحله 100
// =====================================================

function endGame(victory) {
    gameOver = true;
    running = false;
    mouse.down = false;

    const heading = gameOverScreen.querySelector("h1");

    if (victory) {
        heading.textContent = "YOU SURVIVED!";
        heading.style.color = "#d9b66f";
        $("finalStats").textContent =
            "تبریک! هر 100 مرحله را پشت سر گذاشتی. تعداد کل زامبی‌های کشته‌شده: " + totalKills;
    } else {
        heading.textContent = "GAME OVER";
        heading.style.color = "#e44b43";
        $("finalStats").textContent =
            "مرحله: " + stage + " | زامبی‌های کشته‌شده: " + totalKills;
    }

    gameOverScreen.classList.remove("hidden");
    missionPanel.classList.add("hidden");
}

// =====================================================
// رسم فریم
// =====================================================

function draw() {
    ctx.save();

    if (shake > 0) {
        ctx.translate(
            (Math.random() - .5) * shake,
            (Math.random() - .5) * shake
        );
    }

    drawBackground();

    for (const z of zombies) drawZombie(z);

    drawBullets();
    drawParticles();
    drawPlayer();
    drawCrosshair();

    ctx.restore();
}

// =====================================================
// حلقه اصلی
// =====================================================

function gameLoop(now) {
    if (!running) return;

    const dt = Math.min((now - lastTime) / 1000, .033);
    lastTime = now;

    if (!paused && shopScreen.classList.contains("hidden")) {
        update(dt, now);
    }

    draw();

    if (running) {
        requestAnimationFrame(gameLoop);
    }
}

// =====================================================
// اجرای اولیه
// =====================================================

drawBackground();

ctx.fillStyle = "#d6c18e";
ctx.font = "bold 18px Tahoma";
ctx.textAlign = "center";
ctx.fillText("ZOMBIE ONSLAUGHT", width / 2, height / 2);
