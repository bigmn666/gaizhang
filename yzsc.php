<?php
session_start();
// 账号配置 与首页保持一致
$accounts = [
    'sir' => 'qqqq1111',
];

// Cookie自动登录
if (empty($_SESSION['user']) && !empty($_COOKIE['user']) && !empty($_COOKIE['token'])) {
    $user = $_COOKIE['user'];
    $token = $_COOKIE['token'];
    if (isset($accounts[$user]) && $token === md5($user . '|' . $accounts[$user])) {
        $_SESSION['user'] = $user;
    }
}

// 登录提交处理
if (isset($_POST['account']) && isset($_POST['password'])) {
    $user = trim($_POST['account']);
    $pwd = $_POST['password'];
    if (isset($accounts[$user]) && $pwd === $accounts[$user]) {
        $_SESSION['user'] = $user;
        // 记住一周
        if (!empty($_POST['remember_me'])) {
            setcookie('user', $user, time() + 7*24*3600, '/');
            setcookie('token', md5($user . '|' . $accounts[$user]), time() + 7*24*3600, '/');
        }
        header("Location: /yzsc.php");
        exit;
    } else {
        $error = '账号或密码错误，请重试！';
    }
}

// 退出登录
if (isset($_GET['logout'])) {
    $_SESSION = [];
    setcookie('user', '', time()-3600, '/');
    setcookie('token', '', time()-3600, '/');
    header("Location: /");
    exit;
}

// 未登录展示登录框（共用main.css登录样式，自带背景图）
if (empty($_SESSION['user'])) {
    echo '<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="utf-8">
<title>账号密码登录</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="css/main.css">
</head>
<body>
<div class="login-box">
  <h2>账号登录</h2>' .
  (!empty($error) ? '<div class="error">'.$error.'</div>' : '') .
  '<form method="post" autocomplete="off">
    <input type="text" name="account" placeholder="账号" required autofocus>
    <input type="password" name="password" placeholder="密码" required>
    <div class="remember-row">
      <input type="checkbox" id="remember_me" name="remember_me" value="1">
      <label for="remember_me">记住密码一周</label>
    </div>
    <button type="submit">进入系统</button>
  </form>
</div>
</body>
</html>';
    exit;
}
?>
<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>墨年的梦印章生成器</title>
  <link rel="stylesheet" href="css/main.css">
  <script src="https://unpkg.com/pdf-lib/dist/pdf-lib.min.js"></script>
  <script src="https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js"></script>
  <script type="text/javascript" src="https://myhkw.cn/player/js/jquery.min.js"></script>
</head>
<body>
<!-- 顶部导航栏 与首页统一 -->
<div class="top-nav">
  <a href="/">盖章页面</a>
  <a href="/yzsc.php" class="active">印章生成</a>
  <a href="?logout=1">退出登录</a>
</div>

