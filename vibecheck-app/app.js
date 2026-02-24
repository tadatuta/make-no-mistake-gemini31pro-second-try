// VibeCheck AI Core Logic

const CACHE_API_KEY = 'vibecheck_gemini_key';

// DOM Elements
const sectionSetup = document.getElementById('setup-section');
const sectionQuestion = document.getElementById('question-section');
const sectionLoading = document.getElementById('loading-section');
const sectionResult = document.getElementById('result-section');

const inputApiKey = document.getElementById('api-key-input');
const btnSaveKey = document.getElementById('save-key-btn');
const btnClearKey = document.getElementById('clear-key-btn');

const inputQuestion = document.getElementById('question-input');
const btnAsk = document.getElementById('ask-btn');

const cardsContainer = document.getElementById('cards-container');
const readingText = document.getElementById('reading-text');

const btnShare = document.getElementById('share-btn');
const btnReset = document.getElementById('reset-btn');
const toast = document.getElementById('error-toast');

// State
let apiKey = localStorage.getItem(CACHE_API_KEY);

// Initialization
function init() {
  if (apiKey) {
    showSection(sectionQuestion);
  } else {
    showSection(sectionSetup);
  }
}

// Event Listeners
btnSaveKey.addEventListener('click', () => {
  const val = inputApiKey.value.trim();
  if (val && val.startsWith('AIza')) {
    apiKey = val;
    localStorage.setItem(CACHE_API_KEY, apiKey);
    showSection(sectionQuestion);
  } else {
    showToast('Неверный формат ключа Google Gemini.');
  }
});

btnClearKey.addEventListener('click', () => {
  localStorage.removeItem(CACHE_API_KEY);
  apiKey = null;
  inputApiKey.value = '';
  showSection(sectionSetup);
});

btnAsk.addEventListener('click', () => {
  const question = inputQuestion.value.trim();
  if (!question) {
    showToast('Напиши свой вопрос или боль.');
    return;
  }
  generateReading(question);
});

btnReset.addEventListener('click', () => {
  inputQuestion.value = '';
  cardsContainer.innerHTML = '';
  readingText.innerHTML = '';
  showSection(sectionQuestion);
});

btnShare.addEventListener('click', async () => {
  const captureArea = document.getElementById('capture-area');

  // Add capturing class to hide buttons and show watermark
  captureArea.classList.add('capturing');

  try {
    const canvas = await html2canvas(captureArea, {
      backgroundColor: '#09090b',
      scale: 2 // High resolution
    });

    // Convert to image and download
    const image = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = 'vibecheck-destiny.png';
    link.href = image;
    link.click();
  } catch (err) {
    console.error('Error generating image', err);
    showToast('Ошибка при создании скриншота.');
  } finally {
    // Restore UI
    captureArea.classList.remove('capturing');
  }
});

// AI Logic
async function generateReading(question) {
  showSection(sectionLoading);

  const systemPrompt = `Ты - безжалостный, саркастичный и современный AI-таролог. В твоей колоде нет старых карт вроде "Мага" или "Солнца". Твоя колода состоит из интернет-мемов, болей миллениалов/зумеров, IT-терминов и абсурда. (Примеры карт: "Выгорание", "Токсичный бывший", "Дедлайн", "Перевернутый Авокадо Тост", "Тревожность", "404 Not Found").

  Пользователь задаст тебе вопрос или пожалуется на жизнь. Вытяни для него 3 уникальные карты из твоей выдуманной современной колоды, которые лучше всего отвечают на его запрос или высмеивают ситуацию.
  Затем напиши короткую, жесткую, но смешную прожарку-ответ (до 4-5 предложений), основываясь на этих картах.

  ОТВЕТ ДОЛЖЕН БЫТЬ СТРОГО В JSO N ФОРМАТЕ БЕЗ МАРКДАУНА:
  {
    "cards": [
      { "name": "Название Карты", "emoji": "🤬", "desc": "Короткое описание смысла в контексте запроса." },
      { "name": "Название Карты 2", "emoji": "💀", "desc": "..." },
      { "name": "Название Карты 3", "emoji": "🤡", "desc": "..." }
    ],
    "reading": "Сама прожарка. Обращайся на ты. Бей по эго, но оставляй улыбку."
  }`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          { role: 'user', parts: [{ text: `${systemPrompt}\n\nВОПРОС ПОЛЬЗОВАТЕЛЯ: ${question}` }] }
        ],
        generationConfig: {
          temperature: 0.9,
          responseMimeType: "application/json" // Force JSON output
        }
      })
    });

    if (!response.ok) {
      if(response.status === 400 || response.status === 403) throw new Error("Invalid API Key");
      throw new Error("API Error");
    }

    const data = await response.json();
    const resultText = data.candidates[0].content.parts[0].text;

    // Parse JSON
    const parsedData = JSON.parse(resultText);
    renderResult(parsedData);

  } catch (err) {
    console.error(err);
    showToast('Астральный интернет упал. Проверь API Ключ или попробуй позже.');
    if (err.message === "Invalid API Key") {
        localStorage.removeItem(CACHE_API_KEY);
        apiKey = null;
        showSection(sectionSetup);
    } else {
        showSection(sectionQuestion);
    }
  }
}

// Rendering
function renderResult(data) {
  cardsContainer.innerHTML = '';

  data.cards.forEach(card => {
    const cardDiv = document.createElement('div');
    cardDiv.className = 'tarot-card';
    cardDiv.innerHTML = `
      <div class="card-emoji">${card.emoji}</div>
      <div class="card-name">${card.name}</div>
    `;
    cardsContainer.appendChild(cardDiv);
  });

  readingText.textContent = data.reading;
  showSection(sectionResult);
}

// Utilities
function showSection(sectionElement) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  sectionElement.classList.add('active');
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

// Run
init();
