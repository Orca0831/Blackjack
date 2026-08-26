const dealerCardsEl = document.getElementById("dealer-cards");
const dealerTotalEl = document.getElementById("dealer-total");
const playerHandsEl = document.getElementById("player-hands");
const resultMessageEl = document.getElementById("result-message");
const playerScoreEl = document.getElementById("player-score");
const dealerScoreEl = document.getElementById("computer-score");
const pushScoreEl = document.getElementById("draw-score");
const highScoreEl = document.getElementById("high-score");
const highScoreBoxEl = document.querySelector(".high-score-box");
const bankrollEl = document.getElementById("bankroll");
const currentBetEl = document.getElementById("current-bet");
const bettingPanelEl = document.getElementById("betting-panel");
const chipBtns = Array.from(document.querySelectorAll(".chip-btn"));
const clearBetBtn = document.getElementById("clear-bet-btn");
const resetBankrollBtn = document.getElementById("reset-bankroll-btn");
const startBtn = document.getElementById("start-btn");
const hitBtn = document.getElementById("hit-btn");
const standBtn = document.getElementById("stand-btn");
const splitBtn = document.getElementById("split-btn");
const doubleBtn = document.getElementById("double-btn");
const insureBtn = document.getElementById("insure-btn");
const declineInsuranceBtn = document.getElementById("decline-insurance-btn");
const restartBtn = document.getElementById("restart-btn");
const tableEl = document.querySelector(".table");
const gameContainerEl = document.querySelector(".game-container");
const bannerEl = document.getElementById("celebration-banner");
const bannerTextEl = bannerEl.querySelector(".banner-text");

const HIGH_SCORE_KEY = "blackjackHighScore";
const BANKROLL_KEY = "blackjackBankroll";
const STARTING_BANKROLL = 1000;
const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

let deck = [];
let hands = [];
let activeHandIndex = 0;
let dealerHand = [];
let dealerHiddenEl = null;
let currentBet = 0;
let scores = { player: 0, dealer: 0, push: 0 };

let highScore = Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0;
highScoreEl.textContent = highScore;

let bankroll = loadBankroll();

function loadBankroll() {
  const stored = Number(localStorage.getItem(BANKROLL_KEY));
  return Number.isFinite(stored) && stored > 0 ? stored : STARTING_BANKROLL;
}

function saveBankroll() {
  localStorage.setItem(BANKROLL_KEY, String(bankroll));
}

function buildDeck() {
  deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
}

function drawCard() {
  return deck.pop();
}

function cardValue(rank) {
  if (rank === "A") return 11;
  if (rank === "J" || rank === "Q" || rank === "K") return 10;
  return Number(rank);
}

