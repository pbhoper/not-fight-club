const AVATAR_OPTIONS = [
  "🤖",
  "👤",
  "🧑‍💻",
  "👨‍🔬",
  "👩‍🔬",
  "🧙‍♂️",
  "🧙‍♀️",
  "👨‍🚀",
  "👩‍🚀",
  "🥷",
  "👨‍🎤",
  "👩‍🎤",
  "🤵",
  "👸",
  "🤴",
  "👨‍💼",
  "👩‍💼",
  "🧛‍♂️",
  "🧛‍♀️",
];
const ENEMY_POOL = [
  {
    name: "Гигантский Паук",
    avatar: "🕷️",
    health: 80,
    maxHealth: 80,
    damage: 18,
    defense: 2,
    critChance: 0.15,
    critMultiplier: 1.4,
    description: "Быстрый и ловкий противник с низкой защитой.",
  },
  {
    name: "Боевой Робот",
    avatar: "🤖",
    health: 100,
    maxHealth: 100,
    damage: 22,
    defense: 4,
    critChance: 0.12,
    critMultiplier: 1.3,
    description: "Сбалансированный противник со средней защитой.",
  },
  {
    name: "Мутант-Берсерк",
    avatar: "🧟",
    health: 120,
    maxHealth: 120,
    damage: 24,
    defense: 3,
    critChance: 0.18,
    critMultiplier: 1.6,
    description: "Агрессивный мутант с мощными атаками.",
  },
  {
    name: "Киберниндзя",
    avatar: "🥷",
    health: 90,
    maxHealth: 90,
    damage: 28,
    defense: 1,
    critChance: 0.25,
    critMultiplier: 1.8,
    description: "Быстрый и смертельный. Высокий шанс критов.",
  },
];
const GAME_CONFIG = {
  SAVE_KEY: "fightClubGame",
  BASE_PLAYER_HEALTH: 100,
  BASE_PLAYER_DAMAGE: 25,
  BASE_PLAYER_DEFENSE: 3,
  BASE_PLAYER_CRIT_CHANCE: 0.15,
  BASE_PLAYER_CRIT_MULTIPLIER: 1.5,
  DEFAULT_GOLD: 100,
  BASE_EXP_WIN: 50,
  BASE_GOLD_WIN: 25,
  BASE_EXP_LOSS: 10,
  BASE_GOLD_LOSS: 5,
  EXP_PER_LEVEL: 100,
  HEALTH_PER_LEVEL: 10,
  DAMAGE_PER_LEVEL: 2,
  DEFENSE_PER_LEVEL: 1,
  CRIT_CHANCE_PER_LEVEL: 0.01,
};
let gameState = {
  player: null,
  isRegistered: false,
  currentPage: "registration",
  battleState: null,
};
const ZONES = ["head", "body", "legs"];
const ZONE_NAMES = {
  head: "Голова",
  body: "Тело",
  legs: "Ноги",
};
let selectedNewAvatar = null;
const soundManager = {
  playSound: function (soundName) {
    if (typeof Audio !== "undefined") {
      try {
        const audioContext = new (window.AudioContext ||
          window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        const frequencies = {
          buttonClick: 800,
          menuSelect: 1000,
          attack: 200,
          hit: 150,
          crit: 1500,
          block: 300,
          victory: 523,
          defeat: 196,
        };
        oscillator.frequency.value = frequencies[soundName] || 400;
        oscillator.type = "triangle";
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(
          0.1,
          audioContext.currentTime + 0.01
        );
        gainNode.gain.exponentialRampToValueAtTime(
          0.01,
          audioContext.currentTime + 0.2
        );
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
      } catch (e) {
        console.log("Sound:", soundName);
      }
    }
  },
};
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  const icons = {
    success: "✅",
    error: "❌",
    warning: "⚠️",
    info: "ℹ️",
  };
  toast.innerHTML = `
                <span>${icons[type] || icons.info}</span>
                <span>${message}</span>
            `;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, 3000);
}
function saveGame() {
  try {
    localStorage.setItem(GAME_CONFIG.SAVE_KEY, JSON.stringify(gameState));
  } catch (e) {
    showToast("Ошибка сохранения игры", "error");
  }
}
function loadGame() {
  try {
    const saved = localStorage.getItem(GAME_CONFIG.SAVE_KEY);
    if (saved) {
      const data = JSON.parse(saved);
      if (data.player && data.isRegistered) {
        gameState = { ...gameState, ...data };
        upgradePlayerStats();
        return true;
      }
    }
  } catch (e) {
    showToast("Ошибка загрузки игры", "error");
  }
  return false;
}
function createPlayer(name, avatar) {
  return {
    id: Math.random().toString(36).substr(2, 9),
    name,
    avatar,
    level: 1,
    experience: 0,
    gold: GAME_CONFIG.DEFAULT_GOLD,
    wins: 0,
    losses: 0,
    totalBattles: 0,
    baseHealth: GAME_CONFIG.BASE_PLAYER_HEALTH,
    baseDamage: GAME_CONFIG.BASE_PLAYER_DAMAGE,
    baseDefense: GAME_CONFIG.BASE_PLAYER_DEFENSE,
    baseCritChance: GAME_CONFIG.BASE_PLAYER_CRIT_CHANCE,
    critMultiplier: GAME_CONFIG.BASE_PLAYER_CRIT_MULTIPLIER,
  };
}
function calculatePlayerStats(player) {
  const levelBonus = player.level - 1;
  return {
    maxHealth: player.baseHealth + levelBonus * GAME_CONFIG.HEALTH_PER_LEVEL,
    damage: player.baseDamage + levelBonus * GAME_CONFIG.DAMAGE_PER_LEVEL,
    defense: player.baseDefense + levelBonus * GAME_CONFIG.DEFENSE_PER_LEVEL,
    critChance: Math.min(
      0.5,
      player.baseCritChance + levelBonus * GAME_CONFIG.CRIT_CHANCE_PER_LEVEL
    ),
    critMultiplier: player.critMultiplier,
  };
}
function upgradePlayerStats() {
  if (!gameState.player) return;
  const player = gameState.player;
  if (typeof player.baseHealth === "undefined") {
    player.baseHealth = GAME_CONFIG.BASE_PLAYER_HEALTH;
    player.baseDamage = GAME_CONFIG.BASE_PLAYER_DAMAGE;
    player.baseDefense = GAME_CONFIG.BASE_PLAYER_DEFENSE;
    player.baseCritChance = GAME_CONFIG.BASE_PLAYER_CRIT_CHANCE;
    player.critMultiplier = GAME_CONFIG.BASE_PLAYER_CRIT_MULTIPLIER;
    delete player.health;
    delete player.maxHealth;
    delete player.damage;
    delete player.defense;
    delete player.critChance;
    saveGame();
  }
  if (typeof player.totalBattles === "undefined") {
    player.totalBattles = (player.wins || 0) + (player.losses || 0);
  }
}
function registerPlayer(name, avatar) {
  gameState.player = createPlayer(name, avatar);
  gameState.isRegistered = true;
  gameState.currentPage = "home";
  saveGame();
  showToast(`Добро пожаловать, ${name}!`, "success");
}
function validatePlayerName(name) {
  return (
    name.length >= 3 &&
    name.length <= 20 &&
    /^[a-zA-Zа-яА-Я0-9\s_-]+$/.test(name)
  );
}
function checkLevelUp(player) {
  const requiredExp = player.level * GAME_CONFIG.EXP_PER_LEVEL;
  if (player.experience >= requiredExp) {
    player.level++;
    player.experience -= requiredExp;
    showToast(`🎉 Поздравляем! Достигнут ${player.level} уровень!`, "success");
    soundManager.playSound("victory");
    setTimeout(() => checkLevelUp(player), 100);
    return true;
  }
  return false;
}
function navigateTo(pageName) {
  if (!gameState.isRegistered && pageName !== "registration") {
    return;
  }
  soundManager.playSound("buttonClick");
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active");
  });
  const targetPage = document.getElementById(`${pageName}-page`);
  if (targetPage) {
    targetPage.classList.add("active");
    gameState.currentPage = pageName;
    saveGame();
    updatePageContent(pageName);
  } else {
    console.error("Page not found:", `${pageName}-page`);
  }
}
window.navigateTo = navigateTo;
function updatePageContent(pageName) {
  switch (pageName) {
    case "home":
      updateHomePage();
      break;
    case "battle":
      updateBattlePage();
      break;
    case "settings":
      updateSettingsPage();
      break;
  }
}
function updateHomePage() {
  if (!gameState.player) return;
  const player = gameState.player;
  const stats = calculatePlayerStats(player);
  document.getElementById("home-avatar").textContent = player.avatar;
  document.getElementById("home-name").textContent = player.name;
  document.getElementById("home-level").textContent = `Уровень ${player.level}`;
  document.getElementById("main-avatar").textContent = player.avatar;
  document.getElementById("main-name").textContent = player.name;
  document.getElementById("player-gold").textContent = player.gold;
  document.getElementById("player-damage").textContent = stats.damage;
  document.getElementById("player-health").textContent = stats.maxHealth;
  document.getElementById("player-defense").textContent = stats.defense;
  document.getElementById("player-crit").textContent =
    Math.round(stats.critChance * 100) + "%";
}
function updateSettingsPage() {
  if (!gameState.player) return;
  document.getElementById("current-name").textContent = gameState.player.name;
  document.getElementById("current-avatar").textContent =
    gameState.player.avatar;
  selectedNewAvatar = null;
  document.getElementById("save-avatar").disabled = true;
  document.querySelectorAll(".avatar-option-small").forEach((option) => {
    option.classList.remove("selected");
    if (option.textContent === gameState.player.avatar) {
      option.classList.add("selected");
    }
  });
}
function updateAllAvatarDisplays(newAvatar) {
  document.getElementById("home-avatar").textContent = newAvatar;
  document.getElementById("main-avatar").textContent = newAvatar;
  document.getElementById("current-avatar").textContent = newAvatar;

  if (gameState.battleState && gameState.battleState.isActive) {
    document.getElementById("battle-player-avatar").textContent = newAvatar;
  }
}
function changePlayerAvatar(newAvatar) {
  if (!gameState.player || !newAvatar) return;
  gameState.player.avatar = newAvatar;
  saveGame();
  updateAllAvatarDisplays(newAvatar);
  showToast("Аватар изменен!", "success");
  soundManager.playSound("menuSelect");
  selectedNewAvatar = null;
  document.getElementById("save-avatar").disabled = true;
}
function getRandomEnemy() {
  const randomIndex = Math.floor(Math.random() * ENEMY_POOL.length);
  return { ...ENEMY_POOL[randomIndex] };
}
function startBattle() {
  try {
    if (!gameState.player) {
      throw new Error("Игрок не найден");
    }
    const gameOverModal = document.getElementById("game-over");
    if (gameOverModal) {
      gameOverModal.classList.add("hidden");
    }
    if (gameState.battleState && gameState.battleState.isActive) {
      gameState.battleState = null;
    }
    clearBattleSelections();
    const enemy = getRandomEnemy();
    const playerStats = calculatePlayerStats(gameState.player);
    gameState.battleState = {
      isActive: true,
      enemy: enemy,
      currentTurn: 1,
      playerHealth: playerStats.maxHealth,
      enemyHealth: enemy.maxHealth,
      selectedAttackZone: null,
      selectedDefenseZones: [],
      battleLog: ["Бой начался! Выберите свои действия."],
      gameOver: false,
      winner: null,
      stats: {
        damageDealt: 0,
        crits: 0,
        blocks: 0,
      },
    };
    saveGame();
    navigateTo("battle");
    showToast(`Противник: ${enemy.name}!`, "warning");
  } catch (error) {
    showToast(`Ошибка при начале боя: ${error.message}`, "error");
    gameState.battleState = null;
    saveGame();
  }
}
function calculateDamage(baseDamage, defense, critChance, critMultiplier) {
  const isCrit = Math.random() < critChance;
  const rawDamage = isCrit
    ? Math.round(baseDamage * critMultiplier)
    : baseDamage;
  const actualDamage = Math.max(1, rawDamage - defense);
  return { damage: rawDamage, isCrit, actualDamage };
}
function getRandomZone() {
  return ZONES[Math.floor(Math.random() * ZONES.length)];
}
function getRandomDefenseZones() {
  const availableZones = [...ZONES];
  const defenseZones = [];
  for (let i = 0; i < 2; i++) {
    const randomIndex = Math.floor(Math.random() * availableZones.length);
    defenseZones.push(availableZones[randomIndex]);
    availableZones.splice(randomIndex, 1);
  }
  return defenseZones;
}
function processBattleTurn(playerAttackZone, playerDefenseZones) {
  try {
    const battle = gameState.battleState;
    const player = gameState.player;
    const enemy = battle.enemy;
    const playerStats = calculatePlayerStats(player);
    const enemyAttackZone = getRandomZone();
    const enemyDefenseZones = getRandomDefenseZones();
    const battleLog = [];
    const playerHits = !enemyDefenseZones.includes(playerAttackZone);
    let playerDamage = 0;
    let isPlayerCrit = false;
    if (playerHits) {
      const damageResult = calculateDamage(
        playerStats.damage,
        enemy.defense || 0,
        playerStats.critChance,
        playerStats.critMultiplier
      );
      playerDamage = damageResult.actualDamage;
      isPlayerCrit = damageResult.isCrit;
      battle.enemyHealth = Math.max(0, battle.enemyHealth - playerDamage);
      battle.stats.damageDealt += playerDamage;
      if (isPlayerCrit) {
        battle.stats.crits++;
        battleLog.push(
          `${player.name} наносит КРИТИЧЕСКИЙ УДАР в ${ZONE_NAMES[playerAttackZone]}! Урон: ${playerDamage}!`
        );
        soundManager.playSound("crit");
      } else {
        battleLog.push(
          `${player.name} атакует в ${ZONE_NAMES[playerAttackZone]} и наносит ${playerDamage} урона!`
        );
        soundManager.playSound("hit");
      }
    } else {
      battleLog.push(
        `${enemy.name} блокирует атаку ${player.name} в ${ZONE_NAMES[playerAttackZone]}!`
      );
      soundManager.playSound("block");
    }
    let enemyDamage = 0;
    let isEnemyCrit = false;
    let playerBlocked = false;
    if (battle.enemyHealth > 0) {
      playerBlocked = playerDefenseZones.includes(enemyAttackZone);
      if (!playerBlocked) {
        const damageResult = calculateDamage(
          enemy.damage,
          playerStats.defense,
          enemy.critChance || 0.1,
          enemy.critMultiplier || 1.4
        );
        enemyDamage = damageResult.actualDamage;
        isEnemyCrit = damageResult.isCrit;
        battle.playerHealth = Math.max(0, battle.playerHealth - enemyDamage);
        if (isEnemyCrit) {
          battleLog.push(
            `${enemy.name} наносит КРИТИЧЕСКИЙ УДАР в ${ZONE_NAMES[enemyAttackZone]}! Урон: ${enemyDamage}!`
          );
        } else {
          battleLog.push(
            `${enemy.name} атакует в ${ZONE_NAMES[enemyAttackZone]} и наносит ${enemyDamage} урона!`
          );
        }
      } else {
        battle.stats.blocks++;
        battleLog.push(
          `${player.name} блокирует атаку ${enemy.name} в ${ZONE_NAMES[enemyAttackZone]}!`
        );
        soundManager.playSound("block");
      }
    }
    const gameOver = battle.playerHealth <= 0 || battle.enemyHealth <= 0;
    let winner = null;
    if (gameOver) {
      if (battle.playerHealth <= 0 && battle.enemyHealth <= 0) {
        winner = "enemy";
        battleLog.push("Оба бойца пали! Это поражение...");
      } else if (battle.playerHealth <= 0) {
        winner = "enemy";
        battleLog.push(`${player.name} повержен! Поражение!`);
        soundManager.playSound("defeat");
      } else {
        winner = "player";
        battleLog.push(`${enemy.name} повержен! Победа!`);
        soundManager.playSound("victory");
      }
      battle.gameOver = true;
      battle.winner = winner;
      player.totalBattles++;
      if (winner === "player") {
        player.wins++;
        player.experience += GAME_CONFIG.BASE_EXP_WIN;
        player.gold += GAME_CONFIG.BASE_GOLD_WIN;
        const leveledUp = checkLevelUp(player);
        if (leveledUp) {
          battleLog.push(
            `🎉 Поздравляем с новым уровнем! Ваши характеристики улучшились!`
          );
        }
      } else {
        player.losses++;
        player.experience += GAME_CONFIG.BASE_EXP_LOSS;
        player.gold += GAME_CONFIG.BASE_GOLD_LOSS;
      }
      showGameOverScreen();
    }
    battle.currentTurn++;
    battle.battleLog = battle.battleLog.concat(battleLog);
    saveGame();
    updateBattleLog();
    updateBattleDisplay();
    return {
      playerDamage,
      enemyDamage,
      isPlayerCrit,
      isEnemyCrit,
      playerBlocked,
      enemyBlocked: !playerHits,
      battleLog,
      gameOver,
      winner,
    };
  } catch (error) {
    showToast(`Ошибка в бою: ${error.message}`, "error");
  }
}
function updateBattlePage() {
  try {
    const battle = gameState.battleState;
    if (!battle || !battle.isActive) {
      navigateTo("home");
      return;
    }
    const player = gameState.player;
    const enemy = battle.enemy;
    const playerStats = calculatePlayerStats(player);
    const gameOverModal = document.getElementById("game-over");
    if (gameOverModal && !battle.gameOver) {
      gameOverModal.classList.add("hidden");
    }
    document.getElementById("battle-turn").textContent = battle.currentTurn;
    document.getElementById("battle-player-avatar").textContent = player.avatar;
    document.getElementById("battle-player-name").textContent = player.name;
    document.getElementById("battle-enemy-avatar").textContent = enemy.avatar;
    document.getElementById("battle-enemy-name").textContent = enemy.name;
    updateBattleDisplay();
    updateBattleLog();
  } catch (error) {
    showToast("Ошибка обновления боевого экрана", "error");
    navigateTo("home");
  }
}
function updateBattleDisplay() {
  try {
    const battle = gameState.battleState;
    if (!battle) return;
    const player = gameState.player;
    const playerStats = calculatePlayerStats(player);
    const playerHealthPercentage =
      (battle.playerHealth / playerStats.maxHealth) * 100;
    const enemyHealthPercentage =
      (battle.enemyHealth / battle.enemy.maxHealth) * 100;
    document.getElementById("player-health-bar").style.width =
      playerHealthPercentage + "%";
    document.getElementById("enemy-health-bar").style.width =
      enemyHealthPercentage + "%";
    document.getElementById(
      "player-health-text"
    ).textContent = `${battle.playerHealth}/${playerStats.maxHealth}`;
    document.getElementById(
      "enemy-health-text"
    ).textContent = `${battle.enemyHealth}/${battle.enemy.maxHealth}`;
  } catch (error) {
    console.error("Error updating battle display:", error);
  }
}
function updateBattleLog() {
  const logContent = document.getElementById("battle-log-content");
  const battle = gameState.battleState;
  if (!battle || !battle.battleLog) return;
  logContent.innerHTML = "";
  battle.battleLog.slice(-10).forEach((log) => {
    const entry = document.createElement("div");
    entry.className = "log-entry";
    entry.textContent = log;
    logContent.appendChild(entry);
  });
  logContent.scrollTop = logContent.scrollHeight;
}
function showGameOverScreen() {
  const battle = gameState.battleState;
  const gameOver = document.getElementById("game-over");
  const victoryIcon = document.getElementById("victory-icon");
  const battleResult = document.getElementById("battle-result");
  const battleSummary = document.getElementById("battle-summary");
  if (battle.winner === "player") {
    victoryIcon.textContent = "🏆";
    battleResult.textContent = "ПОБЕДА!";
    battleResult.style.color = "var(--neon-green)";
    battleSummary.innerHTML = `
                    <p>Урона нанесено: ${battle.stats.damageDealt}</p>
                    <p>Критических ударов: ${battle.stats.crits}</p>
                    <p>Заблокировано: ${battle.stats.blocks}</p>
                    <p>Получено опыта: ${GAME_CONFIG.BASE_EXP_WIN}</p>
                    <p>Получено золота: ${GAME_CONFIG.BASE_GOLD_WIN}</p>
                `;
  } else {
    victoryIcon.textContent = "💀";
    battleResult.textContent = "ПОРАЖЕНИЕ!";
    battleResult.style.color = "var(--neon-red)";
    battleSummary.innerHTML = `
                    <p>Урона нанесено: ${battle.stats.damageDealt}</p>
                    <p>Критических ударов: ${battle.stats.crits}</p>
                    <p>Заблокировано: ${battle.stats.blocks}</p>
                    <p>Утешительный опыт: ${GAME_CONFIG.BASE_EXP_LOSS}</p>
                    <p>Утешительное золото: ${GAME_CONFIG.BASE_GOLD_LOSS}</p>
                `;
  }
  gameOver.classList.remove("hidden");
}
function endBattle() {
  try {
    const gameOverModal = document.getElementById("game-over");
    if (gameOverModal) {
      gameOverModal.classList.add("hidden");
    }
    gameState.battleState = null;
    saveGame();
    navigateTo("home");
    showToast("Возвращение в лобби", "info");
  } catch (error) {
    showToast("Ошибка завершения боя", "error");
  }
}
let selectedAttackZone = null;
let selectedDefenseZones = [];
function clearBattleSelections() {
  selectedAttackZone = null;
  selectedDefenseZones = [];
  document.querySelectorAll(".zone-btn").forEach((btn) => {
    btn.classList.remove("selected");
  });
  updateAttackButton();
  updateDefenseCounter();
}
function updateAttackButton() {
  const attackButton = document.getElementById("attack-button");
  if (!attackButton) return;
  const isValid = selectedAttackZone && selectedDefenseZones.length === 2;
  attackButton.disabled = !isValid;
  if (isValid) {
    attackButton.textContent = "🔥 АТАКОВАТЬ! 🔥";
  } else {
    attackButton.textContent = "Выберите зоны атаки и защиты";
  }
}
function updateDefenseCounter() {
  const counterElement = document.getElementById("defense-count");
  if (counterElement) {
    counterElement.textContent = selectedDefenseZones.length;
  }
}
function setupEventListeners() {
  setupRegistrationListeners();
  setupBattleListeners();
  setupSettingsListeners();
}
function setupRegistrationListeners() {
  const nameInput = document.getElementById("player-name");
  const nameSubmit = document.getElementById("name-submit");
  const avatarGrid = document.getElementById("avatar-grid");
  const selectedAvatar = document.getElementById("selected-avatar");
  const completeRegistration = document.getElementById("complete-registration");
  const backToName = document.getElementById("back-to-name");
  let selectedAvatarEmoji = "🤖";
  AVATAR_OPTIONS.forEach((avatar) => {
    const element = document.createElement("div");
    element.className = "avatar-option";
    element.textContent = avatar;
    element.addEventListener("click", () => {
      document
        .querySelectorAll(".avatar-option")
        .forEach((opt) => opt.classList.remove("selected"));
      element.classList.add("selected");
      selectedAvatarEmoji = avatar;
      selectedAvatar.textContent = avatar;
      soundManager.playSound("buttonClick");
    });
    avatarGrid.appendChild(element);
  });
  nameInput.addEventListener("input", () => {
    const name = nameInput.value.trim();
    const isValid = validatePlayerName(name);
    nameSubmit.disabled = !isValid;
  });
  nameSubmit.addEventListener("click", () => {
    const name = nameInput.value.trim();
    if (validatePlayerName(name)) {
      soundManager.playSound("menuSelect");
      document.getElementById("name-step").classList.remove("active");
      document.getElementById("avatar-step").classList.add("active");
    }
  });
  completeRegistration.addEventListener("click", () => {
    const name = nameInput.value.trim();
    if (validatePlayerName(name)) {
      registerPlayer(name, selectedAvatarEmoji);
      navigateTo("home");
    }
  });
  backToName.addEventListener("click", () => {
    soundManager.playSound("buttonClick");
    document.getElementById("avatar-step").classList.remove("active");
    document.getElementById("name-step").classList.add("active");
  });
}
function setupBattleListeners() {
  const attackZones = document.getElementById("attack-zones");
  const defenseZones = document.getElementById("defense-zones");
  const attackButton = document.getElementById("attack-button");
  const battleContinue = document.getElementById("battle-continue");
  const startBattleButton = document.getElementById("start-battle");
  startBattleButton?.addEventListener("click", (e) => {
    e.preventDefault();
    try {
      startBattle();
    } catch (error) {
      showToast("Ошибка при запуске боя", "error");
    }
  });
  attackZones?.addEventListener("click", (e) => {
    if (e.target.classList.contains("zone-btn")) {
      attackZones
        .querySelectorAll(".zone-btn")
        .forEach((btn) => btn.classList.remove("selected"));
      e.target.classList.add("selected");
      selectedAttackZone = e.target.getAttribute("data-zone");
      soundManager.playSound("buttonClick");
      updateAttackButton();
    }
  });
  defenseZones?.addEventListener("click", (e) => {
    if (e.target.classList.contains("zone-btn")) {
      const zone = e.target.getAttribute("data-zone");
      const isSelected = e.target.classList.contains("selected");
      if (isSelected) {
        e.target.classList.remove("selected");
        selectedDefenseZones = selectedDefenseZones.filter((z) => z !== zone);
      } else if (selectedDefenseZones.length < 2) {
        e.target.classList.add("selected");
        selectedDefenseZones.push(zone);
      }
      soundManager.playSound("buttonClick");
      updateDefenseCounter();
      updateAttackButton();
    }
  });
  attackButton?.addEventListener("click", () => {
    try {
      if (selectedAttackZone && selectedDefenseZones.length === 2) {
        processBattleTurn(selectedAttackZone, selectedDefenseZones);
        clearBattleSelections();
      }
    } catch (error) {
      showToast("Ошибка атаки", "error");
    }
  });
  battleContinue?.addEventListener("click", () => {
    endBattle();
  });
}
function setupSettingsListeners() {
  const newNameInput = document.getElementById("new-name");
  const saveNameBtn = document.getElementById("save-name");
  const resetGameBtn = document.getElementById("reset-game");
  const avatarGridSettings = document.getElementById("avatar-grid-settings");
  const saveAvatarBtn = document.getElementById("save-avatar");
  AVATAR_OPTIONS.forEach((avatar) => {
    const element = document.createElement("div");
    element.className = "avatar-option-small";
    element.textContent = avatar;
    element.addEventListener("click", () => {
      document
        .querySelectorAll(".avatar-option-small")
        .forEach((opt) => opt.classList.remove("selected"));
      element.classList.add("selected");
      selectedNewAvatar = avatar;
      const isNewAvatar =
        gameState.player && avatar !== gameState.player.avatar;
      saveAvatarBtn.disabled = !isNewAvatar;
      soundManager.playSound("buttonClick");
    });
    avatarGridSettings.appendChild(element);
  });
  newNameInput?.addEventListener("input", () => {
    const name = newNameInput.value.trim();
    const isValid = validatePlayerName(name) && name !== gameState.player?.name;
    if (saveNameBtn) saveNameBtn.disabled = !isValid;
  });
  saveNameBtn?.addEventListener("click", () => {
    const newName = newNameInput.value.trim();
    if (validatePlayerName(newName)) {
      gameState.player.name = newName;
      saveGame();
      newNameInput.value = "";
      saveNameBtn.disabled = true;
      document.getElementById("current-name").textContent = newName;
      document.getElementById("home-name").textContent = newName;
      document.getElementById("main-name").textContent = newName;
      if (gameState.battleState && gameState.battleState.isActive) {
        document.getElementById("battle-player-name").textContent = newName;
      }
      showToast("Имя изменено!", "success");
      soundManager.playSound("menuSelect");
    }
  });
  saveAvatarBtn?.addEventListener("click", () => {
    if (selectedNewAvatar) {
      changePlayerAvatar(selectedNewAvatar);
    }
  });
  resetGameBtn?.addEventListener("click", () => {
    if (
      confirm(
        "Вы действительно хотите сбросить всю игру? Это действие нельзя отменить!"
      )
    ) {
      localStorage.removeItem(GAME_CONFIG.SAVE_KEY);
      showToast("Игра сброшена", "info");
      location.reload();
    }
  });
}
function initializeGame() {
  try {
    const hasData = loadGame();
    if (hasData && gameState.isRegistered) {
      navigateTo(gameState.currentPage || "home");
    } else {
      navigateTo("registration");
    }
    setupEventListeners();
    if (hasData && gameState.player) {
      setTimeout(() => {
        showToast(
          `С возвращением, ${gameState.player.name}! Уровень ${gameState.player.level}`,
          "success"
        );
      }, 1000);
    }
  } catch (error) {
    showToast("Ошибка инициализации игры", "error");
  }
}
document.addEventListener("DOMContentLoaded", () => {
  initializeGame();
});
window.addEventListener("error", (event) => {
  showToast("Произошла ошибка в игре", "error");
});
window.addEventListener("unhandledrejection", (event) => {
  showToast("Произошла ошибка в игре", "error");
});