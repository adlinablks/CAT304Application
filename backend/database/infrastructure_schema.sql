BEGIN;

-- Infrastructure reports
CREATE TABLE IF NOT EXISTS public.infrastructure_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id BIGINT NOT NULL
        REFERENCES public.users(id)
        ON DELETE RESTRICT,

    category TEXT NOT NULL,

    description TEXT NOT NULL
        CHECK (length(trim(description)) > 0),

    latitude DOUBLE PRECISION NOT NULL
        CHECK (latitude BETWEEN -90 AND 90),

    longitude DOUBLE PRECISION NOT NULL
        CHECK (longitude BETWEEN -180 AND 180),

    location_name TEXT,
    location_address TEXT,
    location_details TEXT,

    status TEXT NOT NULL DEFAULT 'Pending Review'
        CHECK (
            status IN (
                'Pending Review',
                'Verified',
                'Assigned',
                'In Progress',
                'Resolved',
                'Rejected'
            )
        ),

    priority TEXT
        CHECK (
            priority IN (
                'Low',
                'Medium',
                'High',
                'Critical'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Infrastructure report media evidence
CREATE TABLE IF NOT EXISTS public.infrastructure_report_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    report_id UUID NOT NULL
        REFERENCES public.infrastructure_reports(id)
        ON DELETE CASCADE,

    media_type TEXT NOT NULL
        CHECK (
            media_type IN (
                'photo',
                'video',
                'audio'
            )
        ),

    file_name TEXT NOT NULL,

    storage_path TEXT NOT NULL UNIQUE,

    file_size BIGINT NOT NULL
        CHECK (file_size > 0),

    mime_type TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Database indexes
CREATE INDEX IF NOT EXISTS idx_infra_reports_user
ON public.infrastructure_reports(user_id);

CREATE INDEX IF NOT EXISTS idx_infra_reports_status
ON public.infrastructure_reports(status);

CREATE INDEX IF NOT EXISTS idx_infra_media_report
ON public.infrastructure_report_media(report_id);


-- Enable Row Level Security
ALTER TABLE public.infrastructure_reports
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.infrastructure_report_media
ENABLE ROW LEVEL SECURITY;


-- Restrict direct public API access
REVOKE ALL ON public.infrastructure_reports
FROM anon, authenticated;

REVOKE ALL ON public.infrastructure_report_media
FROM anon, authenticated;

COMMIT;