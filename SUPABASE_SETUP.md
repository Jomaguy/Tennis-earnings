# 🚀 Supabase Setup for Tennis Earnings Tracker

This guide will help you set up Supabase cloud storage for your tennis earnings tracker, enabling cross-device sync, cloud backup, and real-time updates.

## 📋 Prerequisites

- A Supabase account (free at [supabase.com](https://supabase.com))
- Your tennis tracker app running locally

## 🔧 Step 1: Create Supabase Project

1. **Sign up/Login** to [Supabase](https://supabase.com)
2. **Create a new project**:
   - Give it a name like "Tennis Earnings Tracker"
   - Choose a database password (save this!)
   - Select a region close to you
   - Click "Create new project"

## 📊 Step 2: Set Up Database

1. **Go to SQL Editor** in your Supabase dashboard
2. **Copy and paste** the entire contents of `supabase-schema.sql` (in your project root)
3. **Click "Run"** to create all tables and indexes

The schema includes:
- `clients` table for client profiles
- `lessons` table for lesson records
- Proper indexes for performance
- Row Level Security (RLS) policies

## 🔑 Step 3: Get Your Credentials

1. **Go to Settings > API** in your Supabase dashboard
2. **Copy the following**:
   - Project URL
   - `anon` `public` key (NOT the service_role key)

## ⚙️ Step 4: Configure Your App

### Option A: Environment Variables (Recommended)
1. **Create `.env.local`** in your project root:
```bash
VITE_SUPABASE_URL=your_project_url_here
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

### Option B: Direct Configuration
1. **Edit `src/lib/supabase.ts`**:
```typescript
const supabaseUrl = 'your_project_url_here'
const supabaseAnonKey = 'your_anon_key_here'
```

## 🚀 Step 5: Test the Connection

1. **Restart your dev server**:
```bash
npm run dev
```

2. **Open your app** - you should see:
   - A migration modal if you have existing data
   - Automatic cloud sync for new data

## 📱 Step 6: Migration (If You Have Existing Data)

If you've been using the app with localStorage:

1. **Migration modal will appear** automatically
2. **Follow the wizard**:
   - Create a backup (downloads JSON file)
   - Migrate data to Supabase
   - Confirm migration success
3. **Your data is now in the cloud!**

## ✅ Verification

After setup, verify everything works:

- ✅ **Create a client** - should appear instantly
- ✅ **Add a lesson** - should sync to cloud
- ✅ **Refresh the page** - data should persist
- ✅ **Open in another browser** - same data should appear

## 🛡️ Security Notes

- **Never share your service_role key** (not used in this setup)
- **The anon key is safe** for frontend use
- **RLS policies** protect your data
- **Consider adding authentication** for production use

## 🐛 Troubleshooting

### "Cannot connect to Supabase"
- Check your project URL and anon key
- Ensure your Supabase project is running
- Verify the database schema was created successfully

### "Migration failed"
- Check browser console for detailed errors
- Ensure your Supabase tables exist
- Try creating a client manually first to test connection

### Data not syncing
- Check network connection
- Verify credentials in browser dev tools
- Look for errors in browser console

## 🔄 Switching Back to Local Storage

If you need to switch back to localStorage:
1. Remove or rename your `.env.local` file
2. Restart the dev server
3. The app will automatically use localStorage

## 🎯 Next Steps

With Supabase configured, you can:
- Access your data from any device
- Enjoy automatic cloud backup
- Add team member access (future feature)
- Scale to mobile apps
- Add real-time notifications

## 📞 Support

If you encounter issues:
- Check the browser console for error messages
- Verify your Supabase project is active
- Ensure the schema was applied correctly
- Double-check your credentials

Happy tracking! 🎾💰 