<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password', 'role'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'health_consent_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /** @return HasOne<UserProfile, $this> */
    public function profile(): HasOne
    {
        return $this->hasOne(UserProfile::class);
    }

    /**
     * Deletes the user with everything that belongs to them; most tables cascade. Approved foods
     * stay in the global database without a reference to the user.
     */
    public function deleteAccount(): void
    {
        DB::transaction(function () {
            GlobalFoodItem::query()->where('submitted_by', $this->id)->whereNot('status', 'approved')->delete();
            $this->tokens()->delete();
            Password::deleteToken($this);
            $this->delete();
        });
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }
}
