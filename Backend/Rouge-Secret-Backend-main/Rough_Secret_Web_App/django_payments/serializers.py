from rest_framework import serializers
from django.utils import timezone
from django.db import transaction
from django_rest_authentication.serializers import UserSerializer

from .models import (
    PaymentMethod, CoinPurchase, Subscription, SubscriptionPayment,
    PaymentGateway, PaymentTransaction, PaymentWebhook, PaymentRefund, SubscriptionPlan
)


# ========== PAYMENT METHOD SERIALIZERS ==========

class PaymentMethodSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = PaymentMethod
        fields = [
            'id', 'user', 'payment_type', 'is_default', 'is_active',
            'masked_number', 'card_brand', 'expiry_month', 'expiry_year',
            'gateway_token', 'gateway_customer_id', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'gateway_token', 'gateway_customer_id', 'created_at', 'updated_at']


class PaymentMethodCreateSerializer(serializers.ModelSerializer):
    # Sensitive fields for creation
    card_number = serializers.CharField(write_only=True, required=False)
    cvv = serializers.CharField(write_only=True, required=False)
    expiry_month = serializers.IntegerField(min_value=1, max_value=12)
    expiry_year = serializers.IntegerField(min_value=2024, max_value=2030)
    
    class Meta:
        model = PaymentMethod
        fields = [
            'payment_type', 'card_number', 'cvv', 'expiry_month', 'expiry_year',
            'is_default'
        ]
    
    def validate(self, data):
        payment_type = data.get('payment_type')
        
        if payment_type in ['credit_card', 'debit_card']:
            if not data.get('card_number'):
                raise serializers.ValidationError("Card number is required for card payments.")
            if not data.get('cvv'):
                raise serializers.ValidationError("CVV is required for card payments.")
        
        return data
    
    def create(self, validated_data):
        # Remove sensitive data before saving
        validated_data.pop('card_number', None)
        validated_data.pop('cvv', None)
        
        # Set masked number (last 4 digits)
        card_number = self.initial_data.get('card_number', '')
        if card_number:
            validated_data['masked_number'] = f"****{card_number[-4:]}"
        
        return super().create(validated_data)


class PaymentMethodUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating payment method"""
    
    class Meta:
        model = PaymentMethod
        fields = ['is_default', 'is_active']


# ========== COIN PURCHASE SERIALIZERS ==========

class CoinPurchaseSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    coin_package = serializers.SerializerMethodField()
    payment_method = PaymentMethodSerializer(read_only=True)
    
    class Meta:
        model = CoinPurchase
        fields = [
            'id', 'user', 'coin_package', 'payment_method', 'coins_amount',
            'usd_amount', 'status', 'transaction_id', 'gateway_transaction_id',
            'gateway_response', 'created_at', 'processed_at', 'completed_at',
            'refund_amount', 'refund_reason', 'refunded_at'
        ]
        read_only_fields = [
            'id', 'user', 'transaction_id', 'gateway_transaction_id',
            'gateway_response', 'created_at', 'processed_at', 'completed_at',
            'refund_amount', 'refund_reason', 'refunded_at'
        ]
    
    def get_coin_package(self, obj):
        return {
            'id': obj.coin_package.id,
            'name': obj.coin_package.name,
            'coins_amount': obj.coin_package.coins_amount,
            'price_usd': obj.coin_package.price_usd
        }


class CoinPurchaseCreateSerializer(serializers.ModelSerializer):
    package_id = serializers.IntegerField(write_only=True)
    payment_method_id = serializers.IntegerField(write_only=True, required=False)
    
    class Meta:
        model = CoinPurchase
        fields = ['package_id', 'payment_method_id', 'coins_amount', 'usd_amount']
    
    def validate_package_id(self, value):
        from django_rest_authentication.models import CoinPackage
        try:
            package = CoinPackage.objects.get(id=value, is_active=True)
            return package
        except CoinPackage.DoesNotExist:
            raise serializers.ValidationError("Invalid coin package.")
    
    def validate_payment_method_id(self, value):
        try:
            payment_method = PaymentMethod.objects.get(id=value, is_active=True)
            return payment_method
        except PaymentMethod.DoesNotExist:
            raise serializers.ValidationError("Invalid payment method.")
    
    def create(self, validated_data):
        package = validated_data.pop('package_id')
        payment_method = validated_data.pop('payment_method_id', None)
        
        # Generate transaction ID
        import uuid
        transaction_id = str(uuid.uuid4())
        
        return CoinPurchase.objects.create(
            coin_package=package,
            payment_method=payment_method,
            transaction_id=transaction_id,
            **validated_data
        )


# ========== SUBSCRIPTION SERIALIZERS ==========

class SubscriptionSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    payment_method = PaymentMethodSerializer(read_only=True)
    
    class Meta:
        model = Subscription
        fields = [
            'id', 'user', 'subscription_type', 'status', 'monthly_price',
            'payment_method', 'start_date', 'end_date', 'next_billing_date',
            'auto_renew', 'cancelled_at', 'features'
        ]
        read_only_fields = ['id', 'user', 'start_date', 'cancelled_at']


class SubscriptionCreateSerializer(serializers.ModelSerializer):
    payment_method_id = serializers.IntegerField(write_only=True, required=False)
    
    class Meta:
        model = Subscription
        fields = ['subscription_type', 'monthly_price', 'payment_method_id', 'auto_renew', 'features']
    
    def validate(self, data):
        subscription_type = data.get('subscription_type')
        monthly_price = data.get('monthly_price')
        
        # Validate subscription pricing
        if subscription_type == 'premium' and monthly_price < 9.99:
            raise serializers.ValidationError("Premium subscription must be at least $9.99/month.")
        elif subscription_type == 'vip' and monthly_price < 19.99:
            raise serializers.ValidationError("VIP subscription must be at least $19.99/month.")
        
        return data
    
    def create(self, validated_data):
        payment_method_id = validated_data.pop('payment_method_id', None)
        payment_method = None
        if payment_method_id:
            payment_method = PaymentMethod.objects.get(id=payment_method_id)
        
        # Set subscription dates
        start_date = timezone.now()
        end_date = start_date + timezone.timedelta(days=30)
        next_billing_date = end_date
        
        return Subscription.objects.create(
            payment_method=payment_method,
            start_date=start_date,
            end_date=end_date,
            next_billing_date=next_billing_date,
            **validated_data
        )


class SubscriptionUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating subscription"""
    
    class Meta:
        model = Subscription
        fields = ['auto_renew', 'features']


