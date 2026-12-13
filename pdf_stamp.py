import sys
import json
import base64
from datetime import datetime, timezone, timedelta
from pathlib import Path
import fitz

in_pdf = Path(sys.argv[1])
stamp_pdf = Path(sys.argv[2])
seal_json = Path(sys.argv[3])

with seal_json.open("r", encoding="utf-8") as f:
    seals = json.load(f)

SIGNER_NAME = "苏州智升电梯有限公司"
# 固定按北京时间（UTC+8），不受服务器时区设置影响
SIGN_TIME = datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d %H:%M")


def add_sign_badge(page, seal_rect, position="side"):
    """在印章旁画一个"电子签章"小框（可视签名外观，不是独立签名）"""
    bw, bh = 104, 30
    pr = page.rect
    if position == "below":
        # 公章：放在章的正下方，宽度与章对齐
        bw = max(60, min(seal_rect.width, 140))
        x = seal_rect.x0 + (seal_rect.width - bw) / 2
        x = max(4, min(x, pr.width - bw - 4))
        y = seal_rect.y1 + 3
        if y + bh > pr.height - 4:      # 下面放不下就放上面
            y = seal_rect.y0 - bh - 3
        y = max(4, min(y, pr.height - bh - 4))
    else:
        x = seal_rect.x0 - bw - 4
        if x < 4:
            x = seal_rect.x1 + 4
        if x + bw > pr.width - 4:
            x = pr.width - bw - 4
        if x < 4:
            x = 4
        y = seal_rect.y0 + (seal_rect.height - bh) / 2
        y = max(4, min(y, pr.height - bh - 4))
    box = fitz.Rect(x, y, x + bw, y + bh)
    page.draw_rect(box, color=(0.65, 0.65, 0.65), width=0.5)
    page.insert_textbox(
        fitz.Rect(x + 2, y + 2, x + bw - 2, y + bh - 2),
        f"电子签章\n{SIGNER_NAME}\n{SIGN_TIME}",
        fontsize=6, fontname="china-s", color=(0.25, 0.25, 0.25), align=1,
    )


def load_seal(img_url):
    """data: 开头（上传/在线生成的章）解码成图片字节，否则返回图片路径"""
    if img_url.startswith("data:"):
        b64 = img_url.split(",", 1)[1]
        return base64.b64decode(b64), None
    return None, Path(__file__).parent / img_url


doc = fitz.open(in_pdf)
total_page = len(doc)

for s in seals:
    if s.get("isQifeng") is True:
        raw, img_path = load_seal(s["imgUrl"])
        fx, fy = float(s["x"]), float(s["y"])
        fw, fh = float(s["w"]), float(s["h"])
        slice_w = fw / total_page
        pix = fitz.Pixmap(raw) if raw is not None else fitz.Pixmap(str(img_path))
        img_w, img_h = pix.width, pix.height

        for page_idx in range(total_page):
            # 按像素把整章横向切成 N 条，首尾相接不留缝
            x0 = round(page_idx * img_w / total_page)
            x1 = round((page_idx + 1) * img_w / total_page)
            piece = fitz.Pixmap(pix, img_w, img_h, fitz.IRect(x0, 0, x1, img_h))
            # 每页都贴在同一侧同一位置，叠起来才是完整的章
            rect = fitz.Rect(fx, fy, fx + slice_w, fy + fh)
            doc[page_idx].insert_image(rect, pixmap=piece, overlay=False)
            if page_idx == 0 and s.get("withBadge"):
                add_sign_badge(doc[page_idx], rect)
    else:
        raw, img_path = load_seal(s["imgUrl"])
        page = doc[int(s["page"]) - 1]
        fx, fy = float(s["x"]), float(s["y"])
        fw, fh = float(s["w"]), float(s["h"])
        rect = fitz.Rect(fx, fy, fx + fw, fy + fh)
        if raw is not None:
            page.insert_image(rect, stream=raw, overlay=False)
        else:
            page.insert_image(rect, filename=str(img_path), overlay=False)
        if s.get("withBadge"):
            add_sign_badge(page, rect, "below")

doc.save(stamp_pdf, garbage=4, deflate=True)
doc.close()
