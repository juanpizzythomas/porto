from rest_framework.generics import ListAPIView, CreateAPIView, UpdateAPIView, get_object_or_404, DestroyAPIView, \
    RetrieveUpdateDestroyAPIView, RetrieveAPIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.db import transaction
from django.utils import timezone
from django.db.models import Q, Count, Sum, Avg
from django.core.paginator import Paginator
from django_rest_authentication.utils import add_coins_to_wallet
from django_rest_authentication.exceptions import *

from .models import (
    PaymentMethod, Subscription, SubscriptionPlan, PaymentTransaction,
    PaymentRefund, PaymentGateway, PaymentWebhook, CoinPurchase
)
from .serializers import *
from django_rest_authentication.serializers import UserSerializer


# ========== PAYMENT METHOD APIs ==========

class PaymentMethodListView(ListAPIView):
    serializer_class = PaymentMethodSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return PaymentMethod.objects.filter(
            user=self.request.user,
            is_active=True
        ).order_by('-is_default', '-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Payment methods retrieved", serializer.data)


class PaymentMethodCreateView(CreateAPIView):
    serializer_class = PaymentMethodCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            # Set as default if it's the first payment method
            is_default = serializer.validated_data.get('is_default', False)
            if not PaymentMethod.objects.filter(user=request.user, is_active=True).exists():
                is_default = True
            
            # If setting as default, unset other defaults
            if is_default:
                PaymentMethod.objects.filter(
                    user=request.user,
                    is_default=True
                ).update(is_default=False)
            
            payment_method = serializer.save(user=request.user, is_default=is_default)
            return create_200_response("Payment method added successfully", PaymentMethodSerializer(payment_method).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class PaymentMethodUpdateView(UpdateAPIView):
    serializer_class = PaymentMethodUpdateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return PaymentMethod.objects.filter(user=self.request.user, is_active=True)

    def update(self, request, *args, **kwargs):
        payment_method = self.get_object()
        serializer = self.get_serializer(payment_method, data=request.data, partial=True)
        
        if serializer.is_valid():
            # Handle default payment method logic
            is_default = serializer.validated_data.get('is_default')
            if is_default:
                PaymentMethod.objects.filter(
                    user=request.user,
                    is_default=True
                ).exclude(id=payment_method.id).update(is_default=False)
            
            serializer.save()
            return create_200_response("Payment method updated successfully", PaymentMethodSerializer(payment_method).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class PaymentMethodDeleteView(DestroyAPIView):
    serializer_class = PaymentMethodSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return PaymentMethod.objects.filter(user=self.request.user, is_active=True)

    def destroy(self, request, *args, **kwargs):
        payment_method = self.get_object()
        
        # Don't allow deletion of default payment method if it's the only one
        if payment_method.is_default and PaymentMethod.objects.filter(user=request.user, is_active=True).count() == 1:
            return create_400_response(message="Cannot delete the only payment method")
        
        payment_method.is_active = False
        payment_method.save()
        
        # If this was the default, set another as default
        if payment_method.is_default:
            new_default = PaymentMethod.objects.filter(
                user=request.user,
                is_active=True
            ).exclude(id=payment_method.id).first()
            
            if new_default:
                new_default.is_default = True
                new_default.save()
        
        return create_200_response("Payment method deleted successfully")


# ========== COIN PURCHASE APIs ==========

class CoinPurchaseView(CreateAPIView):
    serializer_class = PaymentCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            package_id = serializer.validated_data.get('package_id')
            payment_method_id = serializer.validated_data.get('payment_method_id')
            
            try:
                from django_rest_authentication.models import CoinPackage
                package = CoinPackage.objects.get(id=package_id, is_active=True)
            except CoinPackage.DoesNotExist:
                return create_400_response(message="Invalid coin package")
            
            try:
                payment_method = PaymentMethod.objects.get(
                    id=payment_method_id,
                    user=request.user,
                    is_active=True
                )
            except PaymentMethod.DoesNotExist:
                return create_400_response(message="Invalid payment method")
            
            # Create coin purchase record
            coin_purchase = CoinPurchase.objects.create(
                user=request.user,
                coin_package=package,
                payment_method=payment_method,
                coins_amount=package.coins_amount,
                usd_amount=package.price_usd,
                status='pending'
            )
            
            # Create payment transaction record
            payment_transaction = PaymentTransaction.objects.create(
                transaction_id=f"CP-{coin_purchase.id}-{timezone.now().strftime('%Y%m%d%H%M%S')}",
                transaction_type='coin_purchase',
                status='pending',
                payer=request.user,
                amount=package.price_usd,
                currency='USD',
                coins_amount=package.coins_amount,
                payment_method=payment_method,
                coin_purchase=coin_purchase,
                description=f"Purchase of {package.coins_amount} coins"
            )
            
            # Simulate payment processing
            try:
                payment_transaction.status = 'completed'
                payment_transaction.completed_at = timezone.now()
                payment_transaction.save()
                coin_purchase.status = 'completed'
                coin_purchase.completed_at = timezone.now()
                coin_purchase.save()
                
                # Add coins to user wallet
                from django_rest_authentication.utils import add_coins_to_wallet
                add_coins_to_wallet(
                    request.user,
                    package.coins_amount,
                    'coin_purchase',
                    f"Purchased {package.coins_amount} coins",
                    related_payment=payment_transaction
                )
                
                return create_200_response("Coins purchased successfully", {
                    'payment': PaymentTransactionSerializer(payment_transaction).data,
                    'coins_added': package.coins_amount,
                    'new_balance': request.user.wallet.balance
                })
                
            except Exception as e:
                payment_transaction.status = 'failed'
                payment_transaction.save()
                coin_purchase.status = 'failed'
                coin_purchase.save()
                return create_400_response(message=f"Payment failed: {str(e)}")
        
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== SUBSCRIPTION APIs ==========

class SubscriptionPlanListView(ListAPIView):
    serializer_class = SubscriptionPlanSerializer
    permission_classes = []
    authentication_classes = []

    def get_queryset(self):
        return SubscriptionPlan.objects.filter(is_active=True).order_by('price')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Subscription plans retrieved", serializer.data)


class SubscriptionCreateView(CreateAPIView):
    serializer_class = SubscriptionCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            plan_id = serializer.validated_data.get('plan_id')
            payment_method_id = serializer.validated_data.get('payment_method_id')
            
            try:
                plan = SubscriptionPlan.objects.get(id=plan_id, is_active=True)
            except SubscriptionPlan.DoesNotExist:
                return create_400_response(message="Invalid subscription plan")
            
            try:
                payment_method = PaymentMethod.objects.get(
                    id=payment_method_id,
                    user=request.user,
                    is_active=True
                )
            except PaymentMethod.DoesNotExist:
                return create_400_response(message="Invalid payment method")
            
            # Check if user already has an active subscription
            existing_subscription = Subscription.objects.filter(
                user=request.user,
                status='active'
            ).first()
            
            if existing_subscription:
                return create_400_response(message="You already have an active subscription")
            
            # Create subscription
            subscription = Subscription.objects.create(
                user=request.user,
                plan=plan,
                payment_method=payment_method,
                start_date=timezone.now(),
                end_date=timezone.now() + timezone.timedelta(days=plan.duration_days),
                status='active'
            )
            
            # Create initial payment
            payment = Payment.objects.create(
                user=request.user,
                amount=plan.price,
                currency='USD',
                payment_method=payment_method,
                payment_type='subscription',
                status='completed',
                description=f"Subscription to {plan.name}",
                subscription=subscription,
                completed_at=timezone.now()
            )
            
            return create_200_response("Subscription created successfully", {
                'subscription': SubscriptionSerializer(subscription).data,
                'payment': PaymentSerializer(payment).data
            })
        
        return create_400_response(message=list(serializer.errors.values())[0][0])


class SubscriptionDetailView(RetrieveAPIView):
    serializer_class = SubscriptionSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_object(self):
        return Subscription.objects.filter(
            user=self.request.user,
            status='active'
        ).first()

    def get(self, request, *args, **kwargs):
        subscription = self.get_object()
        if subscription:
            serializer = self.get_serializer(subscription)
            return create_200_response("Subscription details retrieved", serializer.data)
        return create_200_response("No active subscription", None)


class SubscriptionCancelView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        subscription = Subscription.objects.filter(
            user=request.user,
            status='active'
        ).first()
        
        if not subscription:
            return create_400_response(message="No active subscription to cancel")
        
        subscription.status = 'cancelled'
        subscription.cancelled_at = timezone.now()
        subscription.save()
        
        return create_200_response("Subscription cancelled successfully", SubscriptionSerializer(subscription).data)


# ========== TRANSACTION HISTORY APIs ==========

class TransactionHistoryView(ListAPIView):
    serializer_class = PaymentTransactionSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return PaymentTransaction.objects.filter(
            payer=self.request.user
        ).order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Apply filters
        transaction_type = self.request.query_params.get('type')
        if transaction_type:
            queryset = queryset.filter(transaction_type=transaction_type)
        
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        date_from = self.request.query_params.get('date_from')
        if date_from:
            queryset = queryset.filter(created_at__gte=date_from)
        
        date_to = self.request.query_params.get('date_to')
        if date_to:
            queryset = queryset.filter(created_at__lte=date_to)
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True)
        
        # Calculate summary
        summary = {
            'total_transactions': queryset.count(),
            'total_amount': queryset.aggregate(total=Sum('amount'))['total'] or 0,
            'successful_transactions': queryset.filter(status='completed').count(),
            'failed_transactions': queryset.filter(status='failed').count()
        }
        
        return create_200_response("Transaction history retrieved", {
            'transactions': serializer.data,
            'summary': summary,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


# ========== PAYMENT APIs ==========

class PaymentListView(ListAPIView):
    serializer_class = PaymentTransactionSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Payment.objects.filter(
            user=self.request.user
        ).select_related('payment_method', 'subscription').order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Apply filters
        payment_type = self.request.query_params.get('type')
        if payment_type:
            queryset = queryset.filter(payment_type=payment_type)
        
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True)
        
        # Calculate summary
        summary = {
            'total_payments': queryset.count(),
            'total_amount': queryset.aggregate(total=Sum('amount'))['total'] or 0,
            'successful_payments': queryset.filter(status='completed').count(),
            'pending_payments': queryset.filter(status='pending').count(),
            'failed_payments': queryset.filter(status='failed').count()
        }
        
        return create_200_response("Payment history retrieved", {
            'payments': serializer.data,
            'summary': summary,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class PaymentDetailView(RetrieveAPIView):
    serializer_class = PaymentTransactionSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Payment.objects.filter(user=self.request.user).select_related(
            'payment_method', 'subscription'
        )

    def get(self, request, *args, **kwargs):
        payment = self.get_object()
        serializer = self.get_serializer(payment)
        return create_200_response("Payment details retrieved", serializer.data)


# ========== REFUND APIs ==========

class RefundRequestView(CreateAPIView):
    serializer_class = RefundCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            payment_id = serializer.validated_data.get('payment_id')
            reason = serializer.validated_data.get('reason')
            
            try:
                payment = Payment.objects.get(
                    id=payment_id,
                    user=request.user,
                    status='completed'
                )
            except Payment.DoesNotExist:
                return create_400_response(message="Payment not found or not eligible for refund")
            
            # Check if refund already exists
            if PaymentRefund.objects.filter(payment=payment).exists():
                return create_400_response(message="Refund already requested for this payment")
            
            # Check refund eligibility (within 30 days)
            if (timezone.now() - payment.completed_at).days > 30:
                return create_400_response(message="Payment is not eligible for refund (30-day limit)")
            
            refund = serializer.save(
                payment=payment,
                requester=request.user,
                amount=payment.amount
            )
            
            return create_200_response("Refund request submitted successfully", RefundSerializer(refund).data)
        
        return create_400_response(message=list(serializer.errors.values())[0][0])


class RefundListView(ListAPIView):
    serializer_class = RefundSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return PaymentRefund.objects.filter(
            requester=self.request.user
        ).select_related('payment').order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Refund history retrieved", serializer.data)


# ========== ADMIN PAYMENT APIs ==========

class AdminPaymentListView(ListAPIView):
    serializer_class = PaymentTransactionSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        queryset = Payment.objects.all().select_related('user', 'payment_method', 'subscription')
        
        # Apply filters
        user_id = self.request.query_params.get('user_id')
        if user_id:
            queryset = queryset.filter(user_id=user_id)
        
        payment_type = self.request.query_params.get('type')
        if payment_type:
            queryset = queryset.filter(payment_type=payment_type)
        
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        date_from = self.request.query_params.get('date_from')
        if date_from:
            queryset = queryset.filter(created_at__gte=date_from)
        
        date_to = self.request.query_params.get('date_to')
        if date_to:
            queryset = queryset.filter(created_at__lte=date_to)
        
        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 50)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True)
        
        # Calculate summary
        summary = {
            'total_payments': queryset.count(),
            'total_amount': queryset.aggregate(total=Sum('amount'))['total'] or 0,
            'successful_payments': queryset.filter(status='completed').count(),
            'pending_payments': queryset.filter(status='pending').count(),
            'failed_payments': queryset.filter(status='failed').count()
        }
        
        return create_200_response("All payments retrieved", {
            'payments': serializer.data,
            'summary': summary,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class AdminRefundListView(ListAPIView):
    serializer_class = RefundSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        status = self.request.query_params.get('status', 'pending')
        return PaymentRefund.objects.filter(
            status=status
        ).select_related('payment', 'requester').order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Refund requests retrieved", serializer.data)


class AdminRefundActionView(UpdateAPIView):
    serializer_class = RefundUpdateSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return PaymentRefund.objects.filter(status='pending')

    def update(self, request, *args, **kwargs):
        refund = self.get_object()
        action = request.data.get('action')  # 'approve' or 'reject'
        admin_notes = request.data.get('admin_notes', '')
        
        if action == 'approve':
            refund.status = 'approved'
            refund.processed_by = request.user
            refund.processed_at = timezone.now()
            refund.admin_notes = admin_notes
            refund.save()
            
            # Process the refund (this would integrate with payment gateway)
            # For now, we'll just mark it as processed
            
            return create_200_response("Refund approved successfully", RefundSerializer(refund).data)
        
        elif action == 'reject':
            refund.status = 'rejected'
            refund.processed_by = request.user
            refund.processed_at = timezone.now()
            refund.admin_notes = admin_notes
            refund.save()
            
            return create_200_response("Refund rejected", RefundSerializer(refund).data)
        
        else:
            return create_400_response(message="Invalid action")


# ========== PAYMENT WEBHOOK APIs ==========

class PaymentWebhookView(APIView):
    permission_classes = []
    authentication_classes = []

    def post(self, request):
        """Handle payment gateway webhooks"""
        webhook_data = request.data
        webhook_type = webhook_data.get('type')
        
        # Create webhook record
        webhook = PaymentWebhook.objects.create(
            gateway='stripe',  # or other gateway
            webhook_type=webhook_type,
            payload=webhook_data,
            status='received'
        )
        
        try:
            # Process webhook based on type
            if webhook_type == 'payment_intent.succeeded':
                self._handle_payment_success(webhook_data)
            elif webhook_type == 'payment_intent.payment_failed':
                self._handle_payment_failure(webhook_data)
            elif webhook_type == 'invoice.payment_succeeded':
                self._handle_subscription_payment(webhook_data)
            
            webhook.status = 'processed'
            webhook.save()
            
            return create_200_response("Webhook processed successfully")
            
        except Exception as e:
            webhook.status = 'failed'
            webhook.error_message = str(e)
            webhook.save()
            
            return create_400_response(message=f"Webhook processing failed: {str(e)}")

    def _handle_payment_success(self, webhook_data):
        """Handle successful payment"""
        payment_intent_id = webhook_data.get('data', {}).get('object', {}).get('id')
        
        # Find and update payment
        try:
            payment = Payment.objects.get(
                gateway_payment_id=payment_intent_id,
                status='pending'
            )
            payment.status = 'completed'
            payment.completed_at = timezone.now()
            payment.save()
            
            # Add coins if it's a coin purchase
            if payment.payment_type == 'coin_purchase':
                from django_rest_authentication.utils import add_coins_to_wallet
                # Get coin amount from payment description or related data
                # This would need to be implemented based on your payment flow
                pass
                
        except Payment.DoesNotExist:
            pass

    def _handle_payment_failure(self, webhook_data):
        """Handle failed payment"""
        payment_intent_id = webhook_data.get('data', {}).get('object', {}).get('id')
        
        try:
            payment = Payment.objects.get(gateway_payment_id=payment_intent_id)
            payment.status = 'failed'
            payment.save()
        except Payment.DoesNotExist:
            pass

    def _handle_subscription_payment(self, webhook_data):
        """Handle subscription payment"""
        # Handle recurring subscription payments
        pass


# ========== PAYMENT STATISTICS APIs ==========

class PaymentStatsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        # Get payment statistics
        payments = Payment.objects.all()
        
        # Daily stats for last 30 days
        thirty_days_ago = timezone.now() - timezone.timedelta(days=30)
        daily_stats = payments.filter(
            created_at__gte=thirty_days_ago,
            status='completed'
        ).extra(
            select={'day': 'date(created_at)'}
        ).values('day').annotate(
            total_amount=Sum('amount'),
            count=Count('id')
        ).order_by('day')
        
        # Payment type breakdown
        payment_type_stats = payments.filter(
            status='completed'
        ).values('payment_type').annotate(
            total_amount=Sum('amount'),
            count=Count('id')
        )
        
        # Overall stats
        overall_stats = {
            'total_payments': payments.count(),
            'total_amount': payments.aggregate(total=Sum('amount'))['total'] or 0,
            'successful_payments': payments.filter(status='completed').count(),
            'failed_payments': payments.filter(status='failed').count(),
            'pending_payments': payments.filter(status='pending').count(),
            'average_payment_amount': payments.filter(status='completed').aggregate(avg=Avg('amount'))['avg'] or 0
        }
        
        return create_200_response("Payment statistics retrieved", {
            'daily_stats': list(daily_stats),
            'payment_type_stats': list(payment_type_stats),
            'overall_stats': overall_stats
        })
