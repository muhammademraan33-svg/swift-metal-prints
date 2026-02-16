import type { CartItem } from '@/components/wizard/types';

export interface Order {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  shipping_address: {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  items: CartItem[];
  total_amount: number;
  shipping_cost: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  tracking_number?: string;
  tracking_carrier?: string;
  created_at: string;
  updated_at: string;
  notes?: string;
}

export interface OrderCreateInput {
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  shipping_address: {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  items: CartItem[];
  total_amount: number;
  shipping_cost: number;
  notes?: string;
}

export interface TrackingUpdate {
  tracking_number: string;
  tracking_carrier: string;
}
