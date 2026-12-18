
import { useEffect, useState } from "react";
import MenuItemModal from "../components/MenuItemModal";

import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useAppDispatch, useAppSelector } from "../store/store";
import {
  fetchMenu,
  setSearchQuery,
  setSelectedCategory,
} from "../store/menuSlice";
import type { MenuItem } from "../services/menuService";
import { useRouter } from "expo-router";

const COLORS = {
  cream: "#FAF7F2",
  terracotta: "#B95F43",
  charcoal: "#302923",
  white: "#FFFFFF",
  muted: "#8C8178",
  border: "#EAE2D8",
};

function formatPrice(priceInCents: number) {
  return `R ${(priceInCents / 100).toFixed(2)}`;
}

function getCategoryId(item: MenuItem) {
  return typeof item.category === "string"
    ? item.category
    : item.category?._id;
}

function getCategoryName(item: MenuItem) {
  return typeof item.category === "string"
    ? ""
    : item.category?.name || "";
}

export default function MenuScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  const {
    categories,
    menuItems,
    selectedCategory,
    searchQuery,
    loading,
    error,
  } = useAppSelector((state) => state.menu);

  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    dispatch(fetchMenu());
  }, [dispatch]);

  const filteredItems = menuItems.filter((item) => {
    const matchesCategory =
      selectedCategory === "All" ||
      getCategoryId(item) === selectedCategory;

    const query = searchQuery.trim().toLowerCase();

    const matchesSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      (item.description || "").toLowerCase().includes(query) ||
      getCategoryName(item).toLowerCase().includes(query);

    return matchesCategory && matchesSearch && item.isAvailable;
  });

  const selectedCategoryName =
    selectedCategory === "All"
      ? "Our Menu"
      : categories.find((category) => category._id === selectedCategory)?.name ||
        "Our Menu";

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              dispatch(fetchMenu());
            }}
            tintColor={COLORS.terracotta}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>THE TABLE.</Text>
            <Text style={styles.brandSubtitle}>GOOD FOOD. GOOD COMPANY.</Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.cartButton}
              onPress={() => router.push("/cart")}
            >
              <Text style={styles.cartButtonText}>Cart</Text>
            </TouchableOpacity>

            <View style={styles.profileCircle}>
              <Text style={styles.profileInitial}>
                {user?.name?.charAt(0).toUpperCase() || "G"}
              </Text>
            </View>
          </View>
        </View>

        {/* Welcome section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.eyebrow}>FRESHLY MADE, JUST FOR YOU</Text>

          <Text style={styles.heading}>
            Discover your{"\n"}
            <Text style={styles.headingAccent}>next favourite.</Text>
          </Text>

          <Text style={styles.welcomeDescription}>
            Delicious meals, thoughtful ingredients and a little something
            special in every bite.
          </Text>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            value={searchQuery}
            onChangeText={(value) => dispatch(setSearchQuery(value))}
            placeholder="Search dishes..."
            placeholderTextColor={COLORS.muted}
            style={styles.searchInput}
          />

          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => dispatch(setSearchQuery(""))}
            >
              <Text style={styles.clearSearch}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Categories */}
        <View style={styles.categorySection}>
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>Explore categories</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
          >
            <TouchableOpacity
              style={[
                styles.categoryChip,
                selectedCategory === "All" && styles.categoryChipActive,
              ]}
              onPress={() => dispatch(setSelectedCategory("All"))}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === "All" && styles.categoryTextActive,
                ]}
              >
                All
              </Text>
            </TouchableOpacity>

            {categories.map((category) => (
              <TouchableOpacity
                key={category._id}
                style={[
                  styles.categoryChip,
                  selectedCategory === category._id &&
                    styles.categoryChipActive,
                ]}
                onPress={() =>
                  dispatch(setSelectedCategory(category._id))
                }
              >
                <Text
                  style={[
                    styles.categoryText,
                    selectedCategory === category._id &&
                      styles.categoryTextActive,
                  ]}
                >
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Menu heading */}
        <View style={styles.menuHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>MADE WITH CARE</Text>
            <Text style={styles.menuTitle}>{selectedCategoryName}</Text>
          </View>

          <Text style={styles.itemCount}>
            {filteredItems.length}{" "}
            {filteredItems.length === 1 ? "item" : "items"}
          </Text>
        </View>

        {/* Loading */}
        {loading && menuItems.length === 0 && (
          <View style={styles.centerMessage}>
            <ActivityIndicator size="large" color={COLORS.terracotta} />
            <Text style={styles.messageText}>Preparing our menu...</Text>
          </View>
        )}

        {/* Error */}
        {!!error && menuItems.length === 0 && (
          <View style={styles.messageCard}>
            <Text style={styles.messageTitle}>Couldn't load the menu</Text>
            <Text style={styles.messageText}>{error}</Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => dispatch(fetchMenu())}
            >
              <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Empty menu */}
        {!loading && filteredItems.length === 0 && !error && (
          <View style={styles.messageCard}>
            <Text style={styles.messageTitle}>Nothing on the table yet</Text>
            <Text style={styles.messageText}>
              Try another category or search for something else.
            </Text>
          </View>
        )}

        {/* Menu cards */}
        <View style={styles.menuList}>
          {filteredItems.map((item) => (
            <View key={item._id} style={styles.menuCard}>
              {item.image ? (
                <Image
                  source={{ uri: item.image }}
                  style={styles.foodImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.foodImage, styles.imagePlaceholder]}>
                  <Text style={styles.placeholderText}>THE TABLE.</Text>
                </View>
              )}

              <View style={styles.foodDetails}>
                <Text style={styles.foodCategory}>
                  {getCategoryName(item) || "FRESHLY PREPARED"}
                </Text>

                <Text style={styles.foodName}>{item.name}</Text>

                <Text style={styles.foodDescription} numberOfLines={2}>
                  {item.description || "Made fresh and served with care."}
                </Text>

                <View style={styles.foodBottom}>
                  <Text style={styles.foodPrice}>
                    {formatPrice(item.priceInCents)}
                  </Text>

                  {item.customizations?.length > 0 && (
                    <Text style={styles.customizable}>Customizable</Text>
                  )}
                </View>

                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => setSelectedItem(item)}
                >
                  <Text style={styles.addButtonText}>Add to cart +</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerBrand}>THE TABLE.</Text>
          <Text style={styles.footerText}>
            Good food is always better together.
          </Text>
        </View>
      </ScrollView>

      {/* Customization modal */}
      <MenuItemModal
        visible={selectedItem !== null}
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.cream,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cartButton: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 22,
  },
  cartButtonText: {
    color: COLORS.terracotta,
    fontSize: 12,
    fontWeight: "800",
  },
  brand: {
    color: COLORS.charcoal,
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  brandSubtitle: {
    color: COLORS.muted,
    fontSize: 8,
    letterSpacing: 2,
    marginTop: 4,
    fontWeight: "700",
  },
  profileCircle: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: COLORS.terracotta,
    justifyContent: "center",
    alignItems: "center",
  },
  profileInitial: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800",
  },
  welcomeSection: {
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 24,
  },
  eyebrow: {
    color: COLORS.terracotta,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 12,
  },
  heading: {
    color: COLORS.charcoal,
    fontSize: 36,
    lineHeight: 43,
    fontWeight: "800",
    letterSpacing: -1,
  },
  headingAccent: {
    color: COLORS.terracotta,
  },
  welcomeDescription: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 12,
    maxWidth: 310,
  },
  searchContainer: {
    marginHorizontal: 24,
    height: 54,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  searchIcon: {
    color: COLORS.terracotta,
    fontSize: 27,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: COLORS.charcoal,
    fontSize: 14,
  },
  clearSearch: {
    color: COLORS.muted,
    fontSize: 17,
    padding: 5,
  },
  categorySection: {
    marginTop: 30,
  },
  sectionHeadingRow: {
    paddingHorizontal: 24,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.charcoal,
  },
  categoryList: {
    paddingHorizontal: 24,
    gap: 10,
  },
  categoryChip: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 30,
    paddingHorizontal: 19,
    paddingVertical: 11,
  },
  categoryChipActive: {
    backgroundColor: COLORS.terracotta,
    borderColor: COLORS.terracotta,
  },
  categoryText: {
    color: COLORS.charcoal,
    fontSize: 12,
    fontWeight: "700",
  },
  categoryTextActive: {
    color: COLORS.white,
  },
  menuHeading: {
    paddingHorizontal: 24,
    marginTop: 32,
    marginBottom: 17,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  sectionEyebrow: {
    fontSize: 9,
    color: COLORS.terracotta,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 6,
  },
  menuTitle: {
    fontSize: 25,
    color: COLORS.charcoal,
    fontWeight: "800",
  },
  itemCount: {
    color: COLORS.muted,
    fontSize: 12,
    marginBottom: 4,
  },
  menuList: {
    paddingHorizontal: 24,
    gap: 16,
  },
  menuCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 12,
    flexDirection: "row",
    gap: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  foodImage: {
    width: 112,
    height: 125,
    borderRadius: 13,
    backgroundColor: "#EDE5DB",
  },
  imagePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    color: COLORS.terracotta,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  foodDetails: {
    flex: 1,
    justifyContent: "center",
    paddingVertical: 3,
  },
  foodCategory: {
    color: COLORS.terracotta,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  foodName: {
    color: COLORS.charcoal,
    fontSize: 16,
    fontWeight: "800",
  },
  foodDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
  },
  foodBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    flexWrap: "wrap",
    gap: 5,
  },
  foodPrice: {
    color: COLORS.charcoal,
    fontSize: 15,
    fontWeight: "900",
  },
  customizable: {
    color: COLORS.terracotta,
    fontSize: 9,
    fontWeight: "700",
  },
  addButton: {
    backgroundColor: COLORS.terracotta,
    paddingVertical: 10,
    borderRadius: 9,
    marginTop: 12,
    alignItems: "center",
  },
  addButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },
  centerMessage: {
    paddingVertical: 45,
    alignItems: "center",
  },
  messageCard: {
    marginHorizontal: 24,
    padding: 24,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 12,
  },
  messageTitle: {
    color: COLORS.charcoal,
    fontSize: 17,
    fontWeight: "800",
    textAlign: "center",
  },
  messageText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 9,
  },
  retryButton: {
    backgroundColor: COLORS.terracotta,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 16,
  },
  retryText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 12,
  },
  footer: {
    alignItems: "center",
    paddingTop: 38,
    paddingBottom: 35,
  },
  footerBrand: {
    color: COLORS.charcoal,
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: 2,
  },
  footerText: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 6,
  },
});
