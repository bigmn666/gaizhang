// 预览画布尺寸
const PREVIEW_SIZE = 400;
// 导出高清放大4倍 1600px大图
const EXPORT_SCALE = 4;
const EXPORT_SIZE = PREVIEW_SIZE * EXPORT_SCALE;

let canvasScale = 1;
// 自定义外圈边框底图 seal_circle.png（替换原生红圈用）
const sealCircleImg = new Image();
sealCircleImg.src = "images/seal_circle.png";
sealCircleImg.crossOrigin = "anonymous";

// 磨损噪点纹理图（做旧、遮盖、一键做旧功能专用，完全保留不动）
const wearMaskImg = new Image();
wearMaskImg.src = "images/sealNoisy.png";
wearMaskImg.crossOrigin = "anonymous";

// 适配预览画布大小
function resizeCanvas() {
  const canvas = document.getElementById("sealCanvas");
  const wrapper = document.querySelector(".canvas-wrapper");
  const wrapperWidth = wrapper.clientWidth - 40;
  if (window.innerWidth <= 640) {
    const newSize = Math.min(wrapperWidth, PREVIEW_SIZE);
    canvasScale = newSize / PREVIEW_SIZE;
    canvas.style.width = newSize + "px";
    canvas.style.height = newSize + "px";
  } else {
    canvasScale = 1;
    canvas.style.width = PREVIEW_SIZE + "px";
    canvas.style.height = PREVIEW_SIZE + "px";
  }
}

// 折叠面板
function toggleCard(header) {
  header.parentElement.classList.toggle("collapsed");
}

// 防抖
function debounce(func, wait) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => func.apply(this, args), wait);
  }
}

// 输入框绑定实时刷新
function setupLivePreview() {
  const inputs = document.querySelectorAll("input, select");
  inputs.forEach(input => {
    input.addEventListener("input", debounce(drawSeal, 100));
    input.addEventListener("change", drawSeal);
  })
}

// 拖影效果函数 全局可调用
function dragShadow() {
  const canvas = document.getElementById("sealCanvas");
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.drawImage(canvas, 2, 2);
  ctx.drawImage(canvas, -2, -2);
  ctx.drawImage(canvas, 0, 0);
  ctx.restore();
}

