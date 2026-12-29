-- LinkRMG Super Admin & Advanced RBAC System Migration
-- Migration: 20261230000001_super_admin_rbac.sql
-- Configures rokyislam2001@gmail.com as the sole original Super Admin (owner),
-- mtiash6@gmail.com as subordinate Admin with configurable permissions,
-- Moderator role support, immutable audit logs, site_settings, and RLS enforcement.

-- 1. Expand public.profiles schema for Super Admin, Permissions, and Buyer governance
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('factory', 'buyer', 'supplier', 'professional', 'moderator', 'admin', 'super_admin'));

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS is_owner BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS country TEXT,
    ADD COLUMN IF NOT EXISTS buyer_verification_status TEXT NOT NULL DEFAULT 'pending',
    ADD COLUMN IF NOT EXISTS internal_notes TEXT,
    ADD COLUMN IF NOT EXISTS recommended_action TEXT,
    ADD COLUMN IF NOT EXISTS recommendation_note TEXT,
    ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- 2. Expand factories & suppliers status constraints and internal review notes
ALTER TABLE public.factories DROP CONSTRAINT IF EXISTS factories_verification_status_check;
ALTER TABLE public.factories
    ADD CONSTRAINT factories_verification_status_check
    CHECK (verification_status IN ('draft', 'pending', 'submitted', 'under_review', 'needs_correction', 'verified', 'rejected', 'suspended'));

ALTER TABLE public.factories
    ADD COLUMN IF NOT EXISTS admin_remarks TEXT,
    ADD COLUMN IF NOT EXISTS internal_notes TEXT,
    ADD COLUMN IF NOT EXISTS recommended_action TEXT,
    ADD COLUMN IF NOT EXISTS recommendation_note TEXT;

ALTER TABLE public.suppliers DROP CONSTRAINT IF EXISTS suppliers_verification_status_check;
ALTER TABLE public.suppliers
    ADD CONSTRAINT suppliers_verification_status_check
    CHECK (verification_status IN ('pending', 'under_review', 'verified', 'rejected', 'needs_correction', 'suspended'));

ALTER TABLE public.suppliers
    ADD COLUMN IF NOT EXISTS admin_remarks TEXT,
    ADD COLUMN IF NOT EXISTS internal_notes TEXT,
    ADD COLUMN IF NOT EXISTS recommended_action TEXT,
    ADD COLUMN IF NOT EXISTS recommendation_note TEXT;

-- 3. Website & Security Settings Table + Entity Documents Table
CREATE TABLE IF NOT EXISTS public.site_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'general',
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.entity_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type TEXT NOT NULL CHECK (entity_type IN ('factory', 'supplier', 'buyer')),
    entity_id UUID NOT NULL,
    document_type TEXT NOT NULL,
    title TEXT NOT NULL,
    file_name TEXT NOT NULL,
    storage_path TEXT,
    mime_type TEXT NOT NULL DEFAULT 'application/pdf',
    size_bytes INTEGER NOT NULL DEFAULT 0,
    expiry_date DATE,
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'under_review', 'needs_correction', 'verified', 'rejected')),
    admin_remarks TEXT,
    internal_notes TEXT,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entity_documents ENABLE ROW LEVEL SECURITY;

-- 4. Expand audit_logs metadata (append-only)
ALTER TABLE public.audit_logs
    ADD COLUMN IF NOT EXISTS actor_email TEXT,
    ADD COLUMN IF NOT EXISTS actor_role TEXT,
    ADD COLUMN IF NOT EXISTS previous_value TEXT,
    ADD COLUMN IF NOT EXISTS updated_value TEXT,
    ADD COLUMN IF NOT EXISTS action_result TEXT NOT NULL DEFAULT 'success';

