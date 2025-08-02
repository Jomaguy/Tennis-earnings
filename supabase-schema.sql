-- Tennis Earnings Tracker Database Schema
-- Run this SQL in your Supabase SQL editor to create the required tables

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create clients table
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    hourly_rate DECIMAL(10,2) NOT NULL CHECK (hourly_rate > 0),
    instructor VARCHAR(10) NOT NULL CHECK (instructor IN ('me', 'richard')),
    default_lesson_type VARCHAR(20) NOT NULL CHECK (default_lesson_type IN ('private', 'group', 'clinic')),
    default_duration INTEGER NOT NULL CHECK (default_duration > 0),
    email VARCHAR(255),
    phone VARCHAR(50),
    notes TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create lessons table
CREATE TABLE IF NOT EXISTS lessons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    duration INTEGER NOT NULL CHECK (duration > 0),
    rate DECIMAL(10,2) NOT NULL CHECK (rate > 0),
    rate_type VARCHAR(10) NOT NULL DEFAULT 'hourly' CHECK (rate_type IN ('hourly', 'flat')),
    actual_earnings DECIMAL(10,2) CHECK (actual_earnings >= 0),
    student_name VARCHAR(255),
    lesson_type VARCHAR(20) NOT NULL CHECK (lesson_type IN ('private', 'group', 'clinic')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('scheduled', 'completed', 'cancelled')),
    instructor VARCHAR(10) NOT NULL CHECK (instructor IN ('me', 'richard')),
    notes TEXT,
    earnings DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (earnings >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_clients_instructor ON clients(instructor);
CREATE INDEX IF NOT EXISTS idx_clients_is_active ON clients(is_active);
CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);

CREATE INDEX IF NOT EXISTS idx_lessons_date ON lessons(date);
CREATE INDEX IF NOT EXISTS idx_lessons_client_id ON lessons(client_id);
CREATE INDEX IF NOT EXISTS idx_lessons_instructor ON lessons(instructor);
CREATE INDEX IF NOT EXISTS idx_lessons_status ON lessons(status);
CREATE INDEX IF NOT EXISTS idx_lessons_date_status ON lessons(date, status);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers to automatically update updated_at
CREATE TRIGGER update_clients_updated_at 
    BEFORE UPDATE ON clients 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lessons_updated_at 
    BEFORE UPDATE ON lessons 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (RLS) for multi-user support in the future
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (adjust these later for authentication)
-- For now, allow all operations for development
CREATE POLICY "Allow all operations on clients" ON clients
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on lessons" ON lessons
    FOR ALL USING (true) WITH CHECK (true);

-- Optional: Create a view for lessons with client information
CREATE OR REPLACE VIEW lessons_with_clients AS
SELECT 
    l.*,
    c.name AS client_name,
    c.hourly_rate AS client_hourly_rate,
    c.email AS client_email,
    c.phone AS client_phone
FROM lessons l
LEFT JOIN clients c ON l.client_id = c.id;

-- Insert some sample data for testing (optional - remove if not needed)
-- INSERT INTO clients (id, name, hourly_rate, instructor, default_lesson_type, default_duration) VALUES
-- ('550e8400-e29b-41d4-a716-446655440001', 'John Smith', 100.00, 'me', 'private', 60),
-- ('550e8400-e29b-41d4-a716-446655440002', 'Jane Doe', 120.00, 'richard', 'private', 90);

-- Grant necessary permissions (adjust based on your setup)
-- GRANT ALL ON clients TO authenticated;
-- GRANT ALL ON lessons TO authenticated;
-- GRANT ALL ON lessons_with_clients TO authenticated; 