// 通用绘制函数，支持预览/高清画布
function drawOnCanvas(targetCanvas, scale = 1) {
  const ctx = targetCanvas.getContext("2d");
  ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);

  const baseSize = PREVIEW_SIZE;

  const sealText = document.getElementById("sealText").value.trim();
  const smallText = document.getElementById("smallText").value.trim();
  const fontSize = Number(document.getElementById("fontSize").value) * scale;
  const fontWeight = document.getElementById("fontWeight").value;
  const fontFamily = document.getElementById("fontFamily").value;
  const fontColor = document.getElementById("fontColor").value;
  const textRadius = Number(document.getElementById("textRadius").value) * scale;
  const startDeg = Number(document.getElementById("startDeg").value);
  const endDeg = Number(document.getElementById("endDeg").value);
  const arcLetterSpacing = Number(document.getElementById("arcLetterSpacing").value) * scale || 0;
  const centerChar = document.getElementById("centerChar").value;
  const starSize = Number(document.getElementById("starSize").value) * scale;
  const circleWidth = Number(document.getElementById("circleWidth").value) * scale;
  const circleColor = document.getElementById("circleColor").value;
  const enableSmallText = document.getElementById("enableSmallText").checked;
  const enableHorizontalText = document.getElementById("enableHorizontalText").checked;
  const horizontalText = document.getElementById("horizontalText").value.trim();
  const horizontalTextSize = Number(document.getElementById("horizontalTextSize").value) * scale;
  const horizontalTextOffset = Number(document.getElementById("horizontalTextOffset").value) * scale;
  const horizontalTextWeight = document.getElementById("horizontalTextWeight").value;
  const horizontalTextFamily = document.getElementById("horizontalTextFamily").value;
  const horizontalTextSpacing = Number(document.getElementById("horizontalTextSpacing").value) * scale;

  // ========== 新增下方小字全套独立参数读取 ==========
  const smallFontSize = Number(document.getElementById("smallFontSize").value) * scale;
  const smallTextRadius = Number(document.getElementById("smallTextRadius").value) * scale;
  const smallArcLetterSpacing = Number(document.getElementById("smallArcLetterSpacing").value) * scale || 0;
  const smallFontWeight = document.getElementById("smallFontWeight").value;
  const smallFontFamily = document.getElementById("smallFontFamily").value;
  const smallFontColor = document.getElementById("smallFontColor").value;
  const smallStartDeg = Number(document.getElementById("smallStartDeg").value);
  const smallEndDeg = Number(document.getElementById("smallEndDeg").value);
  const smallRadiusOffset = Number(document.getElementById("smallRadiusOffset").value) * scale;

  const cx = targetCanvas.width / 2;
  const cy = targetCanvas.height / 2;
  const outerR = (targetCanvas.width / 2 - circleWidth / 2) - 2 * scale;
  const charList = sealText.split("");
  const charCount = charList.length;

  const startRad = startDeg * Math.PI / 180;
  const endRad = endDeg * Math.PI / 180;
  let totalRad = (endRad + Math.PI * 2 - startRad) % (Math.PI * 2);
  const spaceRad = charCount > 1 ? (arcLetterSpacing / textRadius) * (charCount - 1) : 0;
  totalRad -= spaceRad;
  const stepRad = charCount > 1 ? totalRad / (charCount - 1) : 0;

  // 绘制外圈
  if (sealCircleImg.complete) {
    const maskSize = Math.min(targetCanvas.width, targetCanvas.height) * 0.96;
    const randomRotate = (Math.random() - 0.5) * 0.28;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(randomRotate);
    const half = maskSize / 2;
    ctx.drawImage(sealCircleImg, -half, -half, maskSize, maskSize);
    ctx.restore();
  } else {
    ctx.strokeStyle = circleColor;
    ctx.lineWidth = circleWidth;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 中心五角星
  ctx.fillStyle = fontColor;
  ctx.font = `bold ${starSize}px serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(centerChar, cx, cy);

  // 上方弧形主文字
  ctx.save();
  ctx.translate(cx, cy);
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}, "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillStyle = fontColor;
  for (let i = 0; i < charCount; i++) {
    const angle = startRad + i * stepRad;
    const drawR = textRadius + arcLetterSpacing / 2;
    const x = drawR * Math.cos(angle);
    const y = drawR * Math.sin(angle);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(charList[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();

// 下方弧形小字【全套独立参数，和上方主文字结构完全一致，修复文字颠倒】
if (enableSmallText) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.font = `${smallFontWeight} ${smallFontSize}px ${smallFontFamily}, "PingFang SC", sans-serif`;
  ctx.fillStyle = smallFontColor;

  const bottomChars = smallText.split("");
  const bottomLen = bottomChars.length;

  const botStartRad = smallStartDeg * Math.PI / 180;
  const botEndRad = smallEndDeg * Math.PI / 180;
  let botTotalRad = (botEndRad + Math.PI * 2 - botStartRad) % (Math.PI * 2);
  const botSpaceRad = bottomLen > 1 ? (smallArcLetterSpacing / smallTextRadius) * (bottomLen - 1) : 0;
  botTotalRad -= botSpaceRad;
  const botStepRad = bottomLen > 1 ? botTotalRad / (bottomLen - 1) : 0;

  const botTextR = smallTextRadius + smallRadiusOffset;

  // 倒序输出，解决文字反向 9876→1234
  for (let i = 0; i < bottomLen; i++) {
    const revIdx = bottomLen - 1 - i;
    const angle = botStartRad + i * botStepRad;
    const x = botTextR * Math.cos(angle);
    const y = botTextR * Math.sin(angle);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle - Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(bottomChars[revIdx], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
  // 中间水平文字
  if (enableHorizontalText && horizontalText) {
    ctx.save();
    ctx.font = `${horizontalTextWeight} ${horizontalTextSize}px ${horizontalTextFamily}, "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = fontColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const textY = cy + horizontalTextOffset;
    ctx.fillText(horizontalText, cx, textY);
    ctx.restore();
  }
}

