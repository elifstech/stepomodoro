let timerInterval = null;
let isRunning = false;
let isWorkMode = true;
let timeLeft = 0;
let totalTime = 0;

// LocalStorage anahtarları
const STORAGE_KEYS = {
    workDuration: 'stepomodoro_workDuration',
    breakDuration: 'stepomodoro_breakDuration',
    tasks: 'stepomodoro_tasks',
    timerState: 'stepomodoro_timerState',
    pomodoroCount: 'stepomodoro_pomodoroCount',
    username: 'stepomodoro_username'
};

// SVG Progress Ring
const progressRingCircle = document.querySelector('.progress-ring-circle');
const radius = progressRingCircle.r.baseVal.value;
const circumference = 2 * Math.PI * radius;

progressRingCircle.style.strokeDasharray = circumference;
progressRingCircle.style.strokeDashoffset = circumference;

function setProgress(percent) {
    const offset = circumference - (percent / 100) * circumference;
    progressRingCircle.style.strokeDashoffset = offset;
}

// Sayfa yüklendiğinde
document.addEventListener('DOMContentLoaded', () => {
    loadTheme();
    loadAllData();
    updateStats();
    updateWalkingProgress();
});

// Enter tuşu ile görev ekleme
document.getElementById('taskInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

// Kullanıcı adı değişikliği
document.getElementById('usernameInput').addEventListener('input', (e) => {
    const username = e.target.value.trim();
    if (username) {
        localStorage.setItem(STORAGE_KEYS.username, username);
        updateUserDisplay();
    }
});

// Ayarlar değiştiğinde kaydet
document.getElementById('workDuration').addEventListener('change', () => {
    localStorage.setItem(STORAGE_KEYS.workDuration, document.getElementById('workDuration').value);
    if (!isRunning && isWorkMode) {
        resetTimer();
    }
});

document.getElementById('breakDuration').addEventListener('change', () => {
    localStorage.setItem(STORAGE_KEYS.breakDuration, document.getElementById('breakDuration').value);
    if (!isRunning && !isWorkMode) {
        resetTimer();
    }
});

function loadAllData() {
    // Ayarları yükle
    const savedWorkDuration = localStorage.getItem(STORAGE_KEYS.workDuration) || '25';
    const savedBreakDuration = localStorage.getItem(STORAGE_KEYS.breakDuration) || '5';
    
    document.getElementById('workDuration').value = savedWorkDuration;
    document.getElementById('breakDuration').value = savedBreakDuration;

    // Kullanıcı adını yükle
    const savedUsername = localStorage.getItem(STORAGE_KEYS.username);
    if (savedUsername) {
        document.getElementById('usernameInput').value = savedUsername;
        document.getElementById('usernameInput').style.display = 'none';
        document.getElementById('userGreeting').textContent = `Merhaba, ${savedUsername}!`;
    }
    updateUserDisplay();

    // Görevleri yükle
    loadTasks();

    // Timer durumunu yükle
    const savedTimerState = localStorage.getItem(STORAGE_KEYS.timerState);
    if (savedTimerState) {
        const state = JSON.parse(savedTimerState);
        isWorkMode = state.isWorkMode;
        timeLeft = state.timeLeft;
    } else {
        timeLeft = parseInt(savedWorkDuration) * 60;
    }

    totalTime = isWorkMode ? 
        parseInt(savedWorkDuration) * 60 : 
        parseInt(savedBreakDuration) * 60;

    updateTimerDisplay();
    updateProgress();
}

function updateUserDisplay() {
    const username = localStorage.getItem(STORAGE_KEYS.username) || 'Misafir';
    document.getElementById('displayUsername').textContent = username;
}

function startTimer() {
    if (isRunning) return;
    isRunning = true;
    document.getElementById('startBtn').style.display = 'none';
    document.getElementById('pauseBtn').style.display = 'inline-block';

    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        saveTimerState();
        updateProgress();

        if (timeLeft === 0) {
            clearInterval(timerInterval);
            isRunning = false;
            playSound();
            
            // Pomodoro tamamlandı
            if (isWorkMode) {
                incrementPomodoroCount();
                toggleMode();
                document.getElementById('startBtn').style.display = 'inline-block';
                document.getElementById('pauseBtn').style.display = 'none';
                // 1 saniye sonra otomatik başla
                setTimeout(() => {
                    if (!isRunning) {
                        startTimer();
                    }
                }, 1000);
            } else {
                toggleMode();
                document.getElementById('startBtn').style.display = 'inline-block';
                document.getElementById('pauseBtn').style.display = 'none';
            }
        }
    }, 1000);
}

function pauseTimer() {
    isRunning = false;
    clearInterval(timerInterval);
    document.getElementById('startBtn').style.display = 'inline-block';
    document.getElementById('pauseBtn').style.display = 'none';
    saveTimerState();
}

function resetTimer() {
    pauseTimer();
    isWorkMode = true;
    timeLeft = parseInt(document.getElementById('workDuration').value) * 60;
    totalTime = timeLeft;
    updateTimerDisplay();
    saveTimerState();
    setProgress(0);
}

