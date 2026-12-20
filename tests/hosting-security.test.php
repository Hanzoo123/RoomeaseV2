<?php
if (PHP_SAPI !== 'cli' || getenv('ROOMEASE_ENV') !== 'production' || getenv('ROOMEASE_DB_NAME') !== 'roomease' || getenv('ROOMEASE_DB_USER') !== 'qa_app') exit(2);
function check_guard($ok, $msg) {
    if (!$ok) { fwrite(STDERR,"FAIL ". $msg ."\n"); exit(1); }
    echo 'PASS ', $msg, "\n";
}
ob_start();
$_SERVER["REMOTE_ADDR"]="192.0.2.10";
$_SERVER["HTTP_X_FORWARDED_PROTO"]="https";
putenv("ROOMEASE_TRUSTED_PROXIES=192.0.2.20");
require_once "/app/backend/lib/runtime.php";
check_guard(!roomease_is_https(),"Unlisted proxy ignored");
$_SERVER["REMOTE_ADDR"]="192.0.2.20";
check_guard(roomease_is_https(),"Known TLS terminator recognized");
foreach ([["root","dummy"], ["web",""]] as $pair) {
    try { require_safe_database(...$pair); check_guard(false,"Database policy"); } catch (RuntimeException $e) {}
}
check_guard(true,"Production requires dedicated database credentials");
require_once '/app/backend/api/routes/google.php';
require_once '/app/backend/lib/validation.php';
putenv('ROOMEASE_SITE_URL=https://example.test/app/');
check_guard(google_redirect_uri() === 'https://example.test/app/backend/api/auth/google/callback'
    && website_url('https://other.test') === 'https://example.test/app/', 'Canonical Google redirect and return URL');
putenv('ROOMEASE_SITE_URL=http://example.test/');
check_guard(production_site_url() === null, 'Production site URL requires HTTPS');
check_guard(password_problems('Password123!') && password_problems(str_repeat('Z', 257) . 'x4!'), 'Password policy enforces common phrases and length');
$phrase = 'Own Phrase#6' . bin2hex(random_bytes(12));
$hash = hash_account_password($phrase);
check_guard(!password_problems($phrase) && password_verify($phrase, $hash) && !account_needs_rehash($hash), 'Native password hash round trip');
$_SERVER['HTTPS']='on';
if ($argv[1] === 'admin') {
    require '/app/backend/admin/includes/bootstrap.php';
    $name='ROOMEASE_ADMIN';
    $test=function($token) {
        $_POST=[];
        if ($token !== null) $_POST['csrf_token']=$token;
        return csrf_ok();
    };
} else {
    require_once '/app/backend/lib/runtime.php';
    require '/app/backend/api/lib/auth.php';
    setup_error_handling(true);
    start_api_session();
    $name='ROOMEASE_API';
    function fail($code,$message,$fields,$reason) {
        if ($code===403 && $reason==='csrf') throw new DomainException();
        throw new RuntimeException();
    }
    $test=function($token) {
        unset($_SERVER['HTTP_X_CSRF_TOKEN']);
        if ($token!==null) $_SERVER['HTTP_X_CSRF_TOKEN']=$token;
        try {require_csrf(); return true;} catch (DomainException $e) {return false;}
    };
}
$params=session_get_cookie_params();
check_guard(session_name()===$name && $params['secure'] && $params['httponly'] && $params['samesite']==='Lax', $name.' HTTPS session cookie policy');
$token=csrf_token();
check_guard($token!=='' && $test($token) && !$test(null) && !$test('other-session'),$name.' CSRF helper accepts matching token and rejects missing and mismatched tokens');
check_guard(is_production() && !filter_var(ini_get('display_errors'),FILTER_VALIDATE_BOOLEAN) && filter_var(ini_get('log_errors'),FILTER_VALIDATE_BOOLEAN), $name.' production error display off and logging on');
session_destroy();