// 预览画布重绘
function drawSeal() {
  const canvas = document.getElementById("sealCanvas");
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawOnCanvas(canvas, 1);
}

// 纹理磨损遮罩
function textureMaskWear(targetCanvas, scale = 1) {
  if (!wearMaskImg.complete) return;
  const ctx = targetCanvas.getContext("2d");
  const w = targetCanvas.width;
  const h = targetCanvas.height;

  const baseScale = 0.8 + Math.random() * 0.6;
  const maskScale = baseScale * scale;
  const maskW = wearMaskImg.width * maskScale;
  const maskH = wearMaskImg.height * maskScale;
  const offsetX = -(maskW - w) * Math.random();
  const offsetY = -(maskH - h) * Math.random();

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = w;
  maskCanvas.height = h;
  const maskCtx = maskCanvas.getContext("2d");
  maskCtx.drawImage(wearMaskImg, offsetX, offsetY, maskW, maskH);

  const sealImg = ctx.getImageData(0, 0, w, h);
  const maskImg = maskCtx.getImageData(0, 0, w, h);
  const sealData = sealImg.data;
  const maskData = maskImg.data;
  const strength = 0.35 + Math.random() * 0.3;

  for (let i = 0; i < sealData.length; i += 4) {
    const r = sealData[i];
    const g = sealData[i + 1];
    const b = sealData[i + 2];
    const a = sealData[i + 3];
    if (a > 50 && r > 100 && g < 100 && b < 100) {
      const gray = maskData[i] / 255;
      sealData[i + 3] = sealData[i + 3] * (1 - gray * strength);
    }
  }
  ctx.putImageData(sealImg, 0, 0);
}

// 下载高清大图
function downloadSeal() {
  const hdCanvas = document.createElement("canvas");
  hdCanvas.width = EXPORT_SIZE;
  hdCanvas.height = EXPORT_SIZE;
  drawOnCanvas(hdCanvas, EXPORT_SCALE);
  textureMaskWear(hdCanvas, EXPORT_SCALE);

  const a = document.createElement("a");
  a.download = "高清印章_1600x1600.png";
  a.href = hdCanvas.toDataURL("image/png", 0.85);
  a.click();
  showToast("高清图片下载完成");
}

// 保存印章到本地存储
function saveCurrentSealToLocal() {
  const hdCanvas = document.createElement("canvas");
  hdCanvas.width = EXPORT_SIZE;
  hdCanvas.height = EXPORT_SIZE;
  drawOnCanvas(hdCanvas, EXPORT_SCALE);
  textureMaskWear(hdCanvas, EXPORT_SCALE);
  const sealBase64 = hdCanvas.toDataURL("image/png", 0.85);
  const sealName = document.getElementById("sealText").value.trim() || "自制印章";
  let sealLib = JSON.parse(localStorage.getItem("mySealLibrary") || "[]");
  sealLib.push({
    name: sealName,
    url: sealBase64
  });
  localStorage.setItem("mySealLibrary", JSON.stringify(sealLib));
  showToast("保存成功！切换到盖章页面即可使用");
}

