import { supabase } from './supabase';
import type { Order, OrderCreateInput, TrackingUpdate } from '@/types/order';

const ORDERS_TABLE = 'orders';

/**
 * Create a new order
 */
export async function createOrder(orderData: OrderCreateInput): Promise<{ success: boolean; order?: Order; error?: string }> {
  try {
    const { data, error } = await supabase
      .from(ORDERS_TABLE)
      .insert([{
        ...orderData,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }])
      .select()
      .single();

    if (error) {
      console.error('Create order error:', error);
      return { success: false, error: error.message };
    }

    return { success: true, order: data as Order };
  } catch (error) {
    console.error('Create order exception:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
}

/**
 * Get all orders
 */
export async function getAllOrders(): Promise<{ success: boolean; orders?: Order[]; error?: string }> {
  try {
    const { data, error } = await supabase
      .from(ORDERS_TABLE)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Get orders error:', error);
      return { success: false, error: error.message };
    }

    return { success: true, orders: data as Order[] };
  } catch (error) {
    console.error('Get orders exception:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
}

/**
 * Get order by ID
 */
export async function getOrderById(orderId: string): Promise<{ success: boolean; order?: Order; error?: string }> {
  try {
    const { data, error } = await supabase
      .from(ORDERS_TABLE)
      .select('*')
      .eq('id', orderId)
      .single();

    if (error) {
      console.error('Get order error:', error);
      return { success: false, error: error.message };
    }

    return { success: true, order: data as Order };
  } catch (error) {
    console.error('Get order exception:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
}

/**
 * Update order status
 */
export async function updateOrderStatus(
  orderId: string, 
  status: Order['status']
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from(ORDERS_TABLE)
      .update({ 
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId);

    if (error) {
      console.error('Update order status error:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Update order status exception:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
}

/**
 * Update tracking information and send email
 */
export async function updateTracking(
  orderId: string, 
  tracking: TrackingUpdate
): Promise<{ success: boolean; error?: string }> {
  try {
    // First, get the order to get customer email
    const orderResult = await getOrderById(orderId);
    if (!orderResult.success || !orderResult.order) {
      return { success: false, error: 'Order not found' };
    }

    // Update order with tracking info
    const { error: updateError } = await supabase
      .from(ORDERS_TABLE)
      .update({ 
        tracking_number: tracking.tracking_number,
        tracking_carrier: tracking.tracking_carrier,
        status: 'shipped',
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId);

    if (updateError) {
      console.error('Update tracking error:', updateError);
      return { success: false, error: updateError.message };
    }

    // Send email notification
    const emailResult = await sendTrackingEmail(orderResult.order, tracking);
    if (!emailResult.success) {
      console.warn('Failed to send tracking email:', emailResult.error);
      // Don't fail the whole operation if email fails
    }

    return { success: true };
  } catch (error) {
    console.error('Update tracking exception:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
}

/**
 * Send tracking email notification
 */
async function sendTrackingEmail(
  order: Order, 
  tracking: TrackingUpdate
): Promise<{ success: boolean; error?: string }> {
  try {
    // Call Supabase Edge Function or external email service
    // For now, we'll use a simple fetch to a Supabase Edge Function
    // You'll need to create this function in your Supabase project
    
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-tracking-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        to: order.customer_email,
        customer_name: order.customer_name,
        order_id: order.id,
        tracking_number: tracking.tracking_number,
        tracking_carrier: tracking.tracking_carrier,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return { success: false, error };
    }

    return { success: true };
  } catch (error) {
    // If email service is not set up, return success anyway
    // The tracking update should still succeed
    console.warn('Email service not configured:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Email service not configured' 
    };
  }
}