function calcTotal(cards) {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    total += cardValue(card.rank);
    if (card.rank === "A") aces++;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

function isRedSuit(suit) {
  return suit === "♥" || suit === "♦";
}

function createCardElement(card, faceDown) {
  const cardEl = document.createElement("div");
  cardEl.className = "card" + (faceDown ? " face-down" : "");

  const inner = document.createElement("div");
  inner.className = "card-inner";

  const front = document.createElement("div");
  front.className = "card-front " + (isRedSuit(card.suit) ? "red" : "black");
  front.innerHTML = `
    <div class="corner top"><span>${card.rank}</span><span>${card.suit}</span></div>
    <div class="center-suit">${card.suit}</div>
    <div class="corner bottom"><span>${card.rank}</span><span>${card.suit}</span></div>
  `;

  const back = document.createElement("div");
  back.className = "card-back";

  inner.appendChild(front);
  inner.appendChild(back);
  cardEl.appendChild(inner);
  return cardEl;
}

function renderCard(container, card, faceDown, index) {
  const el = createCardElement(card, faceDown);
  el.style.animationDelay = `${index * 120}ms`;
  container.appendChild(el);
  return el;
}

function pulseTotal(el) {
  el.classList.remove("pulse");
  void el.offsetWidth; // restart animation
  el.classList.add("pulse");
}

function updateDealerTotal(hidden) {
  const newDealerTotal = hidden ? "?" : String(calcTotal(dealerHand));
  if (dealerTotalEl.textContent !== newDealerTotal) {
    dealerTotalEl.textContent = newDealerTotal;
    if (newDealerTotal !== "?") pulseTotal(dealerTotalEl);
  }
}

function updateHandTotal(hand) {
  const newTotal = String(calcTotal(hand.cards));
  if (hand.totalEl.textContent !== newTotal) {
    hand.totalEl.textContent = newTotal;
    pulseTotal(hand.totalEl);
  }
}

function dealCardToHand(hand, card) {
  hand.cards.push(card);
  renderCard(hand.cardsEl, card, false, hand.cards.length - 1);
}

function triggerShake() {
  tableEl.classList.remove("shake");
  void tableEl.offsetWidth; // restart animation
  tableEl.classList.add("shake");
  setTimeout(() => tableEl.classList.remove("shake"), 400);
}

function flashResult(outcome) {
  const cls = outcome === "player" ? "flash-win" : outcome === "dealer" ? "flash-lose" : "flash-push";
  gameContainerEl.classList.remove("flash-win", "flash-lose", "flash-push");
  void gameContainerEl.offsetWidth; // restart animation
  gameContainerEl.classList.add(cls);
  setTimeout(() => gameContainerEl.classList.remove(cls), 650);
}

function spawnSparks(count, who) {
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    spark.className = "spark fly" + (who === "dealer" ? " dealer" : "");
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 140;
    spark.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
    spark.style.setProperty("--ty", `${Math.sin(angle) * dist}px`);
    spark.style.animationDelay = `${Math.random() * 0.15}s`;
    bannerEl.appendChild(spark);
    setTimeout(() => spark.remove(), 1300);
  }
}

function celebrateBlackjack(who) {
  bannerTextEl.textContent = who === "dealer" ? "🂡 딜러 블랙잭! 🂡" : "🂡 BLACKJACK! 🂡";
  bannerTextEl.classList.toggle("dealer", who === "dealer");
  bannerEl.classList.remove("show");
  void bannerEl.offsetWidth; // restart animation
  bannerEl.classList.add("show");
  spawnSparks(16, who);
  setTimeout(() => bannerEl.classList.remove("show"), 1600);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function updateMoneyDisplay() {
  bankrollEl.textContent = bankroll;
  currentBetEl.textContent = currentBet;
  chipBtns.forEach((btn) => {
    const val = Number(btn.dataset.chip);
    btn.disabled = val > bankroll - currentBet;
  });
  startBtn.disabled = currentBet <= 0 || currentBet > bankroll;
  resetBankrollBtn.hidden = bankroll > 0;
}

chipBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const val = Number(btn.dataset.chip);
    if (val <= bankroll - currentBet) {
      currentBet += val;
      updateMoneyDisplay();
    }
  });
});

clearBetBtn.addEventListener("click", () => {
  currentBet = 0;
  updateMoneyDisplay();
});

resetBankrollBtn.addEventListener("click", () => {
  bankroll = STARTING_BANKROLL;
  saveBankroll();
  updateMoneyDisplay();
});

function createHandBlock(label) {
  const block = document.createElement("div");
  block.className = "hand-block player-hand";

  const header = document.createElement("div");
  header.className = "hand-header";

  const h2 = document.createElement("h2");
  h2.textContent = label;

  const total = document.createElement("span");
  total.className = "hand-total";
  total.textContent = "0";

  const betTag = document.createElement("span");
  betTag.className = "bet-tag";

  header.appendChild(h2);
  header.appendChild(total);
  header.appendChild(betTag);

  const cardsEl = document.createElement("div");
  cardsEl.className = "card-row";

  block.appendChild(header);
  block.appendChild(cardsEl);
  playerHandsEl.appendChild(block);

  return { block, labelEl: h2, totalEl: total, betTagEl: betTag, cardsEl };
}

