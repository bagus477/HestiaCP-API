<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;

class UserBulkController extends Controller
{
    use ApiResponse;

    // POST /api/v1/users/bulk   body: { "action": "suspend|activate|delete", "ids": [2,3] }
    public function handle(Request $request)
    {
        $data = $request->validate([
            'action' => ['required', 'in:suspend,activate,delete'],
            'ids'    => ['required', 'array', 'min:1', 'max:100'],
            'ids.*'  => ['integer', 'exists:users,id'],
        ]);

        $ids = array_values(array_unique($data['ids']));

        // Admin tidak boleh ikut terpilih, supaya tidak mengunci dirinya sendiri
        if (in_array($request->user()->id, $ids, true)) {
            return $this->error('Akun Anda sendiri tidak boleh ikut dipilih', 422);
        }

        $users = User::whereIn('id', $ids)->get();

        foreach ($users as $u) {
            match ($data['action']) {
                'suspend'  => $u->update(['status' => 'suspended']),
                'activate' => $u->update(['status' => 'active']),
                'delete'   => null,
            };

            if ($data['action'] !== 'activate') {
                $u->tokens()->delete(); // langsung ter-logout
            }
            if ($data['action'] === 'delete') {
                $u->delete();
            }
        }

        $label = ['suspend' => 'ditangguhkan', 'activate' => 'diaktifkan', 'delete' => 'dihapus'][$data['action']];
        ActivityLog::record($request->user()->id, "user.bulk_{$data['action']}", "{$users->count()} pengguna {$label}");

        return $this->success(['affected' => $users->count()], "{$users->count()} pengguna berhasil {$label}");
    }

    // PATCH /api/v1/users/{user}/password   (menu titik tiga: Reset password)
    public function resetPassword(Request $request, User $user)
    {
        $data = $request->validate(['password' => ['required', 'string', 'min:8']]);

        $user->update(['password' => $data['password']]); // di-hash oleh cast
        $user->tokens()->delete(); // sesi lama tidak berlaku lagi

        ActivityLog::record($request->user()->id, 'user.password', "Password pengguna {$user->username} direset");

        return $this->success(null, 'Password berhasil direset');
    }
}
