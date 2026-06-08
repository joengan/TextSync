var renderedMessageIds = {};
var syncTimer = null;

function sendMessage() {
    var text = document.getElementById("txtMessage").value;
    var sendResult = document.getElementById("sendResult");

    if (!text || text.trim() === "") {
        sendResult.innerText = "請先輸入文字";
        return;
    }

    var xhr = new XMLHttpRequest();
    xhr.open("POST", "Default.aspx?action=send", true);
    xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded; charset=UTF-8");

    xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) {
            if (xhr.status === 200) {
                sendResult.innerText = "已傳送";
                document.getElementById("txtMessage").value = "";
                loadMessages();
            } else {
                sendResult.innerText = "傳送失敗：" + xhr.status;
            }
        }
    };

    xhr.send("message=" + encodeURIComponent(text));
}

function loadMessages() {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "Default.aspx?action=read&_=" + new Date().getTime(), true);

    xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) {
            return;
        }

        if (xhr.status !== 200) {
            document.getElementById("status").innerText = "同步失敗：" + xhr.status;
            return;
        }

        var data;

        try {
            data = JSON.parse(xhr.responseText);
        } catch (e) {
            console.log("伺服器回傳不是有效 JSON：", xhr.responseText);
            document.getElementById("status").innerText = "同步失敗：伺服器回傳格式錯誤";
            return;
        }

        if (!data || !data.messages) {
            document.getElementById("status").innerText = "同步失敗：資料格式不正確";
            return;
        }

        insertNewMessages(data.messages);

        document.getElementById("status").innerText =
            "最後同步：" + formatClientTime(new Date()) +
            "，10 秒內訊息 " + data.messages.length + " 筆";
    };

    xhr.send();
}

function insertNewMessages(messages) {
    var messageList = document.getElementById("messageList");
    removeEmptyMessage();

    /*
        API 回傳已經是新到舊。
        這裡倒著插，最後畫面仍會維持最新在最上方。
    */
    for (var i = messages.length - 1; i >= 0; i--) {
        var item = messages[i];

        if (renderedMessageIds[item.id]) {
            continue;
        }

        renderedMessageIds[item.id] = true;

        var messageElement = createMessageElement(item);
        messageList.insertBefore(messageElement, messageList.firstChild);
    }

    if (messageList.children.length === 0) {
        showEmptyMessage();
    }
}

function createMessageElement(item) {
    var container = document.createElement("article");
    container.className = "code-block-container";
    container.setAttribute("data-message-id", item.id);

    var header = document.createElement("div");
    header.className = "code-block-header";

    var time = document.createElement("span");
    time.className = "code-block-time";
    time.textContent = item.time;

    var copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "copy-code-btn";
    copyButton.innerText = "複製";
    copyButton.onclick = function () {
        copyText(item.message, copyButton);
    };

    header.appendChild(time);
    header.appendChild(copyButton);

    var pre = document.createElement("pre");
    pre.className = "message-pre";
    pre.setAttribute("tabindex", "0");

    var code = document.createElement("code");

    /*
        這裡刻意用 textContent。
        使用者傳 <script>alert(1)</script> 或任何 HTML，
        都只會被當成純文字顯示，不會執行。
    */
    code.textContent = item.message;

    pre.appendChild(code);

    container.appendChild(header);
    container.appendChild(pre);

    return container;
}

function copyText(text, button) {
    if (!text) {
        return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
            showCopied(button);
        }).catch(function () {
            fallbackCopy(text, button);
        });

        return;
    }

    fallbackCopy(text, button);
}

function fallbackCopy(text, button) {
    var temp = document.createElement("textarea");
    temp.value = text;
    document.body.appendChild(temp);
    temp.select();

    try {
        document.execCommand("copy");
        showCopied(button);
    } catch (e) {
        alert("複製失敗，請手動選取文字");
    }

    document.body.removeChild(temp);
}

function showCopied(button) {
    if (!button) {
        return;
    }

    var originalText = button.innerText;
    button.innerText = "已複製";

    setTimeout(function () {
        button.innerText = originalText;
    }, 1200);
}

function clearInput() {
    document.getElementById("txtMessage").value = "";
    document.getElementById("sendResult").innerText = "";
}

function removeEmptyMessage() {
    var empty = document.querySelector(".empty-message");

    if (empty) {
        empty.parentNode.removeChild(empty);
    }
}

function showEmptyMessage() {
    var messageList = document.getElementById("messageList");

    var empty = document.createElement("div");
    empty.className = "empty-message";
    empty.innerText = "目前沒有 10 秒內的新訊息";

    messageList.appendChild(empty);
}

function formatClientTime(date) {
    var yyyy = date.getFullYear();
    var MM = pad2(date.getMonth() + 1);
    var dd = pad2(date.getDate());
    var HH = pad2(date.getHours());
    var mm = pad2(date.getMinutes());
    var ss = pad2(date.getSeconds());

    return yyyy + "-" + MM + "-" + dd + " " + HH + ":" + mm + ":" + ss;
}

function pad2(value) {
    return value < 10 ? "0" + value : String(value);
}

syncTimer = setInterval(loadMessages, 1000);
loadMessages();