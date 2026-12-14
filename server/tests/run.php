<?php
// Runs every test_* function in server/tests/*_test.php. No dependencies (no Composer on the dev PC).
//   npm run test:server        (php -d extension=pdo_sqlite server/tests/run.php)
// Exit code 1 when a test fails.
declare(strict_types=1);

require_once __DIR__ . '/assert.php';

// Tests that simulate failures make the code log them; keep those lines out of the test output.
ini_set('error_log', sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'rungly-tests.log');

$before = get_defined_functions()['user'];
foreach (glob(__DIR__ . '/*_test.php') as $file) {
    require_once $file;
}
$tests = array_values(array_filter(
    array_diff(get_defined_functions()['user'], $before),
    function (string $name): bool {
        return strpos($name, 'test_') === 0;
    }
));

$failed = 0;
foreach ($tests as $test) {
    try {
        $test();
        echo "  ok    $test\n";
    } catch (Throwable $e) {
        $failed++;
        echo "  FAIL  $test\n        " . get_class($e) . ': ' . $e->getMessage()
            . "\n        at " . basename($e->getFile()) . ':' . $e->getLine() . "\n";
    }
}
echo "\n" . count($tests) . ' tests, ' . $failed . " failed\n";
exit($failed > 0 ? 1 : 0);
