using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;

namespace chat_id_cs.Hubs
{
    public class ChatHub : Hub
    {
        private static readonly ConcurrentDictionary<string, string> ConnectionIdToName = new();

        private static string GetTimestamp() => DateTime.Now.ToString("HH:mm");

        public override async Task OnConnectedAsync()
        {
            await Clients.All.SendAsync("OnlineCount", ConnectionIdToName.Count);
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            if (ConnectionIdToName.TryRemove(Context.ConnectionId, out var name))
            {
                await Clients.Others.SendAsync("System", new
                {
                    type = "leave",
                    text = $"{name} keluar dari obrolan",
                    time = GetTimestamp(),
                });
            }

            await Clients.All.SendAsync("OnlineCount", ConnectionIdToName.Count);
            await base.OnDisconnectedAsync(exception);
        }

        public Task Register(string? name)
        {
            var safeName = string.IsNullOrWhiteSpace(name) ? "Pengguna" : name.Trim();
            if (safeName.Length > 50) safeName = safeName[..50];

            ConnectionIdToName[Context.ConnectionId] = safeName;

            return Task.WhenAll(
                Clients.Caller.SendAsync("System", new { type = "info", text = $"Selamat datang, {safeName}!", time = GetTimestamp() }),
                Clients.Others.SendAsync("System", new { type = "join", text = $"{safeName} bergabung ke obrolan", time = GetTimestamp() }),
                Clients.All.SendAsync("OnlineCount", ConnectionIdToName.Count)
            );
        }

        public async Task SendMessage(string? text)
        {
            if (string.IsNullOrWhiteSpace(text)) return;
            var content = text.Length > 2000 ? text[..2000] : text;
            var name = ConnectionIdToName.TryGetValue(Context.ConnectionId, out var n) ? n : "Anonim";

            await Clients.All.SendAsync("Message", new
            {
                from = name,
                text = content,
                time = GetTimestamp(),
            });
        }

        public async Task Typing(bool isTyping)
        {
            var name = ConnectionIdToName.TryGetValue(Context.ConnectionId, out var n) ? n : "Seseorang";
            await Clients.Others.SendAsync("Typing", new { from = name, isTyping });
        }
    }
}