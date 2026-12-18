
import { useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter, type Href } from "expo-router";
import { useAppDispatch, useAppSelector } from "../store/store";
import {
  fetchCart,
  changeCartItem,
  deleteCartItem,
  emptyCart,
} from "../store/cartSlice";
import type { CartItem } from "../services/cartService";
import type { MenuItem } from "../services/menuService";

const COLORS = {
  cream: "#FAF7F2",
  terracotta: "#B95F43",
  charcoal: "#302923",
  white: "#FFFFFF",
  muted: "#8B8178",
  border: "#E9E1D8",
};

function formatPrice(cents: number) {
  return `R ${(cents / 100).toFixed(2)}`;
}

function getMenuItem(item: CartItem): MenuItem | null {
  if (typeof item.menuItem === "object" && item.menuItem !== null) {
    return item.menuItem;
  }

  return null;
}

function getItemPrice(item: CartItem): number {
  const menuItem = getMenuItem(item);

  if (!menuItem) return 0;

  let price = menuItem.priceInCents;

  item.selectedCustomizations?.forEach((selected) => {
    const group = menuItem.customizations?.find(
      (customization) => customization._id === selected.groupId
    );

    if (!group) return;

    selected.optionIds.forEach((optionId) => {
      const option = group.options.find(
        (customizationOption) => customizationOption._id === optionId
      );

      if (option) {
        price += option.priceAdjustmentInCents;
      }
    });
  });

  return price;
}

function getCustomizationNames(item: CartItem): string[] {
  const menuItem = getMenuItem(item);

  if (!menuItem) return [];

  const names: string[] = [];

  item.selectedCustomizations?.forEach((selected) => {
    const group = menuItem.customizations?.find(
      (customization) => customization._id === selected.groupId
    );

    if (!group) return;

    selected.optionIds.forEach((optionId) => {
      const option = group.options.find(
        (customizationOption) => customizationOption._id === optionId
      );

      if (option) names.push(option.name);
    });
  });

  return names;
}

