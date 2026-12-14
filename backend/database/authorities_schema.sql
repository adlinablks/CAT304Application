
BEGIN;

CREATE TABLE public.authorities_locations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(20) NOT NULL
     CHECK (category IN ('water', 'water_provider', 'authority')),
    area VARCHAR(150) NOT NULL,
    address TEXT NOT NULL,
    hours VARCHAR(200),
    contact VARCHAR(100),
    status VARCHAR(30) DEFAULT 'Not verified'
        CHECK (status IN (
            'Not verified', 'Available',
            'Limited', 'Unavailable'
        )),
    latitude DOUBLE PRECISION
        CHECK (latitude BETWEEN -90 AND 90),
    longitude DOUBLE PRECISION
        CHECK (longitude BETWEEN -180 AND 180),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.authorities_feedback (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT REFERENCES public.users(id),
    type VARCHAR(30) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'Pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.authorities_locations
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.authorities_feedback
ENABLE ROW LEVEL SECURITY;

COMMIT;
