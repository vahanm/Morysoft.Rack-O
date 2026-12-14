<?php
declare(strict_types=1);

final class AssertionFailed extends RuntimeException
{
}

function assert_same($expected, $actual, string $what = ''): void
{
    if ($expected !== $actual) {
        throw new AssertionFailed(($what !== '' ? "$what: " : '') . 'expected ' . export($expected) . ', got ' . export($actual));
    }
}

function assert_true(bool $condition, string $what): void
{
    if (!$condition) {
        throw new AssertionFailed($what);
    }
}

// Runs $action and checks that the rules refuse it with $reason.
function assert_refused(string $reason, callable $action): void
{
    try {
        $action();
    } catch (Rungly\Rules\RuleError $e) {
        assert_same($reason, $e->reason, 'refusal reason');
        return;
    }
    throw new AssertionFailed("expected a refusal '$reason', the move was accepted");
}

function export($value): string
{
    return str_replace("\n", ' ', var_export($value, true));
}
