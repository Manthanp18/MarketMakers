-- Create dashboard_settings table
CREATE TABLE IF NOT EXISTS dashboard_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  viewer_features JSONB NOT NULL DEFAULT '{
    "accounts": true,
    "broker": false,
    "funding": false,
    "balances": true,
    "profit_loss": true,
    "positions": true,
    "history": true,
    "performance": true,
    "reports": true,
    "connection_status": true,
    "change_password": false,
    "payouts": false
  }'::jsonb,
  reporting_timezone TEXT NOT NULL DEFAULT 'UTC',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT single_settings_row CHECK (id = 1)
);

-- Insert default settings
INSERT INTO dashboard_settings (id, viewer_features, reporting_timezone)
VALUES (1, '{
  "accounts": true,
  "broker": false,
  "funding": false,
  "balances": true,
  "profit_loss": true,
  "positions": true,
  "history": true,
  "performance": true,
  "reports": true,
  "connection_status": true,
  "change_password": false,
  "payouts": false
}'::jsonb, 'UTC')
ON CONFLICT (id) DO NOTHING;

-- Enable RLS
ALTER TABLE dashboard_settings ENABLE ROW LEVEL SECURITY;

-- Create policies (only admins can view/update settings)
CREATE POLICY "Admins can view settings"
  ON dashboard_settings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      JOIN profiles ON profiles.user_id = auth.users.id
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update settings"
  ON dashboard_settings
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      JOIN profiles ON profiles.user_id = auth.users.id
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can insert settings"
  ON dashboard_settings
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM auth.users
      JOIN profiles ON profiles.user_id = auth.users.id
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
