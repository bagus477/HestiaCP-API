<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class ProfileController extends Controller
{
    use ApiResponse;

    // GET /api/v1/profile
    public function show(Request $request)
    {
        return $this->success($this->format($request));
    }

    // PUT /api/v1/profile  (ubah nama / email sendiri)
    public function update(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'name'  => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', 'max:255', 'unique:users,email,' . $user->id],
        ]);

        $user->update($data);
        ActivityLog::record($user->id, 'profile.updated', 'Profil diperbarui');

        return $this->success($this->format($request), 'Profil berhasil diperbarui');
    }

    // PUT /api/v1/profile/password  (ganti password sendiri)
    public function password(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password'         => ['required', 'string', 'min:8', 'different:current_password'],
        ]);

        if (! Hash::check($data['current_password'], $user->password)) {
            return $this->error('Password lama salah', 422);
        }

        $user->update(['password' => $data['password']]); // di-hash oleh cast

        // Perangkat lain ter-logout, perangkat yang sedang dipakai tetap masuk
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

        ActivityLog::record($user->id, 'profile.password', 'Password diganti');

        return $this->success(null, 'Password berhasil diganti');
    }

    private function format(Request $request): array
    {
        $u = $request->user()->load('package');

        return [
            'id'       => $u->id,
            'name'     => $u->name,
            'username' => $u->username,
            'email'    => $u->email,
            'role'     => $u->role,
            'status'   => $u->status,
            'package'  => $u->package?->name,
            'dibuat'   => $u->created_at?->format('d/m/y'),
        ];
    }
}