// 做旧：斑点裂痕褪色
function applyVintageMask() {
  drawSeal();
  const canvas = document.getElementById("sealCanvas");
  const ctx = canvas.getContext('2d');
  let imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let data = imgData.data;

  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  const maskNum = 35 + Math.floor(Math.random() * 20);
  for (let i = 0; i < maskNum; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const r = Math.random() * 14 + 4;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(0,0,0,0.6)");
    grad.addColorStop(1, "rgba(0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    if (Math.random() < 0.12) {
      const n = (Math.random() - 0.5) * 25;
      data[i] = Math.max(0, Math.min(255, data[i] + n));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
    }
  }
  ctx.putImageData(imgData, 0, 0);

  imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  data = imgData.data;
  const crackNum = 8 + Math.floor(Math.random() * 8);
  ctx.save();
  ctx.lineCap = "round";
  ctx.shadowColor = "rgba(150,0,0,0.6)";
  ctx.shadowBlur = 2;
  function isSealPixel(x, y) {
    const idx = (y * canvas.width + x) * 4;
    const r = data[idx], g = data[idx + 1], b = data[idx + 2], a = data[idx + 3];
    return a > 50 && r > 100 && g < 100 && b < 100;
  }
  for (let i = 0; i < crackNum; i++) {
    let tx, ty, tryNum = 0;
    do {
      tx = Math.floor(Math.random() * canvas.width);
      ty = Math.floor(Math.random() * canvas.height);
      tryNum++;
    } while (!isSealPixel(tx, ty) && tryNum < 100);
    if (tryNum >= 100) continue;
    const seg = 12 + Math.floor(Math.random() * 10);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    let cx = tx, cy = ty;
    for (let j = 0; j < seg; j++) {
      let nx = cx + Math.floor((Math.random() - 0.5) * 24);
      let ny = cy + Math.floor((Math.random() - 0.5) * 24);
      nx = Math.max(0, Math.min(canvas.width - 1, nx));
      ny = Math.max(0, Math.min(canvas.height - 1, ny));
      if (!isSealPixel(nx, ny)) {
        let find = false;
        for (let dx = -5; dx <= 5 && !find; dx++) {
          for (let dy = -5; dy <= 5 && !find; dy++) {
            const xx = nx + dx, yy = ny + dy;
            if (xx >= 0 && xx < canvas.width && yy >= 0 && isSealPixel(xx, yy)) {
              nx = xx; ny = yy; find = true;
            }
          }
        }
        if (!find) break;
      }
      ctx.lineTo(nx, ny);
      cx = nx; cy = ny;
    }
    ctx.strokeStyle = `rgba(150,0,0,${0.25 + Math.random() * 0.2})`;
    ctx.lineWidth = 2 + Math.random() * 2;
    ctx.stroke();
  }
  ctx.restore();

  imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  data = imgData.data;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const idx = (y * canvas.width + x) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2], a = data[idx + 3];
      const isRed = a > 50 && r > 100 && g < 100 && b < 100;
      if (!isRed) continue;
      const al = 0.02 + Math.random() * 0.08;
      data[idx] = r + (255 - r) * al;
      data[idx + 1] = g + (255 - g) * al;
      data[idx + 2] = b + (255 - b) * al;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  textureMaskWear(canvas, 1);
}

// 斑驳遮盖
function applySoftWornMaskOnSeal() {
  drawSeal();
  const canvas = document.getElementById("sealCanvas");
  const ctx = canvas.getContext("2d");
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  const wornNum = 6 + Math.floor(Math.random() * 8);
  const masks = [];
  for (let i = 0; i < wornNum; i++) {
    const cx = Math.random() * canvas.width;
    const cy = Math.random() * canvas.height;
    const baseR = 40 + Math.random() * 50;
    const side = 7 + Math.floor(Math.random() * 6);
    const pts = [];
    for (let j = 0; j < side; j++) {
      const ang = (Math.PI * 2 / side) * j + Math.random() * 0.4;
      const r = baseR * (0.6 + Math.random() * 0.7);
      pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
    }
    masks.push(pts);
  }
  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const inter = ((yi > y) != (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
      if (inter) inside = !inside;
    }
    return inside;
  }
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const idx = (y * canvas.width + x) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2], a = data[idx + 3];
      const isRed = a > 50 && r > 100 && g < 100 && b < 100;
      if (!isRed) continue;
      let inMask = false;
      for (const p of masks) {
        if (pointInPoly(x, y, p)) { inMask = true; break; }
      }
      if (inMask) {
        const al = 0.1 + Math.random() * 0.5;
        data[idx] = r + (255 - r) * al;
        data[idx + 1] = g + (255 - g) * al;
        data[idx + 2] = b + (255 - b) * al;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  textureMaskWear(canvas, 1);
}

