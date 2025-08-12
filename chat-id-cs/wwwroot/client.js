(() => {
  // Build hub connection
  const connection = new signalR.HubConnectionBuilder()
    .withUrl('/hub')
    .withAutomaticReconnect()
    .build();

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
  }

  saveNameBtn.addEventListener('click', async () => {
    const name = (nameInput.value || '').trim() || 'Pengguna';
    localStorage.setItem('chat_name', name);
    try {
      await connection.invoke('Register', name);
    } catch (err) {
      console.error(err);
    }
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
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const value = (input.value || '').trim();
    if (!value) return;
    try {
      await connection.invoke('SendMessage', value);
    } catch (err) {
      console.error(err);
    }
    input.value = '';
    try { await connection.invoke('Typing', false); } catch {}
  });

  // Typing indicator
  let typingTimeout = null;
  input.addEventListener('input', async () => {
    try { await connection.invoke('Typing', true); } catch {}
    if (typingTimeout) clearTimeout(typingTimeout);
    typingTimeout = setTimeout(async () => {
      try { await connection.invoke('Typing', false); } catch {}
    }, 1000);
  });

  // Hub events
  connection.on('Message', (payload) => appendChatMessage(payload));
  connection.on('System', (payload) => appendSystemMessage(payload.text));
  connection.on('Typing', ({ from, isTyping }) => {
    typingEl.textContent = isTyping ? `${from} sedang menulis...` : '';
  });
  connection.on('OnlineCount', (count) => {
    onlineCountEl.textContent = `Orang online: ${count}`;
  });

  // Start connection
  async function start() {
    try {
      await connection.start();
      const name = localStorage.getItem('chat_name');
      if (name) {
        await connection.invoke('Register', name);
      }
    } catch (err) {
      console.error('Gagal terhubung, mencoba lagi...', err);
      setTimeout(start, 2000);
    }
  }

  start();
})();