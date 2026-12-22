<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DeleteAccountRequest;
use App\Http\Requests\ForgotPasswordRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\ResetPasswordRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::query()->where('email', $request->validated('email'))->first();

        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Diese Zugangsdaten sind ungültig.'],
            ]);
        }

        // Logging in uploads health data, which needs provable consent (Art. 7 and 9 GDPR).
        if ($request->boolean('health_consent')) {
            $user->forceFill(['health_consent_at' => now()])->save();
        } elseif (! $user->health_consent_at) {
            throw ValidationException::withMessages([
                'health_consent' => ['Bitte stimme der Speicherung deiner Gesundheitsdaten zu.'],
            ]);
        }

        $token = $user->createToken('pwa')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => new UserResource($user),
        ]);
    }

    public function logout(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $user->currentAccessToken()->delete();

        return response()->noContent();
    }

    /** Logs the user out everywhere except on the device making the request. */
    public function destroyOtherSessions(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $revoked = $user->tokens()->whereKeyNot($user->currentAccessToken()->getKey())->delete();

        return response()->json(['revoked' => $revoked]);
    }

    /** Deletes the user's own account and all of its data on the server. */
    public function destroyAccount(DeleteAccountRequest $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        if (! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages(['password' => ['Das Passwort ist falsch.']]);
        }

        abort_if(
            $user->isAdmin() && User::query()->where('role', 'admin')->count() === 1,
            409,
            'Du bist der einzige Admin. Mach zuerst jemand anderen zum Admin.',
        );

        $user->deleteAccount();

        return response()->noContent();
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        Password::sendResetLink($request->only('email'));

        // Always a generic response, regardless of whether the email exists,
        // so this endpoint can't be used to enumerate registered accounts.
        return response()->json([
            'message' => 'Falls ein Konto mit dieser E-Mail existiert, wurde ein Link zum Zurücksetzen verschickt.',
        ]);
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::reset(
            $request->only('email', 'password', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => Hash::make($password)])->save();
                $user->tokens()->delete();
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }

        return response()->json(['message' => 'Passwort erfolgreich zurückgesetzt.']);
    }
}