function createHand(bet, label) {
  const dom = createHandBlock(label);
  dom.betTagEl.textContent = `베팅 ${bet}`;
  return { cards: [], bet, status: "playing", ...dom };
}

function setActiveHand(index) {
  hands.forEach((h, i) => {
    h.block.classList.toggle("active-hand", i === index && hands.length > 1);
  });
}

function canSplit(hand) {
  return hands.length < 2 && hand.cards.length === 2 && hand.cards[0].rank === hand.cards[1].rank && bankroll >= hand.bet;
}

function canDouble(hand) {
  return hand.cards.length === 2 && bankroll >= hand.bet;
}

function activeHand() {
  return hands[activeHandIndex];
}

function hideAllActionButtons() {
  hitBtn.hidden = true;
  standBtn.hidden = true;
  splitBtn.hidden = true;
  doubleBtn.hidden = true;
  insureBtn.hidden = true;
  declineInsuranceBtn.hidden = true;
}

function updateActionButtons(hand) {
  hitBtn.hidden = false;
  standBtn.hidden = false;
  hitBtn.disabled = false;
  standBtn.disabled = false;

  const splitEligible = canSplit(hand);
  splitBtn.hidden = !splitEligible;
  splitBtn.disabled = !splitEligible;

  const doubleEligible = canDouble(hand);
  doubleBtn.hidden = !doubleEligible;
  doubleBtn.disabled = !doubleEligible;

  const options = ["히트", "스탠드"];
  if (splitEligible) options.push("스플릿");
  if (doubleEligible) options.push("더블다운");

  const prefix = hands.length > 1 ? `${hand.labelEl.textContent}: ` : "";
  resultMessageEl.textContent = `${prefix}${options.join(", ")} 중에서 선택하세요.`;
}

async function revealDealerHiddenCard() {
  if (dealerHiddenEl) {
    const cardEl = dealerHiddenEl;
    dealerHiddenEl = null;
    cardEl.classList.add("suspense");
    await sleep(600);
    cardEl.classList.remove("suspense");
    cardEl.classList.remove("face-down");
    cardEl.classList.add("reveal-flash");
    await sleep(500);
    cardEl.classList.remove("reveal-flash");
  }
  updateDealerTotal(false);
}

function offerInsurance(hand0) {
  return new Promise((resolve) => {
    const insuranceAmount = Math.floor(hand0.bet / 2);
    const canAfford = insuranceAmount > 0 && bankroll >= insuranceAmount;

    resultMessageEl.textContent = "딜러 카드가 에이스입니다! 인슈어런스를 하시겠습니까?";
    resultMessageEl.className = "result-message";

    insureBtn.textContent = `🛡️ 인슈어런스 (${insuranceAmount})`;
    insureBtn.hidden = !canAfford;
    insureBtn.disabled = !canAfford;
    declineInsuranceBtn.hidden = false;
    declineInsuranceBtn.disabled = false;

    function cleanup() {
      insureBtn.hidden = true;
      declineInsuranceBtn.hidden = true;
      insureBtn.removeEventListener("click", onAccept);
      declineInsuranceBtn.removeEventListener("click", onDecline);
    }

    function onAccept() {
      cleanup();
      bankroll -= insuranceAmount;
      saveBankroll();
      updateMoneyDisplay();
      resolve(insuranceAmount);
    }

    function onDecline() {
      cleanup();
      resolve(0);
    }

    insureBtn.addEventListener("click", onAccept);
    declineInsuranceBtn.addEventListener("click", onDecline);
  });
}

