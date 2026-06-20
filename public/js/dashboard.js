// Auth guard - redirect to login if no token
const token = localStorage.getItem('streakup_token');
if (!token) {
  window.location.href = 'index.html';
}

const TAG_CLASSES = {
  Health: 'tag-health',
  Study: 'tag-study',
  Personal: 'tag-personal'
};

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  };
}

function updateClock() {
  const now = new Date();
  let h = now.getHours(), m = now.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  document.getElementById('clock').textContent = h + ':' + String(m).padStart(2, '0') + ' ' + ampm;
}
updateClock();
setInterval(updateClock, 1000);

function logout() {
  localStorage.removeItem('streakup_token');
  localStorage.removeItem('streakup_user_name');
  window.location.href = 'index.html';
}

// ---- Load current user (streak, points, rewards) ----
async function loadUser() {
  try {
    const res = await fetch('/api/auth/me', { headers: authHeaders() });
    if (res.status === 401) { logout(); return; }
    const user = await res.json();

    document.getElementById('streak-val').textContent = user.streak || 0;
    document.getElementById('points-val').textContent = user.totalPoints || 0;

    const initials = (user.name || '?')
      .split(' ')
      .map(p => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    document.getElementById('avatar').textContent = initials;

    renderRewards(user.rewards || []);
    renderWeeklyDots(user.streak || 0);

  } catch (err) {
    console.error('Failed to load user:', err);
  }
}

function renderRewards(rewards) {
  const grid = document.getElementById('rewards-grid');
  if (!rewards.length) {
    grid.innerHTML = '<div class="empty-state">No rewards yet — keep your streak going!</div>';
    return;
  }
  grid.innerHTML = rewards.map(r => `
    <div class="reward-badge">
      <div style="font-size:24px;margin-bottom:6px;"><i class="ti ti-trophy" style="color:#EF9F27;"></i></div>
      <div class="badge-name">${escapeHtml(r.name)}</div>
      <div class="badge-status" style="color:#5DCAA5;">Unlocked!</div>
    </div>
  `).join('');
}

// Simple visual: fills dots up to current streak (capped at 7), rest pending
function renderWeeklyDots(streak) {
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const container = document.getElementById('streak-dots');

  // JS getDay(): 0=Sunday, 1=Monday, ... 6=Saturday
  // Convert to Mon=0 ... Sun=6 so it lines up with our days array
  const jsDay = new Date().getDay();
  const todayIndex = jsDay === 0 ? 6 : jsDay - 1;

  container.innerHTML = days.map((d, i) => {
    let cls;
    if (i === todayIndex) {
      cls = 'dot2-today';
    } else if (i < todayIndex && (todayIndex - i) <= streak) {
      // Past day this week, within current streak range -> done
      cls = 'dot2-done';
    } else {
      cls = 'dot2-pending';
    }
    return `<div class="dot2 ${cls}">${d}</div>`;
  }).join('');
}

// ---- Load today's tasks ----
async function loadTasks() {
  try {
    const res = await fetch('/api/tasks', { headers: authHeaders() });
    if (res.status === 401) { logout(); return; }
    const tasks = await res.json();
    renderTasks(tasks);
  } catch (err) {
    document.getElementById('task-list').innerHTML =
      '<div class="empty-state">Could not load tasks. Is the server running?</div>';
  }
}

function renderTasks(tasks) {
  const list = document.getElementById('task-list');

  if (!tasks.length) {
    list.innerHTML = '<div class="empty-state">No tasks yet — add one to get started!</div>';
    updateProgress(tasks);
    return;
  }

  list.innerHTML = tasks.map(t => `
    <div class="task-item" data-id="${t._id}">
      <div class="task-check ${t.completed ? 'done' : ''}" onclick="toggleTask('${t._id}', ${!t.completed})">
        ${t.completed ? '<i class="ti ti-check"></i>' : ''}
      </div>
      <div class="task-info">
        <div class="task-name ${t.completed ? 'done' : ''}">${escapeHtml(t.name)}</div>
        <div class="task-meta">
          <span class="task-tag ${TAG_CLASSES[t.tag] || 'tag-personal'}">${escapeHtml(t.tag)}</span>
        </div>
      </div>
      <span class="task-pts">+${t.points} pts</span>
      <button class="task-del" onclick="deleteTask('${t._id}')"><i class="ti ti-x"></i></button>
    </div>
  `).join('');

  updateProgress(tasks);
}

function updateProgress(tasks) {
  const total = tasks.length;
  const done = tasks.filter(t => t.completed).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  document.getElementById('progress-bar').style.width = pct + '%';
  document.getElementById('progress-text').textContent = done + ' of ' + total + ' tasks done';
  document.getElementById('progress-pct').textContent = pct + '%';
  document.getElementById('tasks-stat').textContent = done + '/' + total;
}

// ---- Toggle complete ----
async function toggleTask(id, completed) {
  try {
    const res = await fetch('/api/tasks/' + id, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ completed })
    });
    if (res.status === 401) { logout(); return; }
    const data = await res.json();

    // Update stats from the response directly (streak/points/newRewards)
    if (typeof data.streak === 'number') {
      document.getElementById('streak-val').textContent = data.streak;
      renderWeeklyDots(data.streak);
    }
    if (typeof data.totalPoints === 'number') {
      document.getElementById('points-val').textContent = data.totalPoints;
    }
    if (data.newRewards && data.newRewards.length) {
      // Refresh rewards list fully, and give a little feedback
      await loadUser();
      alert('New reward unlocked: ' + data.newRewards.map(r => r.name).join(', ') + '! 🎉');
    }

    await loadTasks();
  } catch (err) {
    console.error('Failed to update task:', err);
  }
}

// ---- Add task ----
function showInput() {
  const row = document.getElementById('add-row');
  row.style.display = row.style.display === 'none' ? 'flex' : 'none';
  if (row.style.display === 'flex') document.getElementById('new-task').focus();
}

async function addTask() {
  const input = document.getElementById('new-task');
  const name = input.value.trim();
  if (!name) return;

  try {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ name, tag: 'Personal', points: 10 })
    });
    if (res.status === 401) { logout(); return; }

    input.value = '';
    document.getElementById('add-row').style.display = 'none';
    await loadTasks();
  } catch (err) {
    console.error('Failed to add task:', err);
  }
}

// ---- Delete task ----
async function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  try {
    await fetch('/api/tasks/' + id, {
      method: 'DELETE',
      headers: authHeaders()
    });
    await loadTasks();
  } catch (err) {
    console.error('Failed to delete task:', err);
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---- Init ----
loadUser();
loadTasks();