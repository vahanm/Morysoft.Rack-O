<?php
declare(strict_types=1);

require_once __DIR__ . '/../api/private/db.php';

// A fresh SQLite database in memory with the schema (run.php loads pdo_sqlite).
function fresh_db(): PDO
{
    $pdo = new PDO('sqlite::memory:');
    db($pdo);
    ensure_schema();
    return $pdo;
}

function test_schema_creates_every_table(): void
{
    $pdo = fresh_db();
    $tables = $pdo->query("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
        ->fetchAll(PDO::FETCH_COLUMN);
    $expected = array_keys(SCHEMA);
    sort($expected);
    assert_same($expected, $tables);
}

function test_schema_runs_again_and_adds_missing_columns(): void
{
    $pdo = fresh_db();
    ensure_schema();
    $pdo->exec('DROP TABLE meta');
    $pdo->exec('CREATE TABLE meta (name VARCHAR(32) NOT NULL PRIMARY KEY)');
    ensure_schema();
    $columns = array_column($pdo->query('PRAGMA table_info(meta)')->fetchAll(), 'name');
    assert_same(['name', 'value'], $columns, 'value column added');
}

function test_room_codes_are_unique(): void
{
    $pdo = fresh_db();
    $insert = $pdo->prepare('INSERT INTO rooms (code, name, organizer_uid, created_at) VALUES (?, ?, ?, ?)');
    $insert->execute(['ABCDEFGHJKLM', 'Friday', 'ann', utc_now()]);
    try {
        $insert->execute(['ABCDEFGHJKLM', 'Other', 'bob', utc_now()]);
    } catch (PDOException $e) {
        return;
    }
    throw new AssertionFailed('a second room with the same code was stored');
}

function test_a_seat_and_a_member_are_taken_once(): void
{
    $pdo = fresh_db();
    $insert = $pdo->prepare('INSERT INTO room_players (room_id, uid, seat, joined_at) VALUES (?, ?, ?, ?)');
    $insert->execute([1, 'ann', 0, utc_now()]);
    foreach ([[1, 'bob', 0], [1, 'ann', 1]] as [$room, $uid, $seat]) {
        try {
            $insert->execute([$room, $uid, $seat, utc_now()]);
        } catch (PDOException $e) {
            continue;
        }
        throw new AssertionFailed("room $room accepted $uid in seat $seat");
    }
    $insert->execute([2, 'ann', 0, utc_now()]);
}

function test_a_move_number_is_stored_once_per_round(): void
{
    $pdo = fresh_db();
    $insert = $pdo->prepare('INSERT INTO moves (round_id, move_no, uid, type, at) VALUES (?, ?, ?, ?, ?)');
    $insert->execute([1, 1, 'ann', 'draw', utc_now()]);
    try {
        $insert->execute([1, 1, 'ann', 'draw', utc_now()]);
    } catch (PDOException $e) {
        return;
    }
    throw new AssertionFailed('the same move was stored twice');
}

function test_meta_values(): void
{
    fresh_db();
    assert_same(null, meta_get('schema'));
    meta_set('schema', '1');
    meta_set('schema', '2');
    assert_same('2', meta_get('schema'));
}
