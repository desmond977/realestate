<?php

namespace App\Mail;

use App\Models\Client;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ClientPaymentUpdateMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly Client $client,
        public readonly string $category,
        public readonly string $amount,
        public readonly string $reference,
        public readonly string $event,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->event === 'successful'
            ? 'Payment successful'
            : 'Payment submitted for review');
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.client-payment-update',
            text: 'emails.plain.client-payment-update',
            with: [
                'client' => $this->client,
                'category' => $this->category === 'rental' ? 'rent' : 'service charge',
                'amount' => $this->amount,
                'reference' => $this->reference,
                'event' => $this->event,
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