async function checkDealerBlackjackAfterInsurance(hand0, insuranceAmount) {
  tableEl.classList.add("dealer-turn");
  const cardEl = dealerHiddenEl;
  await revealDealerHiddenCard();

  const dealerHasBlackjack = calcTotal(dealerHand) === 21;

  if (dealerHasBlackjack) {
    tableEl.classList.remove("dealer-turn");
    celebrateBlackjack("dealer");

    let message = "";
    if (insuranceAmount > 0) {
      bankroll += insuranceAmount * 3;
      message += `인슈어런스 적중! (+${insuranceAmount * 2}) `;
    } else {
      message += "딜러 블랙잭! ";
    }

    let outcome;
    if (calcTotal(hand0.cards) === 21) {
      outcome = "push";
      message += `플레이어도 블랙잭, 푸시 (21:21)`;
      bankroll += hand0.bet;
    } else {
      outcome = "dealer";
      message += `플레이어 패배 (${calcTotal(hand0.cards)}:21)`;
    }

    saveBankroll();
    finishRound([{ outcome }], message);
    return true;
  }

  await sleep(300);
  cardEl.classList.add("face-down");
  dealerHiddenEl = cardEl;
  updateDealerTotal(true);
  tableEl.classList.remove("dealer-turn");

  if (insuranceAmount > 0) {
    resultMessageEl.textContent = "인슈어런스 실패... 게임을 계속합니다.";
  }

  return false;
}

async function startRound() {
  if (currentBet <= 0 || currentBet > bankroll) return;

  buildDeck();
  bankroll -= currentBet;
  saveBankroll();

  dealerHand = [];
  dealerHiddenEl = null;
  dealerCardsEl.innerHTML = "";
  playerHandsEl.innerHTML = "";

  hands = [createHand(currentBet, "플레이어")];
  activeHandIndex = 0;

  bettingPanelEl.hidden = true;
  startBtn.hidden = true;
  restartBtn.hidden = true;
  hideAllActionButtons();

  resultMessageEl.textContent = "카드를 나누는 중...";
  resultMessageEl.className = "result-message";
  updateMoneyDisplay();

  const hand0 = hands[0];

  dealCardToHand(hand0, drawCard());
  const d1 = drawCard();
  dealerHand.push(d1);
  renderCard(dealerCardsEl, d1, false, 0);

  dealCardToHand(hand0, drawCard());
  const d2 = drawCard();
  dealerHand.push(d2);
  dealerHiddenEl = renderCard(dealerCardsEl, d2, true, 1);

  updateHandTotal(hand0);
  updateDealerTotal(true);

  await sleep(500);

  if (d1.rank === "A") {
    const insuranceAmount = await offerInsurance(hand0);
    const roundEnded = await checkDealerBlackjackAfterInsurance(hand0, insuranceAmount);
    if (roundEnded) return;
    await sleep(400);
  }

  if (calcTotal(hand0.cards) === 21) {
    hand0.status = "blackjack";
    resultMessageEl.textContent = "블랙잭! 딜러의 패를 확인합니다...";
    celebrateBlackjack("player");
    await resolveNaturalBlackjack(hand0);
    return;
  }

  updateActionButtons(hand0);
}

async function resolveNaturalBlackjack(hand0) {
  hideAllActionButtons();
  tableEl.classList.add("dealer-turn");
  await revealDealerHiddenCard();
  tableEl.classList.remove("dealer-turn");

  const dealerTotal = calcTotal(dealerHand);
  let outcome;
  let message;

  if (dealerTotal === 21) {
    celebrateBlackjack("dealer");
    outcome = "push";
    message = "둘 다 블랙잭! 푸시 (21 : 21)";
    bankroll += hand0.bet;
  } else {
    outcome = "player";
    message = `블랙잭! 플레이어 승리 (21 : ${dealerTotal})`;
    bankroll += Math.floor(hand0.bet * 2.5);
  }

  saveBankroll();
  finishRound([{ outcome }], message);
}

