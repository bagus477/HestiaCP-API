<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ActivityController extends Controller
{
    use ApiResponse;

    // GET /api/v1/dashboard/activities?search=&kategori=&per_page=
    public function index(Request $request)
    {
        $request->validate([
            'search'   => ['nullable', 'string', 'max:100'],
            'kategori' => ['nullable', Rule::in(array_merge(['semua'], array_keys(ActivityLog::CATEGORIES)))],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $user  = $request->user();
        $query = ActivityLog::query()->with('user')->orderByDesc('created_at')->orderByDesc('id');

        // Admin melihat semua, user biasa hanya aktivitasnya sendiri
        if ($user->role !== 'admin') {
            $query->where('user_id', $user->id);
        }

        if ($kategori = $request->query('kategori')) {
            ActivityLog::applyCategory($query, $kategori);
        }

        if ($s = $request->query('search')) {
            $query->where(function ($w) use ($s) {
                $w->where('description', 'like', "%{$s}%")
                  ->orWhere('detail', 'like', "%{$s}%")
                  ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$s}%")
                                                    ->orWhere('username', 'like', "%{$s}%"));
            });
        }

        $logs = $query->paginate((int) $request->query('per_page', 10));
        $logs->setCollection($logs->getCollection()->map(fn ($l) => $this->format($l)));

        return $this->success([
            'filters' => collect(ActivityLog::CATEGORIES)
                ->map(fn ($label, $value) => ['value' => $value, 'label' => $label])
                ->prepend(['value' => 'semua', 'label' => 'Semua Aktivitas'])
                ->values(),
            'activities' => $logs,
        ]);
    }

    private function format(ActivityLog $l): array
    {
        $nama = $l->user?->name ?? 'Sistem';

        return [
            'id'          => $l->id,
            'judul'       => $l->description,
            'detail'      => $l->detail ?? "Oleh {$nama}",
            'kategori'    => ActivityLog::categoryOf($l->action),
            'waktu_label' => $this->waktuLabel($l->created_at),
            'waktu'       => $l->created_at->format('d/m/Y, H:i:s'),
            'pengguna'    => $nama,
        ];
    }

    // "Hari ini, 16:40" / "Kemarin, 10:00" / "05/12/2026, 10:00"
    private function waktuLabel($t): string
    {
        return match (true) {
            $t->isToday()     => 'Hari ini, ' . $t->format('H:i'),
            $t->isYesterday() => 'Kemarin, ' . $t->format('H:i'),
            default           => $t->format('d/m/Y, H:i'),
        };
    }
}
