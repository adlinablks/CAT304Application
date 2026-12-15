
BEGIN;

CREATE TABLE IF NOT EXISTS public.flood_push_subscriptions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL
        REFERENCES public.users(id) ON DELETE CASCADE,

    endpoint TEXT NOT NULL UNIQUE,

    p256dh TEXT NOT NULL,

    auth TEXT NOT NULL,

    vapid_public_key TEXT NOT NULL,

    last_push_prediction_start DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flood_push_subscriptions_user
ON public.flood_push_subscriptions (user_id);

ALTER TABLE public.flood_push_subscriptions
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.flood_push_subscriptions
FROM PUBLIC, anon, authenticated;

COMMIT;
