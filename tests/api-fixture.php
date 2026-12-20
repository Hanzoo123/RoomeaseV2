<?php
// HTTP client for the disposable integration-test API.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

const TEST_API = 'http://127.0.0.1:9080/backend/api';

function check($condition, $message)
{
  if (!$condition) throw new RuntimeException($message);
}

const MAIL_CAPTURE = '/tmp/qa-mail';

function parallelResponses($handles)
{
  $multi = curl_multi_init();
  foreach ($handles as $handle) curl_multi_add_handle($multi, $handle);
  do {
    check(curl_multi_exec($multi, $active) === CURLM_OK, 'Parallel request failed');
    if ($active) curl_multi_select($multi);
  } while ($active);
  $responses = [];
  foreach ($handles as $handle) {
    $responses[] = [
      curl_getinfo($handle, CURLINFO_RESPONSE_CODE),
      json_decode(curl_multi_getcontent($handle), true, 512, JSON_THROW_ON_ERROR),
    ];
    curl_multi_remove_handle($multi, $handle);
  }
  return $responses;
}

function capturedMessage($to, $subject)
{
  $lines = array_reverse(file(MAIL_CAPTURE, FILE_IGNORE_NEW_LINES));
  foreach ($lines as $line) {
    [$recipient, $title, $text] = json_decode($line, true, 512, JSON_THROW_ON_ERROR);
    if ($recipient === $to && $title === $subject) return $text;
  }
  throw new RuntimeException("Missing test message: $subject");
}

function codeFor($to, $subject)
{
  check(preg_match('/\b[0-9]{6}\b/', capturedMessage($to, $subject), $match) === 1, 'Missing confirmation code');
  return $match[0];
}

final class TestBrowser
{
  private $handle;
  private $csrf = '';

  public function __construct()
  {
    $this->handle = curl_init();
    curl_setopt_array($this->handle, [
      CURLOPT_RETURNTRANSFER => true, CURLOPT_COOKIEFILE => '', CURLOPT_TIMEOUT => 10,
      CURLOPT_PROXY => '',
    ]);
    $this->request('GET', '/auth/me');
  }

  public function prepare($method, $path, $data = null)
  {
    curl_setopt_array($this->handle, [
      CURLOPT_URL => TEST_API . $path,
      CURLOPT_POSTFIELDS => $data === null ? '' : json_encode($data, JSON_THROW_ON_ERROR),
      CURLOPT_CUSTOMREQUEST => $method,
      CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'X-CSRF-Token: ' . $this->csrf],
    ]);
    return $this->handle;
  }

  public function request($method, $path, $data = null, $expected = 200)
  {
    $raw = curl_exec($this->prepare($method, $path, $data));
    $actual = curl_getinfo($this->handle, CURLINFO_RESPONSE_CODE);
    check($actual === $expected, "$method $path expected $expected, received $actual");
    $response = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    check($response['ok'] === ($expected < 400), "$method $path returned an unexpected envelope");
    $this->csrf = $response['data']['csrfToken'] ?? $this->csrf;
    return $response['data'] ?? null;
  }

  public function signupCode($email)
  {
    $response = $this->request('POST', '/auth/register-code', ['email' => $email]);
    check($response === null, 'Unexpected signup code response');
    return codeFor($email, 'Confirm your RoomEase signup');
  }

  public function register($person)
  {
    $person['emailCode'] = $this->signupCode($person['email']);
    return $this->request('POST', '/auth/register', $person, 201);
  }

  public function rememberCookie()
  {
    foreach (curl_getinfo($this->handle, CURLINFO_COOKIELIST) as $line) {
      if (explode("\t", $line)[5] === 'ROOMEASE_REMEMBER') return $line;
    }
    throw new RuntimeException('Expected a persistent login cookie');
  }

  public function prepareRestore($line)
  {
    curl_setopt($this->handle, CURLOPT_COOKIELIST, $line);
    return $this->handle; // The last request on a fresh browser is GET /auth/me.
  }

  public function restoreCookie($line)
  {
    curl_setopt($this->handle, CURLOPT_COOKIELIST, $line);
    return $this->request('GET', '/auth/me')['user'];
  }
}
