(function () {
  const cfg = window.LOVE_CONFIG;
  const urlBtn = document.getElementById("site-url");
  const img = document.getElementById("qrcode");
  const qrBtn = document.getElementById("qr-save");
  const copied = document.getElementById("qr-copied");
  let qrDataUrl = "";
  let qrBlobPromise = null;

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

  function laptopClipboard() {
    return window.matchMedia("(pointer: fine)").matches;
  }

  function cleanQrBlob() {
    if (qrBlobPromise) return qrBlobPromise;
    const opaque = laptopClipboard();
    qrBlobPromise = new Promise((resolve, reject) => {
      if (!qrDataUrl) {
        reject(new Error("QR is not ready"));
        return;
      }
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (opaque) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = pixels.data;
        for (let i = 0; i < data.length; i += 4) {
          const dark = data[i] < 40 && data[i + 1] < 40 && data[i + 2] < 40 && data[i + 3] > 200;
          data[i] = dark ? 0 : 255;
          data[i + 1] = dark ? 0 : 255;
          data[i + 2] = dark ? 0 : 255;
          data[i + 3] = dark || opaque ? 255 : 0;
        }
        ctx.putImageData(pixels, 0, 0);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("QR blob failed"));
        }, "image/png");
      };
      image.onerror = () => reject(new Error("QR image failed"));
      image.src = qrDataUrl;
    });
    return qrBlobPromise;
  }

  async function copyQr() {
    if (!qrDataUrl) return;
    const blobPromise = cleanQrBlob();
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blobPromise })]);
      } else {
        throw new Error("clipboard unsupported");
      }
    } catch (err) {
      const blob = await blobPromise;
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = "nash-mir-lyubvi-qr.png";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    }
    showCopied();
  }

  if (urlBtn) {
    urlBtn.addEventListener("click", () => copyText(url));
  }

  if (qrBtn) {
    qrBtn.addEventListener("click", copyQr);
  }

  if (img) {
    img.draggable = false;
    img.addEventListener("copy", (event) => {
      event.preventDefault();
      copyQr();
    });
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
      qrBlobPromise = null;
      img.src = dataUrl;
      cleanQrBlob();
    }
  );
})();
