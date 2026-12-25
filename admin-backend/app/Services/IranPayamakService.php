<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class IranPayamakService
{
    public function sendPattern(string $mobile, string $patternCode, array $attributes): bool
    {
        $apiKey = config('services.iranpayamak.api_key');
        $baseUrl = config('services.iranpayamak.base_url');
        $lineNumber = config('services.iranpayamak.line_number');

        if (!$apiKey) {
            Log::warning("[MOCK] IranPayamak API key is empty. OTP attributes for {$mobile}: " . json_encode($attributes));
            return true;
        }

        try {
            $response = Http::withHeaders([
                'Accept' => 'application/json',
                'Api-Key' => $apiKey,
            ])->post("{$baseUrl}/sms/pattern", [
                'code' => $patternCode,
                'recipient' => $mobile,
                'attributes' => $attributes,
                'line_number' => $lineNumber,
                'number_format' => 'english',
            ]);

            $data = $response->json();

            if (($data['status'] ?? null) === 'success') {
                return true;
            }

            Log::error('IranPayamak SMS failed. response=' . json_encode($data));
            return false;
        } catch (\Exception $e) {
            Log::error('IranPayamak SMS error: ' . $e->getMessage());
            return false;
        }
    }
}
