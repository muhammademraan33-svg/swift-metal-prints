# Email Service Setup

This application sends tracking email notifications to customers when tracking information is added to their orders.

## Option 1: Supabase Edge Function (Recommended)

Create a Supabase Edge Function to handle email sending.

### Steps:

1. **Install Supabase CLI** (if not already installed):
   ```bash
   npm install -g supabase
   ```

2. **Initialize Supabase Functions**:
   ```bash
   supabase functions new send-tracking-email
   ```

3. **Create the Edge Function** at `supabase/functions/send-tracking-email/index.ts`:

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')

serve(async (req) => {
  try {
    const { to, customer_name, order_id, tracking_number, tracking_carrier } = await req.json()

    // Send email via Resend (or your preferred email service)
    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: 'Luxury Metal Prints <orders@luxurymetalprints.com>',
        to: [to],
        subject: `Your Order #${order_id.slice(0, 8)} Has Shipped!`,
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #d4af37, #b8941d); color: white; padding: 20px; text-align: center; }
                .content { padding: 20px; background: #f9f9f9; }
                .tracking-box { background: white; padding: 15px; border-radius: 5px; margin: 20px 0; }
                .button { display: inline-block; padding: 12px 24px; background: #d4af37; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>Your Order Has Shipped!</h1>
                </div>
                <div class="content">
                  <p>Dear ${customer_name},</p>
                  <p>Great news! Your order #${order_id.slice(0, 8)} has been shipped and is on its way to you.</p>
                  
                  <div class="tracking-box">
                    <h3>Tracking Information</h3>
                    <p><strong>Carrier:</strong> ${tracking_carrier}</p>
                    <p><strong>Tracking Number:</strong> ${tracking_number}</p>
                  </div>

                  <p>You can track your package using the tracking number above on the carrier's website.</p>
                  
                  <p>Thank you for your order!</p>
                  <p>Best regards,<br>Luxury Metal Prints Team</p>
                </div>
              </div>
            </body>
          </html>
        `,
      }),
    })

    if (!emailResponse.ok) {
      throw new Error('Failed to send email')
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
```

4. **Set up Resend API Key** (or use another email service):
   - Sign up at https://resend.com
   - Get your API key
   - Set it as a secret in Supabase:
     ```bash
     supabase secrets set RESEND_API_KEY=your_resend_api_key
     ```

5. **Deploy the function**:
   ```bash
   supabase functions deploy send-tracking-email
   ```

## Option 2: Use Supabase Database Webhooks

Alternatively, you can set up a database webhook in Supabase that triggers when tracking information is updated.

1. Go to your Supabase project dashboard
2. Navigate to Database > Webhooks
3. Create a new webhook that triggers on `orders` table updates
4. Configure it to call an external email service API

## Option 3: External Email Service

You can also modify the `sendTrackingEmail` function in `src/lib/orders.ts` to use any email service API directly (SendGrid, Mailgun, AWS SES, etc.).

## Testing

After setup, test the email functionality by:
1. Creating a test order in the admin panel
2. Adding tracking information
3. Verifying the email is sent to the customer email address