class SubscriptionCancelSerializer(serializers.ModelSerializer):
    """Serializer for cancelling subscription"""
    
    class Meta:
        model = Subscription
        fields = ['status', 'cancelled_at']
        read_only_fields = ['cancelled_at']


# ========== SUBSCRIPTION PAYMENT SERIALIZERS ==========

class SubscriptionPaymentSerializer(serializers.ModelSerializer):
    subscription = SubscriptionSerializer(read_only=True)
    payment_method = PaymentMethodSerializer(read_only=True)
    
    class Meta:
        model = SubscriptionPayment
        fields = [
            'id', 'subscription', 'payment_method', 'amount', 'status',
            'billing_period_start', 'billing_period_end', 'transaction_id',
            'gateway_transaction_id', 'due_date', 'paid_at', 'created_at'
        ]
        read_only_fields = ['id', 'transaction_id', 'gateway_transaction_id', 'created_at']


# ========== PAYMENT GATEWAY SERIALIZERS ==========

class PaymentGatewaySerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentGateway
        fields = [
            'id', 'name', 'gateway_type', 'is_active', 'is_test_mode',
            'supported_currencies', 'supported_payment_methods', 'config',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class PaymentGatewayCreateSerializer(serializers.ModelSerializer):
    api_key = serializers.CharField(write_only=True)
    secret_key = serializers.CharField(write_only=True)
    webhook_secret = serializers.CharField(write_only=True, required=False)
    
    class Meta:
        model = PaymentGateway
        fields = [
            'name', 'gateway_type', 'is_active', 'is_test_mode',
            'api_key', 'secret_key', 'webhook_secret',
            'supported_currencies', 'supported_payment_methods', 'config'
        ]


# ========== PAYMENT TRANSACTION SERIALIZERS ==========

class PaymentTransactionSerializer(serializers.ModelSerializer):
    payer = UserSerializer(read_only=True)
    payee = UserSerializer(read_only=True)
    payment_method = PaymentMethodSerializer(read_only=True)
    payment_gateway = PaymentGatewaySerializer(read_only=True)
    coin_purchase = CoinPurchaseSerializer(read_only=True)
    subscription_payment = SubscriptionPaymentSerializer(read_only=True)
    
    class Meta:
        model = PaymentTransaction
        fields = [
            'id', 'transaction_id', 'transaction_type', 'status', 'payer', 'payee',
            'amount', 'currency', 'coins_amount', 'payment_method', 'payment_gateway',
            'gateway_transaction_id', 'gateway_response', 'coin_purchase',
            'subscription_payment', 'created_at', 'processed_at', 'completed_at',
            'description', 'metadata'
        ]
        read_only_fields = [
            'id', 'transaction_id', 'gateway_transaction_id', 'gateway_response',
            'created_at', 'processed_at', 'completed_at'
        ]


class PaymentTransactionCreateSerializer(serializers.ModelSerializer):
    payer_id = serializers.IntegerField(write_only=True)
    payee_id = serializers.IntegerField(write_only=True, required=False)
    payment_method_id = serializers.IntegerField(write_only=True, required=False)
    payment_gateway_id = serializers.IntegerField(write_only=True, required=False)
    
    class Meta:
        model = PaymentTransaction
        fields = [
            'payer_id', 'payee_id', 'transaction_type', 'amount', 'currency',
            'coins_amount', 'payment_method_id', 'payment_gateway_id',
            'description', 'metadata'
        ]
    
    def create(self, validated_data):
        # Generate transaction ID
        import uuid
        transaction_id = str(uuid.uuid4())
        
        # Get related objects
        from django_rest_authentication.models import UserModel
        
        payer_id = validated_data.pop('payer_id')
        payee_id = validated_data.pop('payee_id', None)
        payment_method_id = validated_data.pop('payment_method_id', None)
        payment_gateway_id = validated_data.pop('payment_gateway_id', None)
        
        payer = UserModel.objects.get(id=payer_id)
        payee = UserModel.objects.get(id=payee_id) if payee_id else None
        payment_method = PaymentMethod.objects.get(id=payment_method_id) if payment_method_id else None
        payment_gateway = PaymentGateway.objects.get(id=payment_gateway_id) if payment_gateway_id else None
        
        return PaymentTransaction.objects.create(
            transaction_id=transaction_id,
            payer=payer,
            payee=payee,
            payment_method=payment_method,
            payment_gateway=payment_gateway,
            **validated_data
        )


# ========== PAYMENT WEBHOOK SERIALIZERS ==========

class PaymentWebhookSerializer(serializers.ModelSerializer):
    payment_gateway = PaymentGatewaySerializer(read_only=True)
    related_transaction = PaymentTransactionSerializer(read_only=True)
    
    class Meta:
        model = PaymentWebhook
        fields = [
            'id', 'payment_gateway', 'webhook_type', 'payload', 'headers',
            'is_processed', 'processed_at', 'processing_error', 'related_transaction',
            'created_at'
        ]
        read_only_fields = ['id', 'is_processed', 'processed_at', 'created_at']


class PaymentWebhookCreateSerializer(serializers.ModelSerializer):
    payment_gateway_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = PaymentWebhook
        fields = ['payment_gateway_id', 'webhook_type', 'payload', 'headers']
    
    def create(self, validated_data):
        payment_gateway_id = validated_data.pop('payment_gateway_id')
        payment_gateway = PaymentGateway.objects.get(id=payment_gateway_id)
        
        return PaymentWebhook.objects.create(
            payment_gateway=payment_gateway,
            **validated_data
        )


# ========== PAYMENT REFUND SERIALIZERS ==========

class PaymentRefundSerializer(serializers.ModelSerializer):
    original_transaction = PaymentTransactionSerializer(read_only=True)
    processed_by = UserSerializer(read_only=True)
    
    class Meta:
        model = PaymentRefund
        fields = [
            'id', 'original_transaction', 'refund_amount', 'refund_reason',
            'refund_description', 'status', 'gateway_refund_id', 'gateway_response',
            'requested_at', 'processed_at', 'completed_at', 'processed_by'
        ]
        read_only_fields = [
            'id', 'gateway_refund_id', 'gateway_response', 'requested_at',
            'processed_at', 'completed_at', 'processed_by'
        ]


class PaymentRefundCreateSerializer(serializers.ModelSerializer):
    original_transaction_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = PaymentRefund
        fields = ['original_transaction_id', 'refund_amount', 'refund_reason', 'refund_description']
    
    def validate(self, data):
        original_transaction_id = data.get('original_transaction_id')
        refund_amount = data.get('refund_amount')
        
        try:
            original_transaction = PaymentTransaction.objects.get(id=original_transaction_id)
            if refund_amount > original_transaction.amount:
                raise serializers.ValidationError("Refund amount cannot exceed original transaction amount.")
        except PaymentTransaction.DoesNotExist:
            raise serializers.ValidationError("Original transaction not found.")
        
        return data
    
    def create(self, validated_data):
        original_transaction_id = validated_data.pop('original_transaction_id')
        original_transaction = PaymentTransaction.objects.get(id=original_transaction_id)
        
        return PaymentRefund.objects.create(
            original_transaction=original_transaction,
            **validated_data
        )


class RefundUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentRefund
        fields = ['status', 'refund_amount', 'refund_reason', 'refund_description']


# ========== ENHANCED SERIALIZERS ==========

class PaymentHistorySerializer(serializers.Serializer):
    """Serializer for payment history"""
    transactions = PaymentTransactionSerializer(many=True, read_only=True)
    total_transactions = serializers.SerializerMethodField()
    total_amount = serializers.SerializerMethodField()
    total_coins = serializers.SerializerMethodField()
    
    def get_total_transactions(self, obj):
        return obj['transactions'].count()
    
    def get_total_amount(self, obj):
        return sum(t.amount for t in obj['transactions'] if t.status == 'completed')
    
    def get_total_coins(self, obj):
        return sum(t.coins_amount for t in obj['transactions'] if t.coins_amount and t.status == 'completed')


class PaymentMethodListSerializer(serializers.Serializer):
    """Serializer for payment methods listing"""
    payment_methods = PaymentMethodSerializer(many=True, read_only=True)
    default_method = PaymentMethodSerializer(read_only=True)
    total_methods = serializers.SerializerMethodField()
    
    def get_total_methods(self, obj):
        return obj['payment_methods'].count()


class SubscriptionHistorySerializer(serializers.Serializer):
    """Serializer for subscription history"""
    subscriptions = SubscriptionSerializer(many=True, read_only=True)
    active_subscription = SubscriptionSerializer(read_only=True)
    payments = SubscriptionPaymentSerializer(many=True, read_only=True)
    total_paid = serializers.SerializerMethodField()
    
    def get_total_paid(self, obj):
        return sum(p.amount for p in obj['payments'] if p.status == 'completed')


# ========== UTILITY SERIALIZERS ==========

class PaymentStatusSerializer(serializers.Serializer):
    """Serializer for payment status check"""
    transaction_id = serializers.CharField()
    status = serializers.CharField()
    amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    currency = serializers.CharField()
    created_at = serializers.DateTimeField()
    processed_at = serializers.DateTimeField(required=False, allow_null=True)


class PaymentMethodValidationSerializer(serializers.Serializer):
    """Serializer for payment method validation"""
    payment_type = serializers.ChoiceField(choices=PaymentMethod.PAYMENT_TYPES)
    card_number = serializers.CharField(required=False)
    cvv = serializers.CharField(required=False)
    expiry_month = serializers.IntegerField(required=False)
    expiry_year = serializers.IntegerField(required=False)
    
    def validate(self, data):
        payment_type = data.get('payment_type')
        
        if payment_type in ['credit_card', 'debit_card']:
            if not data.get('card_number'):
                raise serializers.ValidationError("Card number is required for card payments.")
            if not data.get('cvv'):
                raise serializers.ValidationError("CVV is required for card payments.")
            if not data.get('expiry_month') or not data.get('expiry_year'):
                raise serializers.ValidationError("Expiry date is required for card payments.")
        
        return data


class PaymentGatewayConfigSerializer(serializers.Serializer):
    """Serializer for payment gateway configuration"""
    gateway_type = serializers.ChoiceField(choices=PaymentGateway.GATEWAY_TYPES)
    api_key = serializers.CharField()
    secret_key = serializers.CharField()
    webhook_secret = serializers.CharField(required=False)
    is_test_mode = serializers.BooleanField(default=True)
    supported_currencies = serializers.ListField(child=serializers.CharField(), default=list)
    supported_payment_methods = serializers.ListField(child=serializers.CharField(), default=list) 


class PaymentCreateSerializer(serializers.Serializer):
    package_id = serializers.IntegerField()
    payment_method_id = serializers.IntegerField() 


class SubscriptionPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubscriptionPlan
        fields = '__all__' 


class RefundCreateSerializer(serializers.Serializer):
    payment = serializers.IntegerField()
    refund_amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    refund_reason = serializers.CharField(max_length=100)
    refund_description = serializers.CharField(allow_blank=True, required=False) 


class RefundSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentRefund
        fields = '__all__' 