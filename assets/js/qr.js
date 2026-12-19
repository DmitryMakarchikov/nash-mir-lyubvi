(function () {
  const cfg = window.LOVE_CONFIG;
  const urlBtn = document.getElementById("site-url");
  const img = document.getElementById("qrcode");
  const qrBtn = document.getElementById("qr-save");
  const copied = document.getElementById("qr-copied");
  let qrDataUrl = "";

  const params = new URLSearchParams(window.location.search);
  let url = params.get("url") || cfg?.siteUrl || window.location.href.replace(/qr\.html.*/, "");

  if (!url.endsWith("/")) url += "/";

  if (urlBtn) urlBtn.textContent = url;

  function showCopied() {
    if (!copied) return;
    copied.hidden = false;
    window.clearTimeout(showCopied.timer);
    showCopied.timer = window.setTimeout(() => {
      copied.hidden = true;
    }, 1600);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      const range = document.createRange();
      range.selectNodeContents(urlBtn);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      document.execCommand("copy");
      selection.removeAllRanges();
    }
    showCopied();
  }

  async function copyQr() {
    if (!qrDataUrl) return;
    try {
      const blob = await (await fetch(qrDataUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    } catch (err) {
      const link = document.createElement("a");
      link.href = qrDataUrl;
      link.download = "nash-mir-lyubvi-qr.png";
      link.click();
    }
    showCopied();
  }

  if (urlBtn) {
    urlBtn.addEventListener("click", () => copyText(url));
  }

  if (qrBtn) {
    qrBtn.addEventListener("click", copyQr);
  }

  if (!img || typeof QRCode === "undefined") return;

  QRCode.toDataURL(
    url,
    {
      width: 720,
      margin: 0,
      color: { dark: "#000000", light: "#00000000" },
    },
    (err, dataUrl) => {
      if (err) return;
      qrDataUrl = dataUrl;
      img.src = dataUrl;
    }
  );
})();
