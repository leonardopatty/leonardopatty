(() => {
  const socket = io();

  // UI elements
  const form = document.getElementById('form');
  const input = document.getElementById('input');
  const messages = document.getElementById('messages');
  const typingEl = document.getElementById('typing');
  const onlineCountEl = document.getElementById('onlineCount');
  const nameInput = document.getElementById('nameInput');
  const saveNameBtn = document.getElementById('saveNameBtn');

  // Name persistence
  const savedName = localStorage.getItem('chat_name');
  if (savedName) {
    nameInput.value = savedName;
    socket.emit('register', savedName);
  }

  saveNameBtn.addEventListener('click', () => {
    const name = nameInput.value.trim() || 'Pengguna';
    localStorage.setItem('chat_name', name);
    socket.emit('register', name);
  });

  function appendSystemMessage(text) {
    const li = document.createElement('li');
    li.className = 'system';
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = text;
    li.appendChild(bubble);
    messages.appendChild(li);
    messages.scrollTop = messages.scrollHeight;
  }

  function appendChatMessage({ from, text, time }) {
    const isSelf = from === (localStorage.getItem('chat_name') || '');

    const li = document.createElement('li');
    li.className = isSelf ? 'self' : 'other';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';

    const strong = document.createElement('strong');
    strong.textContent = from;

    const content = document.createElement('div');
    content.textContent = text;

    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = `Pukul ${time}`;

    bubble.appendChild(strong);
    bubble.appendChild(content);
    bubble.appendChild(meta);
    li.appendChild(bubble);
    messages.appendChild(li);

    messages.scrollTop = messages.scrollHeight;
  }

  // Send message
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    socket.emit('chat_message', input.value);
    input.value = '';
    socket.emit('typing', false);
  });

  // Typing indicator
  let typingTimeout = null;
  input.addEventListener('input', () => {
    socket.emit('typing', true);
    if (typingTimeout) clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => socket.emit('typing', false), 1000);
  });

  // Socket events
  socket.on('message', (payload) => {
    appendChatMessage(payload);
  });

  socket.on('system', (payload) => {
    appendSystemMessage(payload.text);
  });

  socket.on('typing', ({ from, isTyping }) => {
    typingEl.textContent = isTyping ? `${from} sedang menulis...` : '';
  });

  socket.on('online_count', (count) => {
    onlineCountEl.textContent = `Orang online: ${count}`;
  });
})();