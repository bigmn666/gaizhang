# 智升电梯盖章专用工具

一个部署在自己服务器上的 PDF / Word 在线盖章工具：上传文件 → 右侧实时预览 → 拖动骑缝章和公章 → 一键贴章 + 数字签名 → 在线预览并下载带（已签章）后缀的 PDF。

所有处理都在本地完成，不依赖第三方云服务。

---

## 功能特性

- **上传 PDF / Word**：`.docx` 由服务器上的 LibreOffice 本地转换，不联网、不限次数
- **骑缝章自动分割**：把印章按页数横向切成 N 份，第 1 页最左块、第 2 页下一块，叠起来是完整章
- **公章自由摆放**：可多页、多位置，支持拖动和删除
- **在线生成印章**：印章生成页保存的章会进入本地印章库，与上传的章一样可用
- **PAdES 数字签名**：贴章后用 PFX 证书对整份 PDF 签名，防篡改
- **电子签章信息框**：可选，在骑缝章 / 公章旁显示公司名与北京时间
- **结果直接预览**：盖章完成后在上传预览区显示最终文件，不用另外打开
- **下载命名**：自动命名为 `源文件名（已签章）.pdf`

---

## 技术架构

```
浏览器
  │  1. 上传 docx
  ├──────────────► /api/convert-docx-to-pdf.php ──► LibreOffice ──► PDF
  │  2. 预览（pdf.js）+ 拖动调整章的位置
  │  3. 提交 PDF + 印章坐标 JSON
  ├──────────────► sign_api.php
  │                     ├─► pdf_stamp.py      （贴章：骑缝章切分 / 公章 / 签章框）
  │                     └─► pdf_sign_pades.py （PAdES 数字签名）
  │  4. 返回 public_out/xxx_final.pdf
  └──────────────► 预览 + 下载
```

### 印章坐标格式

前端提交给后端的 `seals` 字段（JSON 数组），坐标原点为页面左上角，单位为 PDF point（1pt = 1/72 英寸）：

```json
[
  {
    "isQifeng": true,
    "type": "seam",
    "imgUrl": "images/苏合章.png",
    "x": 476.0, "y": 361.4, "w": 119.2, "h": 119.2,
    "withBadge": true
  },
  {
    "type": "company",
    "page": 2,
    "imgUrl": "data:image/png;base64,...",
    "x": 400.0, "y": 600.0, "w": 100.0, "h": 100.0,
    "withBadge": false
  }
]
```

| 字段          | 说明                           |
| ----------- | ---------------------------- |
| `isQifeng`  | `true` 表示骑缝章，后端按页数自动切分       |
| `page`      | 页码，从 1 开始（骑缝章不需要）            |
| `imgUrl`    | 图片路径（相对脚本目录）或 `data:` base64 |
| `x/y/w/h`   | 印章矩形；骑缝章的 `w` 是**整章**宽度      |
| `withBadge` | 是否在该章旁绘制电子签章信息框              |

---

## 目录结构

```
gaizang2/
├── index.php                     # 首页：登录 + 盖章界面
├── yzsc.php                      # 印章生成页
├── sign_api.php                  # 盖章 + 签名接口
├── api/
│   └── convert-docx-to-pdf.php   # Word → PDF（LibreOffice）
├── js/
│   └── main.js                   # 全部前端逻辑
├── css/
│   └── main.css                  # 全站样式
├── images/                       # 内置印章图
├── cert/
│   └── zhisheng.pfx              # 签名证书（不提交到仓库）
├── pdf_stamp.py                  # 贴章脚本
├── pdf_sign_pades.py             # 数字签名脚本
├── venv/                         # Python 虚拟环境（不提交到仓库）
├── tmp/                          # 临时文件（运行时生成）
└── public_out/                   # 最终 PDF（运行时生成）
```

---

## 环境要求

| 组件          | 版本     | 说明                                    |
| ----------- | ------ | ------------------------------------- |
| Nginx       | 任意     | 宝塔面板即可                                |
| PHP         | 8.0+   | 需要 `shell_exec` 未被禁用                  |
| Python      | 3.10+  | 用于贴章和签名                               |
| PyMuPDF     | ≥ 1.24 | 注意 1.24 起 `insert_image` 没有 `clip` 参数 |
| pyHanko     | ≥ 0.25 | 数字签名                                  |
| LibreOffice | 任意较新版本 | Word 转换                               |
| 中文字体        | 必需     | 否则转换出的 PDF 中文变方框                      |

---

## 部署步骤

### 1. 安装系统依赖

Debian / Ubuntu：

```bash
apt update
apt install -y libreoffice-writer fontconfig fonts-wqy-microhei fonts-noto-cjk
```

CentOS / Rocky / Alma：

```bash
yum install -y libreoffice libreoffice-writer libreoffice-headless wqy-microhei-fonts
```

验证：

```bash
soffice --version
fc-list :lang=zh | wc -l   # 应大于 0
```

### 2. 创建 Python 虚拟环境

