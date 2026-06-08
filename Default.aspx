<%@ Page Language="C#" AutoEventWireup="true" CodeFile="Default.aspx.cs" Inherits="_Default" ResponseEncoding="utf-8" %>

    <!DOCTYPE html>
    <html lang="zh-Hant">

    <head runat="server">
        <meta charset="utf-8" />
        <title>文字同步</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <link rel="icon" href="data:," />
        <link href="Default.css" rel="stylesheet" type="text/css" />
    </head>

    <body>
        <form id="form1" runat="server">
            <main class="page">
                <section class="compose-card">
                    <div class="compose-header">
                        <h1>文字同步</h1>
                        <span class="hint">訊息保留 10 秒，每 1 秒同步一次</span>
                    </div>

                    <textarea id="txtMessage" placeholder="輸入網址、文字、會議資訊..."></textarea>

                    <div class="compose-actions">
                        <button type="button" class="primary-button" onclick="sendMessage()">傳送</button>
                        <button type="button" class="normal-button" onclick="clearInput()">清空輸入</button>
                        <span id="sendResult"></span>
                    </div>
                </section>

                <section class="message-card">
                    <div class="message-toolbar">
                        <h2>同步訊息</h2>
                        <span id="status">初始化中...</span>
                    </div>

                    <div id="messageList" class="message-list">
                        <div class="empty-message">目前沒有 10 秒內的新訊息</div>
                    </div>
                </section>
            </main>
        </form>

        <script src="Default.js" type="text/javascript" charset="utf-8"></script>
    </body>

    </html>