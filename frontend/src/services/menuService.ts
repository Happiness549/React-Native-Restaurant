

export interface Category {
  _id: string;
  name: string;
  description?: string;
  image?: string;
  isActive: boolean;
}

export interface CustomizationOption {
  _id?: string;
  name: string;
  priceAdjustmentInCents: number;
  isAvailable: boolean;
}

export interface CustomizationGroup {
  _id?: string;
  name: string;
  selectionType: "single" | "multiple";
  minSelections: number;
  maxSelections: number;
  options: CustomizationOption[];
}

export interface MenuItem {
  _id: string;
  name: string;
  description?: string;
  priceInCents: number;
  category: string | {
    _id: string;
    name: string;
  };
  image?: string;
  isAvailable: boolean;
  customizations: CustomizationGroup[];
}

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api";

async function getRequest(endpoint: string) {
  const response = await fetch(`${API_URL}${endpoint}`);
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Could not load menu.");
  }

  return result;
}

function extractArray<T>(
  result: unknown,
  possibleKeys: string[]
): T[] {
  if (Array.isArray(result)) {
    return result as T[];
  }

  if (result && typeof result === "object") {
    const data = result as Record<string, unknown>;

    for (const key of possibleKeys) {
      if (Array.isArray(data[key])) {
        return data[key] as T[];
      }
    }

    if (data.data && typeof data.data === "object") {
      return extractArray<T>(data.data, possibleKeys);
    }
  }

  return [];
}

export async function getCategories(): Promise<Category[]> {
  const result = await getRequest("/categories");

  return extractArray<Category>(result, [
    "categories",
    "data",
    "items",
  ]).filter((category) => category.isActive !== false);
}

export async function getMenuItems(): Promise<MenuItem[]> {
  const result = await getRequest("/menu-items");

  return extractArray<MenuItem>(result, [
    "menuItems",
    "items",
    "data",
  ]);
}
