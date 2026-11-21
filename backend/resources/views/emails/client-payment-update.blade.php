<p>Hello {{ $client->full_name }},</p>

@if ($event === 'successful')
    <p>Your Paystack {{ $category }} payment of NGN {{ number_format((float) $amount, 2) }} was successful.</p>
    <p>Reference: {{ $reference }}</p>
    <p>The payment has been recorded in your TerraOps account.</p>
@else
    <p>Your {{ $category }} payment proof for NGN {{ number_format((float) $amount, 2) }} was uploaded successfully and submitted for admin review.</p>
    <p>Reference: {{ $reference }}</p>
    <p>We’ll email you again after it has been approved or rejected.</p>
@endif
