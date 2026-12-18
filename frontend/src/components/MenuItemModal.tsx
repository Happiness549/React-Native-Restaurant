
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type {
  MenuItem,
  CustomizationGroup,
} from "../services/menuService";

import { addItemToCart } from "../store/cartSlice";
import { useAppDispatch, useAppSelector } from "../store/store";

interface Props {
  visible: boolean;
  item: MenuItem | null;
  onClose: () => void;
}

type SelectionState = Record<string, string[]>;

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

export default function MenuItemModal({
  visible,
  item,
  onClose,
}: Props) {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const loading = useAppSelector((state) => state.cart.loading);

  const [quantity, setQuantity] = useState(1);
  const [selections, setSelections] = useState<SelectionState>({});

  useEffect(() => {
    if (visible) {
      setQuantity(1);
      setSelections({});
    }
  }, [visible, item?._id]);

  if (!item) return null;

  const groups = item.customizations ?? [];

  const getSelectedOptions = (group: CustomizationGroup) => {
    if (!group._id) return [];

    const selectedIds = selections[group._id] ?? [];

    return group.options.filter(
      (option) =>
        option._id &&
        selectedIds.includes(option._id) &&
        option.isAvailable
    );
  };

  const additionalPrice = groups.reduce((total, group) => {
    return (
      total +
      getSelectedOptions(group).reduce(
        (sum, option) => sum + option.priceAdjustmentInCents,
        0
      )
    );
  }, 0);

  const unitPrice = item.priceInCents + additionalPrice;
  const totalPrice = unitPrice * quantity;

  const toggleOption = (
    group: CustomizationGroup,
    optionId: string
  ) => {
    if (!group._id) return;

    setSelections((previous) => {
      const current = previous[group._id!] ?? [];
      const alreadySelected = current.includes(optionId);

      if (group.selectionType === "single") {
        return {
          ...previous,
          [group._id!]: alreadySelected ? [] : [optionId],
        };
      }

      if (alreadySelected) {
        return {
          ...previous,
          [group._id!]: current.filter((id) => id !== optionId),
        };
      }

      if (current.length >= group.maxSelections) {
        Alert.alert(
          "Selection limit",
          `You can select up to ${group.maxSelections} options for ${group.name}.`
        );
        return previous;
      }

      return {
        ...previous,
        [group._id!]: [...current, optionId],
      };
    });
  };

  const handleAddToCart = async () => {
    if (!token) {
      Alert.alert("Sign in required", "Please sign in before ordering.");
      return;
    }

    for (const group of groups) {
      const selectedCount = group._id
        ? (selections[group._id] ?? []).length
        : 0;

      if (selectedCount < group.minSelections) {
        Alert.alert(
          "Selection required",
          `Please select at least ${group.minSelections} option(s) for ${group.name}.`
        );
        return;
      }
    }

    const selectedCustomizations = groups
      .filter((group) => group._id)
      .map((group) => ({
        groupId: group._id!,
        optionIds: selections[group._id!] ?? [],
      }))
      .filter((group) => group.optionIds.length > 0);

    try {
      await dispatch(
        addItemToCart({
          token,
          menuItemId: item._id,
          quantity,
          selectedCustomizations,
        })
      ).unwrap();

      Alert.alert("Added to your cart", `${item.name} has been added.`);
      onClose();
    } catch (error) {
      Alert.alert(
        "Could not add item",
        typeof error === "string" ? error : "Please try again."
      );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.brand}>THE TABLE.</Text>
              <Text style={styles.subtitle}>MAKE IT YOURS</Text>
            </View>

            <Pressable onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            <Text style={styles.itemName}>{item.name}</Text>

            {!!item.description && (
              <Text style={styles.description}>{item.description}</Text>
            )}

            <Text style={styles.basePrice}>
              From {formatPrice(item.priceInCents)}
            </Text>

            {groups.map((group) => (
              <View key={group._id ?? group.name} style={styles.group}>
                <View style={styles.groupHeading}>
                  <Text style={styles.groupName}>{group.name}</Text>
                  <Text style={styles.selectionHint}>
                    {group.minSelections > 0
                      ? `Required · Choose ${group.minSelections}${
                          group.maxSelections > group.minSelections
                            ? `–${group.maxSelections}`
                            : ""
                        }`
                      : group.selectionType === "single"
                        ? "Optional · Choose one"
                        : `Optional · Choose up to ${group.maxSelections}`}
                  </Text>
                </View>

                {group.options
                  .filter((option) => option.isAvailable && option._id)
                  .map((option) => {
                    const selected = group._id
                      ? (selections[group._id] ?? []).includes(option._id!)
                      : false;

                    return (
                      <Pressable
                        key={option._id}
                        style={styles.optionRow}
                        onPress={() =>
                          toggleOption(group, option._id!)
                        }
                      >
                        <View style={styles.optionInformation}>
                          <Text style={styles.optionName}>
                            {option.name}
                          </Text>

                          {option.priceAdjustmentInCents > 0 && (
                            <Text style={styles.optionPrice}>
                              +{formatPrice(option.priceAdjustmentInCents)}
                            </Text>
                          )}
                        </View>

                        <View
                          style={[
                            styles.selectionCircle,
                            selected && styles.selectedCircle,
                            group.selectionType === "multiple" &&
                              styles.checkbox,
                          ]}
                        >
                          {selected && (
                            <Text style={styles.checkmark}>✓</Text>
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
              </View>
            ))}

            <View style={styles.quantitySection}>
              <Text style={styles.quantityLabel}>Quantity</Text>

              <View style={styles.quantityControl}>
                <Pressable
                  style={styles.quantityButton}
                  onPress={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                >
                  <Text style={styles.quantityButtonText}>−</Text>
                </Pressable>

                <Text style={styles.quantityValue}>{quantity}</Text>

                <Pressable
                  style={styles.quantityButton}
                  onPress={() =>
                    setQuantity((current) => current + 1)
                  }
                >
                  <Text style={styles.quantityButtonText}>+</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <View>
              <Text style={styles.totalCaption}>TOTAL</Text>
              <Text style={styles.totalPrice}>
                {formatPrice(totalPrice)}
              </Text>
            </View>

            <Pressable
              style={[
                styles.addButton,
                loading && styles.disabledButton,
              ]}
              onPress={handleAddToCart}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.addButtonText}>Add to cart +</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(48,41,35,0.55)",
    justifyContent: "flex-end",
  },
  modal: {
    height: "88%",
    backgroundColor: COLORS.cream,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    overflow: "hidden",
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 5,
    backgroundColor: COLORS.border,
    alignSelf: "center",
    marginTop: 10,
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 22,
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerText: {
    gap: 3,
  },
  brand: {
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: 2,
    color: COLORS.charcoal,
  },
  subtitle: {
    fontSize: 9,
    letterSpacing: 2,
    fontWeight: "700",
    color: COLORS.terracotta,
  },
  closeButton: {
    width: 35,
    height: 35,
    borderRadius: 20,
    backgroundColor: COLORS.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    fontSize: 25,
    color: COLORS.charcoal,
    lineHeight: 28,
  },
  content: {
    padding: 22,
    paddingBottom: 30,
  },
  itemName: {
    fontSize: 26,
    fontWeight: "900",
    color: COLORS.charcoal,
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
    marginTop: 8,
  },
  basePrice: {
    color: COLORS.terracotta,
    fontSize: 15,
    fontWeight: "800",
    marginTop: 10,
  },
  group: {
    marginTop: 25,
  },
  groupHeading: {
    marginBottom: 10,
  },
  groupName: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.charcoal,
  },
  selectionHint: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },
  optionRow: {
    minHeight: 57,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    marginBottom: 8,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionInformation: {
    flex: 1,
  },
  optionName: {
    fontSize: 13,
    color: COLORS.charcoal,
    fontWeight: "600",
  },
  optionPrice: {
    fontSize: 11,
    color: COLORS.terracotta,
    marginTop: 3,
    fontWeight: "700",
  },
  selectionCircle: {
    width: 21,
    height: 21,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedCircle: {
    backgroundColor: COLORS.terracotta,
    borderColor: COLORS.terracotta,
  },
  checkbox: {
    borderRadius: 5,
  },
  checkmark: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "900",
  },
  quantitySection: {
    marginTop: 25,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  quantityLabel: {
    fontSize: 15,
    color: COLORS.charcoal,
    fontWeight: "800",
  },
  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quantityButton: {
    width: 39,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityButtonText: {
    color: COLORS.charcoal,
    fontSize: 21,
  },
  quantityValue: {
    minWidth: 25,
    textAlign: "center",
    color: COLORS.charcoal,
    fontWeight: "800",
  },
  footer: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 22,
    paddingVertical: 17,
    paddingBottom: 25,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalCaption: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 2,
    color: COLORS.muted,
  },
  totalPrice: {
    fontSize: 20,
    fontWeight: "900",
    color: COLORS.charcoal,
    marginTop: 3,
  },
  addButton: {
    backgroundColor: COLORS.terracotta,
    paddingHorizontal: 23,
    paddingVertical: 15,
    borderRadius: 12,
    minWidth: 150,
    alignItems: "center",
  },
  disabledButton: {
    opacity: 0.65,
  },
  addButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800",
  },
});