async function hit() {
  hitBtn.disabled = true;
  standBtn.disabled = true;
  splitBtn.disabled = true;
  doubleBtn.disabled = true;

  const hand = activeHand();
  dealCardToHand(hand, drawCard());
  await sleep(400);

  const total = calcTotal(hand.cards);
  updateHandTotal(hand);

  if (total > 21) {
    hand.status = "bust";
    triggerShake();
    await advanceOrResolve();
    return;
  }

  if (total === 21) {
    hand.status = "stand";
    celebrateBlackjack("player");
    await advanceOrResolve();
    return;
  }

  updateActionButtons(hand);
}

async function stand() {
  hitBtn.disabled = true;
  standBtn.disabled = true;
  splitBtn.disabled = true;
  doubleBtn.disabled = true;
  activeHand().status = "stand";
  await advanceOrResolve();
}

async function doubleDown() {
  hitBtn.disabled = true;
  standBtn.disabled = true;
  splitBtn.disabled = true;
  doubleBtn.disabled = true;
  splitBtn.hidden = true;
  doubleBtn.hidden = true;

  const hand = activeHand();

  bankroll -= hand.bet;
  hand.bet *= 2;
  hand.betTagEl.textContent = `베팅 ${hand.bet}`;
  saveBankroll();
  updateMoneyDisplay();

  dealCardToHand(hand, drawCard());
  await sleep(400);

  const total = calcTotal(hand.cards);
  updateHandTotal(hand);

  if (total > 21) {
    hand.status = "bust";
    triggerShake();
  } else {
    hand.status = "stand";
    if (total === 21) celebrateBlackjack("player");
  }

  await advanceOrResolve();
}

async function split() {
  hideAllActionButtons();

  const hand = activeHand();

  bankroll -= currentBet;
  saveBankroll();
  updateMoneyDisplay();

  const movedCard = hand.cards.pop();
  hand.cardsEl.lastElementChild.remove();
  updateHandTotal(hand);
  hand.labelEl.textContent = "플레이어 1";

  const newHand = createHand(currentBet, "플레이어 2");
  newHand.cards.push(movedCard);
  renderCard(newHand.cardsEl, movedCard, false, 0);
  updateHandTotal(newHand);

  hands.push(newHand);
  setActiveHand(0);

  resultMessageEl.textContent = "핸드 1을 진행합니다...";

  dealCardToHand(hand, drawCard());
  await sleep(400);
  updateHandTotal(hand);

  if (calcTotal(hand.cards) === 21) {
    hand.status = "stand";
    celebrateBlackjack("player");
    await advanceOrResolve();
    return;
  }

  updateActionButtons(hand);
}

async function advanceOrResolve() {
  if (activeHandIndex + 1 < hands.length) {
    activeHandIndex++;
    setActiveHand(activeHandIndex);

    const hand = activeHand();
    hideAllActionButtons();
    resultMessageEl.textContent = `${hand.labelEl.textContent}을 진행합니다...`;

    dealCardToHand(hand, drawCard());
    await sleep(400);
    updateHandTotal(hand);

    if (calcTotal(hand.cards) === 21) {
      hand.status = "stand";
      celebrateBlackjack("player");
      await advanceOrResolve();
      return;
    }

    updateActionButtons(hand);
    return;
  }

  await dealerPlayAndResolve();
}

