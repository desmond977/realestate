<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CompanySettingResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'company_name' => $this->company_name,
            'company_email' => $this->company_email,
            'company_phone' => $this->company_phone,
            'company_address' => $this->company_address,
            'company_logo' => $this->company_logo,
            'target_type' => $this->target_type,
            'target_amount' => (float) $this->target_amount,
            'theme_mode' => $this->theme_mode,
            'brand_color' => $this->brand_color,
            'rental_management_enabled' => (bool) $this->rental_management_enabled,
            'tenant_management_enabled' => (bool) $this->tenant_management_enabled,
            'real_estate_management_enabled' => (bool) $this->real_estate_management_enabled,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
