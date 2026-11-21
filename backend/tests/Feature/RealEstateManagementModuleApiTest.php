<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RealEstateManagementModuleApiTest extends TestCase
{
    use RefreshDatabase;

    private function updateModules(bool $realEstate, bool $rental): void
    {
        $this->putJson('/api/v1/settings/company', [
            'target_type' => 'monthly',
            'target_amount' => 100000,
            'real_estate_management_enabled' => $realEstate,
            'rental_management_enabled' => $rental,
        ])->assertOk();
    }

    public function test_real_estate_toggle_blocks_core_routes_without_disabling_rental_routes(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->updateModules(false, true);

        $this->getJson('/api/v1/dashboard')->assertForbidden();
        $this->getJson('/api/v1/properties')->assertForbidden();
        $this->getJson('/api/v1/rentals')->assertOk();

        $this->updateModules(true, true);
        $this->getJson('/api/v1/properties')->assertOk();
    }

    public function test_rental_toggle_does_not_disable_real_estate_routes(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->updateModules(true, false);

        $this->getJson('/api/v1/properties')->assertOk();
        $this->getJson('/api/v1/rentals')->assertForbidden();
    }

    public function test_tenant_toggle_disables_rental_operations_but_preserves_service_charges(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->putJson('/api/v1/settings/company', [
            'target_type' => 'monthly',
            'target_amount' => 100000,
            'rental_management_enabled' => true,
            'tenant_management_enabled' => false,
        ])->assertOk()
            ->assertJsonPath('data.settings.rental_management_enabled', true)
            ->assertJsonPath('data.settings.tenant_management_enabled', false);

        $this->getJson('/api/v1/rentals')->assertForbidden();
        $this->getJson('/api/v1/rental-payment-periods')->assertForbidden();
        $this->getJson('/api/v1/service-charges')->assertOk();
    }

    public function test_disabling_rental_automatically_disables_tenant(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->putJson('/api/v1/settings/company', [
            'target_type' => 'monthly',
            'target_amount' => 100000,
            'rental_management_enabled' => false,
            'tenant_management_enabled' => true,
        ])->assertOk()
            ->assertJsonPath('data.settings.rental_management_enabled', false)
            ->assertJsonPath('data.settings.tenant_management_enabled', false);
    }

    public function test_admin_can_access_clients_with_rental_enabled_when_real_estate_is_disabled(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->putJson('/api/v1/settings/company', [
            'target_type' => 'monthly',
            'target_amount' => 100000,
            'real_estate_management_enabled' => false,
            'rental_management_enabled' => true,
            'tenant_management_enabled' => false,
        ])->assertOk();

        $this->getJson('/api/v1/clients')->assertOk();
    }
}
