BEGIN;


-- Extend infrastructure reports for admin and authority management
ALTER TABLE public.infrastructure_reports

ADD COLUMN IF NOT EXISTS assigned_authority_id BIGINT
    REFERENCES public.authorities_locations(id)
    ON DELETE RESTRICT,

ADD COLUMN IF NOT EXISTS verified_by BIGINT
    REFERENCES public.users(id)
    ON DELETE RESTRICT,

ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,

ADD COLUMN IF NOT EXISTS assigned_by BIGINT
    REFERENCES public.users(id)
    ON DELETE RESTRICT,

ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ,

ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMPTZ,

ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ,

ADD COLUMN IF NOT EXISTS rejection_reason TEXT,

ADD COLUMN IF NOT EXISTS repair_notes TEXT;


-- Link authority staff accounts to authority organisations
CREATE TABLE IF NOT EXISTS public.infrastructure_authority_members (

    user_id BIGINT NOT NULL
        REFERENCES public.users(id)
        ON DELETE CASCADE,

    authority_id BIGINT NOT NULL
        REFERENCES public.authorities_locations(id)
        ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, authority_id)
);


-- Store report progress and status history
CREATE TABLE IF NOT EXISTS public.infrastructure_report_updates (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    report_id UUID NOT NULL
        REFERENCES public.infrastructure_reports(id)
        ON DELETE CASCADE,

    updated_by BIGINT NOT NULL
        REFERENCES public.users(id)
        ON DELETE RESTRICT,

    action TEXT NOT NULL
        CHECK (
            action IN (
                'Submitted',
                'Verified',
                'Classified',
                'Assigned',
                'Acknowledged',
                'Progress Updated',
                'Resolved',
                'Rejected'
            )
        ),

    previous_status TEXT,

    new_status TEXT NOT NULL,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Improve authority report retrieval
CREATE INDEX IF NOT EXISTS idx_infra_assigned_authority
ON public.infrastructure_reports(assigned_authority_id);


-- Improve report history retrieval
CREATE INDEX IF NOT EXISTS idx_infra_updates_report
ON public.infrastructure_report_updates(report_id);


-- Improve authority membership retrieval
CREATE INDEX IF NOT EXISTS idx_infra_members_authority
ON public.infrastructure_authority_members(authority_id);


-- Enable Row Level Security
ALTER TABLE public.infrastructure_authority_members
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.infrastructure_report_updates
ENABLE ROW LEVEL SECURITY;


-- Restrict direct public API access
REVOKE ALL ON public.infrastructure_authority_members
FROM anon, authenticated;

REVOKE ALL ON public.infrastructure_report_updates
FROM anon, authenticated;


COMMIT;