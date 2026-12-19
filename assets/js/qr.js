(function () {
  const cfg = window.LOVE_CONFIG;
  const urlEl = document.getElementById("site-url");
  const box = document.getElementById("qrcode");

  const params = new URLSearchParams(window.location.search);
  let url = params.get("url") || cfg?.siteUrl || window.location.href.replace(/qr\.html.*/, "index.html");

  if (url.endsWith("/")) {
    url = url.replace(/index\.html$/, "");
    if (!url.endsWith("/")) url += "/";
  } else if (!url.includes("index.html") && !url.endsWith("/")) {
    url += "/";
  }

  if (urlEl) urlEl.textContent = url;

  if (!box || typeof QRCode === "undefined") return;

  QRCode.toCanvas(
    url,
    {
      width: 280,
      margin: 2,
      color: { dark: "#c96a8d", light: "#fff7fa" },
    },
    (err, canvas) => {
      if (err) {
        box.textContent = "Не удалось создать QR. Проверьте siteUrl в config.js";
        return;
      }
      box.appendChild(canvas);
    }
  );
})();