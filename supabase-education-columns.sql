ALTER TABLE public.pwd_members
    ADD COLUMN IF NOT EXISTS education_level text,
    ADD COLUMN IF NOT EXISTS school_name text,
    ADD COLUMN IF NOT EXISTS course text,
    ADD COLUMN IF NOT EXISTS education_status text,
    ADD COLUMN IF NOT EXISTS education_year integer,
    ADD COLUMN IF NOT EXISTS skills text,
    ADD COLUMN IF NOT EXISTS work_status text,
    ADD COLUMN IF NOT EXISTS work_reason text;
