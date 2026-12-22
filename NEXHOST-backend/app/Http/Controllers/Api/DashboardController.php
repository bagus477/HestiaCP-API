<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\DnsZone;
use App\Models\HostingDatabase;
use App\Models\User;
use App\Models\Website;
use App\Services\ServerMetrics;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    use ApiResponse;

    // GET /api/v1/dashboard
    public function index(Request $request, ServerMetrics $metrics)
    {
        $user    = $request->user();
        $isAdmin = $user->role === 'admin';

        // Admin melihat semua data, user biasa hanya miliknya sendiri
        $scope = fn (Builder $q) => $isAdmin ? $q : $q->where('user_id', $user->id);

        $data = [
            'stats' => [
                'total_pengguna' => $isAdmin ? $this->stat(User::query()) : null,
                'domain_web'     => $this->stat($scope(DnsZone::query())),
                'website_aktif'  => $this->stat($scope(Website::query())->where('status', 'active')),
                'total_database' => $this->stat($scope(HostingDatabase::query())),
            ],
            'recent_activities' => $this->formatLogs(
                $scope(ActivityLog::query())->with('user')->latest()->limit(5)->get()
            ),
            'updated_at' => now()->format('H:i:s'),
            'status'     => 'success',
        ];

        // Info server hanya untuk admin: pelanggan tidak boleh tahu IP dan kondisi server
        if ($isAdmin) {
            $data['server']    = $metrics->info();
            $data['resources'] = $metrics->resources();
            $data['services']  = $metrics->services();
        }

        return $this->success($data);
    }

    // GET /api/v1/dashboard/activities  ("Lihat Semua")
    public function activities(Request $request)
    {
        $user = $request->user();

        $query = ActivityLog::query()->with('user')->latest();
        if ($user->role !== 'admin') {
            $query->where('user_id', $user->id);
        }

        $logs = $query->paginate(10);
        $logs->setCollection(collect($this->formatLogs($logs->getCollection())));

        return $this->success($logs);
    }

    // Total sekarang + persen pertumbuhan dibanding 30 hari lalu
    private function stat(Builder $query): array
    {
        $total    = (clone $query)->count();
        $previous = (clone $query)->where('created_at', '<', now()->subDays(30))->count();

        return [
            'total'  => $total,
            'growth' => $previous > 0 ? round(($total - $previous) / $previous * 100, 1) : null,
        ];
    }

    private function formatLogs($logs): array
    {
        return $logs->map(fn ($l) => [
            'id'          => $l->id,
            'waktu'       => $l->created_at->format('d/m/Y, H:i:s'),
            'aktivitas'   => $l->description,
            'pengguna'    => $l->user?->name ?? 'Sistem',
        ])->values()->all();
    }
}
