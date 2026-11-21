<?php

namespace App\Http\Middleware;

use App\Models\CompanySetting;
use App\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureClientDirectoryEnabled
{
    public function handle(Request $request, Closure $next): Response
    {
        $settings = CompanySetting::query()->first();
        $realEstateEnabled = $settings?->real_estate_management_enabled ?? true;
        $adminRentalAccess = $request->user()?->role === UserRole::Admin
            && ($settings?->rental_management_enabled ?? true);

        abort_unless($realEstateEnabled || $adminRentalAccess, 403, 'Real Estate Management is disabled.');

        return $next($request);
    }
}
