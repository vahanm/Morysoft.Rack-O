<?php
// Firebase Realtime Database URL
$firebaseUrl = 'https://rack-o-default-rtdb.europe-west1.firebasedatabase.app/';

// Firebase authentication token (optional but recommended)
$authToken = 'YOUR-FIREBASE-AUTH-TOKEN';

// Function to make a GET request to Firebase
function firebaseGet($path, $authToken = '') {
    $url = $GLOBALS['firebaseUrl'] . $path . '.json';
    $headers = [];
    if ($authToken) {
        $headers[] = 'Authorization: Bearer ' . $authToken;
    }

    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);

    $response = curl_exec($ch);
    curl_close($ch);

    return json_decode($response, true);
}

// Function to make a PUT request to Firebase
function firebasePut($path, $data, $authToken = '') {
    $url = $GLOBALS['firebaseUrl'] . $path . '.json';
    $headers = ['Content-Type: application/json'];
    if ($authToken) {
        $headers[] = 'Authorization: Bearer ' . $authToken;
    }

    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'PUT');
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));

    $response = curl_exec($ch);
    curl_close($ch);

    return json_decode($response, true);
}

// Function to make a DELETE request to Firebase
function firebaseDelete($path, $authToken = '') {
    $url = $GLOBALS['firebaseUrl'] . $path . '.json';
    $headers = [];
    if ($authToken) {
        $headers[] = 'Authorization: Bearer ' . $authToken;
    }

    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'DELETE');
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);

    $response = curl_exec($ch);
    curl_close($ch);

    return json_decode($response, true);
}
/*
// Example usage:

// Read data from Firebase
$data = firebaseGet('path/to/data', $authToken);
var_dump($data);

// Write data to Firebase
$newData = ['name' => 'John', 'age' => 30];
$response = firebasePut('path/to/data', $newData, $authToken);
var_dump($response);

// Delete data from Firebase
$response = firebaseDelete('path/to/data', $authToken);
var_dump($response);
*/
