<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
function out(int $code, array $a): void { http_response_code($code); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(405, ['ok' => false]);
$cfgFile = __DIR__ . '/config.php';
if (!is_file($cfgFile)) out(503, ['ok' => false, 'error' => 'config']);
$cfg = require $cfgFile;
if (!empty($_POST['website'])) out(200, ['ok' => true, 'mailed' => false]); // пастка для ботів

$clean = fn(string $k, int $n): string => mb_substr(trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string)(is_string($_POST[$k] ?? '') ? ($_POST[$k] ?? '') : '')) ?? ''), 0, $n);
$name = $clean('name', 80); $phone = $clean('phone', 24); $email = $clean('email', 120);
$city = $clean('city', 40); $service = $clean('service', 80); $note = $clean('note', 1500);
$lang = in_array($_POST['lang'] ?? '', ['uk', 'ru', 'en'], true) ? $_POST['lang'] : 'uk';
if ($name === '' || strlen(preg_replace('/\D/', '', $phone)) < 11) out(422, ['ok' => false]);
if ((int)($_POST['age'] ?? 0) < 1500) out(200, ['ok' => true, 'mailed' => false]); // людина не заповнить форму за секунду

if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) out(422, ['ok' => false]);

// не більше 5 заявок з однієї адреси за 10 хвилин
$rl = sys_get_temp_dir() . '/pua_' . hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? ''));
$fh = fopen($rl, 'c+');
if ($fh && flock($fh, LOCK_EX)) {
  $hits = array_filter(explode(',', (string)stream_get_contents($fh)), fn($x) => (int)$x > time() - 600);
  if (count($hits) >= 5) out(429, ['ok' => false]);
  $hits[] = time(); ftruncate($fh, 0); rewind($fh); fwrite($fh, implode(',', $hits)); fclose($fh);
}
function post(string $url, array $data): ?array {
  $c = curl_init($url);
  curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => http_build_query($data), CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8]);
  $r = curl_exec($c); return is_string($r) ? json_decode($r, true) : null;
}
$human = false;
if (!empty($cfg['turnstile_secret'])) {
  $r = post('https://challenges.cloudflare.com/turnstile/v0/siteverify', ['secret' => $cfg['turnstile_secret'], 'response' => (string)($_POST['cf-turnstile-response'] ?? '')]);
  if (empty($r['success'])) out(403, ['ok' => false]);
  $human = true;
}
// Суму рахує сервер за rates.json, а не браузер.
$sum = null; $v = json_decode((string)($_POST['calc'] ?? ''), true);
if (is_array($v)) {
  $R = json_decode((string)file_get_contents(__DIR__ . '/rates.json'), true);
  $num = fn($k) => max(0.0, min(2000.0, (float)(is_numeric($v[$k] ?? null) ? $v[$k] : 0)));
  $f = is_string($v['format'] ?? null) && isset($R['format'][$v['format']]) ? $v['format'] : 'std';
  $p = is_string($v['pattern'] ?? null) && isset($R['pattern'][$v['pattern']]) ? $v['pattern'] : 'straight';
  $epoxy = ($v['grout'] ?? '') === 'epoxy'; $a = $num('area');
  $work = $a * $R['m2'] * $R['format'][$f] * $R['pattern'][$p];
  $extra = $num('cut') * $R['cut'] + $num('holes') * $R['hole'] + $num('rev') * $R['rev'];
  $mat = empty($v['mat']) ? 0 : $a * ($R['mat'] + ($epoxy ? $R['epoxy'] : 0));
  $sum = ['area' => $a, 'format' => $f, 'pattern' => $p, 'work' => $work, 'extra' => $extra, 'mat' => $mat, 'total' => $work + $extra + $mat];
}
$m = fn($n) => number_format((float)$n, 0, '.', ' ');
$id = bin2hex(random_bytes(5));
$txt = "Заявка $id\nІм'я: $name\nТелефон: $phone\nEmail: $email\nМісто: $city\nПослуга: $service\nМова: $lang\nДеталі: $note";
if ($sum) $txt .= "\n\nКалькулятор: {$sum['area']} м², {$sum['format']}, {$sum['pattern']}\nРазом {$m($sum['total'])} грн (робота {$m($sum['work'])}, додатково {$m($sum['extra'])}, матеріали {$m($sum['mat'])})";
$send = function (string $to, string $subj, string $body) use ($cfg): bool {
  $h = ['From' => $cfg['from'], 'MIME-Version' => '1.0', 'Content-Type' => 'text/plain; charset=utf-8'];
  return mail($to, mb_encode_mimeheader($subj, 'UTF-8'), $body, $h);
};
$got = $send($cfg['to'], "Заявка з сайту: $name", $txt);
if (!empty($cfg['tg_token']) && !empty($cfg['tg_chat'])) $got = !empty(post("https://api.telegram.org/bot{$cfg['tg_token']}/sendMessage", ['chat_id' => $cfg['tg_chat'], 'text' => $txt])['ok']) || $got;
if (!$got) out(502, ['ok' => false]);
$tg = empty($cfg['tg_bot']) ? null : 'https://t.me/' . rawurlencode($cfg['tg_bot']) . '?start=lead_' . $id;
$mailed = false;
if ($email !== '' && $sum) { // не більше 5 листів за 10 хвилин з однієї адреси, див. ліміт вище
  $hi = preg_match("/^[\p{L}' -]{2,24}$/u", $name) ? $name . ', ' : '';
  $L = [
    'uk' => ['Ваш кошторис на укладання плитки', "Дякуємо за запит.\n\nПлоща: %s м²\nУкладання: %s грн\nЗапили, отвори, відкоси: %s грн\nМатеріали: %s грн\nРазом: %s грн\n\nЦе попередній розрахунок. Точну суму назвемо після заміру."],
    'ru' => ['Ваша смета на укладку плитки', "Спасибо за запрос.\n\nПлощадь: %s м²\nУкладка: %s грн\nЗапилы, отверстия, откосы: %s грн\nМатериалы: %s грн\nИтого: %s грн\n\nЭто предварительный расчёт. Точную сумму назовём после замера."],
    'en' => ['Your tile installation estimate', "Thank you for your request.\n\nArea: %s m²\nInstallation: %s UAH\nMitres, holes, reveals: %s UAH\nMaterials: %s UAH\nTotal: %s UAH\n\nThis is a first estimate. We confirm the final sum after measuring."],
  ][$lang];
  $mailed = $send($email, $hi === '' ? $L[0] : $hi . mb_strtolower(mb_substr($L[0], 0, 1)) . mb_substr($L[0], 1), sprintf($L[1], $sum['area'], $m($sum['work']), $m($sum['extra']), $m($sum['mat']), $m($sum['total'])) . ($tg ? "\n\nTelegram: $tg" : ''));
}
out(200, ['ok' => true, 'mailed' => $mailed, 'telegram' => $tg]);
