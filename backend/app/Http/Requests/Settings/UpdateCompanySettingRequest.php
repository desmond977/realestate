<?php

namespace App\Http\Requests\Settings;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCompanySettingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'company_name' => ['nullable', 'string', 'max:255'],
            'company_email' => ['nullable', 'email', 'max:255'],
            'company_phone' => ['nullable', 'string', 'max:50'],
            'company_address' => ['nullable', 'string'],
            'company_logo' => ['nullable', 'string'],
            'target_type' => ['required', Rule::in(['weekly', 'monthly', 'yearly'])],
            'target_amount' => ['required', 'numeric', 'min:0'],
            'theme_mode' => ['nullable', Rule::in(['light', 'dark', 'system'])],
            'brand_color' => ['nullable', 'regex:/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/'],
            'rental_management_enabled' => ['sometimes', 'boolean'],
            'tenant_management_enabled' => ['sometimes', 'boolean'],
            'real_estate_management_enabled' => ['sometimes', 'boolean'],
        ];
    }
}
