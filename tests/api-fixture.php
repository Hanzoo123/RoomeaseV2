<?php
// HTTP client for the disposable integration-test API.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

const TEST_API = 'http://127.0.0.1:9080/backend/api';

function check($condition, $message)
{
  if (!$condition) throw new RuntimeException($message);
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