```bash
cd /www/wwwroot/你的站点目录
python3 -m venv venv
venv/bin/pip install --upgrade pip
venv/bin/pip install pymupdf pyhanko cryptography
```

验证：

```bash
venv/bin/python3 -c "import fitz, pyhanko; print(fitz.__doc__, pyhanko.__version__)"
```

### 3. 生成签名证书

```bash
cd cert
openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout key.pem -out cert.pem -days 3650 \
  -subj "/C=CN/ST=Jiangsu/L=Suzhou/O=你的公司全称/OU=CEO/CN=你的公司全称"

openssl pkcs12 -export -out zhisheng.pfx \
  -inkey key.pem -in cert.pem -passout pass:你的密码
```

然后把 `sign_api.php` 里的 `$pfx_pwd` 改成同一个密码。

> 自签名证书在 Adobe / 福昕 / WPS 中会提示“签名有效性未知”，但防篡改校验有效。需要显示“受信任”必须购买 CA 签发的文档签名证书。

### 4. PHP 与 Nginx 配置

宝塔 → 网站 → 设置 → 配置修改，调整：

```ini
upload_max_filesize = 50M
post_max_size = 60M
max_execution_time = 180
```

Nginx 增加：

```nginx
client_max_body_size 60m;
```

确认 `shell_exec` 不在 `disable_functions` 里（`sign_api.php` 依赖它调用 Python）。

### 5. 目录与权限

```bash
cd /www/wwwroot/你的站点目录
mkdir -p tmp public_out api cert
chown -R www:www .
chmod 755 tmp public_out
chmod 600 cert/zhisheng.pfx
```

### 6. 修改配置项

| 文件             | 位置            | 说明        |
| -------------- | ------------- | --------- |
| `index.php`    | `$accounts`   | 登录账号密码    |
| `sign_api.php` | `$pfx_pwd`    | 证书密码      |
| `sign_api.php` | `$webRoot`    | 站点访问地址    |
| `pdf_stamp.py` | `SIGNER_NAME` | 签章框显示的公司名 |

### 7. 定时清理（可选但建议）

`tmp/` 和 `public_out/` 会持续累积文件，用宝塔计划任务每天清理一次：

```bash
find "/www/wwwroot/你的站点目录/public_out" -type f -mmin +1440 -delete 2>/dev/null
find "/www/wwwroot/你的站点目录/tmp" -type f -mmin +60 -delete 2>/dev/null
```

---

## 使用说明

1. 登录后上传 PDF 或 Word，右侧会出现预览。
2. 选择骑缝章，拖动第一页的章调整位置，其余页自动同步；可选左侧或右侧边缘。
3. 在预览页上点击添加公章，可多页多位置，支持拖动和删除。
4. 按需勾选“骑缝章旁 / 公章旁显示电子签章信息”。
5. 点击“盖章”，等待贴章和签名完成。
6. 右侧预览区直接显示最终文件，点击下载得到 `原文件名（已签章）.pdf`。

---

## 常见问题

**Q：提示“签名失败”，日志里是 `PdfStrictReadError: Illegal generation 65536`**

源 PDF 的 xref 表不合法。在 `pdf_sign_pades.py` 中改为宽松模式：

```python
w = IncrementalPdfFileWriter(f, strict=False)
```

**Q：签章框时间差 8 小时**

服务器时区是 UTC。`pdf_stamp.py` 已固定使用 UTC+8；签名面板的时间仍取系统时间，建议把服务器时区改为 `Asia/Shanghai`：

```bash
timedatectl set-timezone Asia/Shanghai
```

**Q：Word 转换后中文变方框**

服务器没装中文字体，按第 1 步安装 `fonts-wqy-microhei` / `fonts-noto-cjk` 后重启 PHP。

**Q：上传 Word 报“Word转PDF失败”**

检查 `api/convert-docx-to-pdf.php` 是否存在、`soffice` 是否在 PATH 中；手动执行一次转换看报错。

**Q：盖章后右侧预览没变成结果文件**

`sign_api.php` 返回的 `pdf_url` 若是 `http://127.0.0.1:6767/...`，浏览器无法访问。前端会自动转成同源相对地址；也可以直接把 `$webRoot` 改成相对路径：

```php
$pdfUrl = "public_out/" . $uid . "_final.pdf";
```

**Q：骑缝章每页都显示完整章 / 没有分割**

前端必须提交 `isQifeng: true` 且 `w` 为**整章宽度**；`pdf_stamp.py` 依赖这个字段按页切分。

---

## 安全建议

- `cert/zhisheng.pfx` 含私钥，**不要提交到 Git，不要放在 `public_out/` 等公开目录**。
- `tmp/`、`public_out/` 位于站点目录下，属于可直接访问的静态路径，务必配置定时清理。
- 建议在仓库根目录添加 `.gitignore`：

```gitignore
venv/
tmp/
public_out/
cert/*.pfx
cert/*.pem
*.bak
```

- 登录口令请修改默认值，不要使用弱密码。

---

## License

内部工具，未开源授权。
