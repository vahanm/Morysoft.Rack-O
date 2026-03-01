<?php
// Firebase Realtime Database URL
$firebaseUrl = 'https://rack-o-default-rtdb.europe-west1.firebasedatabase.app/';

// Function to get an OAuth2 Access Token using the Service Account JSON
function getFirebaseAccessToken()
{
    $serviceAccountFile = __DIR__ . '/rack-o-firebase-adminsdk-p9ibz-2d1edeadb7.json';
    if (!file_exists($serviceAccountFile)) {
        throw new Exception("Service account file not found.");
    }

    $creds = json_decode(file_get_contents($serviceAccountFile), true);
    $jwt_header = base64_encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));

    $iat = time();
    $exp = $iat + 3600;
    $jwt_claim = base64_encode(json_encode([
        'iss' => $creds['client_email'],
        'scope' => 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.database',
        'aud' => $creds['token_uri'],
        'exp' => $exp,
        'iat' => $iat
    ]));

    $payload = $jwt_header . '.' . $jwt_claim;
    $signature = '';
    openssl_sign($payload, $signature, $creds['private_key'], OPENSSL_ALGO_SHA256);
    $jwt = $payload . '.' . base64_encode($signature);

    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $creds['token_uri']);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
        'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        'assertion' => $jwt
    ]));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

    $response = curl_exec($ch);
    curl_close($ch);

    $data = json_decode($response, true);
    return isset($data['access_token']) ? $data['access_token'] : false;
}

// Function to make a GET request to Firebase
function firebaseGet($path)
{
    static $token = null;
    if ($token === null)
        $token = getFirebaseAccessToken();

    $url = $GLOBALS['firebaseUrl'] . $path . '.json?access_token=' . $token;

    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    $response = curl_exec($ch);
    curl_close($ch);

    return json_decode($response, true);
}

// Function to make a PUT request to Firebase
function firebasePut($path, $data)
{
    static $token = null;
    if ($token === null)
        $token = getFirebaseAccessToken();

    $url = $GLOBALS['firebaseUrl'] . $path . '.json?access_token=' . $token;

    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'PUT');
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);

    $response = curl_exec($ch);
    curl_close($ch);

    return json_decode($response, true);
}

// Function to make a DELETE request to Firebase
function firebaseDelete($path)
{
    static $token = null;
    if ($token === null)
        $token = getFirebaseAccessToken();

    $url = $GLOBALS['firebaseUrl'] . $path . '.json?access_token=' . $token;

    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'DELETE');

    $response = curl_exec($ch);
    curl_close($ch);

    return json_decode($response, true);
}
/* // Example usage:
  // Read data from Firebase $data = firebaseGet('path/to/data', $authToken); var_dump($data);
  // Write data to Firebase $newData = ['name' => 'John', 'age' => 30]; $response = firebasePut('path/to/data', $newData, $authToken); var_dump($response);
  // Delete data from Firebase $response = firebaseDelete('path/to/data', $authToken); var_dump($response); */
