from django.urls import path
from .views import *

app_name = "django_payments"

urlpatterns = [
    # ========== PAYMENT METHOD URLs ==========
    path("payment-methods/", PaymentMethodListView.as_view(), name="payment_methods"),
    path("payment-methods/create/", PaymentMethodCreateView.as_view(), name="payment_method_create"),
    path("payment-methods/<int:pk>/update/", PaymentMethodUpdateView.as_view(), name="payment_method_update"),
    path("payment-methods/<int:pk>/delete/", PaymentMethodDeleteView.as_view(), name="payment_method_delete"),
    
    # ========== COIN PURCHASE URLs ==========
    path("coin-purchase/", CoinPurchaseView.as_view(), name="coin_purchase"),
    
    # ========== SUBSCRIPTION URLs ==========
    path("subscription-plans/", SubscriptionPlanListView.as_view(), name="subscription_plans"),
    path("subscriptions/create/", SubscriptionCreateView.as_view(), name="subscription_create"),
    path("subscriptions/", SubscriptionDetailView.as_view(), name="subscription_detail"),
    path("subscriptions/cancel/", SubscriptionCancelView.as_view(), name="subscription_cancel"),
    
    # ========== TRANSACTION HISTORY URLs ==========
    path("transactions/", TransactionHistoryView.as_view(), name="transactions"),
    
    # ========== PAYMENT URLs ==========
    path("payments/", PaymentListView.as_view(), name="payments"),
    path("payments/<int:pk>/", PaymentDetailView.as_view(), name="payment_detail"),
    
    # ========== REFUND URLs ==========
    path("refunds/request/", RefundRequestView.as_view(), name="refund_request"),
    path("refunds/", RefundListView.as_view(), name="refunds"),
    
    # ========== ADMIN PAYMENT URLs ==========
    path("admin/payments/", AdminPaymentListView.as_view(), name="admin_payments"),
    path("admin/refunds/", AdminRefundListView.as_view(), name="admin_refunds"),
    path("admin/refunds/<int:pk>/action/", AdminRefundActionView.as_view(), name="admin_refund_action"),
    
    # ========== PAYMENT WEBHOOK URLs ==========
    path("webhooks/", PaymentWebhookView.as_view(), name="payment_webhook"),
    
    # ========== PAYMENT STATISTICS URLs ==========
    path("admin/payment-stats/", PaymentStatsView.as_view(), name="payment_stats"),
]