// 一键做旧
function one() {
  drawSeal();
  applySoftWornMaskOnSeal();
  showToast("一键做旧完成");
}

// 配置弹窗
let currentMode = "";
function openConfigModal(mode) {
  currentMode = mode;
  const modal = document.getElementById("configModal");
  const textarea = document.getElementById("configText");
  const title = document.getElementById("modalTitle");
  const confirmBtn = document.getElementById("confirmBtn");
  textarea.value = "";
  if (mode === "export") {
    title.textContent = "导出配置";
    confirmBtn.textContent = "复制";
    textarea.value = JSON.stringify(getConfig(), null, 2);
  } else {
    title.textContent = "导入配置";
    confirmBtn.textContent = "导入";
  }
  confirmBtn.onclick = function () {
    if (mode === "export") {
      textarea.select();
      document.execCommand("copy");
      showToast("配置已复制");
    } else {
      try {
        const cfg = JSON.parse(textarea.value);
        setConfig(cfg);
        showToast("配置导入成功");
        drawSeal();
      } catch (e) {
        alert("配置JSON格式错误！");
      }
    }
    closeConfigModal();
  }
  modal.style.display = "flex";
}
function closeConfigModal() {
  document.getElementById("configModal").style.display = "none";
}

// 获取配置（新增小字全套字段）
function getConfig() {
  return {
    sealText: document.getElementById("sealText").value.trim(),
    smallText: document.getElementById("smallText").value.trim(),
    horizontalText: document.getElementById("horizontalText").value.trim(),
    fontSize: Number(document.getElementById("fontSize").value),
    fontWeight: document.getElementById("fontWeight").value,
    fontFamily: document.getElementById("fontFamily").value,
    fontColor: document.getElementById("fontColor").value,
    arcLetterSpacing: Number(document.getElementById("arcLetterSpacing").value),
    horizontalTextSize: Number(document.getElementById("horizontalTextSize").value),
    horizontalTextWeight: document.getElementById("horizontalTextWeight").value,
    horizontalTextFamily: document.getElementById("horizontalTextFamily").value,
    horizontalTextSpacing: Number(document.getElementById("horizontalTextSpacing").value),
    textRadius: Number(document.getElementById("textRadius").value),
    startDeg: Number(document.getElementById("startDeg").value),
    endDeg: Number(document.getElementById("endDeg").value),
    // 下方小字独立参数
    smallFontSize: Number(document.getElementById("smallFontSize").value),
    smallTextRadius: Number(document.getElementById("smallTextRadius").value),
    smallArcLetterSpacing: Number(document.getElementById("smallArcLetterSpacing").value),
    smallFontWeight: document.getElementById("smallFontWeight").value,
    smallFontFamily: document.getElementById("smallFontFamily").value,
    smallFontColor: document.getElementById("smallFontColor").value,
    smallStartDeg: Number(document.getElementById("smallStartDeg").value),
    smallEndDeg: Number(document.getElementById("smallEndDeg").value),
    smallRadiusOffset: Number(document.getElementById("smallRadiusOffset").value),
    horizontalTextOffset: Number(document.getElementById("horizontalTextOffset").value),
    centerChar: document.getElementById("centerChar").value,
    starSize: Number(document.getElementById("starSize").value),
    circleWidth: Number(document.getElementById("circleWidth").value),
    circleColor: document.getElementById("circleColor").value,
    enableSmallText: !!document.getElementById("enableSmallText").checked,
    enableHorizontalText: !!document.getElementById("enableHorizontalText").checked
  }
}

