<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserSetting extends Model
{
    /** Allowed keys and their defaults. Unknown keys are rejected by validation. */
    public const DEFAULTS = [
        'autoplayNext' => true,
        'historyEnabled' => true,
        'searchHistoryEnabled' => true,
        'shortcutsEnabled' => true,
        'seekStep' => 10,
    ];

    protected $fillable = ['settings_json'];

    protected function casts(): array
    {
        return ['settings_json' => 'array'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
