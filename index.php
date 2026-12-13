<?php
session_start();
// ==== 1. 账号和密码配置（可增删） ====
$accounts = [
    'sir' => 'qqqq1111',
];

// ==== 2. 自动登录：如果有cookie但没session ====
if (empty($_SESSION['user']) && !empty($_COOKIE['user']) && !empty($_COOKIE['token'])) {
    $user = $_COOKIE['user'];
    $token = $_COOKIE['token'];
    if (isset($accounts[$user]) && $token === md5($user . '|' . $accounts[$user])) {
        $_SESSION['user'] = $user;
    }
}

// ==== 3. 登录表单提交 ====
if (isset($_POST['account']) && isset($_POST['password'])) {
    $user = trim($_POST['account']);
    $pwd = $_POST['password'];
    if (isset($accounts[$user]) && $pwd === $accounts[$user]) {
        $_SESSION['user'] = $user;
        // 记住密码一周
        if (!empty($_POST['remember_me'])) {
            setcookie('user', $user, time() + 7*24*3600, '/');
            setcookie('token', md5($user . '|' . $accounts[$user]), time() + 7*24*3600, '/');
        }
        header("Location: ".$_SERVER['PHP_SELF']);
        exit;
    } else {
        $error = '账号或密码错误，请重试！';
    }
}

// ==== 4. 退出功能 ====
if (isset($_GET['logout'])) {
    $_SESSION = [];
    setcookie('user', '', time()-3600, '/');
    setcookie('token', '', time()-3600, '/');
    header("Location: ".$_SERVER['PHP_SELF']);
    exit;
}

// ==== 5. 未登录则显示登录框（统一使用main.css，和yzsc完全一致） ====
if (empty($_SESSION['user'])) {
    echo '<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="utf-8">
<title>账号密码登录</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- 统一改为main.css，和yzsc登录页共用一套背景、登录框样式 -->
<link rel="stylesheet" href="css/main.css">
<!-- 原有统计 -->
<script charset="UTF-8" id="LA_COLLECT" src="//sdk.51.la/js-sdk-pro.min.js"></script>
<script>LA.init({id:"3O9W2DvL5mbdkHD5",ck:"3O9W2DvL5mbdkHD5"})</script>
</head>
<a 
  target="_blank" 
  title="智升电梯统计计" 
  href="https://v6.51.la/land/3O9W2DvL5mbdkHD5"
    style="
    display: block;
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 9999;
  "
>
  <img src="https://sdk.51.la/icon/3-1.png" alt="51la统计">
</a>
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
  <title>智升电梯盖章专用工具</title>
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <!-- 全局统一样式，包含导航、半透明容器、背景图，删除多余内嵌导航style -->
  <link rel="stylesheet" href="css/main.css">
  <script src="https://unpkg.com/pdf-lib/dist/pdf-lib.min.js"></script>
  <script src="https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js"></script>
  <script type="text/javascript" src="https://myhkw.cn/player/js/jquery.min.js"></script>
  <script charset="UTF-8" id="LA_COLLECT" src="//sdk.51.la/js-sdk-pro.min.js"></script>
  <script>LA.init({id:"3O9W2DvL5mbdkHD5",ck:"3O9W2DvL5mbdkHD5"})</script>
</head>
<a 
  target="_blank" 
  title="智升电梯统计" 
  href="https://v6.51.la/land/3O9W2DvL5mbdkHD5"
  style="
    display: block;
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 9999;
  "
>
  <img src="https://sdk.51.la/icon/3-1.png" alt="51la统计">
</a>
<body>
<!-- 顶部导航栏，样式全部由main.css提供，无需内嵌css -->
<div class="top-nav">
  <a href="/" class="active">盖章页面</a>
  <a href="/yzsc.php">印章生成</a>
  <a href="?logout=1">退出登录</a>
</div>

  <div class="main-flex">
    <div class="container">
      <h2>智升电梯盖章专用工具</h2>
      <div>
        <label>上传PDF或Word文档</label>
        <div class="drop-area" id="dropArea">
          <span>拖拽PDF或DOCX文件到此处，或点击选择</span>
          <input type="file" id="pdfFile" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
          <span class="file-status" id="fileStatus"></span>
        </div>
      </div>
      <div>
        <label>选择骑缝章</label>
        <div class="seal-side-select" style="margin: 8px 0; padding: 5px 0;">
          <label style="margin-right: 20px; cursor: pointer;">
            <input type="radio" name="sealSide" value="right" checked style="margin-right: 5px;"> 右侧边缘
          </label>
          <label style="cursor: pointer;">
            <input type="radio" name="sealSide" value="left" style="margin-right: 5px;"> 左侧边缘
          </label>
        </div>
        <div class="seal-list-wrap" id="sealList"></div>
        <input type="file" id="sealUploadInput" accept=".png,.jpg,.jpeg,image/png,image/jpeg" style="display:none">
      </div>
      <div>
        <label>选择/上传公章</label>
        <div class="companyseal-list-wrap" id="companySealList"></div>
        <input type="file" id="companySealUploadInput" accept=".png,.jpg,.jpeg,image/png,image/jpeg" style="display:none">
      </div>
      <button id="startBtn">盖章（骑缝章+公章）</button>
        <button id="delLastSeal" class="btn btn-danger">删除最后一个印章</button>
<button id="clearAllSeal" class="btn btn-warning">清空所有印章</button>
      <div class="progress" id="progress"></div>
      <div id="result"></div>
      <div class="tips">
        1. 拖动第一页的骑缝章，其余页自动同步。<br>
        2. 每页右下角可点击添加公章（可多页盖公章，可不同位置）。<br>
        3. 公章可选择或上传，已添加公章可拖动和删除。<br>
        4. 支持下载原始盖章文件和彩色扫描件文件。
      </div>
    </div>
    <div class="pdf-preview-panel" id="pdfPreviewPanel" style="display:none;">
      <div id="pdfPreviewTitle">PDF预览</div>
      <div id="pdfPreviewPages"></div>
    </div>
  </div>
  <script src="js/main.js"></script>
  <script>
// 删除最后一枚印章
document.getElementById('delLastSeal').addEventListener('click', function () {
  let sealList = JSON.parse(localStorage.getItem('mySealLibrary') || '[]');
  if (sealList.length === 0) return;
  sealList.pop();
  localStorage.setItem('mySealLibrary', JSON.stringify(sealList));
  location.reload();
});

// 清空全部印章
document.getElementById('clearAllSeal').addEventListener('click', function () {
  localStorage.setItem('mySealLibrary', '[]');
  location.reload();
});
// ==============================================
</script>
  <script type="text/javascript" id="myhk" src="https://myhkw.cn/api/player/176252354383" key="176252354383" m="1"></script>
</body>
</html>