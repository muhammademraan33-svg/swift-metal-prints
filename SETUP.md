# Setup Instructions

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# Supabase Configuration
# Get these values from your Supabase project settings: https://app.supabase.com/project/_/settings/api
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Example:
# VITE_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
# VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Database Setup

1. **Create a Supabase Project**:
   - Go to https://supabase.com
   - Create a new project
   - Note your project URL and anon key from Settings > API

2. **Run the SQL Schema**:
   - Go to your Supabase project dashboard
   - Navigate to SQL Editor
   - Run the SQL from `supabase-schema.sql` to create the orders table and storage bucket

3. **Configure Storage**:
   - The schema will create a `print-images` bucket
   - Make sure it's set to public for image access
   - Storage policies are included in the schema

## Email Service Setup

See `EMAIL_SERVICE_SETUP.md` for detailed instructions on setting up email notifications for tracking updates.

## Features Implemented

✅ **Image Storage**: Images are uploaded to Supabase storage when users upload photos
✅ **DPI Validation**: Images are checked for 300 DPI requirement with user warnings
✅ **Order Management**: Admin panel at `/admin` to view and manage orders
✅ **Tracking System**: Add tracking numbers and automatically send email to customers
✅ **Order Status**: Update order status (pending, processing, shipped, delivered, cancelled)

## Admin Panel Access

Navigate to `/admin` to access the order management panel where you can:
- View all orders
- Search orders by ID, customer name, email, or tracking number
- Update order status
- Add tracking information (automatically sends email to customer)

## Testing

1. Start the development server: `npm run dev`
2. Upload an image in the wizard - it will check DPI and upload to storage
3. Complete an order (currently shows toast - checkout form can be added)
4. Access `/admin` to manage orders
5. Add tracking information to test email notifications
