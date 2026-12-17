<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class CuratedCollection extends Model
{
    protected $fillable = ['title', 'description', 'position', 'is_published'];

    protected function casts(): array
    {
        return ['is_published' => 'boolean'];
    }

    public function songs(): BelongsToMany
    {
        return $this->belongsToMany(Song::class, 'curated_collection_songs')
            ->withPivot('position')
            ->orderByPivot('position');
    }
}
