<?php

namespace App\Http\Controllers\Api\V1\Client;

use App\Enums\RentalStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyResource;
use App\Models\RentalAgreement;
use App\Models\CompanySetting;
use App\Models\RentalProperty;
use App\Models\RentalPaymentPeriod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RentalPropertyController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $agreements = RentalAgreement::query()
            ->when(!(bool) (CompanySetting::query()->value('tenant_management_enabled') ?? true), fn ($query) => $query->whereRaw('1 = 0'))
            ->where('client_id', $request->user()->id)
            ->where('status', RentalStatus::Active->value)
            ->whereHas('rentalProperty')
            ->with(['rentalProperty.property', 'client'])
            ->withSum('paymentPeriods as rent_amount_due', 'amount_due')
            ->addSelect([
                'rent_amount_paid' => RentalPaymentPeriod::query()
                    ->join('rental_payments', 'rental_payments.rental_payment_period_id', '=', 'rental_payment_periods.id')
                    ->whereColumn('rental_payment_periods.rental_agreement_id', 'rental_agreements.id')
                    ->where('rental_payments.status', 'confirmed')
                    ->selectRaw('coalesce(sum(rental_payments.amount), 0)'),
                'next_rent_due_date' => RentalPaymentPeriod::query()
                    ->whereColumn('rental_payment_periods.rental_agreement_id', 'rental_agreements.id')
                    ->whereRaw('amount_due > (select coalesce(sum(rental_payments.amount), 0) from rental_payments where rental_payments.rental_payment_period_id = rental_payment_periods.id and rental_payments.status = ?)', ['confirmed'])
                    ->selectRaw('date(due_date)')
                    ->orderBy('due_date')
                    ->limit(1),
            ])
            ->orderByDesc('lease_start_date')
            ->get();

        $serviceChargeProperties = RentalProperty::query()
            ->where('landlord_client_id', $request->user()->id)
            ->whereNotIn('id', $agreements->pluck('rental_property_id'))
            ->with(['property', 'landlord'])
            ->orderByDesc('active_since')
            ->get();

        $properties = $agreements->map(function (RentalAgreement $agreement) {
            $rentalProperty = $agreement->rentalProperty;
            $property = $rentalProperty->property;

            return [
                'rental_id' => $agreement->id,
                'status' => $agreement->status?->value ?? $agreement->status,
                'rental_amount' => (float) $agreement->rental_amount,
                'rental_frequency' => $agreement->rental_frequency?->value ?? $agreement->rental_frequency,
                'lease_start_date' => $agreement->lease_start_date?->toDateString(),
                'lease_end_date' => $agreement->lease_end_date?->toDateString(),
                'rent_amount_due' => (float) ($agreement->rent_amount_due ?? 0),
                'rent_amount_paid' => (float) ($agreement->rent_amount_paid ?? 0),
                'next_rent_due_date' => $agreement->next_rent_due_date,
                'service_charge_only' => false,
                'rental_property' => [
                    'id' => $rentalProperty->id,
                    'name' => $rentalProperty->name ?: $property?->title ?: 'Rental property',
                    'location' => $rentalProperty->location ?: $property?->location,
                    'description' => $rentalProperty->description ?: $property?->description,
                    'property' => $property ? new PropertyResource($property) : null,
                ],
                'tenant' => $agreement->client ? [
                    'id' => $agreement->client->id,
                    'full_name' => $agreement->client->full_name,
                ] : null,
            ];
        });

        $properties = $properties->concat($serviceChargeProperties->map(function (RentalProperty $rentalProperty) {
            $property = $rentalProperty->property;

            return [
                'rental_id' => 'service-property-'.$rentalProperty->id,
                'status' => 'active',
                'service_charge_only' => true,
                'active_since' => $rentalProperty->active_since?->toDateString(),
                'rental_property' => [
                    'id' => $rentalProperty->id,
                    'name' => $rentalProperty->name ?: $property?->title ?: 'Rental property',
                    'location' => $rentalProperty->location ?: $property?->location,
                    'description' => $rentalProperty->description ?: $property?->description,
                    'property' => $property ? new PropertyResource($property) : null,
                ],
            ];
        }))->values();

        return response()->json([
            'data' => [
                'properties' => $properties,
                'total' => $properties->count(),
            ],
        ]);
    }
}
