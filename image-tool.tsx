import { useState, useRef, useCallback } from "react";

const FONTS = [
  { label: "思源宋体", value: "'Noto Serif SC', serif" },
  { label: "思源黑体", value: "'Noto Sans SC', sans-serif" },
  { label: "霞鹜文楷", value: "'LXGW WenKai', cursive" },
];

const THEMES = [
  { label: "暖纸", bg: "#faf6f0", fg: "#3a3226", accent: "#c8a87c" },
  { label: "薄墨", bg: "#1e1e22", fg: "#e8e4de", accent: "#8b7e6a" },
  { label: "青白", bg: "#f0f4f3", fg: "#2c3e3a", accent: "#6b9e8a" },
  { label: "藕粉", bg: "#fdf2f0", fg: "#4a2c2a", accent: "#d4918a" },
];

export default function ImageTool() {
  const [tab, setTab] = useState("stitch");

  return (
    <div style={{ minHeight: "100vh", background: "#faf6f0", fontFamily: "'Noto Sans SC', 'PingFang SC', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;700&family=Noto+Serif+SC:wght@400;600;700&family=LXGW+WenKai:wght@300;400;700&display=swap" rel="stylesheet" />

      <header style={{ padding: "20px 24px 0", textAlign: "center" }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "#3a3226", margin: 0, letterSpacing: 1 }}>
          长图工具
        </h1>
        <div style={{ display: "flex", gap: 0, justifyContent: "center", marginTop: 16 }}>
          {[
            { key: "stitch", label: "拼接图片" },
            { key: "text", label: "文字转图" },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              style={{
                padding: "10px 28px",
                border: "none",
                borderBottom: tab === t.key ? "2.5px solid #c8a87c" : "2.5px solid transparent",
                background: "none",
                color: tab === t.key ? "#3a3226" : "#a09080",
                fontWeight: tab === t.key ? 600 : 400,
                fontSize: 15,
                cursor: "pointer",
                transition: "all .2s",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main style={{ padding: "16px 16px 40px", maxWidth: 600, margin: "0 auto" }}>
        {tab === "stitch" ? <StitchTab /> : <TextTab />}
      </main>
    </div>
  );
}

/* ─── 拼接图片 ─── */
function StitchTab() {
  const [images, setImages] = useState([]);
  const [direction, setDirection] = useState("vertical");
  const [gap, setGap] = useState(0);
  const [result, setResult] = useState(null);
  const [processing, setProcessing] = useState(false);
  const fileRef = useRef();

  const addImages = (files) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    list.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          setImages((prev) => [...prev, { src: e.target.result, w: img.width, h: img.height, img }]);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const remove = (i) => setImages((prev) => prev.filter((_, idx) => idx !== i));

  const moveUp = (i) => {
    if (i === 0) return;
    setImages((prev) => {
      const a = [...prev];
      [a[i - 1], a[i]] = [a[i], a[i - 1]];
      return a;
    });
  };

  const stitch = useCallback(() => {
    if (images.length < 2) return;
    setProcessing(true);
    setResult(null);

    setTimeout(() => {
      const g = parseInt(gap) || 0;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (direction === "vertical") {
        const maxW = Math.max(...images.map((im) => im.w));
        const totalH = images.reduce((s, im) => s + Math.round((im.h / im.w) * maxW), 0) + g * (images.length - 1);
        canvas.width = maxW;
        canvas.height = totalH;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, maxW, totalH);
        let y = 0;
        images.forEach((im) => {
          const h = Math.round((im.h / im.w) * maxW);
          ctx.drawImage(im.img, 0, y, maxW, h);
          y += h + g;
        });
      } else {
        const maxH = Math.max(...images.map((im) => im.h));
        const totalW = images.reduce((s, im) => s + Math.round((im.w / im.h) * maxH), 0) + g * (images.length - 1);
        canvas.width = totalW;
        canvas.height = maxH;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, totalW, maxH);
        let x = 0;
        images.forEach((im) => {
          const w = Math.round((im.w / im.h) * maxH);
          ctx.drawImage(im.img, x, 0, w, maxH);
          x += w + g;
        });
      }

      setResult(canvas.toDataURL("image/png"));
      setProcessing(false);
    }, 50);
  }, [images, direction, gap]);

  const download = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result;
    a.download = `拼接长图_${Date.now()}.png`;
    a.click();
  };

  return (
    <div>
      {/* upload area */}
      <div
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onDrop={(e) => { e.preventDefault(); addImages(e.dataTransfer.files); }}
        style={{
          border: "2px dashed #d4c4aa",
          borderRadius: 14,
          padding: "32px 16px",
          textAlign: "center",
          cursor: "pointer",
          background: "#fefcf8",
          transition: "border-color .2s",
          marginBottom: 16,
        }}
      >
        <div style={{ fontSize: 28, marginBottom: 6 }}>＋</div>
        <div style={{ color: "#8a7a66", fontSize: 14 }}>点击或拖拽添加图片（可多选）</div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addImages(e.target.files); e.target.value = ""; }} />
      </div>

      {/* thumbs */}
      {images.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          {images.map((im, i) => (
            <div key={i} style={{ position: "relative", width: 72, height: 72, borderRadius: 10, overflow: "hidden", border: "1px solid #e0d6c8" }}>
              <img src={im.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <div style={{ position: "absolute", top: 0, left: 0, right: 0, display: "flex", justifyContent: "space-between" }}>
                <button onClick={() => moveUp(i)} style={{ ...tinyBtn, opacity: i === 0 ? .3 : 1 }}>↑</button>
                <button onClick={() => remove(i)} style={{ ...tinyBtn, background: "#e55" }}>×</button>
              </div>
              <div style={{ position: "absolute", bottom: 2, left: 0, right: 0, textAlign: "center", fontSize: 10, color: "#fff", textShadow: "0 1px 3px #000" }}>
                {i + 1}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* options */}
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 16, flexWrap: "wrap" }}>
        <label style={labelStyle}>方向</label>
        <select value={direction} onChange={(e) => setDirection(e.target.value)} style={selectStyle}>
          <option value="vertical">上下拼接</option>
          <option value="horizontal">左右拼接</option>
        </select>
        <label style={labelStyle}>间距</label>
        <input type="number" value={gap} min={0} max={100} onChange={(e) => setGap(e.target.value)} style={{ ...selectStyle, width: 64 }} />
        <span style={{ fontSize: 12, color: "#aaa" }}>px</span>
      </div>

      <button
        onClick={stitch}
        disabled={images.length < 2 || processing}
        style={{
          ...primaryBtn,
          opacity: images.length < 2 ? 0.4 : 1,
          width: "100%",
        }}
      >
        {processing ? "拼接中…" : "开始拼接"}
      </button>

      {result && (
        <div style={{ marginTop: 20 }}>
          <img src={result} alt="result" style={{ width: "100%", borderRadius: 10, border: "1px solid #e0d6c8" }} />
          <button onClick={download} style={{ ...primaryBtn, width: "100%", marginTop: 10, background: "#6b9e8a" }}>
            保存长图
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── 文字转长图 ─── */
function TextTab() {
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [fontIdx, setFontIdx] = useState(2);
  const [themeIdx, setThemeIdx] = useState(0);
  const [fontSize, setFontSize] = useState(16);
  const [imgWidth, setImgWidth] = useState(720);
  const [result, setResult] = useState(null);
  const [processing, setProcessing] = useState(false);

  const generate = useCallback(() => {
    if (!text.trim()) return;
    setProcessing(true);
    setResult(null);

    setTimeout(() => {
      const theme = THEMES[themeIdx];
      const font = FONTS[fontIdx];
      const padding = 48;
      const lineHeight = fontSize * 1.85;
      const contentW = imgWidth - padding * 2;

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = imgWidth;
      canvas.height = 4000;
      ctx.font = `${fontSize}px ${font.value}`;

      // wrap text
      const paragraphs = text.split("\n");
      const lines = [];

      if (title.trim()) {
        lines.push({ text: title.trim(), isTitle: true });
        lines.push({ text: "", isTitle: false });
      }

      paragraphs.forEach((p) => {
        if (p.trim() === "") {
          lines.push({ text: "", isTitle: false });
          return;
        }
        const indented = "\u3000\u3000" + p.trim();
        let remaining = indented;
        while (remaining.length > 0) {
          let end = remaining.length;
          while (ctx.measureText(remaining.substring(0, end)).width > contentW && end > 1) end--;
          lines.push({ text: remaining.substring(0, end), isTitle: false });
          remaining = remaining.substring(end);
        }
      });

      // calc height
      const titleH = title.trim() ? fontSize * 2.4 + lineHeight : 0;
      const totalH = padding + titleH + lines.filter((l) => !l.isTitle).length * lineHeight + padding + 40;
      canvas.height = Math.max(totalH, 200);

      // bg
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // top accent line
      ctx.fillStyle = theme.accent;
      ctx.fillRect(padding, padding - 10, contentW, 2.5);

      // draw text
      let y = padding + 20;
      lines.forEach((line) => {
        if (line.isTitle) {
          ctx.font = `700 ${fontSize * 1.5}px ${font.value}`;
          ctx.fillStyle = theme.fg;
          ctx.fillText(line.text, padding, y + fontSize * 1.5);
          y += fontSize * 2.4;
          return;
        }
        ctx.font = `${fontSize}px ${font.value}`;
        ctx.fillStyle = theme.fg;
        ctx.fillText(line.text, padding, y + fontSize);
        y += lineHeight;
      });

      // bottom accent
      ctx.fillStyle = theme.accent;
      ctx.fillRect(padding, y + 10, contentW, 2.5);

      // trim canvas
      const finalCanvas = document.createElement("canvas");
      finalCanvas.width = imgWidth;
      finalCanvas.height = y + 40;
      finalCanvas.getContext("2d").drawImage(canvas, 0, 0);

      setResult(finalCanvas.toDataURL("image/png"));
      setProcessing(false);
    }, 50);
  }, [text, title, fontIdx, themeIdx, fontSize, imgWidth]);

  const download = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result;
    a.download = `文字长图_${Date.now()}.png`;
    a.click();
  };

  return (
    <div>
      <input
        placeholder="标题（可选）"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        style={{ ...inputStyle, marginBottom: 8, fontWeight: 600 }}
      />
      <textarea
        placeholder="在这里粘贴或输入文字内容…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        style={{ ...inputStyle, minHeight: 160, resize: "vertical" }}
      />

      {/* settings row */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0", alignItems: "center" }}>
        <select value={fontIdx} onChange={(e) => setFontIdx(+e.target.value)} style={selectStyle}>
          {FONTS.map((f, i) => (
            <option key={i} value={i}>{f.label}</option>
          ))}
        </select>
        <select value={themeIdx} onChange={(e) => setThemeIdx(+e.target.value)} style={selectStyle}>
          {THEMES.map((t, i) => (
            <option key={i} value={i}>{t.label}</option>
          ))}
        </select>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <label style={{ fontSize: 12, color: "#8a7a66" }}>字号</label>
          <input type="number" value={fontSize} min={12} max={32} onChange={(e) => setFontSize(+e.target.value)} style={{ ...selectStyle, width: 54 }} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <label style={{ fontSize: 12, color: "#8a7a66" }}>宽度</label>
          <input type="number" value={imgWidth} min={360} max={1200} step={60} onChange={(e) => setImgWidth(+e.target.value)} style={{ ...selectStyle, width: 64 }} />
        </div>
      </div>

      {/* theme preview dots */}
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {THEMES.map((t, i) => (
          <div
            key={i}
            onClick={() => setThemeIdx(i)}
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: t.bg,
              border: themeIdx === i ? `2.5px solid ${t.accent}` : "1.5px solid #d4c4aa",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all .15s",
            }}
          >
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: t.fg }} />
          </div>
        ))}
      </div>

      <button
        onClick={generate}
        disabled={!text.trim() || processing}
        style={{ ...primaryBtn, width: "100%", opacity: !text.trim() ? 0.4 : 1 }}
      >
        {processing ? "生成中…" : "生成长图"}
      </button>

      {result && (
        <div style={{ marginTop: 20 }}>
          <img src={result} alt="result" style={{ width: "100%", borderRadius: 10, border: "1px solid #e0d6c8" }} />
          <button onClick={download} style={{ ...primaryBtn, width: "100%", marginTop: 10, background: "#6b9e8a" }}>
            保存长图
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── styles ─── */
const tinyBtn = {
  width: 22, height: 22, border: "none", background: "#0005", color: "#fff",
  fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
  borderRadius: 4, padding: 0, lineHeight: 1,
};
const labelStyle = { fontSize: 13, color: "#8a7a66", flexShrink: 0 };
const selectStyle = {
  padding: "7px 10px", borderRadius: 8, border: "1px solid #d4c4aa",
  background: "#fefcf8", fontSize: 13, color: "#3a3226", outline: "none",
};
const inputStyle = {
  width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid #d4c4aa",
  background: "#fefcf8", fontSize: 14, color: "#3a3226", outline: "none",
  fontFamily: "inherit", boxSizing: "border-box",
};
const primaryBtn = {
  padding: "12px 0", borderRadius: 10, border: "none",
  background: "#c8a87c", color: "#fff", fontSize: 15, fontWeight: 600,
  cursor: "pointer", transition: "all .15s",
};
