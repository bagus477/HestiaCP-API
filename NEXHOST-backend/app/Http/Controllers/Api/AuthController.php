<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    use ApiResponse;

    // POST /api/v1/auth/login
    public function login(Request $request)
    {
        $data = $request->validate([
            'username' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('username', $data['username'])->first();

        // Pesan sengaja sama untuk username salah maupun password salah,
        // supaya penyerang tidak bisa menebak username mana yang valid.
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return $this->error('Username atau password salah', 401);
        }

        if ($user->status !== 'active') {
            return $this->error('Akun Anda dinonaktifkan', 403);
        }

        $token = $user->createToken('nexhost-panel')->plainTextToken;
        \App\Models\ActivityLog::record($user->id, "login", "Pengguna masuk ke panel");

        return $this->success([
            'token' => $token,
            'user'  => $user->only(['id', 'name', 'username', 'email', 'role']),
        ], 'Login berhasil');
    }

    // GET /api/v1/auth/me
    public function me(Request $request)
    {
        return $this->success(
            $request->user()->only(['id', 'name', 'username', 'email', 'role', 'status'])
        );
    }

    // POST /api/v1/auth/logout
    public function logout(Request $request)
    {
        // Hapus hanya token yang sedang dipakai
        $request->user()->currentAccessToken()->delete();

        return $this->success(null, 'Logout berhasil');
    }
}
