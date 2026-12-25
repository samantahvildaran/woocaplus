<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'iranpayamak' => [
        'api_key' => env('IRANPAYAMAK_API_KEY'),
        'base_url' => env('IRANPAYAMAK_BASE_URL', 'https://api.iranpayamak.com/ws/v1'),
        'line_number' => env('IRANPAYAMAK_LINE_NUMBER', '50002178584000'),
        'reset_pattern_code' => env('IRANPAYAMAK_RESET_PATTERN_CODE', 'RJGFCi4ve7'),
    ],

];
