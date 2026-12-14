<?php
// Request handling for the endpoints in v1/: CORS, method, login, JSON in and out, errors as short reason codes.
// An endpoint is: require bootstrap.php; handle('POST', function (string $uid, array $input) { ... return [...]; });
declare(strict_types=1);

// An answer other than 200, with a reason code the app translates (and optional extra fields).
final class ApiError extends RuntimeException
{
    /** @var int */
    public $status;
    /** @var string */
    public $reason;
    /** @var array */
    public $extra;

    public function __construct(int $status, string $reason, array $extra = [])
    {
        parent::__construct($reason);
        $this->status = $status;
        $this->reason = $reason;
        $this->extra = $extra;
    }
}

const MAX_BODY_BYTES = 8192;

function handle(string $method, callable $handler): void
{
    send_cors_headers();
    $requestMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($requestMethod === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
    if ($requestMethod !== $method) {
        send_json(405, ['error' => 'method_not_allowed']);
    }
    try {
        try {
            $uid = verify_id_token(bearer_token(), token_keys(), (string) config()['firebase_project'], time());
        } catch (AuthError $e) {
            throw new ApiError(401, 'unauthorized');
        }
        $input = $method === 'POST' ? read_json_body() : $_GET;
        ensure_schema_current();
        ensure_player($uid);
        send_json(200, $handler($uid, $input));
    } catch (ApiError $e) {
        rollback();
        send_json($e->status, ['error' => $e->reason] + $e->extra);
    } catch (Rungly\Rules\RuleError $e) {
        rollback();
        send_json(409, ['error' => $e->reason]);
    } catch (Throwable $e) {
        rollback();
        error_log('rungly api: ' . get_class($e) . ': ' . $e->getMessage() . ' at ' . $e->getFile() . ':' . $e->getLine());
        send_json(500, ['error' => 'server_error']);
    }
}

function rollback(): void
{
    try {
        if (db()->inTransaction()) {
            db()->rollBack();
        }
    } catch (Throwable $e) {
        // Nothing more to do: the answer says server_error or the API error.
    }
}

// Only the game's own sites may call the API from a browser (config 'allowed_origins').
function send_cors_headers(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && in_array($origin, config()['allowed_origins'] ?? [], true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Headers: Authorization, Content-Type');
        header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
        header('Access-Control-Max-Age: 600');
    }
    header('Vary: Origin');
}

function read_json_body(): array
{
    $body = (string) file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
    if (strlen($body) > MAX_BODY_BYTES) {
        throw new ApiError(413, 'too_large');
    }
    if (trim($body) === '') {
        return [];
    }
    $input = json_decode($body, true);
    if (!is_array($input)) {
        throw new ApiError(400, 'bad_request');
    }
    return $input;
}

function send_json(int $status, $data): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}