<div class="container-seal">
  <header class="header-seal">
    <h1>墨年的梦印章生成器</h1>
    <p>自定义设计专属印章，支持多种样式和做旧效果</p>
  </header>

  <!-- 左侧控制面板 -->
  <div class="control-panel">
    <div class="card">
      <div class="card-header" onclick="toggleCard(this)">
        <h3>基础设置</h3>
        <span class="toggle-icon">▼</span>
      </div>
      <div class="card-body">
        <div class="form-row">
          <div class="form-group full-width">
            <label style="color:red;font-size:28px;">▼▼▼公司名称▼▼▼</label>
            <input type="text" id="sealText" value="苏州智升电梯有限公司">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>字体大小</label>
            <input id="fontSize" type="number" value="44">
          </div>
          <div class="form-group">
            <label>文字半径</label>
            <input id="textRadius" type="number" value="151">
          </div>
          <div class="form-group">
            <label>弧形文字字间距</label>
            <input id="arcLetterSpacing" type="number" value="-2" min="-10" max="30">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>字体粗细</label>
            <select id="fontWeight">
              <option value="normal">正常</option>
              <option value="bold" selected>加粗</option>
              <option value="bolder">更粗</option>
              <option value="lighter">更细</option>
              <option value="100">100</option>
              <option value="200">200</option>
              <option value="300">300</option>
              <option value="400">400</option>
              <option value="500">500</option>
              <option value="600">600</option>
              <option value="700">700</option>
              <option value="800">800</option>
              <option value="900">900</option>
            </select>
          </div>
          <div class="form-group">
            <label>字体类型</label>
            <select id="fontFamily">
              <option value="SimSun" selected>宋体</option>
              <option value="SimHei">黑体</option>
              <option value="KaiTi">楷体</option>
              <option value="FangSong">仿宋</option>
              <option value="Microsoft YaHei">微软雅黑</option>
              <option value="STSong">华文宋体</option>
              <option value="STHeiti">华文黑体</option>
              <option value="STKaiti">华文楷体</option>
              <option value="STFangsong">华文仿宋</option>
              <option value="PingFang SC">苹方</option>
              <option value="Hiragino Sans GB">冬青黑体</option>
              <option value="Noto Sans SC">思源黑体</option>
              <option value="Noto Serif SC">思源宋体</option>
              <option value="Arial">Arial</option>
              <option value="Times New Roman">Times New Roman</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>文字颜色</label>
            <input id="fontColor" type="color" value="#ff0000">
          </div>
          <div class="form-group">
            <label>起始角度</label>
            <input id="startDeg" type="number" value="157">
          </div>
          <div class="form-group">
            <label>结束角度</label>
            <input id="endDeg" type="number" value="372">
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header" onclick="toggleCard(this)">
        <h3>中心图案</h3>
        <span class="toggle-icon">▼</span>
      </div>
      <div class="card-body">
        <div class="form-row">
          <div class="form-group">
            <label>中心图案</label>
            <input type="text" id="centerChar" value="★">
          </div>
          <div class="form-group">
            <label>图案大小</label>
            <input id="starSize" type="number" value="140">
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header" onclick="toggleCard(this)">
        <h3>外圈设置</h3>
        <span class="toggle-icon">▼</span>
      </div>
      <div class="card-body">
        <div class="form-row">
          <div class="form-group">
            <label>圆线宽度</label>
            <input id="circleWidth" type="number" value="10">
          </div>
          <div class="form-group">
            <label>圆线颜色</label>
            <input id="circleColor" type="color" value="#ff0000">
          </div>
        </div>
      </div>
    </div>

<!-- 下方弧形小字 -->
<div class="card">
  <div class="card-header" onclick="toggleCard(this)">
    <h3>下方弧形小字</h3>
    <span class="toggle-icon">▼</span>
  </div>
  <div class="card-body">
    <div class="checkbox-group">
      <input type="checkbox" id="enableSmallText">
      <label for="enableSmallText">启用下方弧形小字</label>
    </div>
    <div class="form-row">
      <div class="form-group full-width">
        <label>小字内容</label>
        <input type="text" id="smallText" value="1234567890123">
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>小字字体大小</label>
        <input id="smallFontSize" type="number" value="24" step="1">
      </div>
      <div class="form-group">
        <label>小字文字半径</label>
        <input id="smallTextRadius" type="number" value="160" step="2">
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>小字弧形字间距</label>
        <input id="smallArcLetterSpacing" type="number" value="5" step="1">
      </div>
      <div class="form-group">
        <label>小字径向偏移</label>
        <input id="smallRadiusOffset" type="number" value="0" step="2">
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>小字字体粗细</label>
        <select id="smallFontWeight">
          <option value="normal">正常</option>
          <option value="bold" selected>加粗</option>
          <option value="bolder">更粗</option>
          <option value="lighter">更细</option>
          <option value="100">100</option>
          <option value="200">200</option>
          <option value="300">300</option>
          <option value="400">400</option>
          <option value="500">500</option>
          <option value="600">600</option>
          <option value="700">700</option>
          <option value="800">800</option>
          <option value="900">900</option>
        </select>
      </div>
      <div class="form-group">
        <label>小字字体类型</label>
        <select id="smallFontFamily">
          <option value="SimSun" selected>宋体</option>
          <option value="SimHei">黑体</option>
          <option value="KaiTi">楷体</option>
          <option value="FangSong">仿宋</option>
          <option value="Microsoft YaHei">微软雅黑</option>
          <option value="STSong">华文宋体</option>
          <option value="STHeiti">华文黑体</option>
          <option value="STKaiti">华文楷体</option>
          <option value="STFangsong">华文仿宋</option>
          <option value="PingFang SC">苹方</option>
          <option value="Hiragino Sans GB">冬青黑体</option>
          <option value="Noto Sans SC">思源黑体</option>
          <option value="Noto Serif SC">思源宋体</option>
          <option value="Arial">Arial</option>
          <option value="Times New Roman">Times New Roman</option>
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>小字文字颜色</label>
        <input id="smallFontColor" type="color" value="#ff0000">
      </div>
      <div class="form-group">
        <label>小字起始角度</label>
        <input id="smallStartDeg" type="number" value="50" step="1">
      </div>
      <div class="form-group">
        <label>小字结束角度</label>
        <input id="smallEndDeg" type="number" value="150" step="1">
      </div>
    </div>
  </div>