-- 5. Helper Functions for Super Admin & Granular Permissions
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'super_admin'
          AND is_owner = true
          AND account_status = 'active'
          AND lower(email) = 'rokyislam2001@gmail.com'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role IN ('super_admin', 'admin')
          AND account_status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role IN ('super_admin', 'admin', 'moderator')
          AND account_status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.has_admin_permission(perm TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT CASE
        WHEN public.is_super_admin() THEN true
        WHEN perm IN ('admins.manage', 'security.manage') THEN false
        ELSE EXISTS (
            SELECT 1
            FROM public.profiles
            WHERE id = auth.uid()
              AND role IN ('admin', 'moderator')
              AND account_status = 'active'
              AND permissions ? perm
        )
    END;
$$;

-- 6. Strict Role-Protection Trigger on public.profiles
CREATE OR REPLACE FUNCTION public.enforce_profile_role_on_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Sole Original Super Admin Owner (Immutable)
    IF lower(trim(coalesce(NEW.email, ''))) = 'rokyislam2001@gmail.com' THEN
        NEW.role := 'super_admin';
        NEW.is_owner := true;
        NEW.account_status := 'active';
        RETURN NEW;
    END IF;

    -- Prevent anyone else from claiming is_owner or super_admin
    NEW.is_owner := false;
    IF NEW.role = 'super_admin' THEN
        RAISE EXCEPTION 'Only the original owner can hold the super_admin role.';
    END IF;

    -- Protect existing Super Admin row from deletion/demotion via updates
    IF TG_OP = 'UPDATE' AND (OLD.role = 'super_admin' OR OLD.is_owner = true) THEN
        RAISE EXCEPTION 'The original Super Admin owner account cannot be modified or demoted.';
    END IF;

    -- Provision secondary configured admin as subordinate admin if newly inserted
    IF TG_OP = 'INSERT' AND lower(trim(coalesce(NEW.email, ''))) = 'mtiash6@gmail.com' THEN
        NEW.role := 'admin';
        NEW.account_status := 'active';
        RETURN NEW;
    END IF;

    -- Non-Super-Admin cannot assign or escalate into staff roles
    IF TG_OP = 'INSERT' AND NEW.role IN ('admin', 'moderator') AND NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'Only the Super Admin owner can create Admin or Moderator accounts.';
    END IF;

    IF TG_OP = 'UPDATE'
       AND (NEW.role IS DISTINCT FROM OLD.role OR NEW.permissions IS DISTINCT FROM OLD.permissions)
       AND (NEW.role IN ('admin', 'moderator') OR OLD.role IN ('admin', 'moderator'))
       AND NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'Only the Super Admin owner can modify Admin or Moderator roles and permissions.';
    END IF;

    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_owner_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF OLD.role = 'super_admin' OR OLD.is_owner = true OR lower(OLD.email) = 'rokyislam2001@gmail.com' THEN
        RAISE EXCEPTION 'The original Super Admin owner account cannot be deleted.';
    END IF;
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_owner_delete ON public.profiles;
CREATE TRIGGER trg_prevent_owner_delete
    BEFORE DELETE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_owner_delete();

-- 7. Update auth.users sync trigger for Super Admin + Subordinate Admin
CREATE OR REPLACE FUNCTION public.handle_auth_user_admin_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    norm_email TEXT;
    target_role TEXT;
    owner_flag BOOLEAN;
BEGIN
    norm_email := lower(trim(coalesce(NEW.email, '')));
    IF norm_email = 'rokyislam2001@gmail.com' THEN
        target_role := 'super_admin';
        owner_flag := true;
    ELSIF norm_email = 'mtiash6@gmail.com' THEN
        target_role := 'admin';
        owner_flag := false;
    ELSE
        RETURN NEW;
    END IF;

    INSERT INTO public.profiles (id, email, full_name, role, is_owner, company_name, account_status)
    VALUES (
        NEW.id,
        norm_email,
        coalesce(nullif(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), CASE WHEN owner_flag THEN 'Roky Islam' ELSE 'M. Tiash' END),
        target_role,
        owner_flag,
        'LinkRMG Platform Administration',
        'active'
    )
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        role = CASE WHEN EXCLUDED.is_owner THEN 'super_admin' ELSE public.profiles.role END,
        is_owner = EXCLUDED.is_owner,
        account_status = 'active',
        updated_at = timezone('utc'::text, now());

    RETURN NEW;
END;
$$;

-- Enforce sole ownership on existing profiles
UPDATE public.profiles
SET role = 'super_admin', is_owner = true, account_status = 'active'
WHERE lower(email) = 'rokyislam2001@gmail.com';

UPDATE public.profiles
SET role = 'admin', is_owner = false, account_status = 'active'
WHERE lower(email) = 'mtiash6@gmail.com';

-- 8. Granular RLS Policies
DROP POLICY IF EXISTS "Staff can read audit logs" ON public.audit_logs;
CREATE POLICY "Staff can read audit logs" ON public.audit_logs
    FOR SELECT USING (public.has_admin_permission('audit_logs.view'));

DROP POLICY IF EXISTS "Staff can insert audit logs" ON public.audit_logs;
CREATE POLICY "Staff can insert audit logs" ON public.audit_logs
    FOR INSERT WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Site settings readable by admins" ON public.site_settings;
CREATE POLICY "Site settings readable by admins" ON public.site_settings
    FOR SELECT USING (public.has_admin_permission('settings.manage') OR public.is_super_admin());

DROP POLICY IF EXISTS "Site settings updatable by authorized admins" ON public.site_settings;
CREATE POLICY "Site settings updatable by authorized admins" ON public.site_settings
    FOR ALL USING (public.has_admin_permission('settings.manage') OR public.is_super_admin())
    WITH CHECK (public.has_admin_permission('settings.manage') OR public.is_super_admin());

DROP POLICY IF EXISTS "Entity documents viewable by owner or review staff" ON public.entity_documents;
CREATE POLICY "Entity documents viewable by owner or review staff" ON public.entity_documents
    FOR SELECT USING (auth.uid() = entity_id OR public.has_admin_permission('documents.review'));

DROP POLICY IF EXISTS "Staff can review entity documents" ON public.entity_documents;
CREATE POLICY "Staff can review entity documents" ON public.entity_documents
    FOR UPDATE USING (public.has_admin_permission('documents.review'));
