
BEGIN;

CREATE TABLE IF NOT EXISTS public.flood_notifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL
        REFERENCES public.users(id) ON DELETE CASCADE,

    title TEXT NOT NULL,
    message TEXT NOT NULL,
    location TEXT NOT NULL,

    risk_score NUMERIC(5, 2) NOT NULL
        CHECK (risk_score BETWEEN 0 AND 100),

    risk_level TEXT NOT NULL,

    prediction_start DATE NOT NULL,
    prediction_end DATE NOT NULL,

    is_read BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_prediction_period
        CHECK (prediction_end >= prediction_start),

    CONSTRAINT unique_flood_notification
        UNIQUE (user_id, location, prediction_start, prediction_end)
);

CREATE INDEX IF NOT EXISTS idx_flood_notifications_user
ON public.flood_notifications (user_id, created_at DESC);

ALTER TABLE public.flood_notifications
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.flood_notifications
FROM anon, authenticated;

COMMIT;