</div>

    <div class="card">
      <div class="card-header" onclick="toggleCard(this)">
        <h3>水平文字</h3>
        <span class="toggle-icon">▼</span>
      </div>
      <div class="card-body">
        <div class="checkbox-group">
          <input type="checkbox" id="enableHorizontalText" checked>
          <label for="enableHorizontalText">启用水平文字</label>
        </div>
        <div class="form-row">
          <div class="form-group full-width">
            <label>水平文字内容</label>
            <input type="text" id="horizontalText" value="合同专用章">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>文字大小</label>
            <input id="horizontalTextSize" type="number" value="44">
          </div>
          <div class="form-group">
            <label>文字位置</label>
            <input id="horizontalTextOffset" type="number" value="120" step="5">
          </div>
          <div class="form-group">
            <label>字间距</label>
            <input id="horizontalTextSpacing" type="number" value="1" step="1">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>字体粗细</label>
            <select id="horizontalTextWeight">
              <option value="normal">正常</option>
              <option value="bold" selected>加粗</option>
              <option value="bolder">更粗</option>
              <option value="lighter">更细</option>
            </select>
          </div>
          <div class="form-group">
            <label>字体类型</label>
            <select id="horizontalTextFamily">
              <option value="SimSun" selected>宋体</option>
              <option value="SimHei">黑体</option>
              <option value="KaiTi">楷体</option>
              <option value="FangSong">仿宋</option>
              <option value="Microsoft YaHei">微软雅黑</option>
              <option value="STSong">华文宋体</option>
              <option value="STKaiti">华文楷体</option>
              <option value="PingFang SC">苹方</option>
              <option value="Noto Sans SC">思源黑体</option>
              <option value="Noto Serif SC">思源宋体</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 右侧预览面板 -->
  <div class="preview-panel">
    <div class="preview-card">
      <div class="preview-header">
        <h3>实时预览 <span class="live-preview-badge">自动更新</span></h3>
      </div>
      <div class="canvas-wrapper">
        <canvas id="sealCanvas" width="400" height="400"></canvas>
      </div>
      <div class="effect-buttons">
        <span class="effect-label">做旧效果:</span>
        <button class="btn btn-sm btn-effect" onclick="applyVintageMask()">做旧</button>
        <button class="btn btn-sm btn-effect" onclick="applySoftWornMaskOnSeal()">遮盖</button>
          <button class="btn btn-sm btn-effect" onclick="drawSeal()">拖影</button>
        <button class="btn btn-sm btn-success" onclick="one()">一键做旧</button>
      </div>
<div class="button-group">
  <button class="btn btn-primary" onclick="drawSeal()">重新生成</button>
  <button class="btn btn-success" onclick="downloadSeal()">下载图片</button>
  <button id="saveToSealLib" class="btn btn-success">保存印章到盖章页</button>
  <button id="delLastSeal" class="btn btn-danger">删除最后印章</button>
  <button id="clearAllSeal" class="btn btn-warning">清空所有印章</button>
  <div>
    <div class="button-divider"></div>
    <button class="btn btn-secondary" onclick="openConfigModal('export')">导出配置</button>
    <div class="button-divider"></div>
    <button class="btn btn-secondary" onclick="openConfigModal('import')">导入配置</button>
  </div>
</div>
<!-- 新增：前去盖章按钮，跳转首页盖章页面 -->
<button class="btn btn-go-stamp" onclick="location.href='/'">前去盖章</button>
    </div>
  </div>
</div>

<!-- 配置弹窗 -->
<div id="configModal" class="modal-overlay">
  <div class="modal">
    <h3 id="modalTitle">配置</h3>
    <textarea id="configText"></textarea>
    <div class="modal-buttons">
      <button class="btn btn-secondary" onclick="closeConfigModal()">取消</button>
      <button class="btn btn-primary" id="confirmBtn">确定</button>
    </div>
  </div>
</div>

<!-- Toast提示 -->
<div id="toast" class="toast"></div>

<!-- JS文件在 /js/ 目录 -->
<script src="/js/script.js"></script>
</body>
</html>