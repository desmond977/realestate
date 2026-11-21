<?php

namespace App\Http\Middleware;

use App\Models\CompanySetting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantManagementEnabled
{
    public function handle(Request $request, Closure $next): Response
    {
        $settings = CompanySetting::query()->first();
        $enabled = ($settings?->rental_management_enabled ?? true)
            && ($settings?->tenant_management_enabled ?? true);

        abort_unless($enabled, 403, 'Tenant Management is disabled.');

        return $next($request);
    }
}
