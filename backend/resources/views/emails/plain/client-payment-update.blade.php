Hello {{ $client->full_name }},

@if ($event === 'successful')
Your Paystack {{ $category }} payment of NGN {{ number_format((float) $amount, 2) }} was successful.
Reference: {{ $reference }}
The payment has been recorded in your TerraOps account.
@else
Your {{ $category }} payment proof for NGN {{ number_format((float) $amount, 2) }} was uploaded successfully and submitted for admin review.
Reference: {{ $reference }}
We’ll email you again after it has been approved or rejected.
@endif
