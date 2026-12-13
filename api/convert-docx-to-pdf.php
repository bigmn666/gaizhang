<?php
// ====== 配置你的 JWT 密钥（此处已用你的密钥） ======
$jwt = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhdWQiOiIxIiwianRpIjoiMjgyNTdiYmM4NjIzZTMyODk3NzQwM2ZmMDU5NGQyMGU2YTUzZDFiN2IxYWJkY2EwOTIzNTg2MjRmNTFiZDE5NzU0MWUzMzA1MDk5ZjAwOWEiLCJpYXQiOjE3NTA1NjA3MTYuNTc3MzkzLCJuYmYiOjE3NTA1NjA3MTYuNTc3Mzk1LCJleHAiOjQ5MDYyMzQzMTYuNTczNjgsInN1YiI6IjcyMjYxMDUyIiwic2NvcGVzIjpbInVzZXIucmVhZCIsIndlYmhvb2sud3JpdGUiLCJ3ZWJob29rLnJlYWQiLCJ0YXNrLnJlYWQiLCJ1c2VyLndyaXRlIiwidGFzay53cml0ZSIsInByZXNldC5yZWFkIiwicHJlc2V0LndyaXRlIl19.Lah3t7YJZ2zMmWdPWcu0wHoZPWWKohZ1yik1X0v5wZocGLj_MZ6IqNwbDKiEEeeRomjoB5hG5Fo7Z2-T47BnNDtUaJesO6XWnCVqmDBhTQcxxUzhEokNFICuLzWMj1tKvYsh1e3OODOAPe1KXGT8FGsVT-2VPAcPDf_HhcvtKx7CBsG9hLZobGHP6Yy8pQJkXGsrCyTJN_Et_cjvfpKJe3rHcGlXDK_dv8SUvfs_dROCmQGrd1mvTqfXNKN6gK4sSiTh3MhDP1xFxhYOtba-GF3z9nyKmznYtoFqmTMoPby4WEU2lFVc5vnxS25s5GmGpFOeSRYlHeoXTmvj1Fin03wVQoFPuYErpdeV6a3DHdVVBbsENAEegyXklJtPSV1DGKYykMsWFsK1RqbVTFa6coj0nvYt-QU8GrEp0TDxyWm8Ifl_CghzfRTUFwydYMqwt_UXjm1CcxmMUeHDinMyB6xiH5A5eJ8MzoOjeYteV9ehWqG3Dr_bV6XM6Zm4RupAFQRZgbgrdrBt5EC2YyeWVUWYf-CxPY2iyCCjN7C3xgigBXoAaiE9X39s8DWQE144rWTBK5xAmdszjW93fsUo_bHvrlVDZCnzeOjIanwupXOsZ6EuAsrRUomiBmXu5mRGDEdHP741jcz2m0OHbt41iX0T6lRdZnR6yCvXSaGP2B8';

// ====== 接收上传的docx文件 ======
if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo 'No file uploaded or upload error';
    exit;
}

// ====== 读取上传的文件 ======
$tmpFile = $_FILES['file']['tmp_name'];
$filename = $_FILES['file']['name'];

// ====== 构造请求到 CloudConvert (以CloudConvert为例) ======
// 1. 创建任务 (import/upload, convert, export/url)
$apiBase = 'https://api.cloudconvert.com/v2';
$importTask = apiPost("$apiBase/import/upload", [
    'filename' => $filename
], $jwt);

// 2. 上传文件到import任务返回的url
$uploadUrl = $importTask['data']['result']['form']['url'];
$uploadParams = $importTask['data']['result']['form']['parameters'];
$uploadParams['file'] = new CURLFile($tmpFile, $_FILES['file']['type'], $filename);
$ch = curl_init($uploadUrl);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, $uploadParams);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_exec($ch);
curl_close($ch);

// 3. 创建 convert 任务
$importId = $importTask['data']['id'];
$convertTask = apiPost("$apiBase/convert", [
    'input' => $importId,
    'input_format' => 'docx',
    'output_format' => 'pdf',
    'engine' => 'office'
], $jwt);

// 4. 创建 export/url 任务
$convertId = $convertTask['data']['id'];
$exportTask = apiPost("$apiBase/export/url", [
    'input' => $convertId
], $jwt);

// 5. 轮询任务状态，直到 export 任务完成
$exportId = $exportTask['data']['id'];
$pdfUrl = null;
for ($i = 0; $i < 30; $i++) {
    sleep(2);
    $statusResp = apiGet("$apiBase/tasks/$exportId", $jwt);
    if ($statusResp['data']['status'] === 'finished') {
        $pdfUrl = $statusResp['data']['result']['files'][0]['url'];
        break;
    }
}
if (!$pdfUrl) {
    http_response_code(500);
    echo '转换超时或失败';
    exit;
}

// 6. 下载并输出PDF
$pdfData = file_get_contents($pdfUrl);
header('Content-Type: application/pdf');
header('Content-Disposition: attachment; filename="'.pathinfo($filename, PATHINFO_FILENAME).'.pdf"');
echo $pdfData;
exit;

// ====== 工具函数 ======
function apiPost($url, $data, $jwt) {
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        "Authorization: Bearer $jwt",
        "Content-Type: application/json"
    ]);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    $resp = curl_exec($ch);
    curl_close($ch);
    return json_decode($resp, true);
}
function apiGet($url, $jwt) {
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        "Authorization: Bearer $jwt"
    ]);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    $resp = curl_exec($ch);
    curl_close($ch);
    return json_decode($resp, true);
}
?>