-- Demo mode only (SMS_PROVIDER=console): keep the plain code so the verify screen can
-- show it on any server instance. Always NULL when a real SMS/WhatsApp provider is set.
ALTER TABLE otp_codes ADD COLUMN demo_code TEXT;
