<?php

return [
    // false = hanya mencatat di tabel, true = benar-benar CREATE/DROP di MariaDB
    'db_provision' => (bool) env('NEXHOST_DB_PROVISION', false),
    'db_admin' => [
        'host'     => env('NEXHOST_DB_ADMIN_HOST', '127.0.0.1'),
        'port'     => (int) env('NEXHOST_DB_ADMIN_PORT', 3307),
        'username' => env('NEXHOST_DB_ADMIN_USER', ''),
        'password' => env('NEXHOST_DB_ADMIN_PASSWORD', ''),
    ],

    'ns1' => env('NEXHOST_NS1', 'ns1.nexhost.id'),
    'ns2' => env('NEXHOST_NS2', 'ns2.nexhost.id'),

    // Kapasitas jaringan server (Mbps), dasar untuk persen "Jaringan"
    'network_mbps' => (int) env('NEXHOST_NETWORK_MBPS', 100),

    // Kosongkan untuk deteksi otomatis
    'server_ip'      => env('NEXHOST_SERVER_IP'),
    'virtualization' => env('NEXHOST_VIRTUALIZATION'),

    // Layanan yang dicek: dianggap Aktif kalau port-nya menerima koneksi
    'services' => [
        'web_server' => ['label' => 'Web Server',  'host' => '127.0.0.1', 'port' => (int) env('NEXHOST_PORT_WEB', 80)],
        'database'   => ['label' => 'Database',    'host' => '127.0.0.1', 'port' => (int) env('NEXHOST_PORT_DB', env('DB_PORT', 3306))],
        'dns_server' => ['label' => 'DNS Server',  'host' => '127.0.0.1', 'port' => (int) env('NEXHOST_PORT_DNS', 53)],
        'mail_server'=> ['label' => 'Mail Server', 'host' => '127.0.0.1', 'port' => (int) env('NEXHOST_PORT_MAIL', 25)],
        'ssh'        => ['label' => 'SSH Service', 'host' => '127.0.0.1', 'port' => (int) env('NEXHOST_PORT_SSH', 22)],
    ],

    'admin' => [
        'password' => env('NEXHOST_ADMIN_PASSWORD', ''),
    ],
];
