
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { useAppDispatch, useAppSelector } from "../store/store";
import { createCustomerOrder } from "../store/orderSlice";
import { confirmPayment, startPayment } from "../store/paymentSlice";
import { fetchCart } from "../store/cartSlice";
import type { DeliveryAddress } from "../services/orderService";

type OrderType = "delivery" | "collection";

export default function CheckoutScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  const token = useAppSelector((state) => state.auth.token);
  const cart = useAppSelector((state) => state.cart.cart);
  const order = useAppSelector((state) => state.order.currentOrder);
  const orderLoading = useAppSelector((state) => state.order.loading);
  const paymentLoading = useAppSelector((state) => state.payment.loading);
  const verifying = useAppSelector((state) => state.payment.verifying);
  const reference = useAppSelector((state) => state.payment.reference);
  const authorizationUrl = useAppSelector(
    (state) => state.payment.authorizationUrl
  );
  const paymentError = useAppSelector((state) => state.payment.error);

  const [orderType, setOrderType] = useState<OrderType>("delivery");
  const [address, setAddress] = useState<DeliveryAddress>({
    label: "Home",
    street: "",
    suburb: "",
    city: "",
    postalCode: "",
  });

  const [openingPayment, setOpeningPayment] = useState(false);

  const itemCount = cart?.items?.length ?? 0;

  const updateAddress = (field: keyof DeliveryAddress, value: string) => {
    setAddress((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handlePlaceOrder = async () => {
    if (!token) {
      Alert.alert("Login required", "Please log in before checking out.");
      router.replace("/login");
      return;
    }

    if (itemCount === 0) {
      Alert.alert("Your cart is empty", "Add items before checking out.");
      router.replace("/menu");
      return;
    }

    if (orderType === "delivery") {
      const requiredFields: (keyof DeliveryAddress)[] = [
        "label",
        "street",
        "suburb",
        "city",
        "postalCode",
      ];

      const missingField = requiredFields.some(
        (field) => !address[field].trim()
      );

      if (missingField) {
        Alert.alert(
          "Delivery address required",
          "Please complete all delivery address fields."
        );
        return;
      }
    }

    try {
      const data =
        orderType === "delivery"
          ? { orderType, deliveryAddress: address }
          : { orderType };

      const createdOrder = await dispatch(
        createCustomerOrder({ token, data })
      ).unwrap();

      const payment = await dispatch(
        startPayment({ token, orderId: createdOrder._id })
      ).unwrap();

      setOpeningPayment(true);
      await Linking.openURL(payment.authorizationUrl);
    } catch (error) {
      Alert.alert(
        "Checkout error",
        error instanceof Error
          ? error.message
          : "We could not continue with checkout."
      );
    } finally {
      setOpeningPayment(false);
    }
  };

  const handleOpenPaymentAgain = async () => {
    if (!authorizationUrl) return;

    try {
      setOpeningPayment(true);
      await Linking.openURL(authorizationUrl);
    } catch {
      Alert.alert("Unable to open payment", "Please try again.");
    } finally {
      setOpeningPayment(false);
    }
  };

  const handleVerifyPayment = async () => {
    if (!token || !reference) {
      Alert.alert("Payment reference missing", "Please start checkout again.");
      return;
    }

    try {
      const result = await dispatch(
        confirmPayment({ token, reference })
      ).unwrap();

      if (result.order.paymentStatus !== "paid") {
        Alert.alert(
          "Payment not confirmed",
          "Your payment has not been confirmed yet. Please try again."
        );
        return;
      }

      await dispatch(fetchCart(token));

      Alert.alert(
        "Order confirmed!",
        "Your payment was successful. Thank you for ordering from THE TABLE.",
        [
          {
            text: "Continue",
            onPress: () => router.replace("/menu"),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        "Payment verification",
        error instanceof Error
          ? error.message
          : "We could not verify your payment. Please try again."
      );
    }
  };

  const busy = orderLoading || paymentLoading || verifying || openingPayment;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>‹ Back to cart</Text>
        </TouchableOpacity>

        <Text style={styles.brand}>THE TABLE.</Text>
        <Text style={styles.heading}>Checkout</Text>
        <Text style={styles.subtitle}>
          Just a few details before your meal is on its way.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>How would you like your order?</Text>

        <View style={styles.optionRow}>
          <TouchableOpacity
            style={[
              styles.option,
              orderType === "delivery" && styles.selectedOption,
            ]}
            onPress={() => setOrderType("delivery")}
          >
            <Text
              style={[
                styles.optionTitle,
                orderType === "delivery" && styles.selectedOptionText,
              ]}
            >
              Delivery
            </Text>
            <Text
              style={[
                styles.optionDescription,
                orderType === "delivery" && styles.selectedOptionText,
              ]}
            >
              Bring it to me
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.option,
              orderType === "collection" && styles.selectedOption,
            ]}
            onPress={() => setOrderType("collection")}
          >
            <Text
              style={[
                styles.optionTitle,
                orderType === "collection" && styles.selectedOptionText,
              ]}
            >
              Collection
            </Text>
            <Text
              style={[
                styles.optionDescription,
                orderType === "collection" && styles.selectedOptionText,
              ]}
            >
              I'll collect it
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {orderType === "delivery" && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Delivery address</Text>

          <Text style={styles.inputLabel}>Address label</Text>
          <TextInput
            style={styles.input}
            value={address.label}
            onChangeText={(value) => updateAddress("label", value)}
            placeholder="e.g. Home"
            placeholderTextColor="#9B9189"
          />

          <Text style={styles.inputLabel}>Street address</Text>
          <TextInput
            style={styles.input}
            value={address.street}
            onChangeText={(value) => updateAddress("street", value)}
            placeholder="House number and street"
            placeholderTextColor="#9B9189"
          />

          <Text style={styles.inputLabel}>Suburb</Text>
          <TextInput
            style={styles.input}
            value={address.suburb}
            onChangeText={(value) => updateAddress("suburb", value)}
            placeholder="Your suburb"
            placeholderTextColor="#9B9189"
          />

          <Text style={styles.inputLabel}>City</Text>
          <TextInput
            style={styles.input}
            value={address.city}
            onChangeText={(value) => updateAddress("city", value)}
            placeholder="Your city"
            placeholderTextColor="#9B9189"
          />

          <Text style={styles.inputLabel}>Postal code</Text>
          <TextInput
            style={styles.input}
            value={address.postalCode}
            onChangeText={(value) => updateAddress("postalCode", value)}
            placeholder="Postal code"
            keyboardType="number-pad"
            placeholderTextColor="#9B9189"
          />
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Payment</Text>
        <View style={styles.paymentRow}>
          <View style={styles.paymentIcon}>
            <Text style={styles.paymentIconText}>P</Text>
          </View>
          <View style={styles.paymentDetails}>
            <Text style={styles.paymentTitle}>Pay securely with Paystack</Text>
            <Text style={styles.paymentDescription}>
              Pay by card on Paystack's secure checkout page.
            </Text>
          </View>
        </View>
        <Text style={styles.secureNote}>
          Your card details are handled securely by Paystack and are not stored
          by this app.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Order summary</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Items in your cart</Text>
          <Text style={styles.summaryValue}>{itemCount}</Text>
        </View>
        <Text style={styles.summaryNote}>
          Your final total, including any delivery fee, will be confirmed by
          the server when your order is created.
        </Text>
        {order && (
          <>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Order total</Text>
              <Text style={styles.total}>
                R {(order.totalInCents / 100).toFixed(2)}
              </Text>
            </View>
          </>
        )}
      </View>

      {paymentError && (
        <Text style={styles.errorText}>{paymentError}</Text>
      )}

      {!reference ? (
        <TouchableOpacity
          style={[styles.primaryButton, busy && styles.disabledButton]}
          onPress={handlePlaceOrder}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Place order & pay</Text>
          )}
        </TouchableOpacity>
      ) : (
        <>
          <TouchableOpacity
            style={[styles.primaryButton, busy && styles.disabledButton]}
            onPress={handleOpenPaymentAgain}
            disabled={busy}
          >
            <Text style={styles.primaryButtonText}>Open Paystack checkout</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.verifyButton, busy && styles.disabledButton]}
            onPress={handleVerifyPayment}
            disabled={busy}
          >
            {verifying ? (
              <ActivityIndicator color="#B95F43" />
            ) : (
              <Text style={styles.verifyButtonText}>
                I've completed payment
              </Text>
            )}
          </TouchableOpacity>
        </>
      )}

      <Text style={styles.footer}>
        Thank you for choosing THE TABLE.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF7F2",
  },
  content: {
    padding: 22,
    paddingBottom: 45,
  },
  header: {
    marginBottom: 22,
  },
  backText: {
    color: "#B95F43",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 24,
  },
  brand: {
    color: "#B95F43",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 3,
    marginBottom: 10,
  },
  heading: {
    color: "#302923",
    fontSize: 32,
    fontWeight: "800",
  },
  subtitle: {
    color: "#82766D",
    fontSize: 14,
    marginTop: 7,
    lineHeight: 21,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 19,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#EFE8E0",
  },
  sectionTitle: {
    color: "#302923",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 17,
  },
  optionRow: {
    flexDirection: "row",
    gap: 10,
  },
  option: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E9DED4",
    borderRadius: 13,
    padding: 14,
  },
  selectedOption: {
    backgroundColor: "#B95F43",
    borderColor: "#B95F43",
  },
  optionTitle: {
    color: "#302923",
    fontSize: 15,
    fontWeight: "700",
  },
  optionDescription: {
    color: "#82766D",
    fontSize: 12,
    marginTop: 5,
  },
  selectedOptionText: {
    color: "#FFFFFF",
  },
  inputLabel: {
    color: "#51463F",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 7,
    marginTop: 10,
  },
  input: {
    backgroundColor: "#FAF7F2",
    borderWidth: 1,
    borderColor: "#E9DED4",
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 13,
    fontSize: 14,
    color: "#302923",
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  paymentIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#F5E8E1",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  paymentIconText: {
    color: "#B95F43",
    fontSize: 22,
    fontWeight: "800",
  },
  paymentDetails: {
    flex: 1,
  },
  paymentTitle: {
    color: "#302923",
    fontWeight: "700",
    fontSize: 14,
  },
  paymentDescription: {
    color: "#82766D",
    fontSize: 12,
    marginTop: 4,
  },
  secureNote: {
    color: "#82766D",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 15,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  summaryLabel: {
    color: "#82766D",
    fontSize: 14,
  },
  summaryValue: {
    color: "#302923",
    fontWeight: "700",
  },
  summaryNote: {
    color: "#9B9189",
    fontSize: 12,
    lineHeight: 18,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: "#EFE8E0",
    marginVertical: 13,
  },
  total: {
    color: "#B95F43",
    fontSize: 21,
    fontWeight: "800",
  },
  errorText: {
    color: "#B42318",
    fontSize: 13,
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: "#B95F43",
    paddingVertical: 17,
    borderRadius: 13,
    alignItems: "center",
    marginTop: 5,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  verifyButton: {
    borderWidth: 1,
    borderColor: "#B95F43",
    paddingVertical: 15,
    borderRadius: 13,
    alignItems: "center",
    marginTop: 12,
  },
  verifyButtonText: {
    color: "#B95F43",
    fontSize: 14,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.6,
  },
  footer: {
    color: "#9B9189",
    fontSize: 12,
    textAlign: "center",
    marginTop: 24,
  },
});
