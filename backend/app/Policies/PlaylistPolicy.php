<?php

namespace App\Policies;

use App\Models\Playlist;
use App\Models\User;

/** Business rule 1: users access only their own playlists. Admins included. */
class PlaylistPolicy
{
    public function view(User $user, Playlist $playlist): bool
    {
        return $playlist->user_id === $user->id;
    }

    public function update(User $user, Playlist $playlist): bool
    {
        return $playlist->user_id === $user->id;
    }

    public function delete(User $user, Playlist $playlist): bool
    {
        return $playlist->user_id === $user->id;
    }
}
