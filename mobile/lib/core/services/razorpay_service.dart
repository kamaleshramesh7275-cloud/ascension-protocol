import 'package:flutter/foundation.dart';
import 'package:razorpay_flutter/razorpay_flutter.dart';
import '../api/api_client.dart';
import '../api/api_endpoints.dart';
import '../../models/user_model.dart';

class RazorpayService {
  late final Razorpay _razorpay;
  void Function(String paymentId)? _onSuccess;
  void Function(String message)? _onError;
  bool _initialized = false;

  void _ensureInit() {
    if (_initialized) return;
    _razorpay = Razorpay();
    _razorpay.on(Razorpay.EVENT_PAYMENT_SUCCESS, _handlePaymentSuccess);
    _razorpay.on(Razorpay.EVENT_PAYMENT_ERROR, _handlePaymentError);
    _razorpay.on(Razorpay.EVENT_EXTERNAL_WALLET, _handleExternalWallet);
    _initialized = true;
  }

  Future<void> startMonarchCheckout({
    required UserModel? user,
    required void Function(String paymentId) onSuccess,
    required void Function(String message) onError,
  }) async {
    _ensureInit();
    _onSuccess = onSuccess;
    _onError = onError;

    try {
      final dio = await ApiClient.getInstance();
      final res = await dio.post(
        ApiEndpoints.createOrder,
        data: {
          'planId': 'lifetime_premium',
          'amount': 10000,
          'currency': 'INR',
        },
      );

      final data = res.data as Map<String, dynamic>?;
      final orderId = data?['order_id']?.toString();
      final keyId = data?['key_id']?.toString();
      final amount = data?['amount'] ?? 10000;
      final currency = data?['currency']?.toString() ?? 'INR';

      if (orderId == null || keyId == null) {
        onError('Invalid order response from server');
        return;
      }

      final options = <String, dynamic>{
        'key': keyId,
        'amount': amount,
        'currency': currency,
        'name': 'Ascension Protocol',
        'description': 'Lifetime Monarch Access',
        'order_id': orderId,
        'theme': {'color': '#EAB308'},
        'prefill': {
          if (user?.name != null && user!.name.isNotEmpty) 'name': user.name,
          if (user?.email != null && user!.email.isNotEmpty) 'email': user.email,
        },
      };

      _razorpay.open(options);
    } catch (e) {
      debugPrint('[RazorpayService] Failed to create order: $e');
      onError('Unable to initiate payment. Please try again.');
    }
  }

  Future<void> _handlePaymentSuccess(PaymentSuccessResponse response) async {
    final orderId = response.orderId;
    final paymentId = response.paymentId;
    final signature = response.signature;

    if (orderId == null || paymentId == null || signature == null) {
      _onError?.call('Incomplete payment response from Razorpay.');
      return;
    }

    try {
      final dio = await ApiClient.getInstance();
      final res = await dio.post(
        ApiEndpoints.verifyPayment,
        data: {
          'razorpay_order_id': orderId,
          'razorpay_payment_id': paymentId,
          'razorpay_signature': signature,
        },
      );

      final data = res.data as Map<String, dynamic>?;
      if (data?['success'] == true) {
        _onSuccess?.call(paymentId);
      } else {
        _onError?.call(data?['error']?.toString() ?? 'Payment verification failed.');
      }
    } catch (e) {
      debugPrint('[RazorpayService] Verify payment error: $e');
      _onError?.call('Payment succeeded but verification failed. Please contact support.');
    }
  }

  void _handlePaymentError(PaymentFailureResponse response) {
    final msg = response.message ?? 'Payment cancelled or failed.';
    _onError?.call(msg);
  }

  void _handleExternalWallet(ExternalWalletResponse response) {
    debugPrint('[RazorpayService] External wallet selected: ${response.walletName}');
  }

  void dispose() {
    if (_initialized) {
      _razorpay.clear();
      _initialized = false;
    }
  }
}
