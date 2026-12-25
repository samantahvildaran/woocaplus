<?php

defined('ABSPATH') || exit;

class WoocaPlus_Loyalty_Security
{

  /**
   * تولید HMAC Signature برای درخواست‌های API
   */
  public static function generate_signature($method, $endpoint, $body, $timestamp, $nonce)
  {
    $token = WoocaPlus_Loyalty_Settings::get_api_token();
    $message = $method . '|' . $endpoint . '|' . $timestamp . '|' . $nonce . '|' . json_encode($body);
    return hash_hmac('sha256', $message, $token);
  }

  /**
   * رمزنگاری داده با AES-256-CBC
   */
  public static function encrypt($data)
  {
    return openssl_encrypt(
      $data,
      'AES-256-CBC',
      wp_salt('auth'),
      0,
      substr(wp_salt('secure_auth'), 0, 16)
    );
  }

  /**
   * رمزگشایی داده با AES-256-CBC
   */
  public static function decrypt($data)
  {
    return openssl_decrypt(
      $data,
      'AES-256-CBC',
      wp_salt('auth'),
      0,
      substr(wp_salt('secure_auth'), 0, 16)
    );
  }

  /**
   * تولید Nonce یکتا
   */
  public static function generate_nonce()
  {
    return wp_generate_uuid4();
  }
}