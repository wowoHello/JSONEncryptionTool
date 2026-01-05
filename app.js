// C# Code: Encoding.UTF8.GetBytes("Auth202204060100")
const SECRET_KEY_STRING = "Auth202204060100";
const SECRET_IV_STRING = "Auth202204060100";

let currentFile = null;
let currentContent = null;

const fileInput = document.getElementById("fileInput");
const fileInfo = document.getElementById("fileInfo");
const fileNameSpan = document.getElementById("fileName");
const btnEncrypt = document.getElementById("btnEncrypt");
const btnDecrypt = document.getElementById("btnDecrypt");
const messageArea = document.getElementById("messageArea");
const downloadSection = document.getElementById("downloadSection");
const downloadBtn = document.getElementById("downloadBtn");

// 監聽檔案選擇
fileInput.addEventListener("change", handleFileSelect);

function handleFileSelect(e) {
  const file = e.target.files[0];
  resetUI();

  if (!file) return;

  if (!file.name.toLowerCase().endsWith(".json")) {
    showMessage("錯誤：請選擇 .json 格式的檔案", "error");
    return;
  }

  currentFile = file;
  fileNameSpan.textContent = file.name;

  // 讀取檔案內容
  const reader = new FileReader();
  reader.onload = function (evt) {
    currentContent = evt.target.result;
    // 啟用按鈕
    btnEncrypt.disabled = false;
    btnDecrypt.disabled = false;
    fileInfo.classList.remove("hidden");
  };
  reader.onerror = function () {
    showMessage("讀取檔案失敗", "error");
  };
  // 以文字模式讀取 (C# 是讀 bytes 後轉 UTF8 string，JS readAsText 預設也是 UTF-8)
  reader.readAsText(file);
}

function processFile(action) {
  if (!currentContent) return;

  try {
    // 準備 Key 和 IV (CryptoJS 需要 WordArray 格式)
    const key = CryptoJS.enc.Utf8.parse(SECRET_KEY_STRING);
    const iv = CryptoJS.enc.Utf8.parse(SECRET_IV_STRING);

    let result = "";
    let outputFileName = "";

    if (action === "encrypt") {
      // --- 加密邏輯 ---
      // C# AesEncrypt: 輸入 string -> GetBytes -> Encrypt -> Base64
      // CryptoJS: 輸入 string -> Encrypt -> CipherParams (toString 預設為 Base64)

      const encrypted = CryptoJS.AES.encrypt(currentContent, key, {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      });

      result = encrypted.toString(); // 這是 Base64 字串
      outputFileName = `encrypted_${currentFile.name}`;
    } else {
      // --- 解密邏輯 ---
      // C# AesDecrypt: 輸入 Base64 string -> FromBase64 -> Decrypt -> GetString(UTF8)
      // CryptoJS: 輸入 Base64 string -> Decrypt -> WordArray -> toString(Utf8)

      const decrypted = CryptoJS.AES.decrypt(currentContent, key, {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      });

      // 轉回 UTF-8 字串
      result = decrypted.toString(CryptoJS.enc.Utf8);

      if (!result) {
        throw new Error("解密結果為空，可能是金鑰錯誤或檔案非加密格式。");
      }

      // 嘗試 parse JSON 確保解密出來是正確的 JSON (選用)
      try {
        JSON.parse(result);
      } catch (e) {
        console.warn("解密後的內容可能不是合法的 JSON");
      }

      outputFileName = `decrypted_${currentFile.name}`;
    }

    showDownload(result, outputFileName);
    showMessage(action === "encrypt" ? "加密成功！" : "解密成功！", "success");
  } catch (ex) {
    console.error(ex);
    showMessage(
      `${action === "encrypt" ? "加密" : "解密"}失敗：${ex.message}`,
      "error"
    );
  }
}

function showDownload(content, filename) {
  // 建立 Blob 用於下載
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  downloadBtn.href = url;
  downloadBtn.download = filename;
  downloadSection.classList.remove("hidden");
}

function showMessage(msg, type) {
  messageArea.textContent = msg;
  messageArea.classList.remove(
    "hidden",
    "bg-red-100",
    "text-red-700",
    "bg-emerald-100",
    "text-emerald-700"
  );

  if (type === "error") {
    messageArea.classList.add("bg-red-100", "text-red-700");
  } else {
    messageArea.classList.add("bg-emerald-100", "text-emerald-700");
  }
}

function clearFile() {
  fileInput.value = "";
  currentFile = null;
  currentContent = null;
  resetUI();
}

function resetUI() {
  fileInfo.classList.add("hidden");
  btnEncrypt.disabled = true;
  btnDecrypt.disabled = true;
  messageArea.classList.add("hidden");
  downloadSection.classList.add("hidden");
}

// 拖放效果 (Drag and Drop Visuals)
const dropZone = document.getElementById("dropZone");

["dragenter", "dragover"].forEach((eventName) => {
  dropZone.addEventListener(
    eventName,
    (e) => {
      e.preventDefault();
      dropZone.classList.add("bg-indigo-50", "border-indigo-400");
    },
    false
  );
});

["dragleave", "drop"].forEach((eventName) => {
  dropZone.addEventListener(
    eventName,
    (e) => {
      e.preventDefault();
      dropZone.classList.remove("bg-indigo-50", "border-indigo-400");
    },
    false
  );
});

dropZone.addEventListener("drop", (e) => {
  const dt = e.dataTransfer;
  const files = dt.files;
  fileInput.files = files;
  // 手動觸發 change 事件
  const event = new Event("change");
  fileInput.dispatchEvent(event);
});
