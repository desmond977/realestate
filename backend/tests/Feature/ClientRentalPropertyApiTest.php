<?php

namespace Tests\Feature;

use App\Enums\RentalFrequency;
use App\Models\Client;
use App\Models\CompanySetting;
use App\Models\Property;
use App\Models\RentalProperty;
use App\Models\RentalPayment;
use App\Models\RentalPaymentPeriod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClientRentalPropertyApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_sees_only_their_active_rental_properties(): void
    {
        $client = Client::factory()->create(['first_name' => 'Ada', 'last_name' => 'Tenant']);
        $otherClient = Client::factory()->create();
        $property = Property::factory()->create([
            'title' => 'Garden Residence',
            'location' => 'Ikeja',
            'image' => 'properties/garden-residence.jpg',
        ]);
        $rentalProperty = RentalProperty::query()->create([
            'property_id' => $property->id,
            'name' => 'Garden Residence, Flat 2',
            'location' => 'Ikeja, Lagos',
        ]);
        $activeAgreement = $rentalProperty->agreements()->create([
            'client_id' => $client->id,
            'rental_amount' => 250000,
            'rental_frequency' => RentalFrequency::Monthly,
            'lease_start_date' => '2026-01-01',
            'lease_end_date' => '2026-12-31',
            'status' => 'active',
        ]);
        $rentalProperty->agreements()->create([
            'client_id' => $client->id,
            'rental_amount' => 200000,
            'rental_frequency' => RentalFrequency::Monthly,
            'lease_start_date' => '2025-01-01',
            'lease_end_date' => '2025-12-31',
            'status' => 'expired',
        ]);
        $rentalProperty->agreements()->create([
            'client_id' => $otherClient->id,
            'rental_amount' => 300000,
            'rental_frequency' => RentalFrequency::Monthly,
            'lease_start_date' => '2026-01-01',
            'lease_end_date' => '2026-12-31',
            'status' => 'active',
        ]);
        Property::factory()->create(['title' => 'Vacant Sales Listing']);

        Sanctum::actingAs($client);

        $this->getJson('/api/v1/client/rental-properties')
            ->assertOk()
            ->assertJsonCount(1, 'data.properties')
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.properties.0.rental_id', $activeAgreement->id)
            ->assertJsonPath('data.properties.0.status', 'active')
            ->assertJsonPath('data.properties.0.rental_property.name', 'Garden Residence, Flat 2')
            ->assertJsonPath('data.properties.0.rental_property.property.title', 'Garden Residence')
            ->assertJsonPath('data.properties.0.tenant.full_name', 'Ada Tenant');
    }

    public function test_landlord_sees_service_charge_property_with_active_since_and_no_rent_data(): void
    {
        $landlord = Client::factory()->create();
        $property = Property::factory()->create(['title' => 'Landlord Managed Home']);
        RentalProperty::query()->create([
            'property_id' => $property->id,
            'landlord_client_id' => $landlord->id,
            'active_since' => '2026-03-12',
        ]);

        Sanctum::actingAs($landlord);

        $this->getJson('/api/v1/client/rental-properties')
            ->assertOk()
            ->assertJsonCount(1, 'data.properties')
            ->assertJsonPath('data.properties.0.service_charge_only', true)
            ->assertJsonPath('data.properties.0.active_since', '2026-03-12')
            ->assertJsonPath('data.properties.0.rental_property.property.title', 'Landlord Managed Home')
            ->assertJsonMissingPath('data.properties.0.rental_amount')
            ->assertJsonMissingPath('data.properties.0.lease_start_date');
    }

    public function test_client_can_view_service_charge_properties_when_tenant_management_is_disabled(): void
    {
        $resident = Client::factory()->create();
        $property = Property::factory()->create(['title' => 'Resident Service Property']);
        RentalProperty::query()->create([
            'property_id' => $property->id,
            'landlord_client_id' => $resident->id,
            'active_since' => '2026-02-14',
        ]);
        CompanySetting::query()->create([
            'target_type' => 'monthly',
            'target_amount' => 100000,
            'rental_management_enabled' => true,
            'tenant_management_enabled' => false,
        ]);

        Sanctum::actingAs($resident);

        $this->getJson('/api/v1/client/rental-properties')
            ->assertOk()
            ->assertJsonCount(1, 'data.properties')
            ->assertJsonPath('data.properties.0.service_charge_only', true)
            ->assertJsonPath('data.properties.0.active_since', '2026-02-14')
            ->assertJsonPath('data.properties.0.rental_property.property.title', 'Resident Service Property')
            ->assertJsonMissingPath('data.properties.0.rental_amount');
    }

    public function test_rental_properties_require_client_authentication_and_enabled_rental_module(): void
    {
        $this->getJson('/api/v1/client/rental-properties')->assertUnauthorized();

        Sanctum::actingAs(Client::factory()->create());
        CompanySetting::query()->create([
            'target_type' => 'monthly',
            'target_amount' => 100000,
            'rental_management_enabled' => false,
        ]);

        $this->getJson('/api/v1/client/rental-properties')->assertForbidden();
    }

    public function test_client_rental_properties_include_confirmed_rent_totals_and_next_unpaid_due_date(): void
    {
        $client = Client::factory()->create();
        $rentalProperty = RentalProperty::query()->create(['name' => 'Payment Summary Home']);
        $agreement = $rentalProperty->agreements()->create([
            'client_id' => $client->id,
            'rental_amount' => 250000,
            'rental_frequency' => RentalFrequency::Monthly,
            'lease_start_date' => now()->subMonths(2)->toDateString(),
            'lease_end_date' => now()->addMonths(9)->toDateString(),
            'status' => 'active',
        ]);

        $paidPeriod = RentalPaymentPeriod::query()->create([
            'rental_agreement_id' => $agreement->id,
            'period_start' => now()->subMonth()->startOfMonth()->toDateString(),
            'period_end' => now()->subMonth()->endOfMonth()->toDateString(),
            'due_date' => now()->subMonth()->startOfMonth()->toDateString(),
            'amount_due' => 250000,
        ]);
        $nextPeriod = RentalPaymentPeriod::query()->create([
            'rental_agreement_id' => $agreement->id,
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
            'due_date' => now()->startOfMonth()->toDateString(),
            'amount_due' => 250000,
        ]);
        RentalPayment::query()->create([
            'rental_payment_period_id' => $paidPeriod->id,
            'amount' => 250000,
            'paid_at' => now(),
            'payment_method' => 'bank_transfer',
            'status' => 'confirmed',
        ]);

        Sanctum::actingAs($client);

        $this->getJson('/api/v1/client/rental-properties')
            ->assertOk()
            ->assertJsonPath('data.properties.0.rent_amount_due', 500000)
            ->assertJsonPath('data.properties.0.rent_amount_paid', 250000)
            ->assertJsonPath('data.properties.0.next_rent_due_date', $nextPeriod->due_date->toDateString());
    }
}
