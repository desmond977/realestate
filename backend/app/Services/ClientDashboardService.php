<?php

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Models\Client;
use Illuminate\Support\Collection;

class ClientDashboardService
{
    public function __construct(private readonly Client $client) {}

    public function getAllocations(): Collection
    {
        return $this->client->allocations()
            ->with(['property', 'realtor'])
            ->withSum([
                'payments as dashboard_confirmed_paid' => fn ($query) => $query
                    ->where('status', PaymentStatus::Confirmed->value),
            ], 'amount')
            ->latest('allocated_at')
            ->get()
            ->each(function ($allocation): void {
                $paid = (float) ($allocation->dashboard_confirmed_paid ?? 0);
                $balance = max(0, (float) $allocation->total_amount - $paid);
                $status = $allocation->status?->value ?? $allocation->status;

                if ($balance <= 0) {
                    $status = 'completed';
                } elseif ($status === 'completed') {
                    $status = 'active';
                }

                // Keep dashboard totals current without issuing a write for a read request.
                $allocation->forceFill([
                    'amount_paid' => $paid,
                    'balance' => $balance,
                    'status' => $status,
                ]);
            });
    }

    public function getDashboardSummary(): array
    {
        $allocations = $this->client->allocations()
            ->withSum([
                'payments as dashboard_confirmed_paid' => fn ($query) => $query
                    ->where('status', PaymentStatus::Confirmed->value),
            ], 'amount')
            ->get(['id', 'total_amount', 'status']);
        $confirmedPayments = $this->client->payments()
            ->where('status', PaymentStatus::Confirmed->value);

        $totalAllocated = (float) $allocations->sum('total_amount');
        $totalPaid = (float) $confirmedPayments->sum('amount');
        $outstanding = (float) $allocations->sum(fn ($allocation) => max(
            0,
            (float) $allocation->total_amount - (float) ($allocation->dashboard_confirmed_paid ?? 0),
        ));

        return [
            'total_properties' => $allocations->count(),
            'active_allocations' => $allocations
                ->filter(function ($allocation): bool {
                    $status = $allocation->status?->value ?? $allocation->status;
                    $balance = max(0, (float) $allocation->total_amount - (float) ($allocation->dashboard_confirmed_paid ?? 0));

                    if ($balance <= 0) {
                        $status = 'completed';
                    } elseif ($status === 'completed') {
                        $status = 'active';
                    }

                    return $status === 'active';
                })
                ->count(),
            'completed_allocations' => $allocations
                ->filter(fn ($allocation) => max(0, (float) $allocation->total_amount - (float) ($allocation->dashboard_confirmed_paid ?? 0)) <= 0)
                ->count(),
            'total_allocated' => $totalAllocated,
            'total_paid' => $totalPaid,
            'outstanding_balance' => $outstanding,
            'payment_progress' => $totalAllocated > 0
                ? round(min(100, ($totalPaid / $totalAllocated) * 100), 2)
                : 0,
            'receipts_count' => $this->client->receipts()->count(),
        ];
    }

    public function getRecentPayments(): Collection
    {
        return $this->client->payments()
            ->with(['allocation.property', 'property', 'receipt'])
            ->latest('paid_at')
            ->latest()
            ->limit(5)
            ->get();
    }

    public function getRecentReceipts(): Collection
    {
        return $this->client->receipts()
            ->with(['payment.allocation.property', 'payment.property'])
            ->latest('issued_at')
            ->latest('id')
            ->limit(5)
            ->get();
    }

    public function getRealtorRelationships(): Collection
    {
        $realtors = $this->client->realtors()->get();

        if ($this->client->realtor && ! $realtors->contains('id', $this->client->realtor->id)) {
            $realtors->prepend($this->client->realtor);
        }

        return $realtors->values();
    }

    public function getPaymentHistory(): array
    {
        $payments = $this->client->payments()
            ->with(['allocation.property', 'property', 'receipt'])
            ->latest('paid_at')
            ->latest()
            ->get();

        return [
            'payments' => $payments,
            'status_breakdown' => $payments->groupBy(fn ($payment) => $payment->status?->value ?? $payment->status)
                ->map(fn ($group) => $group->count()),
            'total_paid' => (float) $payments
                ->filter(fn ($payment) => ($payment->status?->value ?? $payment->status) === PaymentStatus::Confirmed->value)
                ->sum('amount'),
            'total_pending' => (float) $payments
                ->filter(fn ($payment) => ($payment->status?->value ?? $payment->status) === PaymentStatus::Pending->value)
                ->sum('amount'),
        ];
    }

    public function getReceipts(): Collection
    {
        return $this->client->receipts()
            ->with(['payment.allocation.property', 'payment.property'])
            ->latest('issued_at')
            ->latest('id')
            ->get();
    }

    public function getOutstandingBalances(): Collection
    {
        return $this->getAllocations()
            ->filter(fn ($allocation) => $allocation->outstandingAmount() > 0)
            ->map(fn ($allocation) => [
                'allocation_id' => $allocation->id,
                'property' => [
                    'id' => $allocation->property?->id,
                    'title' => $allocation->property?->title,
                    'location' => $allocation->property?->location,
                ],
                'original_price' => (float) ($allocation->original_price ?? $allocation->total_amount),
                'discount_type' => $allocation->discount_type,
                'discount_value' => (float) ($allocation->discount_value ?? 0),
                'discount_amount' => (float) ($allocation->discount_amount ?? 0),
                'total_amount' => (float) $allocation->total_amount,
                'final_payable_amount' => (float) $allocation->total_amount,
                'paid_amount' => $allocation->paidAmount(),
                'outstanding_amount' => $allocation->outstandingAmount(),
                'payment_progress' => $allocation->paymentProgress(),
                'status' => $allocation->status?->value ?? $allocation->status,
                'allocated_at' => $allocation->allocated_at?->toISOString(),
            ])
            ->values();
    }
}
