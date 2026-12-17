<?php

namespace App\Services\YouTube;

use RuntimeException;

class YouTubeException extends RuntimeException
{
    public function __construct(string $message, public readonly string $errorCode, public readonly int $status = 503)
    {
        parent::__construct($message);
    }
}
