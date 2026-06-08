using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;
using System.Web.Script.Serialization;
using System.Web.UI;

public partial class _Default : Page
{
    private const string CacheKey = "TextSync_MessageList";
    private const int MessageAliveSeconds = 10;

    protected void Page_Load(object sender, EventArgs e)
    {
        Response.ContentEncoding = System.Text.Encoding.UTF8;

        string action = Request.QueryString["action"];

        if (string.Equals(action, "send", StringComparison.OrdinalIgnoreCase))
        {
            SendMessage();
            return;
        }

        if (string.Equals(action, "read", StringComparison.OrdinalIgnoreCase))
        {
            ReadMessages();
            return;
        }
    }

    private void SendMessage()
    {
        string message = Request.Form["message"];

        if (string.IsNullOrWhiteSpace(message))
        {
            Response.Clear();
            Response.StatusCode = 400;
            Response.ContentType = "text/plain; charset=utf-8";
            Response.Write("Message is empty");
            Response.End();
            return;
        }

        DateTime now = DateTime.Now;

        TextSyncMessage item = new TextSyncMessage
        {
            Id = Guid.NewGuid().ToString("N"),
            Message = message,
            CreatedAt = now
        };

        lock (GetLockObject())
        {
            List<TextSyncMessage> list = GetMessageList();
            PruneExpiredMessages(list, now);

            list.Add(item);

            SaveMessageList(list, now);
        }

        WriteJson(new
        {
            success = true,
            id = item.Id,
            time = item.CreatedAt.ToString("yyyy-MM-dd HH:mm:ss")
        });
    }

    private void ReadMessages()
    {
        DateTime now = DateTime.Now;
        List<TextSyncMessage> activeMessages;

        lock (GetLockObject())
        {
            List<TextSyncMessage> list = GetMessageList();
            PruneExpiredMessages(list, now);
            SaveMessageList(list, now);

            activeMessages = list
                .OrderByDescending(x => x.CreatedAt)
                .ToList();
        }

        WriteJson(new
        {
            success = true,
            messages = activeMessages.Select(x => new
            {
                id = x.Id,
                message = x.Message,
                time = x.CreatedAt.ToString("yyyy-MM-dd HH:mm:ss"),
                remainingSeconds = Math.Max(0, Math.Ceiling(MessageAliveSeconds - (now - x.CreatedAt).TotalSeconds))
            }).ToList()
        });
    }

    private List<TextSyncMessage> GetMessageList()
    {
        List<TextSyncMessage> list = HttpRuntime.Cache[CacheKey] as List<TextSyncMessage>;

        if (list == null)
        {
            list = new List<TextSyncMessage>();
        }

        return list;
    }

    private void SaveMessageList(List<TextSyncMessage> list, DateTime now)
    {
        HttpRuntime.Cache.Insert(
            CacheKey,
            list,
            null,
            now.AddSeconds(MessageAliveSeconds + 2),
            System.Web.Caching.Cache.NoSlidingExpiration
        );
    }

    private void PruneExpiredMessages(List<TextSyncMessage> list, DateTime now)
    {
        list.RemoveAll(x => (now - x.CreatedAt).TotalSeconds > MessageAliveSeconds);
    }

    private object GetLockObject()
    {
        const string LockKey = "TextSync_MessageList_Lock";

        object lockObj = HttpRuntime.Cache[LockKey];

        if (lockObj == null)
        {
            lockObj = new object();

            HttpRuntime.Cache.Insert(
                LockKey,
                lockObj,
                null,
                System.Web.Caching.Cache.NoAbsoluteExpiration,
                System.Web.Caching.Cache.NoSlidingExpiration
            );
        }

        return lockObj;
    }

    private void WriteJson(object data)
    {
        Response.Clear();
        Response.ContentEncoding = System.Text.Encoding.UTF8;
        Response.ContentType = "application/json; charset=utf-8";
        Response.Cache.SetCacheability(HttpCacheability.NoCache);
        Response.Cache.SetNoStore();

        JavaScriptSerializer serializer = new JavaScriptSerializer();
        Response.Write(serializer.Serialize(data));

        Response.End();
    }

    [Serializable]
    private class TextSyncMessage
    {
        public string Id { get; set; }
        public string Message { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}