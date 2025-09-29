import { Product, ProductCreateDto, ProductUpdateDto } from "../types/types";
import { CartItem, Listing } from "../types/types";
import { useUserStore } from "../store/userStore";
import { RegisterDto, LoginDto, AuthResult } from "../types/auth";
import { Order, OrderCreateDto } from "../types/types";
import { AppNotification } from "../types/types";

const API_BASE_URL = "http://localhost:3000"; // ✅ fixed to match NestJS

// Enhanced apiFetch with better error handling
export const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;

  // Get token from Zustand store
  const token = useUserStore.getState().token;

   // Debug logging
  //console.log('API Request:', endpoint);
  //console.log('Token exists:', !!token);
  //console.log('Token value:', token);

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  try {
    const response = await fetch(url, { ...options, headers });

    if (!response.ok) {
      let errorMessage = `API error: ${response.status} ${response.statusText}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch {
        // response not JSON → keep default message
      }
      throw new Error(errorMessage);
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Network error: ${error.message}`);
    }
    throw new Error("Unknown network error occurred");
  }
};

// Products API
export const productsApi = {
  getAll: (): Promise<Product[]> => apiFetch("/products"),

  getById: (id: string): Promise<Product> => apiFetch(`/products/${id}`),

  create: (product: ProductCreateDto): Promise<Product> =>
    apiFetch("/products", {
      method: "POST",
      body: JSON.stringify(product),
    }),

  update: (id: string, product: ProductUpdateDto): Promise<void> =>
    apiFetch(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(product),
    }),

  delete: (id: string): Promise<void> =>
    apiFetch(`/products/${id}`, {
      method: "DELETE",
    }),
};

// Orders API
export const ordersApi = {
  createOrder: (order: OrderCreateDto): Promise<Order> =>
    apiFetch("/orders", {
      method: "POST",
      body: JSON.stringify(order),
    }),

  getUserOrders: (): Promise<Order[]> => apiFetch("/orders/my"),

  updateLatestOrderStatus: (status: string): Promise<boolean> =>
    apiFetch("/orders/my/latest/status", {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),
};

// Users API
// In api.ts - Add the register method to usersApi

// Users API


/*export const usersApi = {
  // ✅ Add this register method
  register: async (data: RegisterDto): Promise<{ message: string; userId: string }> => {
    try {
      const response = await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify(data),
      });
      
      return response;
    } catch (error) {
      throw new Error((error as Error).message || "Registration failed");
    }
  },

  login: async (data: LoginDto): Promise<AuthResult> => {
    try {
      const response = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify(data),
      });

      // ✅ Fix: NestJS returns { access_token } not { token }
      if (response.access_token) {
        return {
          success: true,
          token: response.access_token,
          userId: response.userId,
        };
      } else {
        return {
          success: false,
          token: "",
          message: "Login failed - no token received",
        };
      }
    } catch (error) {
      return {
        success: false,
        token: "",
        message: (error as Error).message || "Login error",
      };
    }
  },

  getProfile: (): Promise<any> => apiFetch("/users/me"),
  
  updateProfile: (data: any): Promise<any> =>
    apiFetch("/users/me", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
};*/
// Listings API
export const listingsApi = {
  getAll: () => apiFetch("/listings"),
  getById: (id: number) => apiFetch(`/listings/${id}`),
  getByUser: (userId: number) => apiFetch(`/listings/user/${userId}`),
  create: (
    listing: Omit<Listing, "id" | "createdAt" | "updatedAt" | "seller">
  ) => apiFetch("/listings", { method: "POST", body: JSON.stringify(listing) }),
  update: (id: number, listing: Partial<Listing>) =>
    apiFetch(`/listings/${id}`, { method: "PUT", body: JSON.stringify(listing) }),
  delete: (id: number) => apiFetch(`/listings/${id}`, { method: "DELETE" }),

  search: (query: string, category?: string) => {
    const params = new URLSearchParams();
    params.append("query", query);
    if (category) params.append("category", category);
    return apiFetch(`/listings/search?${params.toString()}`);
  },
};

// Notifications API
export const AppNotificationsApi = {
  getNotifications: (
    onlyUnread: boolean = false
  ): Promise<AppNotification[]> =>
    apiFetch(`/notifications?onlyUnread=${onlyUnread}`),

  markAsRead: (id: string): Promise<void> =>
    apiFetch(`/notifications/${id}/read`, { method: "PUT" }),

  markAllAsRead: (): Promise<{ markedCount: number }> =>
    apiFetch("/notifications/read-all", { method: "PUT" }),

  getUnreadCount: (): Promise<{ count: number }> =>
    apiFetch("/notifications/unread/count"),
};



// Users API
export const usersApi = {
  // ✅ Register (email/password)
  register: async (data: RegisterDto): Promise<{ success: boolean; message: string; userId?: string }> => {
    // Prevent registering while already logged in
    const token = useUserStore.getState().token || localStorage.getItem("token");
    if (token) {
      return { success: false, message: "You are already logged in. Please log out first." };
    }

    try {
      const response = await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify(data),
      });
      return { success: true, message: response.message, userId: response.userId };
    } catch (error: any) {
      // Handle specific conflict error
      if (error.message.includes("Username or email already exists")) {
        return { success: false, message: "Username or email already exists" };
      }
      return { success: false, message: error.message || "Registration failed" };
    }
  },

  // ✅ Email/password login
  login: async (data: LoginDto): Promise<AuthResult> => {
    // Prevent logging in again if already logged in
    const token = useUserStore.getState().token || localStorage.getItem("token");
    if (token) {
      return {
        success: false,
        token: "",
        message: "You are already logged in. Please log out first.",
      };
    }

    try {
      const response = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify(data),
      });

      if (response.access_token) {
        return {
          success: true,
          token: response.access_token,
          userId: response.userId,
        };
      } else {
        return {
          success: false,
          token: "",
          message: "Login failed - no token received",
        };
      }
    } catch (error) {
      return {
        success: false,
        token: "",
        message: (error as Error).message || "Login error",
      };
    }
  },

  // ✅ Google login/signup (works for both)
  googleLogin: async (idToken: string): Promise<AuthResult> => {
    // Prevent logging in with Google if already logged in
    const token = useUserStore.getState().token || localStorage.getItem("token");
    if (token) {
      return {
        success: false,
        token: "",
        message: "You are already logged in. Please log out first.",
      };
    }

    try {
      const response = await apiFetch("/auth/google", {
        method: "POST",
        body: JSON.stringify({ idToken }),
      });

      if (response.access_token) {
        return {
          success: true,
          token: response.access_token,
          userId: response.userId,
        };
      } else {
        return {
          success: false,
          token: "",
          message: "Google login failed - no token received",
        };
      }
    } catch (error) {
      return {
        success: false,
        token: "",
        message: (error as Error).message || "Google login error",
      };
    }
  },

  // ✅ Fetch profile
  getProfile: (): Promise<any> => apiFetch("/users/me"),

  // ✅ Update profile
  updateProfile: (data: any): Promise<any> =>
    apiFetch("/users/me", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
};