function toggleMode() {
    isWorkMode = !isWorkMode;
    const duration = isWorkMode ? 
        parseInt(document.getElementById('workDuration').value) : 
        parseInt(document.getElementById('breakDuration').value);
    timeLeft = duration * 60;
    totalTime = timeLeft;
    updateTimerDisplay();
    saveTimerState();
    setProgress(0);
}

function updateTimerDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    document.getElementById('timerDisplay').textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    document.getElementById('timerStatus').textContent = 
        isWorkMode ? 'Çalışma' : 'Mola';
}

function updateProgress() {
    const progressPercent = ((totalTime - timeLeft) / totalTime) * 100;
    setProgress(progressPercent);
}

function saveTimerState() {
    localStorage.setItem(STORAGE_KEYS.timerState, JSON.stringify({
        isWorkMode: isWorkMode,
        timeLeft: timeLeft
    }));
}

function incrementPomodoroCount() {
    let count = parseInt(localStorage.getItem(STORAGE_KEYS.pomodoroCount)) || 0;
    count++;
    localStorage.setItem(STORAGE_KEYS.pomodoroCount, count);
    updateStats();
}

function playSound() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 800;
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
}

function addTask() {
    const input = document.getElementById('taskInput');
    const taskText = input.value.trim();

    if (!taskText) return;

    let tasks = getTasks();
    const task = {
        id: Date.now(),
        text: taskText,
        completed: false
    };

    tasks.push(task);
    localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
    input.value = '';
    loadTasks();
    updateStats();
    updateWalkingProgress();
}

function toggleTask(taskId) {
    let tasks = getTasks();
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
        loadTasks();
        updateStats();
        updateWalkingProgress();
    }
}

function deleteTask(taskId) {
    let tasks = getTasks();
    tasks = tasks.filter(t => t.id !== taskId);
    localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
    loadTasks();
    updateStats();
    updateWalkingProgress();
}

function getTasks() {
    const saved = localStorage.getItem(STORAGE_KEYS.tasks);
    return saved ? JSON.parse(saved) : [];
}

function loadTasks() {
    const tasks = getTasks();
    const taskList = document.getElementById('taskList');

    if (!tasks || tasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📝</div>
                <p>Henüz görev yok</p>
                <span>Yukarıdan yeni bir görev ekleyin</span>
            </div>
        `;
        return;
    }

    taskList.innerHTML = tasks.map(task => `
        <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <div class="task-content">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="toggleTask(${task.id})"></div>
                <span class="task-text">${escapeHtml(task.text)}</span>
                <div class="task-actions">
                    <button class="task-btn task-delete" onclick="deleteTask(${task.id})">Sil</button>
                </div>
            </div>
        </div>
    `).join('');
}

function updateStats() {
    const tasks = getTasks();
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    const pomodoroCount = parseInt(localStorage.getItem(STORAGE_KEYS.pomodoroCount)) || 0;

    document.getElementById('pomodoroCount').textContent = pomodoroCount;
    document.getElementById('totalTasks').textContent = total;
    document.getElementById('completedTasks').textContent = completed;
    document.getElementById('progressBarFill').style.width = percentage + '%';
    document.getElementById('progressText').textContent = percentage + '%';

    // Motivasyon mesajını güncelle
    updateMotivationMessage(percentage, pomodoroCount);
}

function updateWalkingProgress() {
    const tasks = getTasks();
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    
    const walkingDot = document.getElementById('walkingDot');
    const progressLabel = document.getElementById('progressLabel');
    
    // Yürüyen noktanın konumunu güncelle
    const trackWidth = 120; // progress-track genişliği
    const dotPosition = (percentage / 100) * (trackWidth - 12); // 12px dot genişliği
    walkingDot.style.left = `${dotPosition}px`;
    
    progressLabel.textContent = `${completed}/${total} tamamlandı`;
}

function updateMotivationMessage(percentage, pomodoroCount) {
    const motivationText = document.getElementById('motivationText');
    let message = '';

    if (pomodoroCount === 0) {
        message = 'İlk pomodoro seansını başlat ve verimliliğine verimlilik kat!';
    } else if (percentage === 100) {
        message = 'Mükemmel! Tüm görevler tamamlandı. 🎉';
    } else if (percentage >= 75) {
        message = 'Harika gidiyorsun! Son düzlüktesin. 💪';
    } else if (percentage >= 50) {
        message = 'Yarı yoldasın, devam et! 🔥';
    } else if (percentage >= 25) {
        message = 'Güzel başlangıç, hedefine doğru ilerliyorsun! ✨';
    } else {
        message = 'Küçük adımlar büyük başarılar getirir. 🚀';
    }

    motivationText.textContent = message;
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('stepomodoro_theme', isDark ? 'dark' : 'light');
}

function loadTheme() {
    const theme = localStorage.getItem('stepomodoro_theme') || 'light';
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
    }
}