export default function CartScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const token = useAppSelector((state) => state.auth.token);
  const { cart, loading, error } = useAppSelector((state) => state.cart);

  const items = cart?.items ?? [];

  useEffect(() => {
    if (token) {
      dispatch(fetchCart(token));
    }
  }, [dispatch, token]);

  const subtotal = items.reduce(
    (total, item) => total + getItemPrice(item) * item.quantity,
    0
  );

  const handleQuantityChange = (
    itemId: string,
    quantity: number
  ) => {
    if (!token) return;

    if (quantity < 1) {
      handleRemove(itemId);
      return;
    }

    dispatch(changeCartItem({ token, itemId, quantity }));
  };

  const handleRemove = (itemId: string) => {
    if (!token) return;

    Alert.alert(
      "Remove item",
      "Would you like to remove this item from your cart?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            dispatch(deleteCartItem({ token, itemId }));
          },
        },
      ]
    );
  };

  const handleClearCart = () => {
    if (!token) return;

    Alert.alert(
      "Clear cart",
      "Are you sure you want to remove all items?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear cart",
          style: "destructive",
          onPress: () => {
            dispatch(emptyCart(token));
          },
        },
      ]
    );
  };

  if (!token) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyTitle}>Please sign in</Text>
        <Text style={styles.emptyDescription}>
          Sign in to view your shopping cart.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.replace("/login")}
        >
          <Text style={styles.primaryButtonText}>Sign in</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading && !cart) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.terracotta} />
        <Text style={styles.loadingText}>Preparing your cart...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.brand}>THE TABLE.</Text>
          <Text style={styles.headerSubtitle}>YOUR ORDER</Text>
        </View>

        <View style={styles.headerRight} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleRow}>
          <View>
            <Text style={styles.pageTitle}>Your cart</Text>
            <Text style={styles.pageSubtitle}>
              {items.length} {items.length === 1 ? "item" : "items"} in your order
            </Text>
          </View>

          {items.length > 0 && (
            <TouchableOpacity onPress={handleClearCart}>
              <Text style={styles.clearText}>Clear all</Text>
            </TouchableOpacity>
          )}
        </View>

        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              onPress={() => dispatch(fetchCart(token))}
            >
              <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
          </View>
        )}

        {items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>♧</Text>
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Text style={styles.emptyDescription}>
              Something delicious is waiting for you. Explore our menu and
              find your next favourite.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.replace("/menu")}
            >
              <Text style={styles.primaryButtonText}>Explore the menu</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {items.map((item) => {
              const menuItem = getMenuItem(item);
              const itemPrice = getItemPrice(item);
              const customizationNames = getCustomizationNames(item);

              return (
                <View key={item._id} style={styles.cartCard}>
                  {menuItem?.image ? (
                    <Image
                      source={{ uri: menuItem.image }}
                      style={styles.foodImage}
                    />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Text style={styles.placeholderText}>THE TABLE.</Text>
                    </View>
                  )}

                  <View style={styles.itemDetails}>
                    <Text style={styles.itemName}>
                      {menuItem?.name || "Menu item"}
                    </Text>

                    {customizationNames.length > 0 && (
                      <Text style={styles.customizationText}>
                        {customizationNames.join(", ")}
                      </Text>
                    )}

                    <Text style={styles.itemPrice}>
                      {formatPrice(itemPrice)}
                    </Text>

                    <View style={styles.quantityRow}>
                      <View style={styles.quantityControl}>
                        <TouchableOpacity
                          style={styles.quantityButton}
                          onPress={() =>
                            handleQuantityChange(item._id, item.quantity - 1)
                          }
                        >
                          <Text style={styles.quantityButtonText}>−</Text>
                        </TouchableOpacity>

                        <Text style={styles.quantityText}>
                          {item.quantity}
                        </Text>

                        <TouchableOpacity
                          style={styles.quantityButton}
                          onPress={() =>
                            handleQuantityChange(item._id, item.quantity + 1)
                          }
                        >
                          <Text style={styles.quantityButtonText}>+</Text>
                        </TouchableOpacity>
                      </View>

                      <TouchableOpacity
                        onPress={() => handleRemove(item._id)}
                      >
                        <Text style={styles.removeText}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={styles.lineTotal}>
                    {formatPrice(itemPrice * item.quantity)}
                  </Text>
                </View>
              );
            })}

            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Order summary</Text>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryValue}>
                  {formatPrice(subtotal)}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Delivery</Text>
                <Text style={styles.deliveryLabel}>Calculated at checkout</Text>
              </View>

              <View style={styles.summaryDivider} />

              <View style={styles.summaryRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>
                  {formatPrice(subtotal)}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.checkoutButton}
                onPress={() => router.push("/checkout" as Href)}
              >
                <Text style={styles.checkoutButtonText}>
                  Continue to checkout →
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.continueShopping}
                onPress={() => router.replace("/menu")}
              >
                <Text style={styles.continueShoppingText}>
                  Continue shopping
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>

      {loading && cart && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color={COLORS.terracotta} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.cream,
  },
  header: {
    height: 94,
    paddingHorizontal: 22,
    paddingTop: 35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
  },
  backText: {
    fontSize: 36,
    color: COLORS.charcoal,
    lineHeight: 38,
  },
  headerTitleContainer: {
    alignItems: "center",
  },
  brand: {
    color: COLORS.charcoal,
    fontSize: 19,
    fontWeight: "900",
    letterSpacing: 2,
  },
  headerSubtitle: {
    color: COLORS.terracotta,
    fontSize: 9,
    letterSpacing: 3,
    marginTop: 3,
    fontWeight: "700",
  },
  headerRight: {
    width: 36,
  },
  scrollContent: {
    padding: 22,
    paddingBottom: 45,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: "800",
    color: COLORS.charcoal,
  },
  pageSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },
  clearText: {
    color: COLORS.terracotta,
    fontSize: 13,
    fontWeight: "700",
  },
  cartCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  foodImage: {
    width: 92,
    height: 105,
    borderRadius: 12,
    backgroundColor: COLORS.cream,
  },
  imagePlaceholder: {
    width: 92,
    height: 105,
    borderRadius: 12,
    backgroundColor: "#EEE4D9",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    fontSize: 10,
    fontWeight: "900",
    color: COLORS.terracotta,
    letterSpacing: 1,
  },
  itemDetails: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 3,
  },
  itemName: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.charcoal,
  },
  customizationText: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
    lineHeight: 16,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.terracotta,
    marginTop: 7,
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.cream,
    borderRadius: 20,
  },
  quantityButton: {
    width: 29,
    height: 29,
    justifyContent: "center",
    alignItems: "center",
  },
  quantityButtonText: {
    color: COLORS.charcoal,
    fontSize: 19,
    fontWeight: "600",
  },
  quantityText: {
    minWidth: 22,
    textAlign: "center",
    color: COLORS.charcoal,
    fontSize: 13,
    fontWeight: "700",
  },
  removeText: {
    color: COLORS.muted,
    fontSize: 11,
    textDecorationLine: "underline",
  },
  lineTotal: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.charcoal,
    paddingTop: 4,
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 20,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.charcoal,
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 13,
  },
  summaryValue: {
    color: COLORS.charcoal,
    fontSize: 13,
    fontWeight: "700",
  },
  deliveryLabel: {
    color: COLORS.muted,
    fontSize: 11,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 5,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.charcoal,
  },
  totalValue: {
    fontSize: 19,
    fontWeight: "900",
    color: COLORS.terracotta,
  },
  checkoutButton: {
    backgroundColor: COLORS.terracotta,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 12,
  },
  checkoutButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800",
  },
  continueShopping: {
    alignItems: "center",
    paddingTop: 17,
  },
  continueShoppingText: {
    color: COLORS.charcoal,
    fontSize: 13,
    fontWeight: "700",
  },
  emptyContainer: {
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 85,
  },
  emptyIcon: {
    fontSize: 65,
    color: COLORS.terracotta,
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.charcoal,
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 24,
  },
  primaryButton: {
    backgroundColor: COLORS.terracotta,
    paddingVertical: 15,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800",
  },
  centered: {
    flex: 1,
    backgroundColor: COLORS.cream,
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 12,
    fontSize: 13,
  },
  errorContainer: {
    backgroundColor: "#FCEDEA",
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
  },
  errorText: {
    color: "#A33C2A",
    fontSize: 13,
  },
  retryText: {
    color: COLORS.terracotta,
    fontWeight: "800",
    marginTop: 8,
  },
  loadingOverlay: {
    position: "absolute",
    bottom: 20,
    right: 20,
    backgroundColor: COLORS.white,
    borderRadius: 30,
    padding: 12,
    elevation: 3,
  },
});
