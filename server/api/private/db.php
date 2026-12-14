<?php
// Config, the database connection and the schema. PHP 7.4 compatible, as the studio backend
// (Morysoft.Studio/site/server/api/private/db.php), which this follows. MariaDB on the host; SQLite works too, for
// trying the code and for the tests (server/tests/).
declare(strict_types=1);

require_once __DIR__ . '/schema.php';

function config(): array
{
    static $config = null;
    if ($config === null) {
        // RUNGLY_CONFIG: another config file, for tests and local runs (never set on the server).
        $path = getenv('RUNGLY_CONFIG') ?: __DIR__ . '/config.php';
        if (!is_file($path)) {
            throw new RuntimeException('Not configured: copy config.example.php to config.php.');
        }
        $config = require $path;
    }
    return $config;
}

function db(?PDO $use = null): PDO
{
    static $pdo = null;
    if ($use !== null) {
        // Tests pass their own connection (SQLite in memory).
        $pdo = $use;
        prepare_connection($pdo);
    }
    if ($pdo === null) {
        $db = config()['db'];
        $dsn = $db['dsn'] ?? "mysql:host={$db['host']};dbname={$db['name']};charset=utf8mb4";
        $pdo = new PDO($dsn, $db['user'] ?? null, $db['password'] ?? null);
        prepare_connection($pdo);
    }
    return $pdo;
}

function prepare_connection(PDO $pdo): void
{
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    if (!is_sqlite($pdo)) {
        $pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, false);
        // Stored times are UTC.
        $pdo->exec("SET time_zone = '+00:00'");
    }
}

function is_sqlite(?PDO $pdo = null): bool
{
    return ($pdo ?? db())->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite';
}

// Creates missing tables and indexes and adds columns a table lacks (SCHEMA in schema.php). Safe to run again.
function ensure_schema(): void
{
    $pdo = db();
    $sqlite = is_sqlite($pdo);
    foreach (SCHEMA as $table => $spec) {
        $parts = [];
        foreach ($spec['columns'] as $name => $type) {
            $parts[] = "$name " . column_type($type, $sqlite);
        }
        if (isset($spec['primary'])) {
            $parts[] = 'PRIMARY KEY (' . implode(', ', $spec['primary']) . ')';
        }
        $pdo->exec("CREATE TABLE IF NOT EXISTS $table (" . implode(', ', $parts) . ')'
            . ($sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'));
        $have = [];
        $rows = $sqlite ? $pdo->query("PRAGMA table_info($table)")->fetchAll() : $pdo->query("SHOW COLUMNS FROM $table")->fetchAll();
        foreach ($rows as $row) {
            $have[$row[$sqlite ? 'name' : 'Field']] = true;
        }
        foreach ($spec['columns'] as $name => $type) {
            if (!isset($have[$name])) {
                $pdo->exec("ALTER TABLE $table ADD COLUMN $name " . column_type($type, $sqlite));
            }
        }
        foreach ($spec['unique'] ?? [] as $index => $columns) {
            $pdo->exec("CREATE UNIQUE INDEX IF NOT EXISTS $index ON $table (" . implode(', ', $columns) . ')');
        }
        foreach ($spec['indexes'] ?? [] as $index => $columns) {
            $pdo->exec("CREATE INDEX IF NOT EXISTS $index ON $table (" . implode(', ', $columns) . ')');
        }
    }
}

// Runs ensure_schema() once per SCHEMA_VERSION (schema.php): the first request after a deploy that changed the
// tables updates them.
function ensure_schema_current(): void
{
    try {
        if (meta_get('schema_version') === SCHEMA_VERSION) {
            return;
        }
    } catch (PDOException $e) {
        // No meta table yet: a new database.
    }
    ensure_schema();
    meta_set('schema_version', SCHEMA_VERSION);
}

function column_type(string $type, bool $sqlite): string
{
    if ($type === 'AUTO') {
        return $sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY';
    }
    return $type;
}

function meta_get(string $name): ?string
{
    $statement = db()->prepare('SELECT value FROM meta WHERE name = ?');
    $statement->execute([$name]);
    $value = $statement->fetchColumn();
    return $value === false ? null : (string) $value;
}

function meta_set(string $name, string $value): void
{
    $sql = is_sqlite()
        ? 'INSERT INTO meta (name, value) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value'
        : 'INSERT INTO meta (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)';
    db()->prepare($sql)->execute([$name, $value]);
}

function utc_now(): string
{
    return gmdate('Y-m-d H:i:s');
}
