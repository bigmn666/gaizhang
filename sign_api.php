<?php
header("Content-Type: application/json");
$python_bin = __DIR__ . "/venv/bin/python3";
$pfx_file = __DIR__ . "/cert/zhisheng.pfx";
$pfx_pwd = "123456";
$py_stamp = __DIR__ . "/pdf_stamp.py";
$py_sign = __DIR__ . "/pdf_sign_pades.py";

$tmpDir = __DIR__ . "/tmp";
$publicDir = __DIR__ . "/public_out";
if (!is_dir($tmpDir)) mkdir($tmpDir, 0755, true);
if (!is_dir($publicDir)) mkdir($publicDir, 0755, true);

if (!isset($_FILES['pdf']) || !isset($_POST['seals'])) {
    http_response_code(400);
    echo json_encode(["code" => 400, "msg" => "缺少参数"]);
    exit;
}

$uid = uniqid();
$tmpIn = $tmpDir . "/" . $uid . "_in.pdf";
$tmpStamped = $tmpDir . "/" . $uid . "_stamp.pdf";
$finalFile = $publicDir . "/" . $uid . "_final.pdf";
$jsonSeal = $tmpDir . "/" . $uid . "_seals.json";

move_uploaded_file($_FILES['pdf']['tmp_name'], $tmpIn);
file_put_contents($jsonSeal, $_POST['seals']);

$cmdStamp = sprintf(
    "%s %s %s %s %s 2>&1",
    escapeshellarg($python_bin),
    escapeshellarg($py_stamp),
    escapeshellarg($tmpIn),
    escapeshellarg($tmpStamped),
    escapeshellarg($jsonSeal)
);
$outStamp = shell_exec($cmdStamp);
if (!file_exists($tmpStamped)) {
    echo json_encode(["code" => 500, "msg" => "贴章失败", "log" => $outStamp]);
    exit;
}

$cmdSign = sprintf(
    "%s %s %s %s %s %s 2>&1",
    escapeshellarg($python_bin),
    escapeshellarg($py_sign),
    escapeshellarg($tmpStamped),
    escapeshellarg($finalFile),
    escapeshellarg($pfx_file),
    escapeshellarg($pfx_pwd)
);
$outSign = shell_exec($cmdSign);
if (!file_exists($finalFile)) {
    echo json_encode(["code" => 500, "msg" => "签名失败", "log" => $outSign]);
    exit;
}

// 改成你网站实际访问地址
$webRoot = "http://127.0.0.1:6767";
$pdfUrl = $webRoot . "/public_out/" . $uid . "_final.pdf";

echo json_encode([
    "code" => 200,
    "msg" => "成功",
    "pdf_url" => $pdfUrl
]);
exit;
