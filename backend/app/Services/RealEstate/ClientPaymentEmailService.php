<?php

namespace App\Services\RealEstate;

use App\Mail\ClientPaymentUpdateMail;
use App\Models\Client;
use App\Models\PaystackClientTransaction;
use App\Models\PaymentProofSubmission;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class ClientPaymentEmailService
{
    public function sendProofSubmitted(PaymentProofSubmission $submission): void
    {
        $this->send($submission->client, $submission->payment_category, (string) $submission->amount, (string) $submission->transaction_reference, 'submitted');
    }

    public function sendPaystackSuccess(PaystackClientTransaction $transaction): void
    {
        $this->send($transaction->client, $transaction->category, (string) $transaction->amount, $transaction->reference, 'successful');
    }

    private function send(?Client $client, string $category, string $amount, string $reference, string $event): void
    {
        if (! $client?->email) {
            return;
        }

        try {
            Mail::to($client->email)->queue(new ClientPaymentUpdateMail($client, $category, $amount, $reference, $event));
        } catch (Throwable $exception) {
            Log::error('Unable to queue client payment update email.', [
                'client_id' => $client->id,
                'event' => $event,
                'reference' => $reference,
                'exception' => $exception->getMessage(),
            ]);
        }
    }
}
