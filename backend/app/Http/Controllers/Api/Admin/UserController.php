<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return UserResource::collection(User::query()->orderBy('name')->get());
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        $user = User::query()->create([
            'name' => $request->validated('name'),
            'email' => $request->validated('email'),
            'password' => Hash::make($request->validated('password')),
            'role' => $request->validated('role'),
        ]);

        return (new UserResource($user))->response()->setStatusCode(201);
    }

    public function update(UpdateUserRequest $request, User $user): UserResource
    {
        $data = $request->validated();
        abort_if(
            $user->is($request->user()) && ($data['role'] ?? $user->role) !== $user->role,
            403,
            'Du kannst deine eigene Rolle nicht ändern.',
        );

        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        }

        $user->update($data);

        return new UserResource($user);
    }

    public function destroy(Request $request, User $user): Response
    {
        abort_if($user->is($request->user()), 403, 'Du kannst dein eigenes Konto nicht löschen.');

        $user->deleteAccount();

        return response()->noContent();
    }

    public function destroySessions(Request $request, User $user): JsonResponse
    {
        // Would end the admin's current session too; /auth/other-sessions keeps it.
        abort_if($user->is($request->user()), 403, 'Eigene Sitzungen kannst du in den Einstellungen beenden.');

        return response()->json(['revoked' => $user->tokens()->delete()]);
    }
}
