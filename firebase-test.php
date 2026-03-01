<?php
/**
 * Firebase Connection Test Script
 * Use this to verify that the service account authentication and 
 * read functions are working correctly.
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once('firebase.php');
require_once('functions.php');

echo "<h1>🔥 Firebase Connection Test</h1>";

try {
    echo "<h3>1. Testing OAuth2 Token Generation...</h3>";
    $token = getFirebaseAccessToken();
    if ($token) {
        echo "<p style='color: green;'>✅ Successfully generated access token!</p>";
        echo "<pre style='background: #f4f4f4; padding: 10px; border-radius: 5px;'>Token: " . substr($token, 0, 20) . "... [TRUNCATED]</pre>";
    }
    else {
        throw new Exception("Failed to generate access token. Check your service account JSON file.");
    }

    echo "<h3>2. Testing Global 'emoji' Read...</h3>";
    $emoji = read_file('emoji');
    if ($emoji !== null) {
        echo "<p style='color: green;'>✅ Successfully read 'emoji' from Firebase!</p>";
        echo "发现 " . count($emoji) . " 个表情符号。";
    }
    else {
        echo "<p style='color: orange;'>⚠️ 'emoji' path is empty or does not exist.</p>";
    }

    echo "<h3>3. Testing 'rooms' List...</h3>";
    $rooms = read_file('rooms');
    if ($rooms !== null) {
        echo "<p style='color: green;'>✅ Successfully read 'rooms' from Firebase!</p>";
        echo "Active rooms found: " . count($rooms);
    }
    else {
        echo "<p style='color: orange;'>⚠️ 'rooms' path is empty or does not exist.</p>";
    }

    echo "<h3>4. Connectivity Summary</h3>";
    echo "<p style='background: #e1f5fe; padding: 15px; border-left: 5px solid #03a9f4;'>";
    echo "<strong>Status:</strong> Ready for action.<br>";
    echo "<strong>Backend:</strong> " . $GLOBALS['firebaseUrl'] . "<br>";
    echo "<strong>Auth Mode:</strong> Service Account (GCP OAuth2)";
    echo "</p>";

}
catch (Exception $e) {
    echo "<p style='color: red; background: #ffebee; padding: 15px; border-radius: 5px;'>";
    echo "<strong>❌ ERROR:</strong> " . $e->getMessage();
    echo "</p>";
    echo "<h4>Debug Info:</h4>";
    echo "<pre>" . $e->getTraceAsString() . "</pre>";
}
