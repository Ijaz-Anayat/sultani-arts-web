import type { OrderStatus } from "@/lib/constants";

export type ProductSize = {
  label: string;
  price: number;
  stock: number;
};

export type CashOnDeliveryFees = Record<string, number>;

export type CategoryDTO = {
  _id: string;
  name: string;
  slug: string;
  framesEnabled?: boolean;
  productCount?: number;
  image?: string;
  createdAt?: string;
};

export type ProductDTO = {
  _id: string;
  title: string;
  description: string;
  images: string[];
  category: CategoryDTO | string;
  sizes: ProductSize[];
  priority?: number;
  inStock: boolean;
  discountPercent?: number;
  createdAt?: string;
};

export type FrameDTO = {
  _id: string;
  sizeLabel: string;
  color: string;
  price: number;
  createdAt?: string;
};

export type CartItem = {
  productId: string;
  title: string;
  image: string;
  size: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  frameId?: string;
  frameColor?: string;
  framePrice?: number;
};

export type OrderItem = {
  product?: string;
  title: string;
  image: string;
  size: string;
  price: number;
  quantity: number;
  frameColor?: string;
  framePrice?: number;
  paintingType?: string;
  requestedText?: string;
  designNotes?: string;
  frameSize?: string;
  referenceImageUrl?: string;
};

export type OrderDTO = {
  _id: string;
  customer: {
    name: string;
    email?: string;
    phone: string;
    address: string;
    city: string;
  };
  items: OrderItem[];
  totalAmount: number;
  cashOnDelivery?: boolean;
  cashOnDeliveryFee?: number;
  status: OrderStatus;
  createdAt: string;
};

export type ReviewDTO = {
  _id: string;
  name: string;
  location: string;
  rating: number;
  body: string;
  postedAt: string;
};
