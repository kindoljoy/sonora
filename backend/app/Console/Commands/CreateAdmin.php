<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

use function Laravel\Prompts\password;
use function Laravel\Prompts\text;

/**
 * Creates (or promotes) an administrator without the demo seeder.
 * The password is asked interactively so it never lands in shell history.
 */
class CreateAdmin extends Command
{
    protected $signature = 'sonora:create-admin
        {--email= : Email admin}
        {--name= : Nama tampilan}
        {--promote-only : Hanya jadikan akun yang sudah terdaftar sebagai admin (non-interaktif)}';

    protected $description = 'Buat akun admin SONORA (atau jadikan akun yang ada sebagai admin)';

    public function handle(): int
    {
        $email = $this->option('email') ?: text('Email admin', required: true, validate: fn ($v) => filter_var($v, FILTER_VALIDATE_EMAIL) ? null : 'Format email tidak valid.');
        $email = strtolower(trim($email));

        $existing = User::where('email', $email)->first();
        if ($existing) {
            if (! $existing->isAdmin()) {
                $existing->forceFill(['role' => User::ROLE_ADMIN, 'status' => User::STATUS_ACTIVE])->save();
            }
            $this->info("{$email} sekarang admin.");

            return self::SUCCESS;
        }

        if ($this->option('promote-only')) {
            // Used at container start: the owner registers on the site first.
            $this->warn("{$email} belum terdaftar. Daftar dulu di situs, lalu restart layanan.");

            return self::SUCCESS;
        }

        $name = $this->option('name') ?: text('Nama tampilan', required: true);
        $pass = password('Kata sandi (min. 12 karakter)', required: true);

        $v = Validator::make(['password' => $pass], ['password' => ['required', Password::min(12)->letters()->numbers()]]);
        if ($v->fails()) {
            $this->error($v->errors()->first('password'));

            return self::FAILURE;
        }

        $user = User::create(['name' => $name, 'email' => $email, 'password' => Hash::make($pass)]);
        $user->forceFill(['role' => User::ROLE_ADMIN, 'email_verified_at' => now()])->save();

        $this->info("Admin {$email} dibuat.");

        return self::SUCCESS;
    }
}
