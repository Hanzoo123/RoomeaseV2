<?php
// Run from the project root with php tests/password-reset-response.test.php.
if (PHP_SAPI !== 'cli') {
  http_response_code(404);
  exit;
}

require __DIR__ . '/../backend/lib/runtime.php';
require __DIR__ . '/../backend/api/lib/auth.php';
require __DIR__ . '/../backend/api/routes/auth.php';

// Only the reset endpoint's database and mail operations are stubbed. The response
// exception stands in for the API responder, which ends the HTTP request.
final class ResetResponse extends Exception
{
  public function __construct(public readonly mixed $data, public readonly int $status) {}
}

function input($key) { return $key === 'email' ? 'student@example.test' : ''; }
function valid_email($email) { return (bool) filter_var($email, FILTER_VALIDATE_EMAIL); }
function fail_throttled(...$args) {}
function record_try(...$args) {}
function ok($data, $status = 200) { throw new ResetResponse($data, $status); }

final class ResetDatabase
{
  public ?string $codeHash = null;

  public function __construct(public readonly ?array $account) {}

  public function beginTransaction(): void {}
  public function commit(): void {}

  public function prepare(string $sql): object
  {
    return new class($sql, $this) {
      public function __construct(private string $sql, private ResetDatabase $database) {}

      public function execute(array $values): void
      {
        if (str_starts_with($this->sql, 'INSERT INTO password_resets')) {
          $this->database->codeHash = $values[2];
        }
      }

      public function fetch(): ?array { return $this->database->account; }
    };
  }
}

function db() { return $GLOBALS['resetDb']; }

function send_mail($to, $subject, $text, $html)
{
  $GLOBALS['sentMail'][] = ['recipient' => $to, 'body' => $text];
  return $GLOBALS['mailResult'];
}

function check(bool $condition, string $message): void
{
  if (!$condition) throw new RuntimeException($message);
}

putenv('ROOMEASE_ENV=production');
$account = ['user_id' => 1, 'first_name' => 'Student', 'email' => 'student@example.test', 'role' => 'boarder', 'is_active' => 1, 'deleted_at' => null];
$cases = [
  'mail accepted' => [$account, true, true],
  'mail unavailable' => [$account, 'SMTP diagnostic', true],
  'no account' => [null, true, false],
  'demo account in production' => [['is_demo' => 1] + $account, true, false],
];

foreach ($cases as $label => [$user, $mailResult, $expectMail]) {
  $resetDb = new ResetDatabase($user);
  $sentMail = [];
  try {
    route_forgot();
    throw new RuntimeException("$label did not answer.");
  } catch (ResetResponse $response) {
    check($response->status === 200 && $response->data === null, "$label returned a different response or private data.");
  }
  if (!$expectMail) {
    check($sentMail === [] && $resetDb->codeHash === null, "$label should not be sent a code.");
    continue;
  }
  check(count($sentMail) === 1 && $sentMail[0]['recipient'] === $user['email'], "$label did not address mail to the account.");
  check(preg_match('/\b([0-9]{6})\b/', $sentMail[0]['body'], $match) === 1, "$label did not put a six-digit code in the mail.");
  check($resetDb->codeHash !== null && password_verify($match[1], $resetDb->codeHash), "$label did not store a hash of the mailed code.");
}

echo "Password reset uses the same empty response for mail delivery, mail failure, unknown accounts and production demo accounts.\n";