// 载入配置（新增小字赋值）
function setConfig(cfg) {
  document.getElementById("sealText").value = cfg.sealText || "";
  document.getElementById("smallText").value = cfg.smallText || "";
  document.getElementById("horizontalText").value = cfg.horizontalText || "";
  document.getElementById("fontSize").value = cfg.fontSize ?? 44;
  document.getElementById("fontWeight").value = cfg.fontWeight ?? "bold";
  document.getElementById("fontFamily").value = cfg.fontFamily ?? "SimSun";
  document.getElementById("fontColor").value = cfg.fontColor ?? "#ff0000";
  document.getElementById("arcLetterSpacing").value = cfg.arcLetterSpacing ?? -2;
  document.getElementById("horizontalTextSize").value = cfg.horizontalTextSize ?? 44;
  document.getElementById("horizontalTextWeight").value = cfg.horizontalTextWeight ?? "bold";
  document.getElementById("horizontalTextFamily").value = cfg.horizontalTextFamily ?? "SimSun";
  document.getElementById("horizontalTextSpacing").value = cfg.horizontalTextSpacing ?? 1;
  document.getElementById("textRadius").value = cfg.textRadius ?? 151;
  document.getElementById("startDeg").value = cfg.startDeg ?? 157;
  document.getElementById("endDeg").value = cfg.endDeg ?? 372;
  // 小字参数赋值
  document.getElementById("smallFontSize").value = cfg.smallFontSize ?? 5;
  document.getElementById("smallTextRadius").value = cfg.smallTextRadius ?? 160;
  document.getElementById("smallArcLetterSpacing").value = cfg.smallArcLetterSpacing ?? -2;
  document.getElementById("smallFontWeight").value = cfg.smallFontWeight ?? "bold";
  document.getElementById("smallFontFamily").value = cfg.smallFontFamily ?? "SimSun";
  document.getElementById("smallFontColor").value = cfg.smallFontColor ?? "#ff0000";
  document.getElementById("smallStartDeg").value = cfg.smallStartDeg ?? 50;
  document.getElementById("smallEndDeg").value = cfg.smallEndDeg ?? 150;
  document.getElementById("smallRadiusOffset").value = cfg.smallRadiusOffset ?? 0;

  document.getElementById("horizontalTextOffset").value = cfg.horizontalTextOffset ?? 40;
  document.getElementById("centerChar").value = cfg.centerChar ?? "★";
  document.getElementById("starSize").value = cfg.starSize ?? 157;
  document.getElementById("circleWidth").value = cfg.circleWidth ?? 10;
  document.getElementById("circleColor").value = cfg.circleColor ?? "#ff0000";
document.getElementById("enableSmallText").checked = cfg.enableSmallText ?? false;
  document.getElementById("enableHorizontalText").checked = !!cfg.enableHorizontalText;
}

// Toast提示
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1500);
}

// 页面加载
window.onload = function(){
  resizeCanvas();
  drawSeal();
  setupLivePreview();
  if(window.innerWidth <= 640){
    const cards = document.querySelectorAll(".card");
    cards.forEach((card,i)=>{
      if(i>0) card.classList.add("collapsed");
    })
  }
  window.addEventListener("resize", debounce(resizeCanvas, 200));
  const saveBtn = document.getElementById("saveToSealLib");
  if(saveBtn){
    saveBtn.addEventListener("click", saveCurrentSealToLocal);
  }
}

// 删除最后印章
document.getElementById('delLastSeal').addEventListener('click', function(){
  let list = JSON.parse(localStorage.getItem('mySealLibrary') || '[]');
  if(list.length === 0){
    showToast('没有印章可以删');
    return;
  }
  if(!confirm('确定删除最后一个印章？')) return;
  list.pop();
  localStorage.setItem('mySealLibrary', JSON.stringify(list));
  showToast('已删除最后一个印章');
});

// 清空全部印章
document.getElementById('clearAllSeal').addEventListener('click', function(){
  if(!confirm('确定清空所有印章？无法恢复！')) return;
  localStorage.setItem('mySealLibrary', '[]');
  showToast('已清空所有印章');
});