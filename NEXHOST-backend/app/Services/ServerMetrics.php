<?php

namespace App\Services;

class ServerMetrics
{
    // Informasi Server
    public function info(): array
    {
        $hostname = gethostname() ?: 'unknown';

        return [
            'hostname'       => $hostname,
            'os'             => $this->osName(),
            'ip_address'     => config('nexhost.server_ip') ?: gethostbyname($hostname),
            'virtualization' => $this->virtualization(),
        ];
    }

    // Penggunaan Sumber Daya (persen 0-100)
    public function resources(): array
    {
        // CPU dan jaringan itu laju, jadi diambil 2 kali lalu dibandingkan
        $t0 = microtime(true);
        $cpuA = $this->cpuTimes();
        $netA = $this->netBytes();
        usleep(250000);
        $cpuB = $this->cpuTimes();
        $netB = $this->netBytes();
        $elapsed = max(microtime(true) - $t0, 0.001);

        $total = $cpuB[0] - $cpuA[0];
        $idle  = $cpuB[1] - $cpuA[1];
        $cpu   = $total > 0 ? (1 - $idle / $total) * 100 : 0;

        $mem = $this->memInfo();
        $ram = ($mem['MemTotal'] ?? 0) > 0
            ? (1 - ($mem['MemAvailable'] ?? 0) / $mem['MemTotal']) * 100 : 0;

        $diskTotal = @disk_total_space('/') ?: 0;
        $diskFree  = @disk_free_space('/') ?: 0;
        $disk = $diskTotal > 0 ? (1 - $diskFree / $diskTotal) * 100 : 0;

        $bitsPerSec = (($netB - $netA) * 8) / $elapsed;
        $net = $bitsPerSec / (config('nexhost.network_mbps') * 1_000_000) * 100;

        return [
            'cpu'     => $this->pct($cpu),
            'ram'     => $this->pct($ram),
            'disk'    => $this->pct($disk),
            'network' => $this->pct($net),
        ];
    }

    // Status Layanan Server
    public function services(): array
    {
        $result = [];

        foreach (config('nexhost.services') as $key => $s) {
            $conn = @fsockopen($s['host'], $s['port'], $errno, $errstr, 0.3);
            if ($conn) {
                fclose($conn);
            }

            $result[] = [
                'key'    => $key,
                'name'   => $s['label'],
                'port'   => $s['port'],
                'active' => (bool) $conn,
            ];
        }

        return $result;
    }

    private function pct(float $v): int
    {
        return (int) max(0, min(100, round($v)));
    }

    private function osName(): string
    {
        $txt = @file_get_contents('/etc/os-release') ?: '';

        return preg_match('/^PRETTY_NAME="?([^"\n]+)"?/m', $txt, $m) ? $m[1] : PHP_OS_FAMILY;
    }

    private function virtualization(): string
    {
        if ($v = config('nexhost.virtualization')) {
            return $v;
        }
        if (file_exists('/proc/sys/fs/binfmt_misc/WSLInterop')) {
            return 'WSL';
        }

        $out = strtolower(trim((string) @shell_exec('systemd-detect-virt 2>/dev/null')));

        return match (true) {
            $out === ''     => 'Tidak terdeteksi',
            $out === 'none' => 'Bare metal',
            default         => strtoupper($out),
        };
    }

    // [total waktu CPU, waktu idle] dari /proc/stat
    private function cpuTimes(): array
    {
        $txt   = @file_get_contents('/proc/stat') ?: '';
        $line  = strtok($txt, "\n") ?: '';
        $parts = preg_split('/\s+/', trim($line));
        array_shift($parts); // buang kata "cpu"
        $p = array_map('intval', $parts);

        return [array_sum(array_slice($p, 0, 8)), ($p[3] ?? 0) + ($p[4] ?? 0)];
    }

    private function memInfo(): array
    {
        $txt = @file_get_contents('/proc/meminfo') ?: '';
        preg_match_all('/^(\w+):\s+(\d+)/m', $txt, $m);

        return $m[1] ? array_map('intval', array_combine($m[1], $m[2])) : [];
    }

    // Total byte masuk+keluar semua interface selain loopback
    private function netBytes(): int
    {
        $txt = @file_get_contents('/proc/net/dev') ?: '';
        $sum = 0;

        foreach (array_slice(explode("\n", $txt), 2) as $line) {
            if (! str_contains($line, ':')) {
                continue;
            }
            [$iface, $data] = explode(':', $line, 2);
            if (trim($iface) === 'lo') {
                continue;
            }
            $f = preg_split('/\s+/', trim($data));
            $sum += (int) ($f[0] ?? 0) + (int) ($f[8] ?? 0);
        }

        return $sum;
    }
}
