(function () {
  const cfg = window.LOVE_CONFIG;
  const urlBtn = document.getElementById("site-url");
  const img = document.getElementById("qrcode");
  const save = document.getElementById("qr-save");
  const copied = document.getElementById("qr-copied");

  const params = new URLSearchParams(window.location.search);
  let url = params.get("url") || cfg?.siteUrl || window.location.href.replace(/qr\.html.*/, "");

  if (!url.endsWith("/")) url += "/";

  if (urlBtn) urlBtn.textContent = url;

  if (urlBtn) {
    urlBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(url);
      } catch (err) {
        const range = document.createRange();
        range.selectNodeContents(urlBtn);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        document.execCommand("copy");
        selection.removeAllRanges();
      }
      if (copied) {
        copied.hidden = false;
        window.clearTimeout(urlBtn._copiedTimer);
        urlBtn._copiedTimer = window.setTimeout(() => {
          copied.hidden = true;
        }, 1600);
      }
    });
  }

  if (!img || typeof QRCode === "undefined") return;

  QRCode.toDataURL(
    url,
    {
      width: 720,
      margin: 0,
      color: { dark: "#c96a8d", light: "#00000000" },
    },
    (err, dataUrl) => {
      if (err) return;
      img.src = dataUrl;
      if (save) save.href = dataUrl;
    }
  );
})();
