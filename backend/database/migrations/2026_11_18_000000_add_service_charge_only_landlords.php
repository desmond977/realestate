<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('rental_properties', function (Blueprint $table): void {
            $table->foreignId('landlord_client_id')->nullable()->after('property_id')->constrained('clients')->cascadeOnUpdate()->restrictOnDelete();
            $table->date('active_since')->nullable()->after('landlord_client_id');
            $table->index(['tenant_id', 'landlord_client_id', 'active_since'], 'rental_properties_landlord_active_idx');
        });

        if (DB::connection()->getDriverName() === 'sqlite') {
            DB::statement('PRAGMA foreign_keys = OFF');
            Schema::create('service_charges_replacement', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('category_id')->constrained('service_charge_categories')->cascadeOnUpdate()->restrictOnDelete();
                $table->foreignId('rental_agreement_id')->nullable()->constrained()->cascadeOnUpdate()->restrictOnDelete();
                $table->foreignId('rental_property_id')->constrained()->cascadeOnUpdate()->restrictOnDelete();
                $table->foreignId('client_id')->constrained()->cascadeOnUpdate()->restrictOnDelete();
                $table->string('description')->nullable();
                $table->date('billing_period_start');
                $table->date('billing_period_end');
                $table->char('billing_month', 7)->nullable();
                $table->date('billing_date');
                $table->date('due_date');
                $table->decimal('amount_due', 15, 2);
                $table->text('notes')->nullable();
                $table->unsignedBigInteger('tenant_id')->nullable()->default(1)->index();
                $table->timestamps();
                $table->softDeletes();
                $table->index(['tenant_id', 'due_date'], 'sc_replacement_tenant_due_idx');
                $table->index(['rental_agreement_id', 'billing_period_start', 'billing_period_end'], 'sc_replacement_agreement_period_idx');
                $table->index(['client_id', 'category_id'], 'sc_replacement_client_category_idx');
                $table->index(['tenant_id', 'billing_month'], 'sc_replacement_tenant_month_idx');
                $table->unique(['tenant_id', 'rental_property_id', 'client_id', 'category_id', 'billing_month'], 'sc_replacement_category_month_unique');
            });
            DB::table('service_charges_replacement')->insertUsing(
                ['id', 'category_id', 'rental_agreement_id', 'rental_property_id', 'client_id', 'description', 'billing_period_start', 'billing_period_end', 'billing_month', 'billing_date', 'due_date', 'amount_due', 'notes', 'tenant_id', 'created_at', 'updated_at', 'deleted_at'],
                DB::table('service_charges')->select(['id', 'category_id', 'rental_agreement_id', 'rental_property_id', 'client_id', 'description', 'billing_period_start', 'billing_period_end', 'billing_month', 'billing_date', 'due_date', 'amount_due', 'notes', 'tenant_id', 'created_at', 'updated_at', 'deleted_at'])
            );
            Schema::drop('service_charges');
            Schema::rename('service_charges_replacement', 'service_charges');
            DB::statement('PRAGMA foreign_keys = ON');
        } else {
            DB::statement('ALTER TABLE service_charges MODIFY rental_agreement_id BIGINT UNSIGNED NULL');
        }
    }

    public function down(): void
    {
        Schema::table('rental_properties', function (Blueprint $table): void {
            $table->dropIndex('rental_properties_landlord_active_idx');
            $table->dropConstrainedForeignId('landlord_client_id');
            $table->dropColumn('active_since');
        });
    }
};