async function dealerPlayAndResolve() {
  hideAllActionButtons();
  setActiveHand(-1);
  resultMessageEl.textContent = "딜러가 카드를 확인하는 중...";
  tableEl.classList.add("dealer-turn");

  await revealDealerHiddenCard();

  if (calcTotal(dealerHand) === 21) {
    celebrateBlackjack("dealer");
  }

  const anyLive = hands.some((h) => h.status !== "bust");

  if (anyLive) {
    if (calcTotal(dealerHand) < 17) {
      resultMessageEl.textContent = "딜러가 카드를 받는 중...";
    }

    while (calcTotal(dealerHand) < 17) {
      await sleep(600);
      const card = drawCard();
      dealerHand.push(card);
      renderCard(dealerCardsEl, card, false, dealerHand.length - 1);
      updateDealerTotal(false);
      if (calcTotal(dealerHand) === 21) {
        celebrateBlackjack("dealer");
      }
    }
  }

  await sleep(400);
  tableEl.classList.remove("dealer-turn");

  const dealerTotal = calcTotal(dealerHand);
  const dealerBusted = dealerTotal > 21;
  if (dealerBusted && anyLive) triggerShake();

  const results = hands.map((hand) => {
    const playerTotal = calcTotal(hand.cards);
    let outcome;

    if (hand.status === "bust") {
      outcome = "dealer";
    } else if (dealerBusted || playerTotal > dealerTotal) {
      outcome = "player";
      bankroll += hand.bet * 2;
    } else if (playerTotal < dealerTotal) {
      outcome = "dealer";
    } else {
      outcome = "push";
      bankroll += hand.bet;
    }

    return { outcome, playerTotal };
  });

  saveBankroll();

  const message = results
    .map((r, i) => {
      const tag = hands.length > 1 ? `핸드${i + 1} ` : "";
      const label = r.outcome === "player" ? "승리" : r.outcome === "dealer" ? "패배" : "푸시";
      return `${tag}${label} (${r.playerTotal}:${dealerTotal})`;
    })
    .join(" / ");

  finishRound(results, message);
}

function finishRound(results, message) {
  results.forEach(({ outcome }) => {
    if (outcome === "player") scores.player++;
    else if (outcome === "dealer") scores.dealer++;
    else scores.push++;
  });

  const wins = results.filter((r) => r.outcome === "player").length;
  const losses = results.filter((r) => r.outcome === "dealer").length;

  let resultClass;
  let netOutcome;
  if (wins > losses) {
    resultClass = "win";
    netOutcome = "player";
  } else if (losses > wins) {
    resultClass = "lose";
    netOutcome = "dealer";
  } else {
    resultClass = "draw";
    netOutcome = "push";
  }

  updateScoreboard();
  updateMoneyDisplay();
  checkHighScore(message, resultClass);
  flashResult(netOutcome);

  hideAllActionButtons();
  restartBtn.hidden = false;
}

function checkHighScore(message, resultClass) {
  if (scores.player > highScore) {
    highScore = scores.player;
    localStorage.setItem(HIGH_SCORE_KEY, highScore);
    highScoreEl.textContent = highScore;
    highScoreBoxEl.classList.remove("new-high");
    void highScoreBoxEl.offsetWidth; // restart animation
    highScoreBoxEl.classList.add("new-high");
    message += " 🏆 최고 점수 갱신!";
  }

  resultMessageEl.textContent = message;
  resultMessageEl.className = `result-message ${resultClass}`;
}

function updateScoreboard() {
  playerScoreEl.textContent = scores.player;
  dealerScoreEl.textContent = scores.dealer;
  pushScoreEl.textContent = scores.push;
}

function resetRound() {
  hands = [];
  activeHandIndex = 0;
  dealerHand = [];
  dealerHiddenEl = null;
  playerHandsEl.innerHTML = "";
  dealerCardsEl.innerHTML = "";
  dealerTotalEl.textContent = "?";
  currentBet = 0;

  resultMessageEl.textContent = "칩을 선택해서 베팅하세요!";
  resultMessageEl.className = "result-message";

  bettingPanelEl.hidden = false;
  startBtn.hidden = false;
  hideAllActionButtons();
  restartBtn.hidden = true;

  tableEl.classList.remove("dealer-turn", "shake");
  gameContainerEl.classList.remove("flash-win", "flash-lose", "flash-push");
  bannerEl.classList.remove("show");

  updateMoneyDisplay();
}

startBtn.addEventListener("click", startRound);
hitBtn.addEventListener("click", hit);
standBtn.addEventListener("click", stand);
splitBtn.addEventListener("click", split);
doubleBtn.addEventListener("click", doubleDown);
restartBtn.addEventListener("click", resetRound);

updateMoneyDisplay();
